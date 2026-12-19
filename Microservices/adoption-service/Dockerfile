FROM maven:3.9.15-eclipse-temurin-25-alpine AS build
WORKDIR /workspace
COPY . .
RUN mvn -B -ntp -pl adoption-service -am package -DskipTests

FROM eclipse-temurin:25-jre-alpine
WORKDIR /app
RUN apk add --no-cache curl \
    && addgroup -S app \
    && adduser -S -G app app \
    && mkdir -p /app/data \
    && chown -R app:app /app
COPY --from=build --chown=app:app /workspace/adoption-service/target/adoption-service-0.0.1-SNAPSHOT.jar /app/app.jar
USER app
EXPOSE 8083
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
