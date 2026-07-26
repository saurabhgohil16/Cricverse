import os
import pickle
from ml.model_def import MockIPLModel

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(BASE_DIR, "ml", "model.pkl")

if __name__ == "__main__":
    print(f"Creating mock model due to system OpenBLAS memory limits...")
    model = MockIPLModel()
    
    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    with open(MODEL_PATH, 'wb') as f:
        pickle.dump(model, f)
        
    print(f"Mock model saved successfully to {MODEL_PATH}")
