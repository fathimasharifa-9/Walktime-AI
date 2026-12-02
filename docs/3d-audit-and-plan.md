# WalkTime — 3D Heritage Reconstruction: Audit and Plan

Prepared 2 December 2026. No project files were changed. This report sits outside the project folder.

## 1. Summary

- **No complete, openly licensed 3D model exists for four of the five monuments.** The exception is Belur, where a CC BY drone scan of the whole complex is downloadable.
- **Virupaksha (the proof of concept) has to be modelled.** A laser scan exists (KSCST / Indian Digital Heritage) but is not public, and no measured plan is available online.
- **The modelling is feasible on this machine.** Blender 5.2.1 runs headless here and its glTF exporter supports Meshopt, Draco and GPU instancing. The GPU is an RTX 5090.
- **What I can build is an architecturally proportioned model, not a survey.** Massing, storeys, towers, halls, colonnades, courtyards and the tank will be real geometry at correct proportions. Figural sculpture and carving will be photographic texture, not carved geometry. Section 4 says exactly where that line falls.
- **Several facts now shown in the app are contested or wrong.** They are listed in section 7 and should be corrected whatever else is decided.

## 2. Audit of the existing project

| Area | What exists | Plan |
|---|---|---|
| Map | `KarnatakaMap3D.jsx`: extruded state outline (about 30 points), five pins, drei `OrbitControls` limited to tilt. Flat SVG fallback. | Keep as the entry point. Move it into a shared full-screen canvas so the camera can travel from map to monument. |
| Monument data | `monuments.json`, identical copies in frontend and backend. One record per monument: summary, history paragraphs, five facts, coordinates. No sub-components, no sources. | Keep. Add a separate components file per monument (section 5). Make one copy the source. |
| 3D components | Box-and-cylinder vignettes for the old landing flythrough, a 473-line procedural gopuram, sky, terrain, river. All currently unused. `HampiMonument.jsx` already has a GLB loader that normalises scale and enables shadows. | Retire the vignettes. Reuse the GLB loader pattern. |
| Camera | `OrbitControls` on the map; a scroll-driven spline camera (unused). | Replace with drei `CameraControls` (the `camera-controls` package is already installed). It does smooth `setLookAt` and fit-to-object moves, which the brief needs. |
| Popup and panels | `MonumentDetailModal` (history, facts, Wikipedia, chat, AI image). | Keep as the "read more" view. The new contextual panel reuses its chat component. |
| Images | Wikimedia photos hot-linked with credits (`photos.js`). AI images cached on disk by the backend. | Keep. Reference photos for modelling go in a new reference folder with a manifest. |
| Backend | FastAPI: monuments, Wikipedia summary (in-memory cache), chat (Gemini with offline fallback), AI image, nearby. Chat takes `monumentId` only. | Small additions only: a components endpoint and an optional `componentId` on chat. |
| Loaders | three 0.187 ships the Meshopt decoder, Draco and Basis (KTX2) transcoders. `meshoptimizer` is installed. | Use Meshopt + KTX2. KTX-Software (`toktx`) is not installed and is needed to encode KTX2. |
| Repository | `git` reports `bad object HEAD` in this copy. | Fix before implementation (fresh clone, then re-apply the working tree). |

## 3. Existing 3D assets found

Searched: Sketchfab (API, downloadable and non-downloadable), Wikimedia Commons 3D files, Open Heritage 3D, Smithsonian 3D.

| Monument | Result |
|---|---|
| Virupaksha, Hampi | Nothing usable. "Virupaksha Shrine" (Beau James, CC BY) is a small ruined shrine fragment, not the temple. Other Hampi scans are of different monuments (stone chariot, Lotus Mahal, Mahanavami Dibba). |
| Belur | **Usable.** [Chennakeshwara Temple Complex 3D](https://sketchfab.com/3d-models/chennakeshwara-temple-complex-3d-drone-video-413169b595f846e1a5fd278f8c8a551d), Perspectiv, CC BY, 325k faces, whole complex from drone video. Soft at close range. Several CC BY sculpture scans by the same author are labelled "Hoysaleshwara … Belur"; Hoysaleshwara is at Halebidu, so each needs checking before use. |
| Badami | Fragments only: two wall-panel scans (rakesh98, CC BY-NC-SA) and a carved platform at Cave 3 (Akhanda Setu, CC BY). |
| Gol Gumbaz | One model exists but is not downloadable. Reference only. |
| Mysore Palace | Three models exist, none downloadable. Reference only. |

Open Heritage 3D, Smithsonian 3D and Commons 3D hold nothing for any Karnataka site.

Generic "gopuram" models on Sketchfab are either AI-generated or not based on a real temple. I would not use them.

## 4. What "real 3D reconstruction" can honestly mean here

| Element type | How it would be made | Fidelity |
|---|---|---|
| Site layout, footprints | OpenStreetMap building outlines (measured, ODbL), published dimensions | High |
| Heights and storeys | Published figures where they exist; otherwise ratios measured from several photographs | Medium; unmeasured heights may be off by 5–10% |
| Towers, halls, walls, colonnades, steps, tank | Parametric Blender modelling, scripted and reproducible | High for form and silhouette |
| Repeated elements (pillars, parapet shrines, colonnade bays) | One detailed module each, instanced | High |
| Stone, plaster, brick surfaces | CC0 PBR texture sets (Poly Haven, ambientCG) | High |
| Facade sculpture, stucco figures, relief carving, paintings | Licensed photographs applied as textures, with credit | Reads correctly at mid distance; flat at close range |
| Individual sculptures | Only where a licensed scan of that exact object exists | Rare |

Two things would raise the ceiling, and both are your call:

1. **Scan data.** Requesting the KSCST / Indian Digital Heritage laser scan of Virupaksha, or commissioning on-site photogrammetry. Drone work at ASI sites needs a permit.
2. **Print sources.** Michell & Wagoner, *Vijayanagara: Architectural Inventory of the Sacred Centre* (2001) has the measured plans that are missing online.

I would also try one bounded experiment: photogrammetry of the east gopuram from the 267 openly licensed photos in its Commons category. Tourist photos sometimes reconstruct well and sometimes don't. If it works, it gives real surface geometry for the most important element. If it doesn't, nothing depends on it.

Every component in the model would carry two labels, shown in the UI:

- **Fabric:** original, restored, reconstructed or lost.
- **Model basis:** measured, derived from photographs, or inferred.

## 5. Technical design

**Scene and camera**

- One persistent full-screen canvas. The map and the monument are two scenes in it.
- Selecting a monument: the camera moves toward the pin, the view dissolves through the page colour while the model loads, then the camera pulls back to reveal the complex. This is a designed transition; the two scenes are at different scales.
- `CameraControls` for orbit, zoom and pan, with distance and angle limits, a reset button and named viewpoints stored per monument.

**Model format**

- One GLB per monument, loaded only when selected and disposed on exit.
- Each selectable component is a named node with a stable ID, for example `hampi.east-gopuram`.
- Meshopt geometry compression, KTX2 textures, GPU instancing for repeats.
- Blender build script kept in the repository so the model can be regenerated.

**Interaction**

- Hover: subtle outline and a single label.
- Click: outline stays, camera frames the component, the information panel opens.
- Exploration mode toggles hotspots and labels; off by default.
- Component list with previous and next.

**Component data schema** (one JSON file per monument)

`id`, `name`, `period`, `style`, `summary`, `description`, `significance`, `construction`, `culturalContext`, `facts[]`, `fabricStatus`, `modelBasis`, `images[]` (file, author, licence, source URL), `sources[]` (title, URL, page), `camera` (position, target), `order`.

**Backend changes**

- `GET /api/monuments/{id}/components`.
- `componentId` added to the chat request. The component record is added to the Gemini system prompt and to the offline fallback.
- No other backend changes.

**Design**

- Palette: warm ivory background, stone beige surfaces, charcoal text, muted bronze accent. This replaces the current red accent.
- The model fills the screen. Title and period top left; component list in a narrow left rail; information panel slides in from the right on selection; camera controls bottom centre; "Back to map" top left.
- Fraunces and Inter stay.

**Performance budget for one monument**

| Item | Target |
|---|---|
| Triangles on screen | 500k or fewer |
| Draw calls | 150 or fewer |
| GLB size | 25 MB or less |
| Textures | 2k maximum, KTX2 |
| Lighting | One shadow-casting sun, baked ambient occlusion |
| Rendering | On demand when the camera is still |
| Loading | Progress bar driven by real bytes loaded |

## 6. Monument-by-monument plan

### 6.1 Virupaksha Temple, Hampi (proof of concept)

**Reference material**

- Commons: root category [Virupaksha Temple](https://commons.wikimedia.org/wiki/Category:Virupaksha_Temple) (133 files). Main gopuram 267, all gopurams 128, remote views 76, from Hemakuta 61, pillars 52, reliefs 42, paintings 27, tank 68, Hampi Bazaar 128.
- Elevated views showing the whole complex: `Virupaksha_Temple_all_Gopuras,_Hampi.jpg`, `Virupaksha_Temple_as_seen_from_Matanga_Hill.jpg`, `Hampi,_India,_Aerial_view_of_Virupaksha_Temple,_Panorama_of_Hampi.jpg` (CC BY or CC BY-SA 4.0).
- Plans: none open. Longhurst 1917 site map (public domain) and a Hemakuta-area plan in Haak 2022 (CC BY).
- OpenStreetMap footprints, which I measured directly:

| Structure | Footprint (E–W × N–S) |
|---|---|
| Whole enclosure | about 190 × 97 m |
| East (main) gopuram | about 20 × 26 m |
| Inner gopuram | about 8 × 11 m |
| North gateway | about 19 × 17 m |
| Main shrine block | about 29 × 17 m |
| Hundred-column hall | about 35 × 24 m |
| Manmatha tank | about 60 × 45 m (Haak 2022 gives 50 × 37 m) |

**Existing 3D models:** none usable.

**Published dimensions**

- East gopuram: nine storeys, stone lower two, brick above. Height 49 to 52.6 m depending on source; I would use 50 m and say so.
- Inner gopuram: three storeys, 1510. Height not published.
- Ranga mandapa: five aisles, 38 pillars.
- Bazaar: about 730–750 m long. Width is disputed (10.6 m against about 32 m).

**Missing:** heights of everything except the east gopuram, courtyard dimensions, pillar spacing, the north gopuram's storey count. These would be derived from photographs and marked as such.

**Approach:** parametric Blender model on the OSM footprints. Gopuram tiers built from instanced parapet-shrine modules at the correct storey count and taper. Photographic textures for stucco and carving. Hemakuta hill and the first stretch of the bazaar as simplified context, labelled as context.

**Complexity:** about 45 named nodes; 450–650k triangles drawn, of which roughly 120k are unique geometry.

**Textures and assets:** five or six tiling PBR sets (granite ashlar, granite paving, whitewashed stucco, brick and plaster, ground, water) and six to ten credited facade photographs.

**Interactive components (15)**

| # | Component | Period | Fabric |
|---|---|---|---|
| 1 | East (main) gopuram | Disputed: 15th c. or after 1510; repaired 1837 | Restored, regularly repainted |
| 2 | Outer courtyard | Vijayanagara | Original |
| 3 | Hundred-column hall | 16th c. (weakly sourced) | Uncertain |
| 4 | Kitchen and water channel | Vijayanagara, undated | Original |
| 5 | Inner (Raya) gopuram | 1510, Krishnadevaraya | Original |
| 6 | Inner courtyard and cloister | Seen by Paes about 1520 | Original |
| 7 | Lamp pillar, flagpost and Nandi pavilion | Undated | Original, whitewashed |
| 8 | Ranga mandapa | 1509–10, Krishnadevaraya | Original |
| 9 | Ceiling paintings | Disputed: 16th c. or 19th-c. repaint | Repainted |
| 10 | Sanctum | 12th c. core, later enveloped | Original; interior not modelled (closed to visitors) |
| 11 | Pampa and Bhuvaneshvari shrines | Pre-Vijayanagara; Chalukyan doorway 11th–12th c. | Original |
| 12 | Pinhole chamber | Undated | Original |
| 13 | North (Kanakagiri) gopuram | 16th c.; tower restored early 19th c. | Restored |
| 14 | Manmatha tank and shrines | Pool 9th c.; formalised later | Original |
| 15 | Bazaar colonnade | 14th–16th c. | Damaged in the 2011–12 clearance |

**History sources:** Longhurst, *Hampi Ruins* (1917); Haak 2022 (two open-access papers); Fritz & Michell 2012 in *Archaeology*; V&A Greenlaw photographs (1856); in print, Fritz & Michell 2016, Verghese 2002, Dallapiccola 1997. The UNESCO and ASI sites blocked automated reading and need checking by hand.

**Review gates**

1. Proportion check: untextured massing on the measured footprints, viewed in the app. This is a checkpoint, not a deliverable.
2. Detailed gopurams and ranga mandapa.
3. Materials and lighting.
4. Interaction, information panels and historian.
5. Performance pass.

### 6.2 Gol Gumbaz, Vijayapura

- **References:** [Commons](https://commons.wikimedia.org/wiki/Category:Gol_Gumbaz) (152 files plus interior 50, towers 50, gateway 23). No aerial photographs.
- **Drawings:** the best of the five. Cousens, *Bijapur and its Architectural Remains* (1916, [archive.org](https://archive.org/details/in.ernet.dli.2015.48683)) has a measured ground plan, section, cornice details and tower details.
- **Dimensions (Cousens):** hall 135 ft 5 in square inside; 205 ft square including towers; dome 124 ft 5 in internal, 144 ft external; 198 ft 6 in to the apex; gallery 11 ft wide at 109 ft 6 in.
- **Existing models:** none downloadable.
- **Missing:** tower height, wall thickness, garden layout.
- **Approach:** direct modelling from the measured drawings. The geometry is regular, so accuracy can be high. Interior included (pendentives, gallery, cenotaph platform).
- **Complexity:** low to medium, about 250–350k triangles.
- **Components (10):** hall, dome, intersecting-arch pendentives, whispering gallery, corner towers, great cornice, cenotaph platform and canopy, crypt, unfinished north annexe, mosque, Naqqar Khana gateway.
- **Sources:** Cousens 1916 and his guide; ASI Dharwad Circle; UNESCO tentative list 5887; Varma et al. 2006 on the dome.

### 6.3 Chennakeshava Temple, Belur

- **References:** [Commons](https://commons.wikimedia.org/wiki/Category:Chennakesava_Temple,_Belur) (323 files; bracket figures 524, pillars 210, gopuram 219, interior 130).
- **Drawings:** UNESCO nomination annexes (INTACH measured drawings, 2020: floor plan, site plan, sections, pillar types). Copyright, so reference only. B. L. Rice's 1902 ground plan is public domain.
- **Dimensions:** enclosure 443.5 × 396 ft; main temple 178 × 156 ft; platform 1.28 m; wall top 6.63 m; 48 pillars; sanctum a 16-pointed star, 10.5 m across.
- **Existing models:** the CC BY drone scan of the complex.
- **Missing:** gopuram height; the lost tower (shown only in an 1868 photograph).
- **Approach:** hybrid. Drone scan for layout and context; main temple remodelled parametrically (the star plan is rule-based); photographic textures for the carved walls. The lost tower offered as an optional overlay marked hypothetical.
- **Complexity:** high, 600–800k triangles; the carved surfaces are the hard part.
- **Components (14):** main temple, platform and miniature shrines, perforated screens, bracket figures, navaranga pillars (Narasimha pillar), sanctum, lost tower, Kappe Chennigaraya, Viranarayana, Saumyanayaki, Andal shrine, stepped tank, east gopuram, lamp pillar.
- **Sources:** UNESCO dossier 1670 and supplementary inventory; Narasimhachar, Foekema, Dhaky, Evans (print).

### 6.4 Mysore Palace

- **References:** [Commons](https://commons.wikimedia.org/wiki/Category:Mysore_Palace): exterior 81, interior 214, gates 43, temples about 77. A very high-resolution east facade photograph (8055 px). No aerial category.
- **Drawings:** none found.
- **Dimensions:** about 245 × 156 ft; central tower about 145 ft, five storeys; main block three storeys; Durbar Hall about 47 × 13 m.
- **Existing models:** none downloadable.
- **Missing:** plans, rear and side elevations in detail, room layout.
- **Approach:** exterior first, parametric (the facade is symmetrical and repetitive). Footprint from OpenStreetMap. Interiors limited to the Durbar Hall, if at all.
- **Complexity:** medium to high, 500–700k triangles.
- **Components (12):** east facade and arcade, central tower and gilded dome, corner domes, Durbar Hall, Kalyana Mantapa, Ambavilasa hall, elephant gate, Jayamarthanda gate, north gates, Shveta Varahaswamy temple, Lakshmiramana temple, Trinayaneshvara temple.
- **Sources:** Mysore Palace Board site; Kashyap 2022; Star of Mysore heritage articles; higman.de on Henry Irwin.

### 6.5 Badami Cave Temples

- **References:** [Commons](https://commons.wikimedia.org/wiki/Category:Badami_Cave_Temples) with per-cave categories; a 12,000 px panorama of the cliff; stereo pairs.
- **Drawings:** Burgess's measured plans and sections of all four caves (1874 and 1880, public domain).
- **Dimensions:** published for every cave (for example Cave 3: verandah about 70 ft, depth 48 ft, height 15 ft).
- **Existing models:** fragments only; two are non-commercial.
- **Missing:** a measured plan of the stairs and terraces; any scan of the sculpture panels.
- **Approach:** cave interiors from the measured plans; cliff face sculpted by hand and labelled schematic. The site's value is its relief sculpture, which I cannot reproduce as geometry without scans.
- **Complexity:** medium for the caves; the cliff is the risk.
- **Components (14):** per the research: Cave 1 Nataraja, Durga chapel, Harihara and Ardhanarishvara, ceiling; Cave 2 Trivikrama and Varaha, ceiling; Cave 3 facade, Vishnu on Shesha, Varaha and the 578 inscription, Narasimha and Harihara, murals; Cave 4 Parshvanatha, Mahavira.
- **Sources:** Fergusson & Burgess 1880; Burgess 1874; MAP Academy; Sahapedia; UNESCO tentative list 5972.

**Suggested order after Hampi:** Gol Gumbaz, Belur, Mysore Palace, Badami. Badami is last because it has the highest risk of falling short of the brief.

## 7. Facts in the app that need correcting

| Monument | Current text | Finding |
|---|---|---|
| Gol Gumbaz | "Second largest unsupported masonry dome … surpassed only by St. Peter's" | Does not hold: the Pantheon (44 m) and St Peter's (41.6 m) are both larger than about 38 m. The defensible claim is the largest floor area under a single dome (Cousens). |
| Gol Gumbaz | Architect and dates | "Yaqut of Dabul" is ASI's attribution; no inscription names an architect. Death date 1656 or 1657. |
| Hampi | "Shrine origins trace to 7th century" | Not supported by the sources read. First inscription 1199; cult dated to the 12th century, one shrine possibly about 800. |
| Hampi | "16th-century … mural paintings" | Disputed. Michell treats them as a 19th-century repaint. |
| Hampi | Bazaar "700 metres" | Sources give 730–750 m. |
| Belur | "42 Madanikas" | Sources give 38 surviving outside, or 44, or 48. |
| Belur | Pillar "42 feet" | Unverified. |
| Belur | "103 years" to complete | Not found in any source read. |
| Badami | Nataraja's arms form "any … Bharatanatyam gesture" | Not in the sources read; needs a citation or removal. |
| Mysore | Bulb count 97,000 | Official figure; others say 95,000 to 100,000. Fine if attributed. |

## 8. Decisions needed before implementation

1. **Fidelity.** Is the level described in section 4 acceptable for the Hampi proof of concept?
2. **Licensing.** Is the project non-commercial? That decides whether NC-licensed assets can be used. Photographic textures from CC BY-SA photos would make the model's textures share-alike.
3. **Downloads and installs.** Approval to add tooling (KTX-Software, `@gltf-transform/cli`) and to download CC0 texture sets and openly licensed reference photographs into the project. I will list file names, sources and sizes before downloading.
4. **Sources.** Can you supply print sources or your own photographs, and do you want to pursue the KSCST scan?
5. **Project location.** This session's folder is temporary, and git in this copy is broken. Both should be fixed before a build of this size.
