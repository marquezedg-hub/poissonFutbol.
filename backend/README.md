# Backend de Poisson Fútbol

Este servicio consulta API-Football desde el servidor. La clave nunca se coloca en el navegador ni en el repositorio.

## Preparación
1. Crear una cuenta en Cloudflare y abrir **Workers & Pages**.
2. Crear un Worker llamado `poisson-futbol-api`.
3. Publicar el contenido de `worker.js` como Worker.
4. En Settings → Variables and Secrets → Add → Secret, crear `API_FOOTBALL_KEY` y pegar allí la clave privada de API-Football.
5. Probar `https://NOMBRE-DEL-WORKER.NOMBRE-DE-CUENTA.workers.dev/api/health`.

## Rutas
- `GET /api/fixtures?date=YYYY-MM-DD`: partidos del día agrupables por competición.
- `GET /api/analyze?fixture=ID`: estadísticas de ambos equipos dentro de la misma competición y temporada, y cálculo Poisson.

## Reglas de datos
- Nunca mezcla estadísticas de competiciones distintas.
- El análisis usa el ID de competición, temporada e IDs oficiales de ambos equipos.
- Usa estadísticas local/casa del local y fuera del visitante.
- Si faltan datos o partidos suficientes, devuelve error explicativo; no inventa estadísticas.
- Cachea calendario 5 minutos y estadísticas 6 horas para reducir consumo de cuota.
- Conserva las fórmulas del motor Poisson Original 1.0.

## Nota
El frontend de GitHub Pages es estático. Este Worker es necesario para consultar API-Football sin exponer la clave. El dominio `workers.dev` se configura en la cuenta del propietario; no se puede inventar desde este repositorio.
