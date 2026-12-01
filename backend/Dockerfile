# ==========================================================
# Stage 1: Maven Build (Java 21)
# ==========================================================
FROM maven:3.9.9-eclipse-temurin-21-alpine AS build
WORKDIR /app

# Cache dependencies before copying source files
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copy backend source and build executable JAR
COPY src ./src
RUN mvn clean package -DskipTests -B

# ==========================================================
# Stage 2: Production Runtime (Java 21 JRE Alpine)
# ==========================================================
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Create non-root runtime user and ephemeral local temp directories
RUN addgroup -S app && adduser -S app -G app \
    && mkdir -p /app/uploads /app/private-uploads \
    && chown -R app:app /app

COPY --from=build --chown=app:app /app/target/venturebridge-backend-*.jar /app/app.jar

USER app

EXPOSE 8080

# Container-aware memory settings for Render Free Plan (512 MB RAM)
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75.0 -Djava.security.egd=file:/dev/./urandom"

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
