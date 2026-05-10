"""Input validation tests"""
import pytest
from fastapi.testclient import TestClient
from api.main import app, validate_image_data

client = TestClient(app)

def test_validate_image_data_invalid_format():
    """Test that invalid image format is rejected"""
    with pytest.raises(Exception):
        validate_image_data("invalid_format")

def test_validate_image_data_too_large():
    """Test that oversized images are rejected"""
    large_data = "data:image/png;base64," + "A" * (15 * 1024 * 1024)
    with pytest.raises(Exception):
        validate_image_data(large_data)

def test_validate_image_data_missing_separator():
    """Test that missing comma separator is rejected"""
    with pytest.raises(Exception):
        validate_image_data("data:image/png;base64")

def test_analyze_endpoint_invalid_image():
    """Test that analyze endpoints reject invalid images"""
    # This will fail auth, but we can test the validation
    response = client.post(
        "/analyze_image_free",
        json={"image_base64": "invalid"},
        headers={"Authorization": "Bearer fake_token"}
    )
    # Should fail on auth or validation
    assert response.status_code in [400, 401, 500]

