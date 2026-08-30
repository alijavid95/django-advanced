# django-advanced

Advanced Django course project.

## PULP — 3D juice bar storefront

`frontend/` holds a React + three.js storefront for a juice bar and café: a
procedurally generated cup where the drink you build in the panel is the drink
you see in the glass — each ingredient takes a share of the cup, and the bands,
percentages, price and nutrition all come from one piece of state.

- **Running it and the API contract:** [`frontend/README.md`](frontend/README.md)
- **راهنمای فارسی (توضیح کد و اتصال به جنگو):** [`RAHNAMA.md`](RAHNAMA.md)

```bash
cd frontend && npm install && npm run dev
```

It runs standalone against sample data, so the Django API can be built
afterwards. Django serves JSON only; the endpoints it needs are listed in
`frontend/README.md`.
