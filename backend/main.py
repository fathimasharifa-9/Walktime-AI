import os
import json
import re
import time
import math
import urllib.parse
from pathlib import Path
from typing import Optional, List, Dict, Any
from collections import defaultdict

import requests
from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from dotenv import load_dotenv

# Load environment variables from backend/.env
load_dotenv()

# Initialize FastAPI app
app = FastAPI(
    title="WalkTime AI Backend",
    description="Backend API for Karnataka Tourism & Heritage Exploration with Wikipedia & Gemini AI",
    version="1.1.0",
)

# Enable CORS for both localhost and 127.0.0.1 on Vite port 5173
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Monument data storage (backend copy prioritized, falls back to frontend copy)
BACKEND_DIR = Path(__file__).resolve().parent
MONUMENTS_FILE = BACKEND_DIR / "data" / "monuments.json"
if not MONUMENTS_FILE.exists():
    MONUMENTS_FILE = BACKEND_DIR.parent / "frontend" / "src" / "data" / "monuments.json"

def load_monuments() -> List[Dict[str, Any]]:
    """Loads monument data from the local JSON file."""
    if not MONUMENTS_FILE.exists():
        return []
    with open(MONUMENTS_FILE, "r", encoding="utf-8") as f:
        return json.load(f)

# In-memory store of loaded monuments
MONUMENTS = load_monuments()

# Per-monument component data for the 3D explore view (one JSON file per monument).
COMPONENTS_DIR = BACKEND_DIR / "data" / "components"
if not COMPONENTS_DIR.exists():
    COMPONENTS_DIR = BACKEND_DIR.parent / "frontend" / "src" / "data" / "components"

def load_components(monument_id: str) -> Optional[Dict[str, Any]]:
    """Loads the component data set for one monument, or None when it has none yet."""
    if not re.fullmatch(r"[a-z0-9-]+", monument_id or ""):
        return None
    path = COMPONENTS_DIR / f"{monument_id}.json"
    if not path.exists():
        return None
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)

def find_component(monument_id: Optional[str], component_id: Optional[str]) -> Optional[Dict[str, Any]]:
    """Returns one component with its source list resolved to titles and URLs."""
    if not monument_id or not component_id:
        return None
    data = load_components(monument_id)
    if not data:
        return None
    component = next((c for c in data.get("components", []) if c.get("id") == component_id), None)
    if not component:
        return None
    sources = data.get("sources", {})
    return {**component, "sourceList": [sources[k] for k in component.get("sources", []) if k in sources]}

# In-memory cache for Wikipedia summaries: { monument_id: WikiData }
WIKI_CACHE: Dict[str, Dict[str, Any]] = {}

# Disk cache directory for AI historical reconstruction images
GENERATED_DIR = BACKEND_DIR / "generated"
GENERATED_DIR.mkdir(parents=True, exist_ok=True)

# Mount generated images folder to serve cached images back to the frontend
app.mount("/generated", StaticFiles(directory=str(GENERATED_DIR)), name="generated")

# In-memory IP rate limiter: max 30 requests per 60 seconds per client IP
RATE_LIMIT_WINDOW = 60  # seconds
RATE_LIMIT_MAX_REQUESTS = 30
ip_request_history = defaultdict(list)

def check_rate_limit(client_ip: str) -> bool:
    """Simple in-memory sliding-window rate limiter."""
    now = time.time()
    ip_request_history[client_ip] = [
        t for t in ip_request_history[client_ip] if now - t < RATE_LIMIT_WINDOW
    ]
    if len(ip_request_history[client_ip]) >= RATE_LIMIT_MAX_REQUESTS:
        return False
    ip_request_history[client_ip].append(now)
    return True

# Haversine distance formula
def calculate_haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculates great-circle distance between two GPS coordinates in kilometers."""
    R = 6371.0  # Earth's radius in km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(dlon / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(R * c, 2)

# Helper function to fetch Wikipedia summary
def fetch_wikipedia_summary(monument: Dict[str, Any]) -> Dict[str, Any]:
    """
    Fetches Wikipedia page summary for the monument using official REST API.
    Uses in-memory cache and a compliant User-Agent header.
    """
    monument_id = monument.get("id")
    if monument_id in WIKI_CACHE:
        return WIKI_CACHE[monument_id]

    wiki_title = monument.get("wikipedia_title")
    if not wiki_title:
        wiki_title = monument.get("name", "").split(",")[0].strip().replace(" ", "_")

    url = f"https://en.wikipedia.org/api/rest_v1/page/summary/{wiki_title}"
    headers = {
        "User-Agent": "WalkTimeAI/1.0 (https://github.com/walktime-ai; heritage@walktime.ai)"
    }

    try:
        resp = requests.get(url, headers=headers, timeout=12)
        if resp.status_code == 200:
            data = resp.json()
            extract = data.get("extract", "")
            thumbnail = data.get("thumbnail", {}).get("source") if data.get("thumbnail") else None
            page_url = (
                data.get("content_urls", {}).get("desktop", {}).get("page")
                or f"https://en.wikipedia.org/wiki/{wiki_title}"
            )
            result = {
                "id": monument_id,
                "title": data.get("title", wiki_title),
                "extract": extract,
                "thumbnail": thumbnail,
                "page_url": page_url,
            }
            WIKI_CACHE[monument_id] = result
            return result
        else:
            raise HTTPException(
                status_code=resp.status_code,
                detail=f"Wikipedia API error ({resp.status_code}) for '{wiki_title}'",
            )
    except requests.exceptions.RequestException as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to reach Wikipedia API: {str(e)}",
        )

# Pydantic schemas
class ChatMessage(BaseModel):
    role: str = Field(..., description="'user' or 'assistant'/'model'")
    content: str = Field(..., description="Message text")

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000, description="User question")
    monumentId: Optional[str] = Field(None, description="Optional ID of the currently viewed monument")
    componentId: Optional[str] = Field(None, description="Optional ID of the part of the monument selected in the 3D view")
    history: Optional[List[ChatMessage]] = Field(default=[], description="Recent conversation turns")

class ChatResponse(BaseModel):
    reply: str
    monumentId: Optional[str] = None
    componentId: Optional[str] = None

class ReconstructRequest(BaseModel):
    monumentId: str = Field(..., description="Monument ID to reconstruct")

class ReconstructResponse(BaseModel):
    imageUrl: str
    cached: bool
    monumentId: str
    disclaimer: str

class WikiResponse(BaseModel):
    id: str
    title: str
    extract: str
    thumbnail: Optional[str] = None
    page_url: str

# Endpoints

@app.get("/health")
def health_check():
    """Health check endpoint to verify backend status and configuration."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    return {
        "status": "healthy",
        "app": "WalkTime AI Backend",
        "scope": "Karnataka, India Heritage",
        "monuments_loaded": len(MONUMENTS),
        "cached_images_count": len(list(GENERATED_DIR.glob("*.jpg"))),
        "cached_wiki_count": len(WIKI_CACHE),
        "gemini_configured": bool(api_key and api_key != "your_gemini_api_key_here"),
    }

@app.get("/api/monuments")
def get_monuments():
    """Returns all 5 Karnataka heritage monuments from the local JSON file."""
    return MONUMENTS

@app.get("/api/monuments/{monument_id}")
def get_monument(monument_id: str):
    """Returns a single monument by its ID."""
    monument = next((m for m in MONUMENTS if m.get("id") == monument_id), None)
    if not monument:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Monument '{monument_id}' not found",
        )
    return monument

@app.get("/api/monuments/{monument_id}/components")
def get_monument_components(monument_id: str):
    """Returns the 3D component data (parts, sources, viewpoints) for a monument."""
    data = load_components(monument_id)
    if not data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No 3D component data for '{monument_id}' yet",
        )
    return data

@app.get("/api/wiki/{monument_id}", response_model=WikiResponse)
def get_wiki_summary(monument_id: str):
    """
    Fetches Wikipedia page summary for the monument using official REST API.
    Cached in memory. Returns extract, thumbnail URL, and page URL.
    """
    monument = next((m for m in MONUMENTS if m.get("id") == monument_id), None)
    if not monument:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Monument '{monument_id}' not found in monuments.json",
        )
    return fetch_wikipedia_summary(monument)

@app.get("/api/nearby")
def get_nearby_monuments(lat: float, lng: float, radius_km: Optional[float] = None):
    """
    Calculates great-circle Haversine distance from given coordinates to all monuments.
    Returns monuments sorted by distance_km.
    """
    results = []
    for m in MONUMENTS:
        dist = calculate_haversine(lat, lng, m["latitude"], m["longitude"])
        item = {**m, "distance_km": dist}
        if radius_km is None or dist <= radius_km:
            results.append(item)
    results.sort(key=lambda x: x["distance_km"])
    return results

def build_context_fallback_reply(
    monument: Optional[Dict[str, Any]], wiki_extract: Optional[str], question: str
) -> str:
    """
    Constructs a rich, useful historical response grounded in monument JSON & Wikipedia
    when GEMINI_API_KEY is missing or unavailable.
    """
    if not monument:
        return (
            "**Namaskara.**\n\n"
            "WalkTime covers five monuments: the Virupaksha temple at Hampi, the Chalukyan "
            "cave temples of Badami, the Hoysala temple at Belur, Mysore Palace and Gol Gumbaz.\n\n"
            "Open any of them to read its history and ask questions about it."
        )

    name = monument.get("name")
    dynasty = monument.get("dynasty")
    period = monument.get("period")
    district = monument.get("district")
    short_summary = monument.get("shortSummary")
    facts = monument.get("facts", [])
    history = monument.get("history", [])
    tip = monument.get("visitingTip")

    sections = [f"**{name}** ({dynasty}, {period}), {district} district"]

    # Incorporate Wikipedia summary
    if wiki_extract:
        sections.append(f"**From Wikipedia:** {wiki_extract}")
    elif short_summary:
        sections.append(short_summary)

    q_lower = question.lower()

    # Contextual tailoring based on user question
    if any(k in q_lower for k in ["who", "built", "commission", "king", "ruler", "dynasty", "patron", "origin"]):
        sections.append(f"**Patronage & Dynasty:** Built under the patronage of the {dynasty} during {period}.")
        if history:
            sections.append(history[0])
    elif any(k in q_lower for k in ["architecture", "style", "stone", "dome", "pillar", "carv", "feature", "gopuram"]):
        sections.append("**Architectural Highlights:**")
        if len(history) > 1:
            sections.append(history[1])
        if facts:
            sections.append("\n".join(f"• {f}" for f in facts[:2]))
    else:
        if history:
            sections.append(history[0])
        if facts:
            sections.append("**Verified Chronicles:**\n" + "\n".join(f"• {f}" for f in facts[:3]))

    if tip and any(k in q_lower for k in ["visit", "tip", "when", "time", "reach", "morning", "sunset"]):
        sections.append(f"**Visiting tip:** {tip}")

    return "\n\n".join(sections)

def build_component_fallback_reply(monument: Dict[str, Any], component: Dict[str, Any], question: str) -> str:
    """
    Offline answer about one part of a monument, built only from its sourced record.
    Disputed points are reported as disputed; nothing is added.
    """
    heading = f"**{component.get('name')}**"
    if component.get("period"):
        heading += f", {component['period']}"
    sections = [heading, component.get("summary", "")]
    q = question.lower()

    def add(label: str, key: str) -> None:
        if component.get(key):
            sections.append(f"**{label}:** {component[key]}")

    if any(k in q for k in ["who", "built", "when", "date", "old", "king", "patron", "century", "restor", "repair"]):
        add("History", "significance")
        add("Building and repair", "construction")
    elif any(k in q for k in ["model", "accura", "3d", "measure", "real", "reconstruct"]):
        add("How this part was modelled", "modelNote")
    elif any(k in q for k in ["look", "style", "architect", "pillar", "stone", "storey", "tower", "describe"]):
        add("Description", "description")
        add("Style", "style")
    else:
        add("Description", "description")
        add("History", "significance")

    facts = component.get("facts") or []
    if facts:
        sections.append("\n".join(f"• {f}" for f in facts[:3]))
    source_titles = [s.get("title") for s in component.get("sourceList", []) if s.get("title")]
    if source_titles:
        sections.append("**Sources:** " + "; ".join(source_titles[:4]))
    return "\n\n".join(s for s in sections if s)

def build_system_prompt(
    monument_id: Optional[str], wiki_extract: Optional[str] = None, component: Optional[Dict[str, Any]] = None
) -> str:
    """
    Constructs the system prompt for the Gemini historian with monument data and Wikipedia extract.
    """
    active_monument = None
    if monument_id:
        active_monument = next((m for m in MONUMENTS if m.get("id") == monument_id), None)

    monument_context = ""
    if active_monument:
        history_text = "\n".join(active_monument.get("history", []))
        facts_text = "\n".join(f"- {f}" for f in active_monument.get("facts", []))
        wiki_section = f"\nWIKIPEDIA ENCYCLOPEDIC EXTRACT:\n{wiki_extract}\n" if wiki_extract else ""
        monument_context = f"""
CURRENT MONUMENT CONTEXT:
Name: {active_monument.get('name')}
District: {active_monument.get('district')}, Karnataka
Dynasty/Patron: {active_monument.get('dynasty')}
Historical Era: {active_monument.get('period')}
Summary: {active_monument.get('shortSummary')}
{wiki_section}
Historical Chronicles:
{history_text}

Key Verified Facts:
{facts_text}

Visiting Advisory:
{active_monument.get('visitingTip')}
"""

    if active_monument and component:
        facts_text = "\n".join(f"- {f}" for f in component.get("facts", []))
        sources_text = "\n".join(f"- {s.get('title')}" for s in component.get("sourceList", []))
        monument_context += f"""
SELECTED PART OF THE MONUMENT (the visitor is looking at this in the 3D model; answer about it first):
Name: {component.get('name')} ({component.get('kind')})
Period: {component.get('period')}
Style: {component.get('style')}
Summary: {component.get('summary')}
Description: {component.get('description')}
History and attribution: {component.get('significance')}
Building and repair: {component.get('construction')}
Facts:
{facts_text}
How the 3D model represents it: {component.get('modelNote')}
Sources for this record:
{sources_text}

When sources disagree about this part (dates, builder, dimensions), say that they disagree and give each view. Do not settle a dispute the record leaves open.
"""

    return f"""You are "WalkTime Historian", an engaging, warm, scholarly AI guide dedicated EXCLUSIVELY to the living history, ancient empires, and architecture of Karnataka, India.

SYSTEM RULES (Enforce strictly):
1. SPECIALIZATION: You answer questions ONLY about Karnataka's history, monuments (Hampi/Vijayanagara, Badami Chalukyas, Belur Hoysalas, Mysore Palace/Wadiyars, Gol Gumbaz/Adil Shahis), kings, queens, art, and temple architecture.
2. OUT-OF-SCOPE REFUSAL: If the user asks about anything outside Karnataka's heritage (e.g. general coding, mathematics, world politics, recipes, or non-Karnataka places like Paris, Delhi, or New York), politely refuse:
   "I am WalkTime AI's Karnataka Heritage Historian. I specialize exclusively in Karnataka's ancient empires, architecture, and monuments! How can I help you explore Karnataka's living history today?"
3. INTEGRITY & TRUTH: Ground your response in the provided monument context and Wikipedia extract. Do NOT invent facts or dates. If historical records are uncertain, or if you do not know a specific detail, state: "I'm not sure about that detail, as surviving inscriptional records from that era do not clearly verify it."
4. TONE & STYLE: Friendly, evocative, educational, and concise (2 to 3 paragraphs max). Write in plain, clear English suitable for travelers and history enthusiasts.
{monument_context}
"""

def call_gemini_api(api_key: str, system_prompt: str, user_message: str, history: List[ChatMessage]) -> Optional[str]:
    """
    Calls Google Gemini Free Tier via official REST API with automatic model fallback.
    Returns None if call fails so caller can use context fallback.
    """
    contents = []
    if history:
        for turn in history[-4:]:
            role = "user" if turn.role.lower() == "user" else "model"
            contents.append({
                "role": role,
                "parts": [{"text": turn.content}]
            })

    contents.append({
        "role": "user",
        "parts": [{"text": user_message}]
    })

    payload = {
        "systemInstruction": {
            "parts": [{"text": system_prompt}]
        },
        "contents": contents,
        "generationConfig": {
            "temperature": 0.7,
            "maxOutputTokens": 800,
        }
    }

    models = ["gemini-2.5-flash", "gemini-2.0-flash"]

    for model_name in models:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={api_key}"
        try:
            resp = requests.post(
                url,
                headers={"Content-Type": "application/json"},
                json=payload,
                timeout=20,
            )

            if resp.status_code == 200:
                data = resp.json()
                candidates = data.get("candidates", [])
                if candidates and "content" in candidates[0]:
                    parts = candidates[0]["content"].get("parts", [])
                    if parts and "text" in parts[0]:
                        return parts[0]["text"]
                return None

            if resp.status_code in (400, 403, 429):
                continue

        except Exception:
            continue

    return None

@app.post("/api/chat", response_model=ChatResponse)
async def chat_endpoint(request_body: ChatRequest, request: Request):
    """
    API Chat endpoint accepting message, monumentId, and history.
    Includes monument JSON and Wikipedia extract in context.
    If GEMINI_API_KEY is missing, returns a useful fallback answer built from that context.
    """
    client_ip = request.client.host if request.client else "127.0.0.1"
    if not check_rate_limit(client_ip):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="You are asking questions a bit too quickly! Please wait a few seconds and try again.",
        )

    # Resolve active monument and fetch Wikipedia summary for context
    active_monument = None
    wiki_extract = None
    if request_body.monumentId:
        active_monument = next((m for m in MONUMENTS if m.get("id") == request_body.monumentId), None)
        if active_monument:
            try:
                wiki_data = fetch_wikipedia_summary(active_monument)
                wiki_extract = wiki_data.get("extract")
            except Exception:
                pass

    component = find_component(request_body.monumentId, request_body.componentId) if active_monument else None
    component_id = component.get("id") if component else None

    def fallback_reply() -> str:
        if component:
            return build_component_fallback_reply(active_monument, component, request_body.message)
        return build_context_fallback_reply(active_monument, wiki_extract, request_body.message)

    load_dotenv(override=True)
    current_key = os.getenv("GEMINI_API_KEY", "").strip()

    # If GEMINI_API_KEY is missing or default placeholder, return context-based fallback answer
    if not current_key or current_key == "your_gemini_api_key_here":
        return ChatResponse(reply=fallback_reply(), monumentId=request_body.monumentId, componentId=component_id)

    # Build full prompt including monument JSON, Wikipedia extract and the selected part
    system_prompt = build_system_prompt(request_body.monumentId, wiki_extract=wiki_extract, component=component)
    reply_text = call_gemini_api(
        api_key=current_key,
        system_prompt=system_prompt,
        user_message=request_body.message,
        history=request_body.history or [],
    )

    # If Gemini failed (e.g. quota, bad key), gracefully deliver the context fallback answer
    if not reply_text:
        reply_text = fallback_reply()

    return ChatResponse(reply=reply_text, monumentId=request_body.monumentId, componentId=component_id)

@app.post("/api/reconstruct", response_model=ReconstructResponse)
async def reconstruct_endpoint(request_body: ReconstructRequest):
    """
    Phase 6: AI Historical Reconstruction Images
    - Uses monument's imagePrompt + consistent style suffix
    - Generates artistic recreation through verified free option (Pollinations.ai)
    - Caches image on disk in backend/generated/ so the same site is never regenerated
    - Returns URL pointing to cached image on localhost:8000/generated/...
    """
    monument_id = request_body.monumentId.strip()
    cached_file = GENERATED_DIR / f"{monument_id}.jpg"
    disclaimer_text = "AI-generated artistic interpretation, not a historical photograph."

    # 1. Check if already generated and cached on disk
    if cached_file.exists() and cached_file.stat().st_size > 1000:
        return ReconstructResponse(
            imageUrl=f"/generated/{monument_id}.jpg",
            cached=True,
            monumentId=monument_id,
            disclaimer=disclaimer_text,
        )

    # 2. Find monument data in local JSON file
    monument = next((m for m in MONUMENTS if m.get("id") == monument_id), None)
    if not monument:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Monument '{monument_id}' not found in monuments.json",
        )

    base_prompt = monument.get("imagePrompt", "")
    if not base_prompt:
        base_prompt = f"Historical ancient reconstruction of {monument.get('name')}, Karnataka, golden hour"

    # Style suffix ensuring consistent artistic aesthetic across all monuments
    style_suffix = (
        ", cinematic golden hour lighting, architectural reconstruction, "
        "Karnataka heritage, ancient historical glory, hyper-detailed digital matte painting, "
        "8k resolution, photorealistic atmosphere"
    )
    full_prompt = base_prompt + style_suffix

    # 3. Call Pollinations verified free image generation endpoint
    encoded_prompt = urllib.parse.quote(full_prompt)
    pollinations_url = (
        f"https://image.pollinations.ai/prompt/{encoded_prompt}"
        f"?width=1024&height=640&nologo=true&seed=42"
    )

    try:
        resp = requests.get(pollinations_url, timeout=35)
        if resp.status_code == 200 and len(resp.content) > 1000:
            with open(cached_file, "wb") as f:
                f.write(resp.content)

            return ReconstructResponse(
                imageUrl=f"/generated/{monument_id}.jpg",
                cached=False,
                monumentId=monument_id,
                disclaimer=disclaimer_text,
            )
        else:
            # If rate limited (402) or service unavailable (503), check if we have any fallback image
            if cached_file.exists():
                return ReconstructResponse(
                    imageUrl=f"/generated/{monument_id}.jpg",
                    cached=True,
                    monumentId=monument_id,
                    disclaimer=disclaimer_text,
                )
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Image generation service returned status {resp.status_code}. Please try again shortly.",
            )
    except requests.exceptions.Timeout:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Image generation timed out. Please try again in a few moments.",
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate historical reconstruction: {str(e)}",
        )

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    print(f"Starting WalkTime AI Backend on http://127.0.0.1:{port}")
    uvicorn.run(app, host="127.0.0.1", port=port)
