# Arquitectura de Travel Search API

API REST monolítica con Spring Boot, organizada **por funcionalidad** (no por capas): cada paquete contiene su
controlador, servicio, repositorio, entidad y DTOs.

```
src/main/java/dev/adrianmartinez/travel/
  TravelSearchApiApplication.java   Punto de entrada
  flight/     Flight (entidad, @Version), FlightRepository, FlightService, FlightController,
              FlightSearchRequest (record validado), FlightOffer (respuesta), FlightSort
  hotel/      Hotel, HotelRepository (@Lock PESSIMISTIC_WRITE), HotelService (disponibilidad por noches),
              HotelController, HotelSearchRequest, HotelOffer, HotelSort
  booking/    Booking, BookingRepository, BookingService, BookingController, peticiones y respuesta,
              BookedStay (proyección para disponibilidad), ReferenceGenerator (SecureRandom)
  common/     ApiExceptionHandler (RFC 9457), BusinessRuleException (409), NotFoundException (404), OpenApiConfig
  seed/       DataSeeder: datos de ejemplo reproducibles al arrancar (app.seed.enabled)
src/main/resources/application.properties
src/test/java/...   Tests por funcionalidad + ApiTestSupport (MockMvc y datos propios por test)
```

## Flujo de una petición

```
HTTP ──► Controller ──► (Bean Validation sobre el record) ──► Service (@Transactional) ──► Repository ──► H2
              ▲                                                    │
              └──────── ApiExceptionHandler ◄── NotFound / BusinessRule / validación
```

## Decisiones técnicas

- **Disponibilidad hotelera calculada, no almacenada.** Las habitaciones libres se calculan a partir de las reservas
  confirmadas que se solapan con la estancia; manda la noche más ocupada (`HotelService.freeRooms`).
- **Concurrencia.** Vuelos: bloqueo optimista con `@Version`, así que dos compras de la última plaza no pueden
  confirmarse a la vez. Hoteles: la fila del hotel se bloquea (`PESSIMISTIC_WRITE`) mientras se comprueba y guarda.
- **Servicios transaccionales** de solo lectura por defecto; las escrituras declaran su transacción.
- **DTOs como *records*** inmutables; las entidades JPA no salen nunca del servicio.
- **Errores uniformes** en un único `@RestControllerAdvice`.
- **Configuración por propiedades**: `server.port=${PORT:8080}` para plataformas que asignan puerto, semilla de datos
  activable y H2 sustituible por PostgreSQL sin cambiar código (`DATABASE_URL` o `spring.datasource.*`).
- **Esquema versionado con Flyway** (`db/migration`), en SQL portable que corre igual en H2 y PostgreSQL; Hibernate
  solo lo valida al arrancar.

## Tests

`./mvnw verify` ejecuta 26 tests: integración con la aplicación completa (MockMvc + H2 con el esquema de Flyway, cada
test con sus datos y *rollback*), unitarios de la regla de disponibilidad y de la conversión de `DATABASE_URL`, y del reinicio de la demo.
