# Travel Search API

[![CI](https://github.com/AdriMartinezMedina/travel-search-api/actions/workflows/ci.yml/badge.svg)](https://github.com/AdriMartinezMedina/travel-search-api/actions/workflows/ci.yml)
![Java 21](https://img.shields.io/badge/Java-21-orange)
![Spring Boot 4](https://img.shields.io/badge/Spring%20Boot-4.2-6db33f)
![Angular 22](https://img.shields.io/badge/Angular-22-dd0031)

API REST para **buscar y reservar vuelos y hoteles**, hecha con Java 21 y Spring Boot 4.
Es un proyecto personal para mi portfolio, inspirado en el tipo de producto con el que he trabajado en el sector turístico.
Todo el código y los datos son propios: aerolíneas y hoteles son ficticios.

> **In English:** a REST API to search and book flights and hotels, built with Java 21 and Spring Boot 4.
> It includes availability rules, concurrency control, validation with RFC 9457 error responses,
> integration tests, Swagger docs, Docker and CI. Run it with `./mvnw spring-boot:run` and open
> `http://localhost:8080/swagger-ui.html`, or try the live demo at https://travel-search-api.vercel.app.
> A web console (Angular) to use and test the API is live at https://travel-search-web.vercel.app.

🌐 **Demo en vivo:**

- **Consola web:** [travel-search-web.vercel.app](https://travel-search-web.vercel.app): busca, reserva y prueba el API desde el navegador.
- **API (Swagger UI):** [travel-search-api.vercel.app](https://travel-search-api.vercel.app).

El primer acceso tras un rato sin uso tarda unos segundos en arrancar.

![Swagger UI](docs/swagger-overview.png)

## Consola web

En [`frontend/`](./frontend) hay una aplicación **Angular 22 + Angular Material** para usar el API sin escribir
peticiones a mano: buscar y reservar vuelos y hoteles, consultar y cancelar reservas, y un **Explorador del API**
(tipo Postman) con escenarios de error preparados, cURL y registro de todas las llamadas.

**Pruébala en vivo:** [travel-search-web.vercel.app](https://travel-search-web.vercel.app).

![Consola web: inicio con el estado del API](docs/webapp-home.png)

| Vuelos | Hoteles |
| --- | --- |
| ![Búsqueda de vuelos en la consola web](docs/webapp-flights.png) | ![Búsqueda de hoteles en la consola web](docs/webapp-hotels.png) |
| **Explorador del API** | **Actividad** |
| ![Explorador del API con un escenario de error 400](docs/webapp-explorer.png) | ![Registro de actividad con las llamadas al API](docs/webapp-activity.png) |

En el teléfono, la consola cambia a una barra de pestañas inferior y a tarjetas pensadas para el pulgar:

![Consola web en el móvil: inicio, resultados de vuelos y una reserva](docs/webapp-mobile.png)

Y en tema oscuro:

![Consola web en el móvil con el tema oscuro: inicio, resultados de vuelos y una reserva](docs/webapp-mobile-dark.png)

Para arrancarla en local:

```bash
cd frontend && npm install
npm start            # contra el API local (http://localhost:8080)
npm run start:demo   # contra la demo pública, sin necesidad de Java
```

Abre http://localhost:4200. Detalles en [frontend/README.md](./frontend/README.md).

## Documentación

| Documento | Contenido |
| --- | --- |
| [docs/FUNCIONALIDADES.md](./docs/FUNCIONALIDADES.md) | Endpoints, reglas de negocio y errores |
| [docs/TECNOLOGIAS.md](./docs/TECNOLOGIAS.md) | Lenguajes, stack y herramientas |
| [docs/ARQUITECTURA.md](./docs/ARQUITECTURA.md) | Paquetes, flujo de una petición y decisiones técnicas |
| [docs/DESPLIEGUE.md](./docs/DESPLIEGUE.md) | Vercel (contenedor y consola web), Docker y producción |
| [frontend/README.md](./frontend/README.md) | Consola web: páginas, arquitectura y scripts |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Ramas (`master`, `develop`, `feature/*`) y cómo publicar |

## Qué hace

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/flights/search` | Vuelos de una ruta y día, con plazas para todos los pasajeros. Filtro por precio y orden por precio, duración u hora. |
| `GET` | `/api/flights/{id}` | Detalle de un vuelo. |
| `GET` | `/api/hotels/search` | Hoteles de una ciudad con habitaciones libres **todas las noches** de la estancia. Filtro por estrellas y precio; orden por precio, nota o estrellas. |
| `GET` | `/api/hotels/{id}` | Detalle de un hotel. |
| `POST` | `/api/bookings/flights` | Reserva plazas en un vuelo. |
| `POST` | `/api/bookings/hotels` | Reserva habitaciones para unas fechas. |
| `GET` | `/api/bookings/{reference}` | Consulta una reserva por su localizador (p. ej. `TS-7K3QXM`). |
| `DELETE` | `/api/bookings/{reference}` | Cancela una reserva y libera las plazas o habitaciones. |

Al arrancar se cargan datos de ejemplo: unos 3.600 vuelos para los próximos 60 días entre Palma (PMI), Madrid (MAD),
Barcelona (BCN), Valencia (VLC), Málaga (AGP), Londres (LHR) y París (CDG), y 13 hoteles en esas ciudades.

![Búsqueda de vuelos en Swagger UI](docs/swagger-search.png)

## Decisiones técnicas

- **Disponibilidad hotelera por noches.** Las habitaciones libres no se guardan: se calculan a partir de las reservas
  confirmadas que coinciden con la estancia. Manda la noche más ocupada, así que dos reservas en noches distintas no se
  suman entre sí (ver `HotelService.freeRooms` y sus tests).
- **Sin overbooking.** En vuelos, `@Version` (bloqueo optimista) impide vender dos veces la última plaza; en hoteles,
  la fila del hotel se bloquea (`PESSIMISTIC_WRITE`) mientras se comprueba y se guarda la reserva.
- **Errores uniformes** con *problem details* (RFC 9457): `400` con un mensaje por campo, `404` y `409` cuando se
  incumple una regla (plazas insuficientes, cancelar dos veces, vuelo ya salido…).
- **Validación declarativa** con Bean Validation en *records*, incluidas reglas entre campos (salida posterior a la
  entrada, origen distinto del destino).
- **Organización por funcionalidad** (`flight`, `hotel`, `booking`) en lugar de por capas.
- **Localizadores legibles y difíciles de adivinar** (`SecureRandom`, sin caracteres confusos como 0/O o 1/I).
- **Datos de ejemplo reproducibles**: aleatorios pero con semilla fija por ruta y día.

## Cómo arrancarlo

Requisitos: Java 21 o superior (Maven se descarga solo con el *wrapper*).

```bash
./mvnw spring-boot:run          # Windows: mvnw.cmd spring-boot:run
```

O con Docker:

```bash
docker build -t travel-search-api .
docker run -p 8080:8080 travel-search-api
```

Después:

- Documentación interactiva: http://localhost:8080/swagger-ui.html
- Estado: http://localhost:8080/actuator/health
- Consola de la base de datos H2: http://localhost:8080/h2-console (JDBC URL `jdbc:h2:mem:travel`, usuario `sa`)

### Ejemplo rápido

```bash
# 1. Buscar vuelos Palma → Madrid para dentro de 10 días (2 pasajeros)
curl "http://localhost:8080/api/flights/search?origin=PMI&destination=MAD&date=2030-01-15&passengers=2"

# 2. Reservar el primero
curl -X POST http://localhost:8080/api/bookings/flights \
  -H "Content-Type: application/json" \
  -d '{"flightId": 1, "holderName": "Laura Garcia", "email": "laura@example.com", "seats": 2}'

# 3. Cancelar con el localizador devuelto
curl -X DELETE http://localhost:8080/api/bookings/TS-XXXXXX
```

## Tests

```bash
./mvnw verify
```

26 tests: de integración (aplicación completa con MockMvc y base de datos en memoria, cada test con sus propios datos y
*rollback* al terminar) y unitarios para la regla de disponibilidad y la conversión de `DATABASE_URL`, además del reinicio diario de la demo. Se ejecutan en GitHub Actions en cada *push*,
junto con la construcción de la imagen Docker.

## Stack

Java 21 · Spring Boot 4.2 (Web MVC, Data JPA, Validation, Actuator) · Hibernate · Flyway · H2 / PostgreSQL · springdoc-openapi (Swagger UI) ·
JUnit 5 · MockMvc · AssertJ · Docker · GitHub Actions

Consola web: Angular 22 · TypeScript · Angular Material 3 · RxJS · Vitest

## Autor

**Adrián Martínez Medina** — desarrollador de software en Palma de Mallorca.
[Portfolio](https://adrimartinezmedina.github.io/react-portfolio-cv/) · [GitHub](https://github.com/AdriMartinezMedina)
