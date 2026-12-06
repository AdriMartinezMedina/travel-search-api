# Despliegue de Travel Search API

## Demo pública en Vercel

Vercel no tiene runtime de Java, pero su **Container runtime** ejecuta cualquier imagen a partir de un `Dockerfile`.
El proyecto usa el mismo [`Dockerfile`](../Dockerfile) que en local:

- Variables del proyecto en Vercel: `PORT=8080`, `SPRING_H2_CONSOLE_ENABLED=false` y las que crea la integración de
  **Neon** (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`...).
- Vercel reparte las peticiones entre **varias instancias** del contenedor, así que la base de datos es PostgreSQL
  compartida (Neon): una reserva hecha en una instancia se encuentra desde cualquier otra.
  `DatabaseUrlEnvironmentPostProcessor` convierte `DATABASE_URL` (`postgresql://usuario:clave@host/bd`) en la
  configuración JDBC de Spring. Las consultas van por el pooler (host `-pooler`, sin sentencias preparadas en el
  servidor) y Flyway por la conexión directa (`DATABASE_URL_UNPOOLED`), porque su cerrojo es de sesión.
- Al arrancar, Flyway aplica las migraciones pendientes (una sola vez aunque arranquen varias instancias) y la semilla
  rellena solo los días que falten de la ventana de 60 días, con un cerrojo (`pg_advisory_xact_lock`) para que dos
  instancias no los creen a la vez. Así siempre hay vuelos para los próximos 60 días sin duplicar nada.
- Sin `DATABASE_URL` (local, tests) todo sigue igual: H2 en memoria con el mismo esquema de Flyway.
- **Reinicio diario** (04:00 UTC, `.github/workflows/demo-reset.yml`): `POST /api/demo/reset` con la cabecera
  `x-demo-reset-token` borra reservas, vuelos y hoteles y vuelve a crear los datos de ejemplo en una sola transacción.
  Solo existe si el proyecto de Vercel tiene `DEMO_RESET_TOKEN` (si no, 404) y no aparece en Swagger; el mismo valor va
  en el secreto `DEMO_RESET_TOKEN` del repositorio. También se lanza a mano desde la pestaña Actions.
- La imagen define `SERVER_FORWARD_HEADERS_STRATEGY=framework` para respetar `X-Forwarded-Proto` y `X-Forwarded-Host`
  del proxy: así la URL del servidor en Swagger es `https://` y el botón "Try it out" funciona desde la página segura.
- El primer acceso tras un rato sin uso tarda unos segundos (arranque de la JVM y carga de datos).
- Cada push a `master` (al publicar una versión) despliega en producción. Las demás ramas no despliegan
  (`git.deploymentEnabled` en `vercel.json`): el plan Hobby permite 100 despliegues al día para toda la cuenta y el
  04/12/2026 las vistas previas lo agotaron. Para una vista previa puntual, `vercel` desde la CLI. Además, como
  los dos proyectos de Vercel (`travel-search-api` y `travel-search-web`, carpeta `frontend/`) salen de este repo, cada
  uno se salta el build (`ignoreCommand`) si el commit no toca su parte: la API, si solo cambia `frontend/`; la web, si
  no cambia `frontend/`. Ver
  [CONTRIBUTING.md](../CONTRIBUTING.md).
- **Limpieza de imágenes** (`.github/workflows/vercel-image-cleanup.yml`): cada despliegue deja una imagen en el
  Vercel Container Registry y Vercel no borra las antiguas, que acaban llenando el espacio del plan. Tras cada push a
  `master` espera a que ese commit esté en producción y borra las imágenes más antiguas que la de producción (las más
  nuevas, de previews, se conservan). Corre también los lunes a las 05:00 UTC y a mano desde Actions. Necesita el
  secreto `VERCEL_TOKEN` (token de Vercel con acceso al equipo); sin él no hace nada.

## Consola web (frontend)

La aplicación Angular de [`frontend/`](../frontend) es estática y se despliega como **otro proyecto de Vercel** sobre
el mismo repositorio:

- *Root Directory*: `frontend`. El resto lo toma de [`frontend/vercel.json`](../frontend/vercel.json): `npm run build`
  y salida en `dist/frontend/browser`.
- *Rewrites*: `/api/*`, `/actuator/*` y `/v3/api-docs` van a `https://travel-search-api.vercel.app`; cualquier otra
  ruta, a `index.html` (rutas de la SPA). Para el navegador todo es el mismo origen, así que el API no necesita CORS.
- Si el API cambia de dominio, basta con cambiar esas tres *rewrites* y `apiPublicUrl` en
  `frontend/src/environments/environment.ts` (enlaces a Swagger UI y al contrato OpenAPI).
- La CI (job `web`) comprueba formato, pasa los tests y hace el build de producción en cada *push*.

## Local

```bash
./mvnw spring-boot:run                      # http://localhost:8080
docker build -t travel-search-api . && docker run -p 8080:8080 travel-search-api
cd frontend && npm install && npm start     # consola web en http://localhost:4200
```

## Producción real

Para datos reales usa PostgreSQL: con `DATABASE_URL=postgresql://...` (como en la demo) o con las propiedades
estándar de Spring (`SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`), que tienen
prioridad. Desactiva la semilla (`APP_SEED_ENABLED=false`). El esquema lo gestiona Flyway
(`src/main/resources/db/migration`); Hibernate solo lo valida (`ddl-auto=validate`), así que cada cambio de las
entidades va en una migración nueva `V<n>__descripcion.sql`.
