import io
from fastapi import FastAPI, HTTPException, UploadFile, File, Request
from fastapi.responses import HTMLResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel
import pandas as pd
import uvicorn
import os

from app.ml_pipeline import classifier

app = FastAPI(
    title="NextBill Invoice Expense Classification API",
    description="Classify invoice description text into standard expense categories.",
    version="1.0.0"
)

# Setup directories
current_dir = os.path.dirname(os.path.abspath(__file__))
static_dir = os.path.join(current_dir, "static")
templates_dir = os.path.join(current_dir, "templates")

# Mount static files and templates
os.makedirs(static_dir, exist_ok=True)
os.makedirs(templates_dir, exist_ok=True)
app.mount("/static", StaticFiles(directory=static_dir), name="static")
templates = Jinja2Templates(directory=templates_dir)

class PredictionRequest(BaseModel):
    text: str

class PredictionResponse(BaseModel):
    category: str
    confidence: float

@app.get("/", response_class=HTMLResponse)
async def serve_home(request: Request):
    return templates.TemplateResponse(request=request, name="index.html")

@app.get("/health")
async def health_check():
    try:
        # Check if classifier can run (validates model is loaded)
        _ = classifier.predict("test")
        return {"status": "healthy", "model_loaded": True}
    except Exception as e:
        return {"status": "unhealthy", "error": str(e), "model_loaded": False}

@app.post("/predict", response_model=PredictionResponse)
async def predict_category(payload: PredictionRequest):
    if not payload.text or not payload.text.strip():
        raise HTTPException(status_code=400, detail="Text payload cannot be empty.")
    try:
        result = classifier.predict(payload.text)
        return PredictionResponse(
            category=result["category"],
            confidence=result["confidence"]
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

@app.post("/predict/csv")
async def predict_csv(file: UploadFile = File(...)):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are accepted.")
    
    try:
        contents = await file.read()
        df = pd.read_csv(io.BytesIO(contents))
        
        # Look for text column (case insensitive)
        text_column = None
        possible_cols = ['text', 'description', 'invoice text', 'invoice_text', 'item']
        for col in df.columns:
            if col.lower() in possible_cols:
                text_column = col
                break
                
        if text_column is None:
            # Fallback: use first string column
            string_cols = df.select_dtypes(include=['object']).columns
            if len(string_cols) > 0:
                text_column = string_cols[0]
            else:
                raise HTTPException(
                    status_code=400,
                    detail="Could not find a text column for classification. Ensure your CSV has a column named 'text' or 'description'."
                )
        
        categories = []
        confidences = []
        
        for text in df[text_column]:
            res = classifier.predict(str(text))
            categories.append(res["category"])
            confidences.append(res["confidence"])
            
        df['predicted_category'] = categories
        df['confidence_score'] = confidences
        
        # Save output to buffer
        stream = io.StringIO()
        df.to_csv(stream, index=False)
        response_content = stream.getvalue()
        
        return StreamingResponse(
            io.BytesIO(response_content.encode('utf-8')),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=classified_{file.filename}"}
        )
    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing CSV: {str(e)}")

if __name__ == '__main__':
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
