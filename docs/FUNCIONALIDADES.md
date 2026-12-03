# Funcionalidades de Travel Search API

## Vuelos

- **Búsqueda** (`GET /api/flights/search`): ruta (`origin`, `destination` con códigos IATA), día y número de pasajeros.
  Solo devuelve vuelos con plazas suficientes para todos.
- **Filtro** por precio máximo y **orden** por precio, duración u hora de salida (`sort=PRICE|DURATION|DEPARTURE`).
- Cada oferta incluye precio total para todos los pasajeros y plazas restantes.
- **Detalle** de un vuelo (`GET /api/flights/{id}`).

## Hoteles

- **Búsqueda** (`GET /api/hotels/search`): ciudad, entrada, salida, habitaciones y huéspedes.
- **Disponibilidad noche a noche**: solo aparecen hoteles con habitaciones libres **todas** las noches de la estancia;
  manda la noche más ocupada.
- Comprueba que los huéspedes caben en las habitaciones pedidas.
- **Filtros** por estrellas mínimas y precio máximo por noche; **orden** por precio, nota o estrellas.
- **Detalle** de un hotel (`GET /api/hotels/{id}`).

## Reservas

- **Reservar vuelo** (`POST /api/bookings/flights`) y **reservar hotel** (`POST /api/bookings/hotels`), con titular y email.
- **Localizador** legible y difícil de adivinar (p. ej. `TS-7K3QXM`).
- **Consultar** (`GET /api/bookings/{reference}`) y **cancelar** (`DELETE /api/bookings/{reference}`), que libera
  plazas o habitaciones.
- **Sin overbooking** aunque lleguen peticiones simultáneas.

## Reglas de negocio y errores

| Situación | Respuesta |
| --- | --- |
| Campos inválidos (fechas al revés, origen = destino, pasajeros ≤ 0...) | `400` con un mensaje por campo |
| Vuelo, hotel o reserva inexistente | `404` |
| Plazas o habitaciones insuficientes, cancelar dos veces, vuelo ya salido | `409` |

Todas las respuestas de error siguen el formato *problem details* (RFC 9457).

## Datos de ejemplo

Al arrancar se generan unos 3.600 vuelos para los próximos 60 días entre PMI, MAD, BCN, VLC, AGP, LHR y CDG, y 13 hoteles
en esas ciudades. Son reproducibles (semilla fija por ruta y día) y ficticios.

## Documentación y operación

- Swagger UI en `/swagger-ui.html` (la raíz `/` redirige allí) y contrato OpenAPI en `/v3/api-docs`.
- Salud en `/actuator/health`.
