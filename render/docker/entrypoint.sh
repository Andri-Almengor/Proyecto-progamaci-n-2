#!/bin/sh
# Start Tomcat with Render Postgres credentials (never MySQL).
set -eu
if [ -z "${DB_URL:-}" ]; then
  : "${DB_HOST:?Configurá DB_HOST desde Render Postgres}"
  : "${DB_NAME:?Configurá DB_NAME desde Render Postgres}"
fi
: "${DB_USER:?Configurá DB_USER desde Render Postgres}"
: "${DB_PASSWORD:?Configurá DB_PASSWORD desde Render Postgres}"
: "${ADMIN_EMAIL:?Configurá ADMIN_EMAIL con tu correo administrador}"
: "${ADMIN_PASSWORD:?Configurá ADMIN_PASSWORD con una contraseña segura}"

port="${PORT:-10000}"
case "${port}" in
  ""|*[!0-9]*) echo "ERROR: PORT debe ser numérico" >&2; exit 1 ;;
esac
if [ "${port}" -lt 1024 ] || [ "${port}" -gt 65535 ]; then
  echo "ERROR: PORT debe estar entre 1024 y 65535" >&2
  exit 1
fi

server_xml="${CATALINA_HOME:-/usr/local/tomcat}/conf/server.xml"
# Render detecta los puertos abiertos; no debe sondear el socket de apagado.
# Docker detiene Tomcat con SIGTERM, sin necesitar el puerto 8005.
sed -i -E '/<Server[[:space:]]/s/port="[^"]*"/port="-1"/' "$server_xml"
if ! grep -Eq '<Server[[:space:]][^>]*port="-1"' "$server_xml"; then
  echo "ERROR: no fue posible deshabilitar el puerto de apagado de Tomcat" >&2
  exit 1
fi
sed -i "s/port=\"8080\" protocol=\"HTTP\/1.1\"/port=\"${port}\" address=\"0.0.0.0\" protocol=\"HTTP\/1.1\"/" "${server_xml}"
if ! grep -Fq "port=\"${port}\" address=\"0.0.0.0\" protocol=\"HTTP/1.1\"" "${server_xml}"; then
  echo "ERROR: no fue posible configurar el puerto HTTP de Tomcat" >&2
  exit 1
fi

exec "${CATALINA_HOME:-/usr/local/tomcat}/bin/catalina.sh" run
