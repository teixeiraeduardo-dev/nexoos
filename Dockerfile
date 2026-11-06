# syntax=docker/dockerfile:1
FROM node:24-alpine AS frontend
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM eclipse-temurin:25-jdk-alpine AS backend
WORKDIR /build/backend
COPY backend/ ./
COPY --from=frontend /build/frontend/dist /build/frontend/dist
# O frontend já foi construído: não depende de PowerShell dentro do Linux.
RUN sh ./mvnw -B -ntp package -Pbundle -Dfrontend.build.skip=true -DskipTests

FROM eclipse-temurin:25-jre-alpine AS runtime
RUN addgroup -S -g 10001 nexoos && adduser -S -u 10001 -G nexoos nexoos
WORKDIR /app
COPY --from=backend --chown=10001:10001 /build/backend/target/nexoos-backend-1.0.0.jar ./nexoos.jar
USER 10001:10001
ENV SERVER_ADDRESS=0.0.0.0 SERVER_PORT=8080
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/nexoos.jar"]
