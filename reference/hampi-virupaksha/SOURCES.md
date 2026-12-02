# Virupaksha Temple, Hampi: references for the 3D model

This folder holds what the model was built from. Nothing here is a survey of the
temple; no measured plan or open 3D scan was found. The model is a study model
whose layout is measured from OpenStreetMap and whose heights and details are
estimated, as recorded part by part in
`frontend/src/data/components/hampi-virupaksha.json` (`modelBasis`, `modelNote`).

## Files

| File | What it is |
| --- | --- |
| `osm_footprints.json` | 164 building and wall outlines from OpenStreetMap, converted to local metres (origin 15.33501 N, 76.45917 E; x east, y north). © OpenStreetMap contributors, ODbL 1.0. |
| `model_manifest.json` | Written by the build: triangles and bounding box for each part of the exported model. |

## How each kind of dimension was obtained

| Label in the data | Meaning |
| --- | --- |
| `measured` | Footprint taken from the OpenStreetMap outline. Heights are still estimated unless a published figure is quoted. |
| `photo` | Proportions estimated from the photographs listed below. |
| `inferred` | Position or form deduced from written descriptions. Schematic. |

## Written sources

- A. H. Longhurst, *Hampi Ruins Described and Illustrated* (1917). https://archive.org/details/HampiRuins
- Haak, *Religions* 13(6):569 (2022). https://www.mdpi.com/2077-1444/13/6/569
- Haak, *Histories* 2(3):23 (2022). https://www.mdpi.com/2409-9252/2/3/23
- J. M. Fritz and G. Michell, "Living Heritage at Risk", *Archaeology* (Nov/Dec 2012). https://archaeology.org/issues/november-december-2012/letters-from/india-living-heritage-at-risk/
- Victoria and Albert Museum, record for A. J. Greenlaw's 1856 photograph. https://collections.vam.ac.uk/item/O140030/hampi-vijayanagar-bellary-district-virupaksha-photograph-greenlaw-alexander-john/
- Google Arts & Culture (Archaeological Survey of India), Virupaksha Temple. https://artsandculture.google.com/story/PwVB2aUlJBbNLA
- Wikipedia, "Hampi" and "Virupaksha Temple, Hampi". https://en.wikipedia.org/wiki/Hampi , https://en.wikipedia.org/wiki/Virupaksha_Temple,_Hampi
- hampi.in visitor guide (not a scholarly source; used for the list of what stands in each court). https://hampi.in/virupaksha-temple

## Points on which the sources disagree

These are reported as disagreements in the app, not resolved.

| Subject | Views |
| --- | --- |
| Height of the east gopuram | 49 m (Google Arts & Culture), 50 m (Wikipedia), 52 m, 52.6 m. The model uses 50 m. |
| Storeys of the east gopuram | Nine in most sources; ten in the V&A record. |
| Builder and date of the east gopuram | Krishnadevaraya (Longhurst, Wikipedia); "no earlier than 1510" (V&A); 1442 (Google Arts & Culture). An attribution to Proluganti Tippa under Devaraya II could not be traced to a scholarly source. |
| Date of the ceiling paintings | 14th and 16th century (Wikipedia, temple article); a 19th-century renovation (George Michell, via Wikipedia's Hampi article). |
| Bazaar street | Length about 730 to 750 m; width about 35 yards (Longhurst) or 10.6 m elsewhere. |
| Manmatha tank | 57 by 37 m on OpenStreetMap; 50 by 37 m in Haak. |

## Photographs used to estimate proportions and shown in the app

All are on Wikimedia Commons and are loaded from there, not copied into this
repository. Each is credited beside the picture in the app.

| File on Commons | Author | Licence |
| --- | --- | --- |
| Virupaksha Temple Front, Hampi.jpg | V Adithya Kamath | CC BY-SA 4.0 |
| Virupaksha Temple all Gopuras, Hampi.jpg | V Adithya Kamath | CC BY-SA 4.0 |
| Complex of Virupaksha Temple, Hampi (04).jpg | iMahesh | CC BY-SA 4.0 |
| 100-columned Hall.jpg | Honeycake26 | CC BY-SA 4.0 |
| Inner Eastern three storied Gopuram with Virupaksha temple in the background at Hampi.jpg | Amitabha Gupta | CC BY 4.0 |
| Ornate pillared mantapa at the Virupaksha temple in Hampi.jpg | Dineshkannambadi | CC BY-SA 3.0 |
| Virupaksha - Inner Court.jpg | Ingo Mehling | CC BY-SA 4.0 |
| Inside of Virupaksha Temple housing the main city deity.jpg | Albert Paul | CC BY-SA 4.0 |
| Virupaksha - Mandapa Ceiling.jpg | Ingo Mehling | CC BY-SA 4.0 |
| Virupaksha - Main Shrine - Roof - 1.jpg | Ingo Mehling | CC BY-SA 4.0 |
| Mantapa in Pampa Devi-Bhuvaneshwari shrine within the Virupaksha temple complex at Hampi.JPG | Dineshkannambadi | CC BY-SA 3.0 |
| Pin hole image Sree Virupaksha temple Hampi.jpg | Rama Warrier | CC BY-SA 4.0 |
| Virupaksha - Kanakagiri Gopuram.jpg | Ingo Mehling | CC BY-SA 4.0 |
| MANMATHA TANK, VIRUPAKSHA TEMPLE.jpg | JAGANNATH MAHAPRABHU 2006 | CC BY-SA 4.0 |
| Virupaksha - Shrines at Tank - 1.jpg | Ingo Mehling | CC BY-SA 4.0 |
| Ariel view of the hampi bazzar..jpg | Srikar.agnihotram | CC BY-SA 3.0 |

Also consulted for proportions only: "Virupaksha Temple as seen from Matanga Hill.jpg"
(Surobinda, CC BY-SA 4.0), "Hampi, India, Aerial view of Virupaksha Temple, Panorama of
Hampi.jpg" (Vyacheslav Argenberg, CC BY 4.0), "Virupaksha - Hemakuta Hill - 3.jpg"
(Ingo Mehling, CC BY-SA 4.0), "River side entrance.jpg" (Navind1510, CC BY-SA 4.0).

## Rebuilding the model

The model is generated by a script, so every dimension can be traced and changed.

```
blender -b --factory-startup -P tools/blender/hampi_virupaksha/build.py
```

Requires Blender 5.x. It writes `frontend/public/models/hampi-virupaksha.glb`
(Meshopt-compressed, about 1.9 MB, 126,504 triangles) and `model_manifest.json`.
Add `-- --render preview.png` for check renders.

## Not yet done

- Surface textures and carved detail. The model is untextured.
- Interiors, including the painted ceiling and the sanctum.
- The outlying shrines on Hemakuta hill and the full length of the bazaar.
