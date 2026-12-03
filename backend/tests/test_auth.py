def test_register_success(client):
    res = client.post(
        "/auth/register",
        json={"email": "New@Example.com", "password": "correct-horse-battery"},
    )
    assert res.status_code == 201
    body = res.json()
    assert body["email"] == "new@example.com"
    assert "password" not in body
    assert "password_hash" not in body


def test_register_duplicate_email(client):
    payload = {"email": "dup@example.com", "password": "correct-horse-battery"}
    client.post("/auth/register", json=payload)
    res = client.post("/auth/register", json=payload)
    assert res.status_code == 409


def test_register_short_password(client):
    res = client.post(
        "/auth/register", json={"email": "x@example.com", "password": "short"}
    )
    assert res.status_code == 422


def test_login_wrong_password(client):
    client.post(
        "/auth/register",
        json={"email": "x@example.com", "password": "correct-horse-battery"},
    )
    res = client.post(
        "/auth/login", data={"username": "x@example.com", "password": "wrong-password-123"}
    )
    assert res.status_code == 401


def test_me_requires_token(client):
    assert client.get("/auth/me").status_code == 401


def test_me_with_token(client, auth_headers):
    res = client.get("/auth/me", headers=auth_headers)
    assert res.status_code == 200
    assert res.json()["email"] == "a@example.com"