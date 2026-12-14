# Multi-stage build: compiles the JAR inside Docker, so `docker compose up --build`
# works from a clean clone without Java or Maven installed.

# --- Build stage ---
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /app

# Dependencies first, cached while pom.xml doesn't change
COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
# Tests run in CI (they need Docker for Testcontainers), not during the image build
RUN mvn -B -q package -DskipTests

# --- Runtime stage ---
FROM eclipse-temurin:21-jre
WORKDIR /app
# /data/uploads holds the alert attachments (docker compose mounts a volume there)
RUN useradd --system --uid 1001 app && mkdir -p /data/uploads && chown app /data/uploads
COPY --from=build /app/target/radius-control-0.0.1-SNAPSHOT.jar app.jar
USER app
EXPOSE 8080
# Heap up to 60% of the container's memory, so the JVM fits 512 MB plans
# (Render free); restart on OutOfMemoryError instead of running degraded
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=60", "-XX:+ExitOnOutOfMemoryError", "-jar", "app.jar"]
