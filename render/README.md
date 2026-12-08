# BracketArena — Render con PostgreSQL

Esta versión contiene el backend PostgreSQL para Render. **La carpeta hermana `local/` sigue usando MySQL** y no se modifica.

## Paso a paso: New → Blueprint

1. Fusioná el PR de PostgreSQL con `main` en GitHub.
2. Entrá en https://dashboard.render.com y seleccioná **New → Blueprint**.
3. Conectá `Andri-Almengor/Proyecto-progamaci-n-2`, rama `main`.
4. El archivo `render.yaml` define dos recursos: **bracketarena** (Docker/Tomcat 11) y **bracketarena-db** (Render Postgres). El servidor recibe automáticamente `DB_HOST`, `DB_NAME`, `DB_USER` y `DB_PASSWORD` mediante conexiones internas; no tenés que copiar contraseñas a GitHub.
5. Render solicitará **ADMIN_EMAIL** y **ADMIN_PASSWORD**. Usá tu correo y una contraseña **nueva de mínimo 12 caracteres**, distinta de las credenciales de demostración del proyecto local.
6. Confirmá **Apply/Deploy**. Cuando Render marque la base y el servicio como disponibles, entrá en `https://TU-SERVICIO.onrender.com/app`. `/health` devuelve `ok` cuando realmente conecta a PostgreSQL. El tablero JSON está en `/arena-data`.
7. `SEED_DEMO=true` crea 20 equipos (16 aprobados y 4 pendientes) **solo cuando la tabla está vacía**. Cambiá a `false` para registrar los equipos manualmente. Se conservan los datos entre reinicios.

### Si ya creaste una base de datos

Si se llama **bracketarena-db** y pertenece al mismo workspace, el Blueprint puede intentar reutilizarla. Si tiene otro nombre, actualizá `databases[0].name` y las referencias `fromDatabase.name` del archivo `render.yaml` antes de crear el Blueprint, para no generar otra base inesperadamente. Siempre usá la misma región para ambos recursos.

### Alternativa: servicio web manual

Configurar **Runtime: Docker**, **Root Directory: render**, **Dockerfile: ./Dockerfile**. Añadí las variables `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` en Environment del servicio; `DB_PORT=5432` y `DB_SSLMODE=prefer` sirven para la conexión interna de Render. Como alternativa avanzada se acepta una URL JDBC `DB_URL=jdbc:postgresql://HOST:5432/torneos`. **No usés** la URL `postgresql://` como `DB_URL` JDBC.

## Seguridad e inicialización

- Se utiliza el controlador PostgreSQL JDBC en `render/pom.xml`. **No se utiliza MySQL en producción**.
- En el arranque, `DatabaseBootstrap.java` ejecuta **solo** las sentencias idempotentes de `web/WEB-INF/postgres-schema.sql`: 10 tablas, índices y restricciones; no hay `DROP` ni reinicio de resultados.
- El administrador se crea con hash PBKDF2 usando `ADMIN_EMAIL`/`ADMIN_PASSWORD`; en futuros despliegues se conserva su contraseña vigente. No existe un administrador con contraseña pública preconfigurada.
- El sistema no migrará datos existentes de MySQL por sí solo: la base Render comienza nueva. No ejecutes los scripts históricos MySQL de `render/database/` en PostgreSQL.
- `/health` responde 503 si falla la consulta PostgreSQL. Las variables y claves no aparecen en la respuesta web.
- Render Postgres en plan Free está sujeto a caducidad, y el servicio web gratuito puede suspenderse por inactividad. Para datos importantes, realizá respaldos y considerá un plan persistente.

## Prueba Docker manual

Ejecutá desde la raíz del repositorio (necesitás una instancia PostgreSQL accesible):

```bash
docker build -t bracketarena-postgres ./render
docker run --rm -p 10000:10000 \
  -e PORT=10000 -e DB_HOST=HOST -e DB_NAME=torneos \
  -e DB_USER=USUARIO -e DB_PASSWORD=CONTRASENA \
  -e ADMIN_EMAIL=correo@example.com -e ADMIN_PASSWORD=CLAVE_SEGURA_12_CARACTERES \
  -e DB_SSLMODE=prefer -e SEED_DEMO=true bracketarena-postgres
```

URL local del Docker: `http://localhost:10000/app`. En Render, el contexto ya es `/`, a diferencia de la URL local de NetBeans `/BracketArena/app`.

## Sincronización del frontend

Desde la raíz, `python tools/sync_to_render.py --check` verifica que los archivos **compartidos** coincidan; `python tools/sync_to_render.py` actualiza los componentes compartidos sin tocar el esquema PostgreSQL, la configuración Maven, los cambios Java de acceso a datos ni sus pruebas.

## Nombre del administrador y registro rápido de clubes

- El Blueprint define `ADMIN_NAME=Andrick Almengor`; la cuenta de administrador nueva usa ese nombre. Si existía una cuenta creada con el nombre genérico "Administrador del Torneo", se actualiza solo ese nombre de plantilla, sin alterar perfiles personalizados. **Cerrá sesión y volvé a ingresar** para renovar el nombre que está guardado en la sesión anterior.
- En **Administración → Editar nombre del administrador** también podés corregir tu propio nombre; la sesión se actualiza de inmediato y el cambio persiste en PostgreSQL.
- **Administración → Agregar equipo manualmente** crea un club y permite aprobarlo desde el inicio. El formulario está protegido por CSRF y se bloquea durante un torneo activo; los usuarios normales no pueden utilizarlo.
- La aprobación habilita clubes candidatos; los 16 participantes se eligen manualmente (o al azar) en **Crear nuevo torneo**.

## Inicio dinámico: actualización

Respaldá PostgreSQL antes del despliegue. `DatabaseBootstrap` agrega las columnas de modalidad y origen mediante `ADD COLUMN IF NOT EXISTS`. Conservá cuentas y resultados; verificá `/health`, `/arena-data` e Inicio. [Guía de entrega](../docs/INICIO_DINAMICO_ENTREGA.md). No ejecutar scripts MySQL en PostgreSQL.

## Registro disciplinario
Finalizar la transmisión activa antes del despliegue. El bootstrap PostgreSQL amplía el tipo de evento y añade cobertura disciplinaria, conservando informes históricos. Nuevas simulaciones incluyen amarillas y rojas directas.

### Regla académica de creación
El catálogo admite más de 16 registros, pero solo se puede crear una edición cuando hay exactamente 16 aprobados y se seleccionan todos. Una base existente con exceso de aprobados conserva todos los datos; retirá las aprobaciones sobrantes desde Administración una vez finalizada cualquier edición activa.
