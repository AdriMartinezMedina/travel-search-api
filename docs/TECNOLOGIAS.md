# Tecnologías de Travel Search API

## Lenguajes

| Lenguaje | Dónde se usa |
| --- | --- |
| **Java 21** | Todo el código: *records* para peticiones y respuestas, *switch expressions*, streams |
| **JPQL / SQL** | Consultas de los repositorios (Spring Data JPA) y migraciones de Flyway, sobre H2 o PostgreSQL |
| **YAML** | GitHub Actions |
| **Dockerfile** | Imagen de la API (build multi-etapa) |

## Stack

| Capa | Tecnología | Por qué |
| --- | --- | --- |
| Framework | **Spring Boot 4.2** (Web MVC) | Estándar de la industria para APIs REST en Java |
| Persistencia | **Spring Data JPA** + **Hibernate** | Repositorios declarativos, bloqueo optimista (`@Version`) y pesimista (`@Lock`) |
| Base de datos | **H2** en memoria; **PostgreSQL** (Neon) en la demo | H2 arranca sin instalar nada; con `DATABASE_URL` se usa PostgreSQL compartido entre instancias |
| Migraciones | **Flyway** | Esquema versionado en SQL portable (H2 y PostgreSQL); Hibernate solo lo valida |
| Validación | **Bean Validation** (Jakarta) | Reglas declarativas en los *records*, incluidas reglas entre campos |
| Errores | **Problem Details** (RFC 9457) | Formato estándar para 400, 404 y 409 |
| Documentación | **springdoc-openapi** (Swagger UI) | Contrato OpenAPI generado del código y consola para probar la API |
| Observabilidad | **Spring Boot Actuator** | `/actuator/health` e `/actuator/info` |
| Build | **Maven** (wrapper incluido) | `./mvnw` descarga Maven: solo hace falta Java |

## Calidad y herramientas

| Herramienta | Uso |
| --- | --- |
| **JUnit 5** + **MockMvc** + **AssertJ** | 19 tests de integración y unitarios |
| **GitHub Actions** | `./mvnw verify` y build de la imagen Docker en cada push |
| **Docker** | Imagen JRE mínima con usuario sin privilegios |
| **Vercel** (Container runtime) | Hosting de la demo pública a partir del `Dockerfile` |
