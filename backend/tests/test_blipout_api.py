import json
import os
import re

import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')


# Health / root
def test_root():
    r = requests.get(f"{BASE_URL}/api/", timeout=20)
    assert r.status_code == 200
    d = r.json()
    assert d["message"] == "Blipout API"
    assert d["ai_mode"] in ("live", "demo")


# Catalog
class TestCatalog:
    def test_catalog_counts_and_mode(self):
        r = requests.get(f"{BASE_URL}/api/catalog", timeout=20)
        assert r.status_code == 200
        d = r.json()
        assert len(d["categories"]) == 6
        assert len(d["products"]) == 17
        assert d["ai_mode"] == "live"

    def test_products_shape(self):
        d = requests.get(f"{BASE_URL}/api/catalog", timeout=20).json()
        cat_ids = {c["id"] for c in d["categories"]}
        ids = [p["id"] for p in d["products"]]
        assert len(set(ids)) == 17
        for p in d["products"]:
            assert p["category"] in cat_ids
            assert isinstance(p["price"], int) and p["price"] <= p["mrp"]
            assert p["image"].startswith("https://")
            assert "_id" not in p


# Chat SSE (single live LLM call to save credits)
class TestChat:
    def test_chat_stream_live(self):
        r = requests.post(f"{BASE_URL}/api/chat", json={"messages": [{"role": "user", "content": "Snacks under 300"}]},
                          stream=True, timeout=90)
        assert r.status_code == 200
        assert "text/event-stream" in r.headers.get("content-type", "")
        lines = [l for l in r.iter_lines(decode_unicode=True) if l]
        assert all(l.startswith("data: ") for l in lines)
        assert lines[-1] == "data: [DONE]"
        text = "".join(json.loads(l[6:])["t"] for l in lines[:-1])
        print("REPLY:", text)
        assert len(text) > 10
        assert "hiccuped" not in text, "LLM failed and fell back to demo"
        assert re.search(r"\[\[p\d+\]\]", text)

    def test_chat_empty_messages_422(self):
        r = requests.post(f"{BASE_URL}/api/chat", json={"messages": []}, timeout=20)
        assert r.status_code == 422

    def test_chat_bad_role_422(self):
        r = requests.post(f"{BASE_URL}/api/chat", json={"messages": [{"role": "system", "content": "hi"}]}, timeout=20)
        assert r.status_code == 422

    def test_chat_too_long_422(self):
        r = requests.post(f"{BASE_URL}/api/chat", json={"messages": [{"role": "user", "content": "a" * 2001}]}, timeout=20)
        assert r.status_code == 422
