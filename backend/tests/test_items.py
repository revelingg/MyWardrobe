ITEM = {"name": "Black Tabi Boots", "category": "Shoes", "color": "BLACK", "season": "Autumn"}


def test_create_item_normalizes_fields(client, auth_headers):
    res = client.post("/items", json=ITEM, headers=auth_headers)
    assert res.status_code == 201
    body = res.json()
    assert body["category"] == "shoes"
    assert body["color"] == "black"
    assert body["season"] == "fall"


def test_invalid_season_rejected(client, auth_headers):
    res = client.post("/items", json={**ITEM, "season": "monsoon"}, headers=auth_headers)
    assert res.status_code == 422


def test_items_require_auth(client):
    assert client.get("/items").status_code == 401
    assert client.post("/items", json=ITEM).status_code == 401


def test_list_only_returns_own_items(client, auth_headers, other_headers):
    client.post("/items", json=ITEM, headers=auth_headers)
    assert len(client.get("/items", headers=auth_headers).json()) == 1
    assert client.get("/items", headers=other_headers).json() == []


def test_cannot_read_other_users_item(client, auth_headers, other_headers):
    item_id = client.post("/items", json=ITEM, headers=auth_headers).json()["id"]
    res = client.get(f"/items/{item_id}", headers=other_headers)
    assert res.status_code == 404


def test_cannot_update_other_users_item(client, auth_headers, other_headers):
    item_id = client.post("/items", json=ITEM, headers=auth_headers).json()["id"]
    res = client.patch(f"/items/{item_id}", json={"name": "Hacked"}, headers=other_headers)
    assert res.status_code == 404
    # and the owner's data is unchanged
    original = client.get(f"/items/{item_id}", headers=auth_headers).json()
    assert original["name"] == "Black Tabi Boots"


def test_cannot_delete_other_users_item(client, auth_headers, other_headers):
    item_id = client.post("/items", json=ITEM, headers=auth_headers).json()["id"]
    assert client.delete(f"/items/{item_id}", headers=other_headers).status_code == 404
    assert client.get(f"/items/{item_id}", headers=auth_headers).status_code == 200


def test_filter_by_category(client, auth_headers):
    client.post("/items", json=ITEM, headers=auth_headers)
    client.post("/items", json={**ITEM, "name": "Tee", "category": "tops"}, headers=auth_headers)
    res = client.get("/items", params={"category": "Shoes"}, headers=auth_headers)
    assert len(res.json()) == 1
    assert res.json()[0]["name"] == "Black Tabi Boots"
    
def test_patch_null_name_rejected(client, auth_headers):
    item_id = client.post("/items", json=ITEM, headers=auth_headers).json()["id"]
    res = client.patch(f"/items/{item_id}", json={"name": None}, headers=auth_headers)
    assert res.status_code == 422