# JIJA$ Widgets

Página pública que muestra solo estadísticas de Jija$ Control (sin nombres).

- `data/estadisticas.json`: lo sube la PC cada 10 min (`publicar_estadisticas.py`). Solo números.
- `api/stats.js`: devuelve las estadísticas (público, sin nombres).
- Los commits que solo cambian `data/` no vuelven a desplegar (vercel.json `ignoreCommand`).
