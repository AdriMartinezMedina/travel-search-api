# Travel Search · Consola web

Aplicación web para **usar y probar** [Travel Search API](../README.md): buscar y reservar vuelos y hoteles como lo
haría un cliente y, a la vez, ver cada petición que se hace al API.

🌐 **En vivo:** [travel-search-web.vercel.app](https://travel-search-web.vercel.app)

![Consola web: inicio con el estado del API](../docs/webapp-home.png)

Hecha con **Angular 22** (componentes *standalone*, *signals*, *zoneless*, control de flujo `@if`/`@for`),
**TypeScript** estricto y **Angular Material 3**, con tests unitarios en **Vitest**.

## Qué incluye

| Página | Qué hace | Endpoints |
| --- | --- | --- |
| **Inicio** | Estado del API en vivo (`/actuator/health`), accesos rápidos, endpoints y reglas de negocio | `GET /actuator/health` |
| **Vuelos** | Búsqueda por ruta, día, pasajeros y precio; orden por precio, duración u hora; reserva con disponibilidad comprobada al momento | `GET /api/flights/search`, `GET /api/flights/{id}`, `POST /api/bookings/flights` |
| **Hoteles** | Búsqueda por ciudad, fechas, huéspedes, habitaciones, estrellas y precio; reserva con aviso de capacidad | `GET /api/hotels/search`, `GET /api/hotels/{id}`, `POST /api/bookings/hotels` |
| **Reservas** | Consulta por localizador, detalle tipo billete, cancelación con confirmación y JSON de la respuesta. Recuerda las reservas hechas desde el navegador | `GET` y `DELETE /api/bookings/{reference}` |
| **Explorador del API** | Consola tipo Postman: cualquier endpoint con sus parámetros, cuerpo JSON, estado, tiempo, cabeceras, cuerpo de la respuesta y comando cURL. Trae escenarios de error listos (400, 404, 409) | Todos |
| **Actividad** | Registro de todas las llamadas de la sesión (método, URL, estado, tiempo, cuerpos), con filtro de errores | — |

Además:

- **Errores del API bien mostrados**: los *problem details* (RFC 9457) se convierten en avisos claros y los errores
  de validación (`400`) aparecen debajo de cada campo del formulario.
- **Búsquedas enlazables**: los filtros van en la URL (`/flights?origin=PMI&destination=MAD&date=…`).
- **Arranque en frío de la demo**: si el API tarda en despertar, la app lo indica y reintenta sola.
- **Tema claro y oscuro**, diseño *responsive* y accesible (navegación por teclado, `aria-*`, enlace para saltar al contenido).
- **Versión móvil**: en el teléfono, barra de pestañas inferior, búsquedas que se pliegan en un resumen, selector de endpoints en una hoja inferior y la actividad en tarjetas.
- **Versión tablet**: entre 600 y 960 px, la navegación pasa a un *rail* lateral con iconos y las páginas se reorganizan (billete en dos columnas, hoteles de dos en dos, columna de reservas más estrecha).

| Vuelos | Hoteles |
| --- | --- |
| ![Búsqueda de vuelos en la consola web](../docs/webapp-flights.png) | ![Búsqueda de hoteles en la consola web](../docs/webapp-hotels.png) |
| **Explorador del API** | **Actividad** |
| ![Explorador del API con un escenario de error 400](../docs/webapp-explorer.png) | ![Registro de actividad con las llamadas al API](../docs/webapp-activity.png) |

En el teléfono, la consola cambia a una barra de pestañas inferior y a tarjetas pensadas para el pulgar:

![Consola web en el móvil: inicio, resultados de vuelos y una reserva](../docs/webapp-mobile.png)

Y en tema oscuro:

![Consola web en el móvil con el tema oscuro: inicio, resultados de vuelos y una reserva](../docs/webapp-mobile-dark.png)

## Arquitectura

```
src/app/
├── core/
│   ├── api/          Cliente tipado del API (TravelApi), modelos y ApiError (problem details)
│   ├── http/         Interceptor y store del registro de actividad
│   ├── state/        Estado global con signals: salud del API, historial de reservas, tema
│   └── catalog.ts    Aeropuertos, rutas y ciudades de los datos de ejemplo
├── shared/           Componentes de UI, pipes y utilidades de fechas y formularios
├── features/         Una carpeta por página, cargada bajo demanda (lazy loading)
│   ├── home/ flights/ hotels/ bookings/ explorer/ activity/
└── app.ts            Layout: navegación lateral, barra superior y estado del API
```

- Los componentes nunca ven `HttpErrorResponse`: `TravelApi` convierte todo fallo en `ApiError`.
- La app llama al API **en el mismo origen** (`/api/...`): en desarrollo lo redirige el *proxy* de Angular y en
  producción las *rewrites* de Vercel, así que el backend no necesita CORS.

## Cómo arrancarla

Requisitos: Node.js 24 o superior.

```bash
cd frontend
npm install

npm start            # http://localhost:4200, contra el API local (http://localhost:8080)
npm run start:demo   # http://localhost:4200, contra la demo pública (no hace falta Java)
```

Para el API local, arráncalo antes desde la raíz del repositorio con `./mvnw spring-boot:run`.

## Scripts

| Script | Qué hace |
| --- | --- |
| `npm start` | Servidor de desarrollo con *proxy* al API local (`proxy.conf.json`) |
| `npm run start:demo` | Igual, pero contra la demo pública (`proxy.demo.conf.json`) |
| `npm test` / `npm run test:ci` | Tests unitarios con Vitest (en modo *watch* o una sola vez) |
| `npm run build` | Build de producción en `dist/frontend/browser` |
| `npm run format` / `format:check` | Formatea o comprueba el código con Prettier |

## Despliegue

Es una SPA estática. En Vercel, un proyecto aparte con **Root Directory** `frontend`: [`vercel.json`](./vercel.json)
define el build, la salida y las *rewrites* que envían `/api`, `/actuator` y `/v3/api-docs` a la demo del API, y el
resto a `index.html`. Ver [docs/DESPLIEGUE.md](../docs/DESPLIEGUE.md#consola-web-frontend).
