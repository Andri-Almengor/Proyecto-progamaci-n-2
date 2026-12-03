#!/usr/bin/env bash
# CI only: checkout is ephemeral. Preserve verify and all database tests.
set -euo pipefail
distribution="${1:-local}"
case "$distribution" in
  local|render) ;;
  *) echo "Distribución inválida: $distribution" >&2; exit 2 ;;
esac
cd "$(dirname "$0")/../$distribution"
if [[ "$PWD" != */"$distribution" || ! -f pom.xml ]]; then
  echo "No se encontró el proyecto $distribution" >&2; exit 1
fi
log=$(mktemp)
trap 'rm -f -- "$log"' EXIT
# The clean plugin is not needed to clean the ephemeral build directory.
# Never touch the database or Maven's shared cache.
rm -rf -- target
run_verify() {
  mvn --batch-mode --no-transfer-progress "$@" verify 2>&1 | tee "$log"
}
# Only retry a dependency-resolution failure BEFORE Surefire starts.
# Compilation errors, test failures and errors after tests begin remain failures.
before_tests() {
  ! grep -Eq -- 'surefire[^ ]*:.*:test|surefire:.*:test|T E S T S|Tests run:|Running com\.torneo\.' "$log"
}
resolution_error() {
  grep -Eiq 'could not (resolve|transfer|find)|could not be resolved|dependency resolution|PluginResolutionException|DependencyResolutionException|offline mode' "$log"
}
if run_verify --offline; then
  exit 0
fi
if ! before_tests || ! resolution_error; then
  exit 1
fi
echo 'Caché incompleta; se resolverán dependencias en línea.'
for attempt in 1 2 3; do
  rm -rf -- target
  if run_verify; then
    exit 0
  fi
  if ! before_tests || ! resolution_error || ! grep -Eiq 'HTTP Status: 429|status 429|429 Too Many Requests' "$log" || [[ "$attempt" == 3 ]]; then
    exit 1
  fi
  echo "Maven Central limitó las solicitudes; reintento $((attempt+1))/3."
  sleep "$((attempt*15))"
done
exit 1
