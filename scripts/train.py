import logging
import os
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.metrics import classification_report, accuracy_score
import joblib

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def train_model() -> None:
    """
    Loads raw training descriptions, runs TF-IDF preprocessing and Logistic Regression
    pipeline training, validates classification metrics, and exports model artifacts.
    """
    logger.info("Loading training dataset...")
    
    current_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(current_dir)
    data_path = os.path.join(project_root, 'data', 'train_data.csv')
    model_dir = os.path.join(project_root, 'model')
    model_path = os.path.join(model_dir, 'model.joblib')
    
    if not os.path.exists(data_path):
        raise FileNotFoundError(f"Training data not found at: {data_path}")
        
    df = pd.read_csv(data_path)
    
    # Text clean: lowercase and trim padding
    df['text'] = df['text'].astype(str).str.strip().str.lower()
    
    X = df['text']
    y = df['category']
    
    logger.info(f"Dataset loaded. Total samples: {len(df)}")
    logger.info(f"Categories distribution:\n{y.value_counts()}")
    
    # Train-test split (stratify to preserve proportion of categories)
    X_train, X_val, y_train, y_val = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    
    logger.info(f"Training on {len(X_train)} samples, validating on {len(X_val)} samples.")
    
    # Build text classification pipeline: TF-IDF feature extractor + Logistic Regression classifier
    pipeline = Pipeline([
        ('tfidf', TfidfVectorizer(
            ngram_range=(1, 2),  # unigrams and bigrams
            stop_words='english',
            sublinear_tf=True
        )),
        ('clf', LogisticRegression(
            class_weight='balanced',
            C=1.0,
            max_iter=1000,
            random_state=42
        ))
    ])
    
    # Fit on training partition
    pipeline.fit(X_train, y_train)
    
    # Evaluate performance
    y_pred = pipeline.predict(X_val)
    accuracy = accuracy_score(y_val, y_pred)
    
    logger.info("--- Validation Results ---")
    logger.info(f"Validation Accuracy: {accuracy:.4f}")
    logger.info(f"Classification Report:\n{classification_report(y_val, y_pred)}")
    
    # Fit pipeline on 100% of available dataset
    logger.info("Training final pipeline on complete dataset...")
    final_pipeline = Pipeline([
        ('tfidf', TfidfVectorizer(
            ngram_range=(1, 2),
            stop_words='english',
            sublinear_tf=True
        )),
        ('clf', LogisticRegression(
            class_weight='balanced',
            C=1.0,
            max_iter=1000,
            random_state=42
        ))
    ])
    final_pipeline.fit(X, y)
    
    # Serialize model artifact
    os.makedirs(model_dir, exist_ok=True)
    joblib.dump(final_pipeline, model_path)
    logger.info(f"Model saved successfully to: {model_path}")

if __name__ == '__main__':
    train_model()
