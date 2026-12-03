# API layer (Micronaut) — Phase 7. Multi-stage build per the brief:
#   stage 1 builds the executable JAR with Maven + JDK 21
#   stage 2 ships only that JAR on a slim JRE-only Alpine image
# This keeps the final image small (no Maven, no JDK, no sources).

# --- build stage ---
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build

# pom first so the dependency download layer caches independently of source.
COPY pom.xml .
COPY src ./src
RUN mvn -B -ntp clean package -DskipTests

# --- runtime stage ---
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Micronaut produces an executable (shaded) JAR named after artifactId-version.
COPY --from=build /build/target/api-0.1.jar app.jar

EXPOSE 8080

# The API has no dedicated /health endpoint (no micronaut-management on the
# classpath), so probe /stats — it always returns 200 once the server is up.
# temurin's Alpine base provides BusyBox wget.
HEALTHCHECK --interval=15s --timeout=5s --start-period=40s --retries=5 \
    CMD wget -q -O /dev/null http://localhost:8080/stats || exit 1

# Let the JVM use most of the container's memory limit (512 MB in compose).
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=70.0", "-jar", "app.jar"]
