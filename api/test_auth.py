"""Basic authentication tests"""
import pytest
from fastapi.testclient import TestClient
from api.main import app
from api.auth import verify_token

client = TestClient(app)

def test_health_endpoint():
    """Test health check endpoint"""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert "status" in data
    assert "supabase" in data

def test_root_endpoint():
    """Test root endpoint"""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"

def test_protected_endpoint_without_auth():
    """Test that protected endpoints require authentication"""
    response = client.post("/analyze_image_pro", json={"image_base64": "data:image/png;base64,test"})
    assert response.status_code == 401

def test_protected_endpoint_invalid_token():
    """Test that invalid tokens are rejected"""
    response = client.post(
        "/analyze_image_free",
        json={"image_base64": "data:image/png;base64,test"},
        headers={"Authorization": "Bearer invalid_token"}
    )
    assert response.status_code in [401, 500]  # 401 if auth fails, 500 if Supabase not configured

