# PULP — frontend

A 3D storefront for a juice bar and café. The cup is generated in code (no `.glb`
to download), and the drink you build in the panel is the drink you see in the
glass: each ingredient takes a share of the cup and the bands, the percentages,
the price and the nutrition all come from one piece of state.

Stack: **Vite + React + react-three-fiber (three.js) + zustand**. The backend is
a separate Django app that only serves JSON.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
```

It works with no backend at all — `src/api/client.js` falls back to the sample
menu in `src/data/mock.js` and the nav shows "sample menu" instead of "live
menu". Point it at Django by running `manage.py runserver` on port 8000; the
Vite dev server proxies `/api` there, so there is no CORS setup in development.

```bash
npm run build        # -> dist/
npm run preview      # serve dist/ locally
```

## What lives where

| Path | Job |
| --- | --- |
| `src/store.js` | The recipe, and the only place it lives. `selectLayers` turns it into bands; `selectTotals` into price and nutrition. |
| `src/three/cupProfile.js` | The cup's shape as maths — the outline that gets spun into a solid. |
| `src/three/Cup.jsx` | Glass, liquid bands, bubbles, straw. |
| `src/three/Scene.jsx` | The canvas, lighting, camera shots per section, and the floating percentage tags. |
| `src/scrollState.js` | Scroll position kept outside React so scrolling never triggers a re-render. |
| `src/ui/*` | The regular DOM: nav, hero, story, builder panel, menu cards. |
| `src/api/client.js` | Every call to Django, each with a mock fallback. |

Two ideas carry most of the 3D:

**The cup is a lathe.** `cupProfile()` returns a 2D outline; three.js spins it
around the Y axis into a cup with real wall thickness. A few kilobytes of maths
instead of a model file.

**Layers are clipped, not rebuilt.** Every band shares one full-height liquid
mesh and shows only its slice of it, using two horizontal clipping planes.
Animating a band is sliding two numbers, so changing the recipe never rebuilds
geometry. This is also why the cup sits at the world origin and only spins
around Y — the planes are in world space, and moving the cup would slice it at
the wrong height. The camera travels instead (`SHOTS` in `Scene.jsx`).

## The API contract

`GET /api/menu/ingredients/` — a list (or DRF's `{"results": [...]}`):

```json
{ "id": 1, "slug": "orange", "name": "Valencia Orange", "category": "base",
  "color": "#FF8A1E", "price": "1.20", "kcal": 45, "sugar_g": 9.0,
  "protein_g": 0.7, "vitamin_c_mg": 50, "note": "Pressed the same morning." }
```

`category` must be one of `base`, `fruit`, `boost` — the builder groups by it.
Nutrition figures are **per 100 ml**; the frontend weights them by each layer's
share of the chosen size.

`GET /api/menu/drinks/` — the signature presets:

```json
{ "id": 1, "slug": "sunrise", "name": "Sunrise", "tagline": "Orange, mango…",
  "items": [{ "ingredient": 1, "parts": 4 }, { "ingredient": 10, "parts": 3 }] }
```

`POST /api/orders/` — sends `{ "size": "M", "items": [{ "ingredient": 1, "parts": 4 }] }`
and expects `{ "id": 1234, "status": "queued" }` back. The browser's price is
for display only; recompute it server-side. The CSRF cookie is read and sent
automatically if it is present.

## Deploying

`npm run build` writes `dist/`. Either serve it as static files from Django (add
`dist/assets` to `STATICFILES_DIRS` and render `dist/index.html` from a
`TemplateView`), or host it separately and set `VITE_API_BASE` to the Django
origin — in which case Django needs `django-cors-headers`.
