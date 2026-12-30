import os
import re
import secrets
import tempfile
import threading
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from starlette.background import BackgroundTask

ROOT = Path(__file__).resolve().parents[1]
MODEL_DIR = ROOT / "models" / "RVC_models"
OUTPUT_DIR = ROOT / "output" / "RVC_output"
MAX_UPLOAD_BYTES = int(os.getenv("VOXERA_MAX_UPLOAD_BYTES", str(50 * 1024 * 1024)))
API_KEY = os.getenv("VOXERA_API_KEY", "")
ALLOWED_ORIGINS = [x.strip() for x in os.getenv("VOXERA_CORS_ORIGINS", "").split(",") if x.strip()]

app = FastAPI(title="VOXERA AI Inference API", version="0.1.0")
if ALLOWED_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=ALLOWED_ORIGINS,
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=["Authorization", "Content-Type", "X-API-Key"],
    )

# PolGen currently loads model weights into GPU memory per request.
# Serialize inference until a proper job queue and multi-worker GPU scheduler exist.
inference_lock = threading.Lock()


@app.on_event("startup")
def install_polgen_assets() -> None:
    # PolGen downloads its compatible HuBERT and pitch-predictor checkpoints on first boot.
    from assets.model_installer import check_and_install_models

    check_and_install_models()


def require_key(provided: str | None) -> None:
    if not API_KEY:
        raise HTTPException(status_code=503, detail="Inference API is not configured.")
    if not provided or not secrets.compare_digest(provided, API_KEY):
        raise HTTPException(status_code=401, detail="Invalid API credentials.")


def safe_model_name(value: str) -> str:
    value = value.strip()
    if not value or len(value) > 100 or not re.fullmatch(r"[A-Za-z0-9._ -]+", value):
        raise HTTPException(status_code=400, detail="Invalid voice model name.")
    return value


def cleanup_file(path: Path) -> None:
    try:
        path.unlink(missing_ok=True)
    except OSError:
        pass


@app.get("/health")
def health():
    return {
        "service": "voxera-inference",
        "status": "ok",
        "engine_configured": (ROOT / "rvc" / "infer" / "infer.py").is_file(),
    }


@app.get("/v1/voices")
def voices(x_api_key: str | None = Header(default=None)):
    require_key(x_api_key)
    if not MODEL_DIR.is_dir():
        return {"voices": []}
    available = []
    for folder in sorted(MODEL_DIR.iterdir()):
        if folder.is_dir() and any(p.suffix.lower() == ".pth" for p in folder.iterdir()):
            available.append({"id": folder.name, "name": folder.name})
    return {"voices": available}


@app.post("/v1/convert")
async def convert(
    audio: UploadFile = File(...),
    model: str = Form(...),
    pitch: int = Form(0),
    index_rate: float = Form(0.75),
    output_format: Literal["wav", "mp3"] = Form("mp3"),
    x_api_key: str | None = Header(default=None),
):
    require_key(x_api_key)
    model = safe_model_name(model)
    if not -24 <= pitch <= 24:
        raise HTTPException(status_code=400, detail="Pitch must be between -24 and 24.")
    if not 0 <= index_rate <= 1:
        raise HTTPException(status_code=400, detail="Index rate must be between 0 and 1.")
    if not audio.filename:
        raise HTTPException(status_code=400, detail="Audio file is required.")
    suffix = Path(audio.filename).suffix.lower()
    if suffix not in {".wav", ".mp3", ".m4a", ".flac", ".ogg"}:
        raise HTTPException(status_code=415, detail="Unsupported audio format.")

    model_path = MODEL_DIR / model
    if not model_path.is_dir() or not any(p.suffix.lower() == ".pth" for p in model_path.iterdir()):
        raise HTTPException(status_code=404, detail="Voice model not found.")

    temp_path: Path | None = None
    try:
        data = await audio.read(MAX_UPLOAD_BYTES + 1)
        if not data:
            raise HTTPException(status_code=400, detail="Uploaded audio is empty.")
        if len(data) > MAX_UPLOAD_BYTES:
            raise HTTPException(status_code=413, detail="Audio file exceeds the upload limit.")

        with tempfile.NamedTemporaryFile(prefix="voxera_", suffix=suffix, delete=False) as tmp:
            tmp.write(data)
            temp_path = Path(tmp.name)

        # Import only after the PolGen source tree is present in the container.
        from rvc.infer.infer import rvc_infer

        job_name = "voxera_" + secrets.token_hex(8)
        # PolGen derives its output name from the input basename.
        renamed_input = temp_path.with_name(job_name + suffix)
        temp_path.replace(renamed_input)
        temp_path = renamed_input

        with inference_lock:
            rvc_infer(
                rvc_model=model,
                input_path=str(temp_path),
                f0_method="rmvpe",
                rvc_pitch=pitch,
                protect=0.5,
                index_rate=index_rate,
                volume_envelope=1.0,
                output_format=output_format,
            )

        result_path = OUTPUT_DIR / f"{job_name}_({model}).{output_format}"
        if not result_path.is_file():
            raise HTTPException(status_code=500, detail="Inference finished without an output file.")

        return FileResponse(
            path=result_path,
            media_type="audio/mpeg" if output_format == "mp3" else "audio/wav",
            filename=f"voxera-{job_name}.{output_format}",
            background=BackgroundTask(cleanup_file, result_path),
        )
    except HTTPException:
        raise
    except Exception as exc:
        # Do not expose stack traces, filesystem paths, or model internals to callers.
        raise HTTPException(status_code=500, detail="Voice conversion failed. Check worker logs.") from exc
    finally:
        if temp_path:
            cleanup_file(temp_path)
        await audio.close()
