import logging
import os
from typing import Dict, Any, Optional
import joblib

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class InvoiceClassifier:
    """
    Inference pipeline for classifying invoice descriptions into expense categories
    using a pre-trained TF-IDF + Logistic Regression model.
    """
    
    def __init__(self, model_path: Optional[str] = None) -> None:
        """
        Initializes the classifier and loads the model pipeline.
        
        Args:
            model_path: Path to the joblib model file. If None, it defaults to model/model.joblib.
        """
        current_dir = os.path.dirname(os.path.abspath(__file__))
        project_root = os.path.dirname(current_dir)
        
        self.model_path = model_path or os.path.join(project_root, 'model', 'model.joblib')
        self.pipeline: Any = None
        
        try:
            self.load_model()
        except FileNotFoundError:
            logger.warning(
                f"Model file not found at {self.model_path}. "
                "The server will run, but predictions will fail until scripts/train.py is executed."
            )

    def load_model(self) -> None:
        """
        Loads the joblib pipeline from the specified model path.
        
        Raises:
            FileNotFoundError: If the model file does not exist at self.model_path.
        """
        if not os.path.exists(self.model_path):
            raise FileNotFoundError(f"Model file not found at: {self.model_path}")
        
        logger.info(f"Loading classification model from {self.model_path}...")
        self.pipeline = joblib.load(self.model_path)
        logger.info("Model loaded successfully.")

    def predict(self, text: str) -> Dict[str, Any]:
        """
        Preprocesses the input text and predicts its expense category along with confidence score.
        
        Args:
            text: Raw invoice description string.
            
        Returns:
            A dictionary containing the predicted category and confidence score.
            Example: {"category": "Logistics", "confidence": 0.925}
        """
        if self.pipeline is None:
            self.load_model()
            
        # Basic text cleaning: lowercase and strip padding
        cleaned_text = str(text).strip().lower()
        if not cleaned_text:
            return {"category": "Unknown", "confidence": 0.0}
            
        # Generate classification prediction
        predicted_category = self.pipeline.predict([cleaned_text])[0]
        
        # Calculate class probabilities for confidence scoring
        probabilities = self.pipeline.predict_proba([cleaned_text])[0]
        classes_list = list(self.pipeline.classes_)
        class_idx = classes_list.index(predicted_category)
        confidence = float(probabilities[class_idx])
        
        return {
            "category": str(predicted_category),
            "confidence": round(confidence, 4)
        }

# Global classifier instance for application-wide imports
classifier = InvoiceClassifier()
