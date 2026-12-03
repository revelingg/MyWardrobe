import io

from PIL import Image

from tests.test_items import ITEM


def make_png():
    buf = io.BytesIO()
    Image.new("RGB", (50, 50), "red").save(buf, format="PNG")
    return buf.getvalue()


def create_item(client, headers):
    return client.post("/items", json=ITEM, headers=headers).json()["id"]


def test_upload_and_fetch_image(client, auth_headers, tmp_path, monkeypatch):
    monkeypatch.setattr("app.images.UPLOAD_DIR", tmp_path)
    item_id = create_item(client, auth_headers)
    res = client.put(
        f"/items/{item_id}/image",
        files={"file": ("shirt.png", make_png(), "image/png")},
        headers=auth_headers,
    )
    assert res.status_code == 200
    got = client.get(f"/items/{item_id}/image", headers=auth_headers)
    assert got.status_code == 200
    assert got.headers["content-type"] == "image/jpeg"


def test_fake_image_rejected(client, auth_headers, tmp_path, monkeypatch):
    monkeypatch.setattr("app.images.UPLOAD_DIR", tmp_path)
    item_id = create_item(client, auth_headers)
    res = client.put(
        f"/items/{item_id}/image",
        files={"file": ("evil.png", b"<script>alert(1)</script>", "image/png")},
        headers=auth_headers,
    )
    assert res.status_code == 400
    assert list(tmp_path.iterdir()) == []


def test_oversized_image_rejected(client, auth_headers, tmp_path, monkeypatch):
    monkeypatch.setattr("app.images.UPLOAD_DIR", tmp_path)
    item_id = create_item(client, auth_headers)
    big = b"0" * (5 * 1024 * 1024 + 10)
    res = client.put(
        f"/items/{item_id}/image",
        files={"file": ("big.png", big, "image/png")},
        headers=auth_headers,
    )
    assert res.status_code == 413


def test_cannot_touch_other_users_image(client, auth_headers, other_headers, tmp_path, monkeypatch):
    monkeypatch.setattr("app.images.UPLOAD_DIR", tmp_path)
    item_id = create_item(client, auth_headers)
    client.put(
        f"/items/{item_id}/image",
        files={"file": ("shirt.png", make_png(), "image/png")},
        headers=auth_headers,
    )
    assert client.get(f"/items/{item_id}/image", headers=other_headers).status_code == 404
    res = client.put(
        f"/items/{item_id}/image",
        files={"file": ("x.png", make_png(), "image/png")},
        headers=other_headers,
    )
    assert res.status_code == 404