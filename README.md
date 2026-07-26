# IPL Match Analysis & Prediction Engine 🏏

A modern, full-stack machine learning application to analyze historical IPL (Indian Premier League) data and predict match outcomes in real-time. Built with a **React (TypeScript, Tailwind, Framer Motion)** frontend and a **FastAPI (Python, Scikit-Learn)** backend.

## 🌟 Features

- **Dashboard**: High-level statistical overviews (Most successful teams, runs per season, toss analysis).
- **Team Analysis**: Head-to-head records, win percentages, and historical trends.
- **Player Profiles**: Deep dive into batting/bowling statistics for every IPL player.
- **Venue Statistics**: Ground averages, batting first vs chasing advantages.
- **Live Match Predictor**: An ML model that predicts the winning probability of the chasing team based on live match scenarios (target, current score, overs, wickets left).

## 🏗️ Architecture

- **Frontend**: React 18, Vite, TypeScript, TailwindCSS, Framer Motion, React Router, Recharts.
- **Backend**: FastAPI, Pandas, Scikit-Learn (Random Forest/XGBoost logic), SQLite (Cricsheet data).
- **Deployment**: Vercel (Frontend), Render/Docker (Backend).

## 🚀 Local Setup

### 1. Clone the repository
```bash
git clone https://github.com/your-username/ipl-analysis.git
cd ipl-analysis
```

### 2. Backend (FastAPI) Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt

# Run the FastAPI server
uvicorn main:app --reload --port 8000
```
> The API will be available at `http://127.0.0.1:8000`. You can view the Swagger UI at `http://127.0.0.1:8000/docs`.

### 3. Frontend (React) Setup
```bash
cd frontend
npm install

# Run the Vite dev server
npm run dev
```
> The frontend will be available at `http://localhost:5173`.

## 🐳 Docker Support

The backend is fully containerized. You can run it via Docker:
```bash
cd backend
docker build -t ipl-backend .
docker run -p 8000:8000 ipl-backend
```

## 🌍 Deployment

### Deploying the Frontend to Vercel
1. Push your code to GitHub.
2. Go to [Vercel](https://vercel.com/) and import the repository.
3. Select `frontend` as the root directory.
4. Add the Environment Variable `VITE_API_URL` pointing to your deployed backend URL.
5. Vercel will automatically detect Vite and handle the rest (Client-side routing is handled via `vercel.json`).

### Deploying the Backend to Render
1. Go to [Render](https://render.com/) and create a new **Web Service**.
2. Connect your GitHub repository.
3. Select `backend` as the Root Directory.
4. Render will automatically detect the `Dockerfile` and build/deploy your API.
5. Copy the deployed URL and set it as `VITE_API_URL` in your Vercel dashboard.

## 📄 License
MIT License
