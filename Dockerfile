FROM python:3.12-slim
WORKDIR /srv
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd -m bridge && mkdir /data && chown bridge /data
COPY web web
COPY app.py engine.py evidence.py studio.py ./
ENV OMP_THREAD_LIMIT=1 LOT_DB=/data/lotbridge.db PYTHONDONTWRITEBYTECODE=1
USER bridge
EXPOSE 8000
CMD ["sh", "-c", "exec python -m uvicorn app:app --host 0.0.0.0 --port ${PORT:-8000} --no-access-log"]
