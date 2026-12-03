# Despliegue de Travel Search API

## Demo pública en Vercel

Vercel no tiene runtime de Java, pero su **Container runtime** ejecuta cualquier imagen a partir de un `Dockerfile`.
El proyecto usa el mismo [`Dockerfile`](../Dockerfile) que en local:

- Variables del proyecto en Vercel: `PORT=8080` y `SPRING_H2_CONSOLE_ENABLED=false`.
- La base de datos es H2 en memoria: cada arranque del contenedor regenera los datos de ejemplo y las reservas
  hechas en la demo se pierden cuando Vercel lo duerme. Como Vercel reparte las peticiones entre varias instancias,
  una reserva puede no encontrarse si la consulta llega a otra (las búsquedas no cambian: cada instancia genera los
  mismos datos).
- La imagen define `SERVER_FORWARD_HEADERS_STRATEGY=framework` para respetar `X-Forwarded-Proto` y `X-Forwarded-Host`
  del proxy: así la URL del servidor en Swagger es `https://` y el botón "Try it out" funciona desde la página segura.
- El primer acceso tras un rato sin uso tarda unos segundos (arranque de la JVM y carga de datos).
- Cada push a `main` despliega en producción (integración Git de Vercel).

## Local

```bash
./mvnw spring-boot:run                      # http://localhost:8080
docker build -t travel-search-api . && docker run -p 8080:8080 travel-search-api
```

## Producción real

Para datos persistentes, cambia H2 por PostgreSQL con las propiedades estándar de Spring
(`SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`), desactiva la semilla
(`APP_SEED_ENABLED=false`) y usa `spring.jpa.hibernate.ddl-auto=validate` con migraciones (Flyway).
