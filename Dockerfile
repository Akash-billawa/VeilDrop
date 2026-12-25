# syntax=docker/dockerfile:1
# VeilDrop runtime image: FastAPI backend plus the static SPA it serves.
# The layout mirrors the repo (/app/backend + /app/frontend) because main.py
# locates the SPA relative to its own path.

FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    VEILDROP_HOST=0.0.0.0 \
    VEILDROP_PORT=8000 \
    VEILDROP_UPLOAD_DIR=/app/data/uploads \
    VEILDROP_RECEIPT_KEY_PATH=/app/config/receipt_signing_key.pem \
    VEILDROP_RECEIPT_VERIFY_KEY_PATH=/app/config/receipt_verify_key.pem

RUN apt-get update \
 && apt-get install -y --no-install-recommends curl \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app/backend

COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir -r /app/backend/requirements.txt

COPY backend/app /app/backend/app
COPY backend/migrations /app/backend/migrations
COPY frontend /app/frontend
COPY scripts/create_admin.py /app/scripts/create_admin.py

# Render secret files (/etc/secrets/*) are readable only by group 1000.
# The app user must be in that group to read them.
RUN useradd --create-home --uid 10001 --shell /usr/sbin/nologin veildrop \
 && (getent group 1000 >/dev/null || groupadd --gid 1000 render-secrets) \
 && usermod -a -G 1000 veildrop \
 && mkdir -p /app/data/uploads /app/config \
 && chown -R veildrop:veildrop /app

USER veildrop

EXPOSE 8000

# Readiness, not liveness: the container is only useful when the database answers.
# The port follows $PORT when the host sets it (Render); local runs use 8000.
HEALTHCHECK --interval=30s --timeout=4s --start-period=25s --retries=3 \
  CMD sh -c 'curl -fsS http://127.0.0.1:${PORT:-8000}/ready >/dev/null || exit 1'

# Proxy headers are off on purpose: uvicorn would rewrite request.client from
# X-Forwarded-For for any local peer, bypassing VEILDROP_TRUST_PROXY. The app
# reads that header itself, and only when the operator turns trust on.
# Shell form so $PORT (Render) is expanded at start; exec keeps PID 1 signals.
CMD sh -c 'exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} \
     --no-proxy-headers --no-server-header --timeout-graceful-shutdown 20'
