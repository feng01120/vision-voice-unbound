# -*- coding: utf-8 -*-
"""服务端纯逻辑单测（不加载模型）。运行：python -m unittest discover -s server -p 'test_*.py'"""
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from asr_server import MockEngine, SpeakerTracker, origin_allowed  # noqa: E402


class TestOrigin(unittest.TestCase):
    def test_local_and_extension_allowed(self):
        self.assertTrue(origin_allowed("", []))
        self.assertTrue(origin_allowed("http://127.0.0.1:8099", []))
        self.assertTrue(origin_allowed("http://localhost:3000", []))
        self.assertTrue(origin_allowed("chrome-extension://abcdef", []))

    def test_remote_site_denied(self):
        self.assertFalse(origin_allowed("https://evil.example", []))
        self.assertFalse(origin_allowed("http://192.168.1.10:8080", []))
        self.assertFalse(origin_allowed("null", []))

    def test_extra_pattern(self):
        self.assertTrue(origin_allowed("https://demo.example", ["https://demo.example"]))
        self.assertTrue(origin_allowed("https://a.example", ["https://*.example"]))


class TestSpeaker(unittest.TestCase):
    def test_same_speaker_stays_one(self):
        t = SpeakerTracker()
        self.assertEqual(t.assign([1.0, 0.0, 0.0]), "1")
        self.assertEqual(t.assign([0.9, 0.1, 0.0]), "1")

    def test_cap_six_speakers(self):
        t = SpeakerTracker(threshold=0.5, max_speakers=6)
        ids = []
        for i in range(8):
            vec = [0.0] * 8
            vec[i] = 1.0
            ids.append(t.assign(vec))
        self.assertEqual(len(t.centroids), 6)
        self.assertTrue(all(i in {"1", "2", "3", "4", "5", "6"} for i in ids))
        self.assertLessEqual(int(ids[-1]), 6)


class TestMockEngine(unittest.TestCase):
    def test_progress_and_final(self):
        e = MockEngine(16000)
        events = []
        # 每帧 0.5s，足够推进一整句
        for _ in range(20):
            events += e.feed(b"\x00" * 16000)
        finals = [x for x in events if x["type"] == "final"]
        self.assertGreaterEqual(len(finals), 1)
        self.assertTrue(finals[0]["text"])
        self.assertIn(finals[0]["speaker"], {"1", "2"})
        self.assertTrue(all(x["text"] for x in events if x["type"] == "partial"))


if __name__ == "__main__":
    unittest.main()
