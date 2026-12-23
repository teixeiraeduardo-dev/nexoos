#!/usr/bin/env bash
# Somente em runner descartável; não lê .env nem reutiliza banco externo.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == "true" ]] || { echo 'Use scripts/verify.ps1 localmente.' >&2; exit 1; }
cd "$(dirname "$0")/.."
root="$PWD"
migrations="$(ls backend/src/main/resources/db/migration/V*.sql | wc -l)"
container="nexo-ci-$(openssl rand -hex 12)"
password="$(openssl rand -hex 32)"
echo "::add-mask::$password"
app_pid=''
cleanup() {
  if [[ -n "$app_pid" ]]; then kill "$app_pid" 2>/dev/null || true; wait "$app_pid" 2>/dev/null || true; fi
  docker stop "$container" >/dev/null 2>&1 || true
}
trap cleanup EXIT
docker run -d --rm --name "$container" \
  -e POSTGRES_DB=nexo_ci -e POSTGRES_USER=nexo_ci -e POSTGRES_PASSWORD="$password" \
  -p 127.0.0.1::5432 --health-cmd='pg_isready -U nexo_ci -d nexo_ci' \
  --health-interval=2s --health-timeout=3s --health-retries=30 postgres:16-alpine
ready=false
for attempt in {1..60}; do
  if [[ "$(docker inspect --format '{{.State.Health.Status}}' "$container")" == healthy ]]; then ready=true; break; fi
  sleep 1
done
[[ "$ready" == true ]] || { echo 'PostgreSQL não ficou pronto.' >&2; exit 1; }
port="$(docker port "$container" 5432/tcp)"
port="${port##*:}"
sql() { docker exec "$container" psql -X -U nexo_ci -d "$1" -At -v ON_ERROR_STOP=1 -c "$2"; }
[[ "$(sql nexo_ci "SELECT count(*) FROM information_schema.tables WHERE table_schema='public'")" == 0 ]]
export SPRING_DATASOURCE_URL="jdbc:postgresql://127.0.0.1:$port/nexo_ci"
export SPRING_DATASOURCE_USERNAME=nexo_ci SPRING_DATASOURCE_PASSWORD="$password"
export SPRING_DATASOURCE_DRIVER_CLASS_NAME=org.postgresql.Driver
export SPRING_JPA_HIBERNATE_DDL_AUTO=validate SPRING_FLYWAY_ENABLED=true
export SPRING_CONFIG_LOCATION=classpath:/application.yml,classpath:/application-test.yml
(
  cd backend
  sh ./mvnw -B -ntp verify -Pbundle -Dfrontend.build.skip=true -Dlogging.level.root=WARN -Ddebug=false
)
[[ "$(sql nexo_ci 'SELECT count(*) FROM flyway_schema_history WHERE success')" == "$migrations" ]]
[[ "$(sql nexo_ci 'SELECT count(*) FROM flyway_schema_history WHERE NOT success')" == 0 ]]
echo 'PASS: backend e Flyway em PostgreSQL inicialmente vazio.'

# Outro banco, sem as fixtures Java, para os cenários de navegador.
sql postgres 'CREATE DATABASE nexo_e2e' >/dev/null
export SPRING_DATASOURCE_URL="jdbc:postgresql://127.0.0.1:$port/nexo_e2e"
export SPRING_CONFIG_LOCATION=classpath:/application.yml
export SERVER_ADDRESS=127.0.0.1 SERVER_PORT=18080 COOKIE_SECURE=false
export NEXO_E2E_BASE_URL=http://127.0.0.1:18080 NEXO_E2E_BROWSER=chromium
export NEXO_E2E_RUN="$container" NEXO_E2E_OUTPUT="$RUNNER_TEMP/$container"
mkdir -p "$NEXO_E2E_OUTPUT"
java -jar backend/target/nexoos-backend-1.0.0.jar >"$NEXO_E2E_OUTPUT/app.log" 2>&1 &
app_pid=$!
ready=false
for attempt in {1..90}; do
  if curl -fsS "$NEXO_E2E_BASE_URL/api/auth/status" >"$NEXO_E2E_OUTPUT/status.json"; then ready=true; break; fi
  kill -0 "$app_pid" || { echo 'JAR encerrou na inicialização.' >&2; exit 1; }
  sleep 1
done
[[ "$ready" == true ]]
node -e 'const s=require(process.argv[1]); if(s.data.configured!==false) process.exit(1)' "$NEXO_E2E_OUTPUT/status.json"
[[ "$(sql nexo_e2e 'SELECT count(*) FROM flyway_schema_history WHERE success')" == "$migrations" ]]
(
  cd frontend
  node node_modules/typescript/bin/tsc -p tsconfig.e2e.json
  node node_modules/@playwright/test/cli.js test
)
cd "$root/backend/target"
sha256sum nexoos-backend-1.0.0.jar > nexoos-backend-1.0.0.jar.sha256
