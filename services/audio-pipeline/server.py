"""
HTTP server wrapping AudioPipeline for local sidecar use (dev/testing only).
Production: called directly via React Native PythonBridge or Flutter method channel.

POST /transcribe
  Body: { "audio_base64": "<base64-pcm>", "sample_rate": 16000 }
  Response: PipelineResult as JSON
"""

import base64
import logging
import os
from flask import Flask, request, jsonify
from audio_pipeline import AudioPipeline

logging.basicConfig(level=logging.INFO)
app = Flask(__name__)
pipeline = AudioPipeline()

PORT = int(os.environ.get("PORT", 8765))


@app.post("/transcribe")
def transcribe():
    body = request.get_json(force=True)
    audio_b64 = body.get("audio_base64", "")
    sample_rate = int(body.get("sample_rate", 16000))

    if not audio_b64:
        return jsonify({"error": "audio_base64 required"}), 400

    try:
        audio_bytes = base64.b64decode(audio_b64)
        result = pipeline.process(audio_bytes, sample_rate=sample_rate)
        return jsonify(result.to_dict()), 200
    except Exception as exc:
        logging.exception("Pipeline error")
        return jsonify({"error": str(exc)}), 500


@app.get("/health")
def health():
    return jsonify({"status": "ok"}), 200


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=PORT)
