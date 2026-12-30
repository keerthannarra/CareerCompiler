FROM python:3.12-slim

WORKDIR /app

COPY . .

RUN apt-get update \
    && apt-get install -y --no-install-recommends gcc libpq-dev \
        libnss3 libnspr4 libatk1.0-0 libatk-bridge2.0-0 libcups2 \
        libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 \
        libxrandr2 libgbm1 libpango-1.0-0 libcairo2 libasound2 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app/apps/api

RUN pip install --no-cache-dir -r requirements.txt \
    && pip install --no-cache-dir \
        -e ../../services/matching-engine \
        -e ../../services/document-engineering

RUN playwright install chromium

EXPOSE 8000

CMD ["sh", "-c", "case \"$CAREERCOMPILER_ROLE\" in worker) exec celery -A src.celery_app worker --loglevel=info --concurrency=2 ;; api-worker) celery -A src.celery_app worker --loglevel=info --concurrency=2 & worker_pid=$!; trap 'kill $worker_pid 2>/dev/null' TERM INT EXIT; exec uvicorn src.main:app --host 0.0.0.0 --port 8000 ;; *) exec uvicorn src.main:app --host 0.0.0.0 --port 8000 ;; esac"]
