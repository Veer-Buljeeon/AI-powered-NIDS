# Detection engine (Flask) — Phase 7.
# python:3.11-slim per the brief. requirements.txt is copied and installed
# BEFORE the source is copied, so the (slow) dependency layer is cached and
# only re-runs when requirements.txt changes.
FROM python:3.11-slim

WORKDIR /app

# XGBoost needs the OpenMP runtime (libgomp) at import time; the slim image
# does not ship it, so `import xgboost` (triggered when joblib unpickles the
# model) would fail with "libgomp.so.1: cannot open shared object file".
# scikit-learn vendors its own copy, but XGBoost relies on the system one.
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# --- dependency layer (cached) ---
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# --- source + inference artifacts ---
COPY detection/ ./detection/
# Only the deployed XGBoost artifacts — not the 425 MB Random Forest or the
# LSTM SavedModel directory, which this container never loads.
COPY models/xgboost_model.pkl \
     models/scaler.pkl \
     models/selected_features.json \
     models/label_map.json \
     ./models/

# Deploy the XGBoost model (the best performer from Phase 2).
ENV MODEL_TYPE=xgboost

WORKDIR /app/detection
EXPOSE 5000

# Liveness probe hits the Flask /health endpoint. The slim image has no curl
# or wget, so use Python's stdlib (urlopen raises -> non-zero exit on failure).
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:5000/health', timeout=3)" || exit 1

CMD ["python", "app.py"]
