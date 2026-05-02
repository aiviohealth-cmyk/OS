"""Unit tests for AudioPipeline — run without GPU/model downloads via mocks."""

import struct
import numpy as np
import pytest
from unittest.mock import MagicMock, patch


def _make_pcm_bytes(duration_s: float = 5.0, sample_rate: int = 16000) -> bytes:
    """Generate silent PCM int16 bytes for testing."""
    n = int(duration_s * sample_rate)
    return struct.pack(f"<{n}h", *([0] * n))


class TestBytesToFloat32:
    def test_silent_converts_to_zeros(self):
        from audio_pipeline import _bytes_to_float32

        pcm = _make_pcm_bytes(1.0)
        arr = _bytes_to_float32(pcm, 16000)
        assert arr.dtype == np.float32
        assert len(arr) == 16000
        assert np.allclose(arr, 0.0)

    def test_max_amplitude_normalizes_to_one(self):
        from audio_pipeline import _bytes_to_float32

        # int16 max = 32767 → float32 ≈ 1.0
        pcm = struct.pack("<h", 32767)
        arr = _bytes_to_float32(pcm, 16000)
        assert abs(arr[0] - 1.0) < 1e-4


class TestAssignSpeaker:
    def test_assigns_correct_speaker(self):
        from audio_pipeline import _assign_speaker

        turns = {
            "SPEAKER_0": [(0.0, 5.0)],
            "SPEAKER_1": [(5.0, 10.0)],
        }
        assert _assign_speaker(1.0, 3.0, turns) == "SPEAKER_0"
        assert _assign_speaker(6.0, 8.0, turns) == "SPEAKER_1"

    def test_returns_none_when_no_overlap(self):
        from audio_pipeline import _assign_speaker

        turns = {"SPEAKER_0": [(10.0, 20.0)]}
        result = _assign_speaker(0.0, 1.0, turns)
        assert result is None


class TestIdentifyCaregiver:
    def test_dominant_speaker_is_caregiver(self):
        from audio_pipeline import _identify_caregiver

        turns = {
            "SPEAKER_0": [(0.0, 30.0)],
            "SPEAKER_1": [(30.0, 35.0)],
        }
        assert _identify_caregiver(turns) == "SPEAKER_0"

    def test_returns_none_for_empty(self):
        from audio_pipeline import _identify_caregiver

        assert _identify_caregiver({}) is None


class TestBuildCaregiverTranscript:
    def test_filters_to_caregiver_only(self):
        from audio_pipeline import _build_caregiver_transcript, SpeakerSegment

        segs = [
            SpeakerSegment("SPEAKER_0", 0.0, 2.0, "Guten Morgen"),
            SpeakerSegment("SPEAKER_1", 2.0, 4.0, "Guten Morgen auch"),
            SpeakerSegment("SPEAKER_0", 4.0, 8.0, "LK 1 abgeschlossen"),
        ]
        result = _build_caregiver_transcript(segs, "SPEAKER_0")
        assert result == "Guten Morgen LK 1 abgeschlossen"
        assert "Guten Morgen auch" not in result

    def test_returns_all_when_no_caregiver(self):
        from audio_pipeline import _build_caregiver_transcript, SpeakerSegment

        segs = [
            SpeakerSegment("SPEAKER_0", 0.0, 2.0, "Text A"),
            SpeakerSegment("SPEAKER_1", 2.0, 4.0, "Text B"),
        ]
        result = _build_caregiver_transcript(segs, None)
        assert "Text A" in result
        assert "Text B" in result


class TestAudioPipelineEnergyFallback:
    """Test energy-based fallback diarization without model downloads."""

    def test_fallback_produces_segments(self):
        from audio_pipeline import AudioPipeline

        pipeline = AudioPipeline()
        # Simulate silence + loud burst (speaker change)
        sample_rate = 16000
        silence = np.zeros(sample_rate * 2, dtype=np.float32)
        loud = (np.random.rand(sample_rate * 2).astype(np.float32) - 0.5) * 2.0
        audio = np.concatenate([silence, loud, silence, loud])

        whisper_segs = [
            {"start": 0.0, "end": 2.0, "text": "Stille"},
            {"start": 2.0, "end": 4.0, "text": "Laut"},
            {"start": 4.0, "end": 6.0, "text": "Stille2"},
            {"start": 6.0, "end": 8.0, "text": "Laut2"},
        ]

        segments, caregiver = pipeline._diarize_energy_fallback(audio, sample_rate, whisper_segs)
        assert len(segments) == 4
        for seg in segments:
            assert seg.speaker.startswith("SPEAKER_")
        # caregiver should be identified
        assert caregiver is not None

    def test_empty_audio_returns_speaker_0(self):
        from audio_pipeline import AudioPipeline

        pipeline = AudioPipeline()
        audio = np.zeros(0, dtype=np.float32)
        whisper_segs = [{"start": 0.0, "end": 1.0, "text": "Hallo"}]
        segments, caregiver = pipeline._diarize_energy_fallback(audio, 16000, whisper_segs)
        assert segments[0].speaker == "SPEAKER_0"


class TestAudioPipelineProcess:
    """End-to-end process() test with mocked Whisper and no pyannote."""

    def test_process_returns_pipeline_result(self):
        from audio_pipeline import AudioPipeline, SpeakerSegment

        mock_segment = MagicMock()
        mock_segment.start = 0.0
        mock_segment.end = 3.0
        mock_segment.text = " Blutdruck 120 zu 80 LK 1"

        mock_info = MagicMock()
        mock_info.language = "de"

        mock_whisper = MagicMock()
        mock_whisper.transcribe.return_value = ([mock_segment], mock_info)

        pipeline = AudioPipeline()
        pipeline._whisper = mock_whisper

        pcm = _make_pcm_bytes(3.0)
        result = pipeline.process(pcm, sample_rate=16000)

        assert result.transcript == "Blutdruck 120 zu 80 LK 1"
        assert result.language_code == "de"
        assert result.duration_seconds == pytest.approx(3.0, abs=0.1)
        assert len(result.speaker_segments) == 1
        assert result.caregiver_speaker is not None
        assert "Blutdruck" in result.caregiver_transcript

    def test_to_dict_serializable(self):
        from audio_pipeline import AudioPipeline, SpeakerSegment, PipelineResult

        result = PipelineResult(
            transcript="Test",
            language_code="de",
            duration_seconds=5.0,
            processing_time_seconds=1.2,
            speaker_segments=[SpeakerSegment("SPEAKER_0", 0.0, 5.0, "Test")],
            caregiver_speaker="SPEAKER_0",
            caregiver_transcript="Test",
        )
        d = result.to_dict()
        assert d["transcript"] == "Test"
        assert d["speaker_segments"][0]["speaker"] == "SPEAKER_0"
        assert d["whisper_model"] == "small"
