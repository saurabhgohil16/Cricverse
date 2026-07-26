import random

class MockIPLModel:
    def predict_proba(self, X):
        results = []
        if hasattr(X, 'iloc'):
            for i in range(len(X)):
                runs_left = float(X.iloc[i]['runs_left'])
                balls_left = float(X.iloc[i]['balls_left'])
                wickets_left = float(X.iloc[i]['wickets_left'])
                
                if balls_left <= 0:
                    prob = 0.0
                else:
                    rrr = (runs_left / balls_left) * 6
                    if rrr > 12: prob = 0.1
                    elif rrr > 9: prob = 0.3
                    elif rrr > 7: prob = 0.5
                    elif rrr > 5: prob = 0.7
                    else: prob = 0.9
                    
                    if wickets_left < 3: prob *= 0.3
                    elif wickets_left < 5: prob *= 0.6
                
                prob = max(0.01, min(0.99, prob + random.uniform(-0.1, 0.1)))
                results.append([1 - prob, prob])
        else:
            for row in X:
                prob = random.uniform(0.1, 0.9)
                results.append([1 - prob, prob])
                
        import numpy as np
        return np.array(results)
        
    def predict(self, X):
        probs = self.predict_proba(X)
        return (probs[:, 1] > 0.5).astype(int)
