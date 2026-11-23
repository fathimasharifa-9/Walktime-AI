# WalkTime AI

WalkTime AI is a 3D and AI-powered web experience dedicated to Karnataka's historical monuments and architectural heritage. It features procedural 3D visual environments, an interactive 3D map with real-time GPS proximity calculations, and an AI historical guide powered by Google Gemini.

## Tech Stack

- **Frontend:** React 19, Vite, Three.js, React Three Fiber, Tailwind CSS
- **Backend:** FastAPI, Python 3.10+, Uvicorn, Requests, Python-dotenv
- **AI Integration:** Google Gemini API for historical chat, Pollinations.ai with local disk caching for heritage reconstruction

## Project Structure

```
walktime-ai/
├── backend/
│   ├── data/             # Monument dataset
│   ├── generated/        # Cached AI reconstruction images (git-ignored)
│   ├── main.py           # FastAPI application
│   ├── requirements.txt  # Python dependencies
│   ├── .env.example      # Example environment configuration
│   └── .gitignore
├── frontend/
│   ├── public/           # Static assets, fonts, icons
│   ├── src/
│   │   ├── components/   # UI and 3D canvas components
│   │   ├── context/      # 3D and application state
│   │   ├── data/         # Monument coordinates and metadata
│   │   ├── hooks/        # Geolocation and utility hooks
│   │   └── pages/        # Landing page and dashboard
│   ├── package.json
│   └── .gitignore
└── README.md
```

## Getting Started

### 1. Backend Setup (FastAPI)

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # On Windows (PowerShell):
   .\venv\Scripts\Activate.ps1
   # On macOS/Linux:
   source venv/bin/activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Configure environment variables:
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Open `.env` and add your Google Gemini API key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   PORT=8000
   ```
   *Note: You can get a free Gemini API key from [Google AI Studio](https://aistudio.google.com/). If no key is provided, the backend falls back to built-in historical context.*

5. Run the backend server:
   ```bash
   python main.py
   ```
   The backend will be available at `http://127.0.0.1:8000`. You can test it at `http://127.0.0.1:8000/health`.

---

### 2. Frontend Setup (React + Vite)

1. In a new terminal, navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

## Security Notice

Never commit real API keys or `.env` files. Both the backend and frontend `.gitignore` files are preconfigured to ignore `.env`, `.env.*`, virtual environments, and `node_modules/`.
