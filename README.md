# WalkTime

An interactive guide to five historical monuments in Karnataka, India, with a 3D model of the Virupaksha Temple at Hampi that you can orbit, take apart building by building, and read about with sources.

![Demo: the loading map zooms into Hampi, the camera descends to the temple and orbits it, then the east gopuram and the outer courtyard are selected](docs/media/walktime-demo.gif)

**[Watch the full demo video (MP4, 38 seconds, 8 MB)](docs/media/walktime-demo.mp4)**. The recording above is its first 22 seconds; the rest shows the other viewpoints and the labelled plan.

## Contents

- [What it does](#what-it-does)
- [The app](#the-app)
- [The 3D model](#the-3d-model)
- [How the model was made, and how accurate it is](#how-the-model-was-made-and-how-accurate-it-is)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [API](#api)
- [Rebuilding the model](#rebuilding-the-model)
- [Status and next steps](#status-and-next-steps)
- [Credits and licences](#credits-and-licences)

## What it does

- **Five monuments.** Virupaksha Temple (Hampi), Badami Cave Temples, Chennakeshava Temple (Belur), Mysore Palace and Gol Gumbaz, each with its history, key facts, a visiting tip and a live Wikipedia summary.
- **A 3D model of one of them.** The Virupaksha Temple complex is modelled as 15 separate parts. Select one and the camera frames it, the rest of the model fades, and a panel explains what it is, when it was built, what the sources disagree about and how that part was modelled.
- **An AI historian.** A chat that answers questions about the monument, or about the part of the model you have selected. It uses Google Gemini when a key is configured and a built-in, source-based fallback when not.
- **What is near you.** With location permission the app sorts the monuments by distance; a simulator lets you try it from anywhere.
- **A map of Karnataka** with the five sites, in 3D or as a flat, keyboard-accessible fallback.

## The app

| | |
| --- | --- |
| ![Landing page with a photograph of the Virupaksha temple complex](docs/images/01-landing.jpg) | ![The list of five sites](docs/images/02-sites.jpg) |
| Landing page | The five sites |
| ![Detail view for the Hampi site with its link to the 3D model](docs/images/03-site-detail.jpg) | ![Loading screen: a map of Karnataka with Hampi marked and a progress bar](docs/images/04-loading.jpg) |
| Site detail, with the link into the 3D model | Loading screen, showing real download progress |

## The 3D model

![Overview of the temple complex with the guide panel](docs/images/05-overview.jpg)

*The whole complex from the south-east. The guide on the right lists its 15 parts.*

![The east gopuram selected and tinted, with its information panel](docs/images/06-east-gopuram.jpg)

*A selected part is tinted bronze and framed by the camera. The panel gives its period, a description, credited photographs, the points on which sources disagree, how it was modelled and the sources.*

| | |
| --- | --- |
| ![The ranga mandapa selected](docs/images/07-ranga-mandapa.jpg) | ![The historian answering a question about the selected hall](docs/images/08-historian.jpg) |
| The ranga mandapa, the pillared hall of 1509 to 1510 | The historian answering about the selected part |
| ![View of the east gopuram from the bazaar street](docs/images/09-from-bazaar.jpg) | ![View from the south](docs/images/10-from-hemakuta.jpg) |
| Viewpoint: from the bazaar street | Viewpoint: from Hemakuta hill |

![Plan view with numbered labels](docs/images/11-plan-labels.jpg)

*Plan view with labels switched on. Labels are off by default.*

![The viewer on a phone: overview and a selected part](docs/images/12-mobile.jpg)

*On a phone the guide becomes a sheet at the bottom and the model keeps the space above it.*

### Using the viewer

| Action | Mouse | Touch |
| --- | --- | --- |
| Orbit | Drag | One-finger drag |
| Zoom | Scroll, or the − and + buttons | Pinch |
| Pan | Right-drag | Two-finger drag |
| Select a part | Click a building, a label, or a row in the guide | Tap |
| Next or previous part | Arrow keys, or the arrows in the guide | Arrows in the guide |
| Back to the list | Esc, or "All parts" | "All parts" |

The toolbar has four viewpoints (Overview, From the bazaar, From Hemakuta, Plan), Reset, and a Labels switch. A link such as `/explore/hampi-virupaksha?part=east-gopuram` opens the viewer on that part.

## How the model was made, and how accurate it is

No measured survey or open 3D scan of the temple was found, so this is a **study model**, and the app says so on screen. It is not a photogrammetric copy.

- **Layout** comes from OpenStreetMap building outlines: 164 outlines converted to metres, including the 4.8 degree tilt of the temple's axis.
- **Heights and storey counts** come from published figures where they exist (the east gopuram's 50 m and nine storeys) and from photographs otherwise.
- **Detail** such as pillar spacing, parapet shrines and finials is schematic. Sculpture, painting and interiors are not modelled, and there are no textures yet.
- **Every part records its own basis** in the data and shows it in the panel: *measured* (footprint from the map), *photo* (estimated from photographs) or *inferred* (deduced from written descriptions).

The model is generated by a script, [tools/blender/hampi_virupaksha/build.py](tools/blender/hampi_virupaksha/build.py), so each dimension is written down next to a note of where it came from and can be changed and rebuilt.

**Historical text follows one rule: nothing is invented.** Each statement in the guide is tied to a listed source, and where sources disagree the disagreement is reported instead of resolved. Examples: the east gopuram's height is given as 49, 50, 52 and 52.6 m; its builder and date are contested; the ceiling paintings are dated to the 16th century by some and to a 19th-century repainting by others. The full list, with every source and photograph, is in [reference/hampi-virupaksha/SOURCES.md](reference/hampi-virupaksha/SOURCES.md).

### The 15 parts

| # | Part | Period | Model basis |
| --- | --- | --- | --- |
| 1 | East gopuram | 15th or 16th century (disputed); repaired 1837 | Measured footprint |
| 2 | Outer courtyard | Vijayanagara period | Measured footprint |
| 3 | Hundred-column hall | 16th century (weakly sourced) | Measured footprint |
| 4 | Kitchen and water channel | Vijayanagara period, undated | Inferred |
| 5 | Inner gopuram | 1510 | Measured footprint |
| 6 | Inner courtyard and cloister | In place by about 1520 | Measured footprint |
| 7 | Nandi pavilion, flagstaff and lamp pillar | Undated | Inferred |
| 8 | Ranga mandapa | 1509 to 1510 | Measured footprint |
| 9 | Ceiling paintings | Disputed | Inferred |
| 10 | Sanctum and tower | 12th-century core, enveloped later | Measured footprint |
| 11 | Pampa and Bhuvaneshvari shrines | Older than the Vijayanagara buildings | Inferred |
| 12 | Pinhole chamber | Undated | Inferred |
| 13 | North gopuram | 16th century; tower restored in the early 19th century | From photographs |
| 14 | Manmatha tank | A pool from about the 9th century, formalised later | Measured footprint |
| 15 | Bazaar street | 14th to 16th century | Inferred |

### Model facts

| | |
| --- | --- |
| Triangles | 126,504 |
| File | `frontend/public/models/hampi-virupaksha.glb`, 1.9 MB, Meshopt-compressed |
| Textures | None |
| Units | Metres, true scale |

## Tech stack

| Layer | Used |
| --- | --- |
| Frontend | React 19, Vite 8, Tailwind CSS 4, React Router 7 |
| 3D | three.js, React Three Fiber, drei (`CameraControls`), three's GTAO ambient-occlusion pass |
| Backend | FastAPI, Uvicorn, Pydantic |
| AI | Google Gemini for the historian (optional); Pollinations for the illustrative "glory days" image |
| Modelling | Blender 5.x, driven by a Python script, exported as glTF binary |
| Data | OpenStreetMap (layout), Wikipedia REST API (summaries), Wikimedia Commons (photographs) |

How the viewer keeps things light:

- three.js and the viewer are a separate bundle that loads only when a model is opened.
- Only the selected monument's model and data are fetched, and the model is cached for the session.
- The model is fetched as a stream, so the loading bar shows real bytes received.
- The canvas renders on demand: it draws when the camera, selection or window changes, and not otherwise.
- Shadows are computed once, because neither the sun nor the model moves.
- On phones and low-core devices ambient occlusion is switched off and the shadow map is halved.

## Getting started

You need Python 3.10 or later and Node 20 or later.

### 1. Backend

```bash
cd backend
python -m venv venv
# Windows PowerShell
.\venv\Scripts\Activate.ps1
# macOS or Linux
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
python main.py
```

The API runs at `http://127.0.0.1:8000`; `http://127.0.0.1:8000/health` confirms it is up.

To use Gemini for the historian, put a key from [Google AI Studio](https://aistudio.google.com/) in `backend/.env`:

```env
GEMINI_API_KEY=your_key_here
PORT=8000
```

Without a key the historian still answers, from the monument and part records.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The dev server proxies `/api` and `/generated` to the backend. To point the frontend at a backend elsewhere, set `VITE_API_URL`.

| Page | Address |
| --- | --- |
| Landing | `/` |
| Sites, map and "near me" | `/dashboard` |
| 3D model of the Virupaksha Temple | `/explore/hampi-virupaksha` |

Other commands, run in `frontend/`: `npm run build` for a production build, `npm run lint` for the linter.

## Project structure

```
walktime/
├── backend/
│   ├── data/monuments.json        # the five monuments
│   ├── main.py                    # FastAPI app: monuments, components, wiki, nearby, chat, image
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── public/models/             # hampi-virupaksha.glb
│   └── src/
│       ├── pages/                 # LandingPage, DashboardPage, ExplorePage
│       ├── explore/               # the 3D viewer: loadModel, ExploreScene, InfoPanel
│       ├── components/            # cards, detail dialog, chat, map
│       ├── data/
│       │   ├── components/        # per-monument part data, sources and photo credits
│       │   ├── models.js          # which monuments have a model
│       │   ├── monuments.json
│       │   └── photos.js          # credited Wikimedia Commons photographs
│       ├── hooks/, utils/, context/
│       └── index.css              # design tokens
├── reference/hampi-virupaksha/    # map outlines, model manifest, SOURCES.md
├── tools/blender/hampi_virupaksha/build.py   # generates the model
└── docs/                          # screenshots, demo video, audit and plan
```

## API

| Method and path | Returns |
| --- | --- |
| `GET /health` | Service status |
| `GET /api/monuments` | All five monuments |
| `GET /api/monuments/{id}` | One monument |
| `GET /api/monuments/{id}/components` | Parts, viewpoints, sources and photo credits for a monument's 3D model |
| `GET /api/wiki/{id}` | Wikipedia summary, cached in memory |
| `GET /api/nearby?lat=&lng=&radius_km=` | Monuments sorted by distance |
| `POST /api/chat` | Historian reply. Body: `message`, optional `monumentId`, `componentId`, `history` |
| `POST /api/reconstruct` | An illustrative AI image of the monument, cached on disk |

Chat is limited to 30 requests a minute per address.

## Rebuilding the model

With Blender 5.x installed:

```bash
blender -b --factory-startup -P tools/blender/hampi_virupaksha/build.py
```

This writes `frontend/public/models/hampi-virupaksha.glb` and `reference/hampi-virupaksha/model_manifest.json`. Add `-- --render preview.png` for check renders.

To add a model for another monument: write its build script, add `frontend/src/data/components/<id>.json` in the same shape as the Hampi file, and register it in `frontend/src/data/models.js`.

## Status and next steps

Done:

- The site: landing page, five monuments, map, "near me", historian chat.
- A complete, interactive 3D model of the Virupaksha Temple with sourced information for every part.

Not done:

- **Textures.** The model is flat-coloured. Stone and stucco textures, with compressed texture formats, are the next step.
- **Carved detail and interiors**, including the painted ceiling and the sanctum.
- **The other four monuments** have no 3D model yet. Planned order: Gol Gumbaz, Belur, Mysore Palace, Badami.
- Some claims in `monuments.json` that the research found contested have not been corrected yet.
- There are no automated tests.

The research behind the model and the plan for the other monuments is in [docs/3d-audit-and-plan.md](docs/3d-audit-and-plan.md).

## Credits and licences

- Based on [WalkTime AI](https://github.com/fathimasharifa-9/walktime_ai) by fathimasharifa-9, whose first commit is kept in this repository's history.
- Building outlines © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database Licence.
- Photographs, including those visible in the screenshots above, are from Wikimedia Commons under CC BY, CC BY-SA or public-domain terms. Each is credited next to the picture in the app and listed in [SOURCES.md](reference/hampi-virupaksha/SOURCES.md) and `frontend/src/data/photos.js`.
- Monument summaries come from Wikipedia, CC BY-SA.
- No licence has been chosen for this repository's own code yet.

Never commit real API keys. `.env` files, virtual environments, `node_modules` and build output are ignored by Git.
