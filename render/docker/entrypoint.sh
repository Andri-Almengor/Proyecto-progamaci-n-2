#!/bin/sh
# Start Tomcat on Render's assigned HTTP port; fail closed without DB credentials.
set -eu
: "${DB_URL:?Definí DB_URL con jdbc:mysql://HOST:3306/torneos}"
: "${DB_USER:?Definí DB_USER para MySQL}"
: "${DB_PASSWORD:?Definí DB_PASSWORD en Render (no en GitHub)}"

case "${DB_URL}" in
  jdbc:mysql://*) ;;
  *) echo "ERROR: DB_URL debe comenzar por jdbc:mysql://" >&2; exit 1 ;;
esac

port="${PORT:-10000}"
case "${port}" in
  ""|*[!0-9]*) echo "ERROR: PORT debe ser numérico" >&2; exit 1 ;;
esac
if [ "${port}" -lt 1024 ] || [ "${port}" -gt 65535 ]; then
  echo "ERROR: PORT debe estar entre 1024 y 65535" >&2
  exit 1
fi

server_xml="${CATALINA_HOME:-/usr/local/tomcat}/conf/server.xml"
sed -i "s/port=\"8080\" protocol=\"HTTP\/1.1\"/port=\"${port}\" protocol=\"HTTP\/1.1\"/" "${server_xml}"
if ! grep -Fq "port=\"${port}\" protocol=\"HTTP/1.1\"" "${server_xml}"; then
  echo "ERROR: no fue posible configurar el puerto HTTP de Tomcat" >&2
  exit 1
fi

exec "${CATALINA_HOME:-/usr/local/tomcat}/bin/catalina.sh" run
