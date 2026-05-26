# NextBill - Invoice Expense Classification API

NextBill is an intelligent, lightweight Machine Learning API that automatically classifies raw invoice description texts into correct business expense categories. 

This repository implements a production-grade FastAPI service coupled with a TF-IDF + Logistic Regression classification model and a premium, responsive Web UI dashboard.

---

## Features

- **Accurate Classification**: Powered by a TF-IDF + Logistic Regression pipeline trained with balanced class weights.
- **Supported Categories**:
  - `Logistics` (Shipping, courier, postage, freight)
  - `Office Supplies` (Stationery, furniture, printing)
  - `Cloud/Software` (AWS, SaaS, IDEs, domain renewals)
  - `Utilities` (Electricity, water, gas, internet)
  - `Travel` (Flights, hotel lodging, cab fares, train tickets)
  - `Inventory` (Raw materials, wholesale supplies)
- **High Performance**: Model inference latency is `< 2ms`.
- **Interactive Playground**: A modern, dark-themed, glassmorphic UI dashboard to test single and batch predictions.
- **Batch CSV Processing**: Upload a CSV file of invoices, auto-detect the text columns, classify them, view class distributions in real-time, and download the tagged CSV.
- **Unit Tests**: Full endpoint test suite using `pytest` and `fastapi.testclient`.

---

## Directory Structure

```
NextBill/
├── app/
│   ├── __init__.py
│   ├── main.py                   # FastAPI server, endpoints, static serving
│   ├── ml_pipeline.py            # Inference wrapper for model classification
│   ├── static/
│   │   ├── css/
│   │   │   └── style.css         # Modern dark glassmorphic styling
│   │   └── js/
│   │       └── app.js            # Frontend logic & Chart.js rendering
│   └── templates/
│       └── index.html            # Web dashboard structure
├── data/
│   └── train_data.csv            # Hand-curated training dataset
├── model/
│   └── model.joblib              # Serialized trained model (gitignored)
├── scripts/
│   └── train.py                  # ML model training and validation script
├── tests/
│   ├── __init__.py
│   └── test_api.py               # Unit tests for endpoints and ML pipeline
├── .gitignore                    # Git exclusions
├── requirements.txt              # Project package requirements
└── README.md                     # Documentation
```

---

## Local Setup & Quickstart

Follow these instructions to set up the project locally:

### 1. Pre-requisites
Ensure you have Python 3.9+ installed on your machine.

### 2. Set Up Virtual Environment & Dependencies
Initialize a virtual environment and install the required libraries:

```bash
# Create a virtual environment
python3 -m venv .venv

# Activate the virtual environment
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Train the Model
Train the classification model using the curated dataset. This saves the trained pipeline artifact to `model/model.joblib`:

```bash
python scripts/train.py
```
*(The training output will display the cross-validation classification report and save the pipeline).*

### 4. Run the API Server
Start the FastAPI server locally:

```bash
python -m uvicorn app.main:app --reload
```
The server will boot up and be accessible at **`http://127.0.0.1:8000`**.

---

## API Endpoints Reference

### 1. Single Predict Category
- **Endpoint**: `POST /predict`
- **Headers**: `Content-Type: application/json`
- **Request Body**:
  ```json
  {
    "text": "AWS monthly cloud hosting bill for server instances"
  }
  ```
- **Response**:
  ```json
  {
    "category": "Cloud/Software",
    "confidence": 0.9856
  }
  ```

#### Example cURL:
```bash
curl -X POST http://127.0.0.1:8000/predict \
  -H "Content-Type: application/json" \
  -d '{"text": "Blue Dart courier charges for warehouse delivery"}'
```

### 2. Batch Predict CSV
- **Endpoint**: `POST /predict/csv`
- **Headers**: `Content-Type: multipart/form-data`
- **Payload**: Upload a CSV file under the key `file` containing an invoice text column (e.g., `text` or `description`).
- **Response**: Triggers download of the classified CSV with `predicted_category` and `confidence_score` columns added.

### 3. Health Status Check
- **Endpoint**: `GET /health`
- **Response**:
  ```json
  {
    "status": "healthy",
    "model_loaded": true
  }
  ```

---

## Interactive Dashboard UI

Open `http://127.0.0.1:8000` in your web browser. The application loads a premium glassmorphic dashboard showcasing:
- **Interactive Playground**: Quick preset buttons to immediately test invoice descriptions.
- **Single Classifier Panel**: Instant category classification with a radial color-coded confidence score gauge.
- **Batch CSV Panel**: Drag-and-drop zone to upload files, run classifications, view total stats, and display a distribution bar chart using Chart.js.

---

## Running Unit Tests

Run the test suite using `pytest` to verify backend routes and ML classifier execution:

```bash
pytest tests/
```
