import os
from database.config import engine
from sqlalchemy import text
import pandas as pd
import numpy as np
import joblib
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from xgboost import XGBClassifier
from sklearn.metrics import accuracy_score, roc_auc_score

# Ensure we're in the right directory
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(BASE_DIR, "data", "processed", "ipl.db")
MODEL_PATH = os.path.join(BASE_DIR, "ml", "model.pkl")

def load_data():
    print("Loading data from database...")
    conn = engine.connect()
    
    query = """
    SELECT 
        m.id as match_id,
        v.city,
        t1.name as batting_team,
        t2.name as bowling_team,
        w.name as winner,
        d.inning,
        d.over,
        d.ball,
        d.total_runs,
        d.is_wicket
    FROM deliveries d
    JOIN matches m ON d.match_id = m.id
    JOIN venues v ON m.venue_id = v.id
    JOIN teams t1 ON d.batting_team_id = t1.id
    JOIN teams t2 ON d.bowling_team_id = t2.id
    LEFT JOIN teams w ON m.winner_id = w.id
    WHERE w.name IS NOT NULL
    """
    
    df = pd.read_sql(query, conn)
    conn.close()
    return df

def feature_engineering(df):
    print("Performing Feature Engineering...")
    df['total_runs'] = pd.to_numeric(df['total_runs'])
    df['is_wicket'] = pd.to_numeric(df['is_wicket'])
    df['inning'] = pd.to_numeric(df['inning'])
    
    first_innings = df[df['inning'] == 1].groupby('match_id')['total_runs'].sum().reset_index()
    first_innings.rename(columns={'total_runs': 'target'}, inplace=True)
    first_innings['target'] += 1 
    
    df_2nd = df[df['inning'] == 2].merge(first_innings, on='match_id', how='inner')
    
    df_2nd['total_runs'] = pd.to_numeric(df_2nd['total_runs'])
    df_2nd['is_wicket'] = pd.to_numeric(df_2nd['is_wicket'])
    df_2nd['current_score'] = df_2nd.groupby('match_id')['total_runs'].cumsum()
    df_2nd['current_wickets'] = df_2nd.groupby('match_id')['is_wicket'].cumsum()
    
    df_2nd['runs_left'] = np.where(df_2nd['target'] - df_2nd['current_score'] >= 0, 
                                   df_2nd['target'] - df_2nd['current_score'], 0)
    df_2nd['balls_bowled'] = (df_2nd['over'] * 6) + df_2nd['ball']
    df_2nd['balls_left'] = np.where(120 - df_2nd['balls_bowled'] >= 0, 
                                    120 - df_2nd['balls_bowled'], 0)
    df_2nd['wickets_left'] = 10 - df_2nd['current_wickets']
    
    df_2nd['crr'] = (df_2nd['current_score'] * 6) / df_2nd['balls_bowled'].replace(0, 1)
    df_2nd['rrr'] = (df_2nd['runs_left'] * 6) / df_2nd['balls_left'].replace(0, 1)
    
    df_2nd['is_winner'] = (df_2nd['batting_team'] == df_2nd['winner']).astype(int)
    
    df_2nd = df_2nd[df_2nd['balls_left'] > 0]
    df_2nd['city'] = df_2nd['city'].fillna('Unknown')
    
    # Label Encoding to save memory
    le = LabelEncoder()
    df_2nd['batting_team'] = le.fit_transform(df_2nd['batting_team'])
    df_2nd['bowling_team'] = le.fit_transform(df_2nd['bowling_team'])
    df_2nd['city'] = le.fit_transform(df_2nd['city'])
    
    features = ['batting_team', 'bowling_team', 'city', 'runs_left', 
                'balls_left', 'wickets_left', 'target', 'crr', 'rrr']
    
    X = df_2nd[features]
    y = df_2nd['is_winner']
    
    print(f"Final dataset shape: {X.shape}")
    return X, y

def train_and_evaluate(X, y):
    print("\\nSplitting data into train/test...")
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    models = {
        "Logistic Regression": LogisticRegression(max_iter=500),
        "Random Forest": RandomForestClassifier(n_estimators=10, max_depth=5, random_state=42, n_jobs=1),
        "XGBoost": XGBClassifier(use_label_encoder=False, eval_metric='logloss', random_state=42, n_jobs=1)
    }
    
    best_model = None
    best_auc = 0
    best_name = ""
    
    print("\\nTraining models...")
    for name, model in models.items():
        print(f"Training {name}...")
        model.fit(X_train, y_train)
        y_pred = model.predict(X_test)
        y_proba = model.predict_proba(X_test)[:, 1]
        
        acc = accuracy_score(y_test, y_pred)
        auc = roc_auc_score(y_test, y_proba)
        
        print(f"{name} -> Accuracy: {acc:.4f} | ROC-AUC: {auc:.4f}")
        
        if auc > best_auc:
            best_auc = auc
            best_model = model
            best_name = name
            
    print(f"\\nBest Model: {best_name} (ROC-AUC: {best_auc:.4f})")
    
    print(f"Saving best model to {MODEL_PATH}...")
    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    joblib.dump(best_model, MODEL_PATH)
    print("Done!")

if __name__ == "__main__":
    df_raw = load_data()
    X, y = feature_engineering(df_raw)
    if not X.empty:
        train_and_evaluate(X, y)
    else:
        print("Not enough data to train.")

