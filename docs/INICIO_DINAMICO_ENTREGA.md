# BracketArena — entrega de Inicio dinámico (PR #15)

## Alcance
Siete etapas acumuladas en feat/dynamic-home-tournament-states. Inicio se deriva del snapshot: sin torneo, manual pendiente/parcial, vivo, descanso, finalizado. Creación y origen de resultados separados. No se reescribe el motor de replay ni se migra MySQL a PostgreSQL.

## Actualizar local
1. Respaldar la base torneos, guardar configuración y detener Tomcat.
2. Para pruebas: git fetch origin; git switch feat/dynamic-home-tournament-states. Para producción, solo tras fusión autorizada: git switch main; git pull.
3. En MySQL Workbench seleccionar torneos y ejecutar local/database/migrations/upgrade_live_tournaments.sql si falta modo vivo y local/database/migrations/upgrade_tournament_modes.sql antes del despliegue. No ejecutar el instalador completo sobre datos existentes.
4. Abrir local/ en NetBeans con JDK 21, configurar DB_URL, DB_USER y DB_PASSWORD, Clean and Build y Run con Tomcat 11.
5. Verificar http://localhost:8080/BracketArena/app y /BracketArena/arena-data, históricos y cuentas.

## Render
Respaldar PostgreSQL persistente. El Docker de render/ aplica el esquema idempotente y agrega columnas durante arranque. Conservar secretos y configuración; verificar /health, /arena-data y /app. No ejecutar SQL MySQL ni recrear base. Históricos sin origen: UNKNOWN.

## Pruebas
Desde raíz: python tools/sync_to_render.py --check. En cada distribución: node scripts/test-home-state.cjs; node scripts/test-live-polling.cjs; node scripts/test-startup.cjs. Con bases de prueba configuradas: mvn --batch-mode clean verify. tools/test-responsive.cjs requiere Chromium/Playwright y servidor local de prueba; nunca producción. CI automatiza ambos motores, migraciones, CSRF, torneo, replay, 132 combinaciones Inicio, health y reinicio.

## Estado
Etapas 2–4 aprobadas en CI. Etapa 5 MySQL y navegador PostgreSQL aprobados, reinicio Docker falló por nombre. Etapa 6 detectó selectores de colección erróneos en carga inicial y HTTP 429 Maven Central. Etapa 7 corrige selectores, protege retirada skeleton, agrega regresión de carga y CSRF y evita duplicar workflows por push a rama de PR. Validar ambos jobs del último commit antes de considerar entrega aprobada.

## Límites y reversión
No se han inspeccionado producción ni dispositivos físicos. Estadísticas simuladas ilustrativas; informes históricos reconstruidos identificados. Si falla despliegue, volver al WAR/commit anterior; conservar columnas añadidas. Restaurar respaldo solo si existe pérdida comprobada y procedimiento autorizado. No fusionar automáticamente ni declarar listo con checks pendientes/fallidos.

## Control de acceso
Las comprobaciones de navegador verifican POST sin CSRF (403), vistas administrativas sin sesión (403), POST de alta administrativa con token válido de visitante (rechazo con flash y sin altas), y ausencia de teléfono/propiedad privada en el JSON de visitante. No se depende de ocultar botones en el navegador. Las pruebas se realizan únicamente en bases efímeras de CI.

## Corrección de CI: Maven Central HTTP 429
El run 47177095868 aprobó Render completo (11 pruebas Java, matriz Chromium de 132 combinaciones y reinicio Docker). MySQL pasó migración y pruebas JS, pero Maven Central respondió HTTP 429 al descargar maven-clean-plugin 3.5.0 antes de compilar. En el runner efímero se limpia únicamente local/target y se ejecuta Maven verify completo; se intenta usar la caché offline y, solo ante errores de resolución antes de Surefire, se permite conexión y hasta dos reintentos por 429. Los errores de compilación/pruebas no se omiten ni reintentan; RUN_DB_TESTS permanece activo. El nuevo CI debe aprobar para cerrar la validación.
