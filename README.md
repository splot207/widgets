# JIJA$ Widgets

Página con usuario y contraseña que muestra solo estadísticas de Jija$ Control (sin nombres).

- `data/estadisticas.json`: lo sube la PC cada 10 min (`publicar_estadisticas.py`). Solo números.
- `api/`: login (cookie HttpOnly firmada), stats (solo con sesión), logout.
- El usuario y la contraseña NO están en el código: van en las variables de Vercel `JIJAS_USER` y `JIJAS_PASS`.
- Los commits que solo cambian `data/` no vuelven a desplegar (vercel.json `ignoreCommand`).
