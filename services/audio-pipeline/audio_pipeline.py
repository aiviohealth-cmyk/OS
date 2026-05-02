"""
On-device audio pipeline: faster-whisper (Whisper-small) + pyannote.audio speaker diarization.

DSGVO: This module runs entirely on the device. No audio ever leaves the device.
Only the structured text output (transcript + speaker labels) is sent to the backend.

Usage (React Native bridge or Flutter method channel):
    pipeline = AudioPipeline()
    result = pipeline.process(audio_bytes, sample_rate=16000)
    # -> PipelineResult with transcript, speaker_segments, caregiver_transcript
"""

from __future__ import annotations

import io
import os
import re
import time
import logging
from dataclasses import dataclass, field, asdict
from typing import Optional

import numpy as np

logger = logging.getLogger(__name__)

WHISPER_MODEL_SIZE = os.environ.get("WHISPER_MODEL_SIZE", "small")
# HuggingFace token required by pyannote.audio for model download on first run.
HF_TOKEN = os.environ.get("HF_TOKEN", "")


@dataclass
class SpeakerSegment:
    speaker: str
    start: float
    end: float
    text: str


@dataclass
class PipelineResult:
    transcript: str
    language_code: str
    duration_seconds: float
    processing_time_seconds: float
    speaker_segments: list[SpeakerSegment]
    caregiver_speaker: Optional[str]
    caregiver_transcript: str
    whisper_model: str = WHISPER_MODEL_SIZE
    pipeline_version: str = "1.0.0"

    def to_dict(self) -> dict:
        d = asdict(self)
        d["speaker_segments"] = [asdict(s) for s in self.speaker_segments]
        return d


class AudioPipeline:
    """
    On-device pipeline: Whisper-small transcription + pyannote.audio diarization.

    Lazy-loads models on first call to avoid startup cost when instantiated in bridge.
    Thread-safe for single-threaded mobile bridge usage; for concurrent use, create
    separate instances per thread.
    """

    def __init__(self) -> None:
        self._whisper = None
        self._diarizer = None

    def _load_whisper(self):
        if self._whisper is not None:
            return
        from faster_whisper import WhisperModel  # type: ignore

        device = "cpu"
        compute_type = "int8"
        self._whisper = WhisperModel(WHISPER_MODEL_SIZE, device=device, compute_type=compute_type)
        logger.info("Whisper-%s loaded (device=%s, compute=%s)", WHISPER_MODEL_SIZE, device, compute_type)

    def _load_diarizer(self):
        if self._diarizer is not None:
            return
        try:
            from pyannote.audio import Pipeline  # type: ignore

            self._diarizer = Pipeline.from_pretrained(
                "pyannote/speaker-diarization-3.1",
                use_auth_token=HF_TOKEN or None,
            )
            logger.info("pyannote.audio diarization pipeline loaded")
        except Exception as exc:
            logger.warning("pyannote.audio unavailable (%s) — diarization disabled", exc)
            self._diarizer = None

    def process(self, audio_bytes: bytes, sample_rate: int = 16000) -> PipelineResult:
        """
        Process raw PCM audio bytes (mono, 16-bit, little-endian or float32).

        Args:
            audio_bytes: Raw PCM bytes from BLE transfer (Watch → Phone).
            sample_rate: Audio sample rate in Hz (default 16 kHz as used by Apple Watch).

        Returns:
            PipelineResult with transcript, speaker segments, and caregiver-filtered transcript.
        """
        t_start = time.perf_counter()

        audio_array = _bytes_to_float32(audio_bytes, sample_rate)
        duration_seconds = len(audio_array) / sample_rate

        self._load_whisper()
        segments_iter, info = self._whisper.transcribe(
            audio_array,
            language="de",
            beam_size=5,
            vad_filter=True,
            vad_parameters={"min_silence_duration_ms": 500},
            word_timestamps=True,
            initial_prompt=(
                "Pflegedokumentation. Leistungskomplex, Grundpflege, Behandlungspflege, "
                "Blutdruck, Puls, Temperatur, Blutzucker, Medikamentengabe, SGB XI."
            ),
        )

        whisper_segments = []
        full_text_parts = []
        for seg in segments_iter:
            whisper_segments.append({"start": seg.start, "end": seg.end, "text": seg.text.strip()})
            full_text_parts.append(seg.text.strip())

        full_transcript = " ".join(full_text_parts)

        # Speaker diarization
        speaker_segments, caregiver_speaker = self._diarize(
            audio_array, sample_rate, whisper_segments
        )

        caregiver_transcript = _build_caregiver_transcript(speaker_segments, caregiver_speaker)
        processing_time = time.perf_counter() - t_start

        return PipelineResult(
            transcript=full_transcript,
            language_code=info.language,
            duration_seconds=duration_seconds,
            processing_time_seconds=round(processing_time, 2),
            speaker_segments=speaker_segments,
            caregiver_speaker=caregiver_speaker,
            caregiver_transcript=caregiver_transcript,
        )

    def _diarize(
        self,
        audio_array: np.ndarray,
        sample_rate: int,
        whisper_segments: list[dict],
    ) -> tuple[list[SpeakerSegment], Optional[str]]:
        """
        Run pyannote.audio diarization and align speaker labels with Whisper segments.
        Falls back to energy-based speaker detection when pyannote is unavailable.
        """
        self._load_diarizer()

        if self._diarizer is not None:
            return self._diarize_pyannote(audio_array, sample_rate, whisper_segments)
        else:
            return self._diarize_energy_fallback(audio_array, sample_rate, whisper_segments)

    def _diarize_pyannote(
        self,
        audio_array: np.ndarray,
        sample_rate: int,
        whisper_segments: list[dict],
    ) -> tuple[list[SpeakerSegment], Optional[str]]:
        import torch  # type: ignore

        waveform = torch.from_numpy(audio_array).unsqueeze(0)
        diarization = self._diarizer({"waveform": waveform, "sample_rate": sample_rate})

        # Build speaker → turn list
        speaker_turns: dict[str, list[tuple[float, float]]] = {}
        for turn, _, speaker in diarization.itertracks(yield_label=True):
            speaker_turns.setdefault(speaker, []).append((turn.start, turn.end))

        # Align Whisper segment text to diarization speaker using overlap
        result: list[SpeakerSegment] = []
        for seg in whisper_segments:
            best_speaker = _assign_speaker(seg["start"], seg["end"], speaker_turns)
            result.append(
                SpeakerSegment(
                    speaker=best_speaker or "SPEAKER_UNKNOWN",
                    start=seg["start"],
                    end=seg["end"],
                    text=seg["text"],
                )
            )

        caregiver_speaker = _identify_caregiver(speaker_turns)
        return result, caregiver_speaker

    def _diarize_energy_fallback(
        self,
        audio_array: np.ndarray,
        sample_rate: int,
        whisper_segments: list[dict],
    ) -> tuple[list[SpeakerSegment], Optional[str]]:
        """
        Simple energy-based speaker change detection for low-end Android devices
        where pyannote.audio is too slow.
        Uses RMS energy variance in frame windows to detect speaker boundaries.
        """
        frame_ms = 30
        frame_size = int(sample_rate * frame_ms / 1000)
        hop_size = frame_size // 2

        frames = []
        for i in range(0, len(audio_array) - frame_size, hop_size):
            chunk = audio_array[i : i + frame_size]
            rms = float(np.sqrt(np.mean(chunk**2)))
            t = i / sample_rate
            frames.append((t, rms))

        # Normalize and threshold for speaker turn detection
        if not frames:
            segments = [
                SpeakerSegment(speaker="SPEAKER_0", start=s["start"], end=s["end"], text=s["text"])
                for s in whisper_segments
            ]
            return segments, "SPEAKER_0"

        rms_values = np.array([f[1] for f in frames])
        median_rms = float(np.median(rms_values))
        threshold = median_rms * 1.8

        speaker_turns: dict[str, list[tuple[float, float]]] = {}
        current_speaker = "SPEAKER_0"
        turn_start = 0.0
        speaker_idx = 0
        high_energy_run = 0

        for t, rms in frames:
            if rms > threshold:
                high_energy_run += 1
                if high_energy_run > 5:
                    new_speaker = f"SPEAKER_{(speaker_idx + 1) % 2}"
                    if new_speaker != current_speaker:
                        speaker_turns.setdefault(current_speaker, []).append((turn_start, t))
                        speaker_idx += 1
                        current_speaker = new_speaker
                        turn_start = t
                        high_energy_run = 0
            else:
                high_energy_run = 0

        speaker_turns.setdefault(current_speaker, []).append(
            (turn_start, len(audio_array) / sample_rate)
        )

        result = []
        for seg in whisper_segments:
            best_speaker = _assign_speaker(seg["start"], seg["end"], speaker_turns) or "SPEAKER_0"
            result.append(
                SpeakerSegment(
                    speaker=best_speaker,
                    start=seg["start"],
                    end=seg["end"],
                    text=seg["text"],
                )
            )

        caregiver_speaker = _identify_caregiver(speaker_turns)
        return result, caregiver_speaker


def _bytes_to_float32(audio_bytes: bytes, sample_rate: int) -> np.ndarray:
    """Convert raw PCM bytes to float32 numpy array normalized to [-1, 1]."""
    arr = np.frombuffer(audio_bytes, dtype=np.int16)
    return arr.astype(np.float32) / 32768.0


def _assign_speaker(
    seg_start: float,
    seg_end: float,
    speaker_turns: dict[str, list[tuple[float, float]]],
) -> Optional[str]:
    """Return the speaker with the most overlap with [seg_start, seg_end]."""
    best_speaker: Optional[str] = None
    best_overlap = 0.0

    for speaker, turns in speaker_turns.items():
        for turn_start, turn_end in turns:
            overlap = max(0.0, min(seg_end, turn_end) - max(seg_start, turn_start))
            if overlap > best_overlap:
                best_overlap = overlap
                best_speaker = speaker

    return best_speaker


def _identify_caregiver(
    speaker_turns: dict[str, list[tuple[float, float]]],
) -> Optional[str]:
    """
    Heuristic: the caregiver (Pflegekraft) is the dominant speaker by total talk time.
    In care visit recordings the caregiver speaks more than the patient.
    """
    if not speaker_turns:
        return None

    speaker_durations: dict[str, float] = {}
    for speaker, turns in speaker_turns.items():
        speaker_durations[speaker] = sum(end - start for start, end in turns)

    return max(speaker_durations, key=lambda s: speaker_durations[s])


def _build_caregiver_transcript(
    segments: list[SpeakerSegment],
    caregiver_speaker: Optional[str],
) -> str:
    """Filter segments to caregiver-only text for focused NLP extraction."""
    if not caregiver_speaker:
        return " ".join(s.text for s in segments)

    return " ".join(s.text for s in segments if s.speaker == caregiver_speaker)
