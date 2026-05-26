import io
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.ml_pipeline import classifier

client = TestClient(app)

def test_home_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    assert "NextBill" in response.text
    assert "Invoice Expense Classifier" in response.text

def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["model_loaded"] is True

def test_single_prediction_endpoint_valid():
    payload = {"text": "AWS EC2 and S3 hosting charges for the dev server"}
    response = client.post("/predict", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "category" in data
    assert "confidence" in data
    assert data["category"] == "Cloud/Software"
    assert isinstance(data["confidence"], float)
    assert 0.0 <= data["confidence"] <= 1.0

def test_single_prediction_endpoint_invalid():
    # Empty string input
    payload = {"text": "   "}
    response = client.post("/predict", json=payload)
    assert response.status_code == 400
    
    # Missing text field
    payload = {}
    response = client.post("/predict", json=payload)
    assert response.status_code == 422

def test_csv_batch_prediction_endpoint():
    # Construct a simple CSV in memory
    csv_content = (
        "text\n"
        "Blue Dart courier charges for office delivery\n"
        "Hotel stay lodging expenses for consulting project\n"
        "Monthly electricity bill for headquarters\n"
    )
    
    file = {"file": ("test_invoices.csv", io.BytesIO(csv_content.encode("utf-8")), "text/csv")}
    response = client.post("/predict/csv", files=file)
    assert response.status_code == 200
    assert response.headers["content-type"] == "text/csv; charset=utf-8"
    
    # Read response CSV content
    response_csv = response.content.decode("utf-8")
    lines = response_csv.split("\n")
    
    # Header should contain the new predicted_category and confidence_score columns
    assert "predicted_category" in lines[0]
    assert "confidence_score" in lines[0]
    
    # There should be 4 lines (header + 3 data rows + trailing newline)
    non_empty_lines = [l for l in lines if l.strip()]
    assert len(non_empty_lines) == 4

def test_classifier_pipeline():
    # Directly test the classifier instance loading and execution
    assert classifier.pipeline is not None
    res = classifier.predict("Weekly freight charge for raw materials shipment")
    assert res["category"] == "Logistics"
    assert res["confidence"] > 0.0
