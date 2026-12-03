from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)


def test_home():
    response = client.get("/")
    assert response.status_code == 200


def test_invalid_route():
    response = client.get("/this-route-does-not-exist")
    assert response.status_code == 404