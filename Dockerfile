# GPU-capable container. Run with NVIDIA Container Toolkit on a CUDA-capable host.
FROM nvidia/cuda:12.4.1-cudnn-runtime-ubuntu22.04

ENV DEBIAN_FRONTEND=noninteractive \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1
RUN apt-get update && apt-get install -y --no-install-recommends \
    software-properties-common git ffmpeg libsndfile1 build-essential curl ca-certificates \
    && add-apt-repository ppa:deadsnakes/ppa -y \
    && apt-get update && apt-get install -y --no-install-recommends python3.11 python3.11-venv python3.11-dev \
    && rm -rf /var/lib/apt/lists/*

RUN python3.11 -m ensurepip --upgrade || true
RUN python3.11 -m pip install --upgrade pip setuptools wheel

WORKDIR /app
RUN git clone --depth 1 --branch PolGen https://github.com/Bebra777228/PolGen-RVC.git /tmp/polgen \
    && cp -a /tmp/polgen/. /app/ \
    && grep -v -E '^(torch|torchaudio|torchvision)' /app/requirements.txt > /tmp/polgen-requirements.txt \
    && python3.11 -m pip install torch==2.6.0 torchaudio==2.6.0 torchvision==0.21.0 --index-url https://download.pytorch.org/whl/cu124 \
    && python3.11 -m pip install -r /tmp/polgen-requirements.txt \
    && rm -rf /tmp/polgen

COPY backend/requirements-api.txt /tmp/requirements-api.txt
RUN python3.11 -m pip install -r /tmp/requirements-api.txt
COPY backend/app.py /app/backend/app.py

ENV VOXERA_MAX_UPLOAD_BYTES=52428800
EXPOSE 8000
CMD ["python3.11", "-m", "uvicorn", "backend.app:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
