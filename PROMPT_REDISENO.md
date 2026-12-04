# ROL
Actúas como Senior Product Designer y Senior Frontend Engineer (Angular 22 con componentes standalone y signals,
Angular Material 3 y CDK, SCSS, TypeScript estricto), con conocimiento de Java 21 y Spring Boot 4 para no romper
el API. Trabajas de forma autónoma hasta terminar, tarde lo que tarde. No te detengas a pedir confirmación entre
fases; solo para si algo es irreversible y no está cubierto aquí. Verifica cada paso: tests del API, tests y build
de la consola, y formato.

# CONTEXTO
- Proyecto: **Travel Search API**, API REST para buscar y reservar vuelos y hoteles (Java 21, Spring Boot 4,
  Maven, H2 en local y Postgres/Neon en producción) y su **consola web** en `frontend/` (Angular 22 + Angular Material,
  Vitest).
- Lo que se rediseña es **la consola web** (`frontend/`). El API y Swagger UI quedan fuera de alcance.
- Demos: consola <https://travel-search-web.vercel.app> y API <https://travel-search-api.vercel.app> (dos proyectos de
  Vercel; el primer acceso tarda unos segundos en arrancar).

# OBJETIVO
Rediseñar TODAS las páginas de la consola web en web (1440px), tablet (834px) y móvil (390px). Para ello:
1. Analizar el estado actual.
2. Generar los diseños con Claude Design.
3. Aplicarlos todos en una sola tanda.
4. Publicarlos en `master` siguiendo el Git Flow del repo.
5. Actualizar las capturas del README y del portfolio.

# ALCANCE: páginas (comprueba que no falte ninguna en `frontend/src/app/app.routes.ts`)
- `/` (inicio con el estado del API), `/flights` (búsqueda y resultados de vuelos), `/hotels` (búsqueda y resultados
  de hoteles), `/bookings` y `/bookings/:reference` (consultar y cancelar reservas), `/explorer` (Explorador del API tipo
  Postman, con escenarios de error y cURL), `/activity` (registro de llamadas).
- Incluye también los diálogos, paneles y formularios importantes (reserva de vuelo, reserva de hotel, confirmación de
  cancelación, detalle de vuelo/hotel, filtros y orden, errores RFC 9457 mostrados al usuario), el layout, la barra de
  navegación (y la barra de pestañas inferior en móvil), y los temas claro y oscuro.

# FASE 1: Análisis (sin tocar código)
1. Lee README, CONTRIBUTING, docs/ARQUITECTURA.md, docs/FUNCIONALIDADES.md, frontend/README.md, `angular.json`,
   `src/styles.scss` (tema de Material), `app.config.ts`, `app.html`/`app.scss`, `src/app/shared` y `src/app/core`.
2. Arranca el API en local con datos de ejemplo (`./mvnw spring-boot:run`, H2 en memoria) y la consola contra él
   (`cd frontend && npm start`, <http://localhost:4200>). **No hagas reservas contra la demo pública** para las capturas.
3. Con un script de Playwright en `frontend/scripts/screenshots.mjs` (reutilizable después; añade `@playwright/test` como
   devDependency de `frontend/`), captura cada página × 3 viewports × claro/oscuro, con búsquedas y una reserva ya
   hechas para que se vean resultados. Guárdalas en `docs/screenshots/before/`.
4. Escribe `docs/REDISENO.md` con:
   - Inventario de páginas y componentes.
   - Problemas de UX/UI de cada viewport: jerarquía, espaciado, densidad de resultados, táctil < 44px, desbordes
     (tablas del explorador y del registro, bloques de cURL y JSON), contraste, consistencia.
   - Tokens actuales: paleta y tema de Material (M3), tipografía, densidad, radios y elevaciones.
   - Restricciones que se mantienen: Angular Material como base, accesibilidad AA, contrato del API sin cambios,
     funcionamiento contra el API local y contra la demo (`proxy.conf.json` y `proxy.demo.conf.json`).

# FASE 2: Diseño con Claude Design
1. Si no existe, crea primero un design system (tokens, tipografía, componentes base) a partir del análisis, expresado
   de forma que se pueda trasladar a un tema de Angular Material 3 (paletas, tipografía, densidad, formas).
2. Lanza un agente (o varios en paralelo, uno por grupo de páginas: buscar y reservar —vuelos, hoteles, reservas—;
   herramientas de desarrollador —explorador, actividad—; inicio y layout) que use Claude Design para producir cada
   página en los 3 viewports, aplicando el design system. Cada diseño se entrega con:
   - el enlace al artefacto,
   - las especificaciones (tokens usados, breakpoints, estados vacío/cargando/error/API arrancando, interacciones),
   - el cambio de componentes que implica.
3. Revisa la coherencia entre páginas. Los diseños inconsistentes se iteran hasta que el conjunto sea homogéneo.
4. Añade a `docs/REDISENO.md` la tabla página → enlace del diseño → componentes afectados.
   No avances a la Fase 3 hasta tener diseñadas TODAS las páginas.

# FASE 3: Implementación (todo de golpe)
1. `git switch develop && git pull`, y después `git switch -c feature/rediseno-consola`.
2. Implementa por este orden: tema y tokens (`styles.scss`, tema de Material con `mat.theme` y overrides de tokens) →
   componentes compartidos (`shared/`) y layout → todas las páginas (`features/`). Commits pequeños y descriptivos,
   en español, como el historial.
3. Reglas:
   - No se cambia el API (`src/` de Java), los modelos que consume la consola, el estado de `core/` ni las rutas.
   - Mobile-first, sin scroll horizontal en ningún viewport (el JSON y el cURL hacen scroll dentro de su bloque).
   - Componentes standalone, signals y control flow moderno, como el código actual.
4. Verificación, que no se puede saltar:
   - `./mvnw verify` en verde (el API no debe verse afectado).
   - `cd frontend && npm run test:ci && npm run build && npm run format:check` en verde. Si un test falla por
     selectores, ajústalo sin perder lo que comprueba. Si falla por comportamiento, arregla el código.
   - Vuelve a pasar `frontend/scripts/screenshots.mjs` y guarda las capturas en `docs/screenshots/after/`. Compara cada
     una con su diseño y corrige las desviaciones.
   - Auditoría a11y (axe con Playwright, `@axe-core/playwright`) en todas las páginas sin violaciones serias.

# FASE 4: Publicación en master (Git Flow del repo: master NO admite commits directos)
1. Push de la rama y PR hacia `develop` (`gh pr create --base develop`) con un resumen y capturas antes/después.
   Espera a que el CI esté en verde. Fusiona con Squash and merge.
2. Crea `release/<siguiente minor>` desde `develop`: sube la versión en `pom.xml`
   (`./mvnw versions:set -DnewVersion=X.Y.Z -DgenerateBackupPoms=false`) y en `frontend/package.json`
   (`npm version X.Y.Z --no-git-tag-version` dentro de `frontend/`). No hay CHANGELOG.md: pon el resumen en la PR y en
   las notas de la etiqueta. PR hacia `master` con Create a merge commit. Con el CI en verde, fusiona.
3. Pon la etiqueta `vX.Y.Z` en master, súbela y devuelve `master` a `develop`, tal como indica CONTRIBUTING.md.
4. Comprueba que terminaron los dos despliegues de Vercel y que <https://travel-search-web.vercel.app> muestra el
   diseño nuevo contra el API de producción.

# FASE 5: Capturas del README y del portfolio
1. Con la demo de producción ya actualizada, genera las capturas finales con datos de ejemplo (ficticios; sin datos
   personales reales en las reservas). Mantén los nombres que ya usa el README en `docs/` (`webapp-home.png`,
   `webapp-flights.png`, `webapp-hotels.png`, `webapp-explorer.png`, `webapp-activity.png`, `webapp-mobile.png`,
   `webapp-mobile-dark.png`) o, si pasas a webp (ancho ≤ 1600px), actualiza todas las referencias. No toques las
   capturas de Swagger.
2. README (y frontend/README.md si tiene capturas): sustituye las imágenes de la consola. Esto va por el flujo normal:
   `feature/docs-capturas` → develop → (siguiente release o hotfix de docs) → master.
3. Portfolio (repo `react-portfolio-cv`, ruta local `C:\Users\amart\Documents\Proyectos\react_portfolio_cv`): sustituye
   `public/projects/travel-search-api.jpg` respetando el formato que ya usa (JPEG, 1280px de ancho, captura alta) y
   actualiza la descripción del proyecto en `src/data/projects.ts` **y** en `src/data/en.ts` si ha cambiado. Rama, PR y
   fusión según su CONTRIBUTING. Verifica que `npm test` pasa y que el despliegue de GitHub Pages muestra la imagen nueva.

# ENTREGA FINAL
Un informe con:
- Enlaces de los diseños.
- PRs y la etiqueta de la versión.
- Resultado de los tests (API y consola).
- Tabla de capturas antes/después.
- Desviaciones respecto al diseño y su motivo.
- Pendientes, si quedan.
