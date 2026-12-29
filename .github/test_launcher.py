"""Regression checks for the Pages download links; no network or real tickets."""
import contextlib
from html.parser import HTMLParser
import io
import json
import os
from pathlib import Path
import shutil
import tempfile
import time
import unittest
from unittest.mock import patch

import launcher


class Links(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.links = []
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        if tag == "a" and "data-launcher-download" in dict(attrs):
            self.links.append(dict(attrs))


def attachment(name, hours):
    return (f"{launcher.ORIGIN}/bucket1/abc/de/f1?response-content-disposition=attachment%3Bfilename%3D{name}"
            f"&Expires={int(time.time()) + hours * 3600}&AWSAccessKeyId=test&Signature=test")


class Downloads(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.site = Path(tmp.name)
        for file in launcher.PAGES:
            shutil.copyfile(file, self.site / file)
        self.asset = dict(name="IcebearSetup-1.10.0-x64.exe", size=123, sha256="a" * 64)
        self.info = {**self.asset, "url": attachment(self.asset["name"], 24)}
        self.published = self.site / launcher.MANIFEST

    def build(self, old, event="schedule", error=None):
        with patch.dict(os.environ, {"GITHUB_EVENT_NAME": event, "GITHUB_REF": "refs/heads/main",
                                     "GITHUB_OUTPUT": ""}), \
                patch.object(launcher, "read_json", return_value=old), \
                patch.object(launcher, "latest", return_value=self.asset), \
                patch.object(launcher, "verified_link", return_value=self.info, side_effect=error) as verify, \
                patch("time.sleep"), contextlib.redirect_stdout(io.StringIO()):
            launcher.main(self.site)
            return verify.call_count

    def test_unchanged(self):
        self.assertEqual(self.build(self.info), 0)
        self.assertFalse(self.published.exists())

    def test_new_version(self):
        self.assertEqual(self.build({**self.info, "name": "IcebearSetup-1.9.0-x64.exe"}), 1)
        self.assertEqual(json.loads(self.published.read_text()), self.info)
        for file, count in launcher.PAGES.items():
            links = Links(self.site / file).links
            self.assertEqual(len(links), count)
            for link in links:
                self.assertEqual(link["href"], self.info["url"])
                self.assertNotIn("target", link)
                self.assertTrue(launcher.SHARE.fullmatch(link["data-launcher-download"]))

    def test_renewal(self):
        old = {**self.info, "url": attachment(self.asset["name"], 6)}
        self.assertEqual(self.build(old), 1)

    def test_unexpected_origin(self):
        with self.assertRaises(ValueError):
            launcher.expiry(self.info["url"].replace(".edu.cn", ".edu.cn.example"), self.asset["name"])

    def test_no_unverified_attachment(self):
        with self.assertRaises(SystemExit):
            self.build(None, error=ValueError("Digest mismatch"))
        self.assertEqual(self.build(None, "push", ValueError("Digest mismatch")), 3)
        self.assertFalse(self.published.exists())
        self.assertTrue(launcher.SHARE.fullmatch(Links(self.site / "index.html").links[0]["href"]))


if __name__ == "__main__":
    unittest.main()
