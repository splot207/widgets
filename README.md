# JIJA$ Widgets

Página pública que muestra solo estadísticas de Jija$ Control (sin nombres).

- `data/estadisticas.json`: lo sube la PC cada 10 min (`publicar_estadisticas.py`). Solo números.
- `api/stats.js`: devuelve las estadísticas (público, sin nombres).
- Los commits que solo cambian `data/` no vuelven a desplegar (vercel.json `ignoreCommand`).

## Oficina virtual (`oficina-web/`)

Oficina 3D del equipo, solo con estadísticas (sin nombres, montos, chats ni links).

Proyecto de Vercel aparte, con esa carpeta como raíz. Rutas desde `oficina-web/`:

- `public/oficina/`: la página. `app.js` se arma desde `src/` con
  `npx esbuild src/app.js --bundle --minify --target=es2021 --format=iife --legal-comments=eof --outfile=public/oficina/app.js` (necesita `three`).
- `data/oficina.json` (raíz del repo) en la rama `datos`: lo sube Jija$ Control cada 2 min si algo cambió (`oficina.py`). Esa rama no se despliega.
- `api/ws.js`: sala multijugador (WebSocket). Todo en memoria, sin guardar nombres ni IP.
- `src/muneco.js` (personajes y ropa), `src/red.js` (conexión), `src/juegos.js` (Tetris y Culebra).
- `api/oficina.js`: devuelve ese archivo. Si falla, la página usa `public/oficina/datos.json`.
