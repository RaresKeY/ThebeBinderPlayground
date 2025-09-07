# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

# NOTES — React + Vite + Thebe (Binder-backed) Demo

## Stack
- React + Vite (Node >= 20.19; we use Node 22 via nvm)
- Thebe **UMD** bundle loaded **locally** from `/public/vendor/thebe`
- Backend: **mybinder.org** spawns a temporary **Jupyter kernel** from a **public GitHub repo**
- Data flow: Thebe transforms `<pre data-executable>` → sends code to Binder kernel → renders outputs inline

## Layout
```
myapp/
├─ public/vendor/thebe/      # local Thebe UMD assets (index.js, thebe.css)
└─ src/
   ├─ App.jsx                # imports ThebeBinderDemo
   ├─ ThebeBinderDemo.jsx    # component (from canvas)
   └─ main.jsx               # StrictMode optional
```

## One-time setup
```bash
# Node 22 (required by Vite 7)
nvm install 22 && nvm use 22
echo 22 > .nvmrc

# Thebe UMD (local, no CDN)
mkdir -p public/vendor/thebe
curl -L https://unpkg.com/thebe@0.9.3/lib/index.js  -o public/vendor/thebe/index.js
curl -L https://unpkg.com/thebe@0.9.3/lib/thebe.css -o public/vendor/thebe/thebe.css
```
