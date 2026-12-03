# --- Build ---
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline
COPY src src
RUN ./mvnw -B -q package -DskipTests

# --- Run ---
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 1001 app
USER app
COPY --from=build /app/target/travel-search-api-*.jar app.jar
# Size the heap to the container memory limit
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"
# Behind a proxy (Vercel, load balancer): honour X-Forwarded-Proto/Host so generated URLs,
# such as the server in the OpenAPI docs, use https and the public host
ENV SERVER_FORWARD_HEADERS_STRATEGY=framework
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
