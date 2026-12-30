# VOXERA inference worker

This is a GPU-oriented API adapter around the PolGen-RVC RVC inference function.

## API

- `GET /health` — liveness and engine presence.
- `GET /v1/voices` — list installed RVC models.
- `POST /v1/convert` — multipart audio conversion.

Conversion fields: `audio`, `model`, `pitch` (-24..24), `index_rate` (0..1), `output_format` (wav or mp3). Auth: `X-API-Key`.

## Required configuration

Set a long random `VOXERA_API_KEY` on the worker host. Optionally set `VOXERA_CORS_ORIGINS` to an exact comma-separated list of trusted frontend origins. Never put the worker API key in browser JavaScript or a public Vite environment variable.

Install voice model folders containing authorized `.pth` and optional `.index` files under `models/RVC_models/<model-name>/`. On startup, the worker invokes PolGen's model installer to fetch its required HuBERT and pitch-predictor checkpoints.

## Build and run

Build on a machine with Docker and access to the NVIDIA CUDA runtime:

```bash
docker build -t voxera-inference .
docker run --gpus all -p 8000:8000 \
  -e VOXERA_API_KEY='replace-with-a-long-random-secret' \
  -e VOXERA_CORS_ORIGINS='https://your-frontend.example' \
  -v ./models:/app/models \
  -v ./rvc/models/embedders:/app/rvc/models/embedders \
  voxera-inference
```

The host must have an NVIDIA GPU, a compatible driver, and NVIDIA Container Toolkit. This container is not a GPU hosting provider and does not provision hardware.

## Production gaps

This is an initial single-worker inference adapter, not a complete multi-user production platform. Before exposing it to public users, put it behind an authenticated application server that verifies user sessions and authorizes model access, and add a durable job queue, per-user quotas, private object storage, malware/content validation, audit logs, retention/deletion controls, monitoring, and rate limits. Do not expose a shared API key to the browser.

Only use voice models and recordings with the necessary rights and informed consent. The upstream PolGen README separately prohibits selling voice models and generated voice clips and lists other prohibited misuse; review those terms with the project owner before launching a paid or public service. Include its MIT license notice when distributing substantial portions of the upstream software.
