# BracketArena — Local y Render

Separamos **dos copias completas del mismo proyecto Java web** para evitar mezclar el desarrollo en NetBeans con la configuración del alojamiento.

| Carpeta | Uso | Inicio |
| --- | --- | --- |
| [`local/`](local/) | Proyecto original (JSP, Servlets, Java 21, Maven/Ant, NetBeans, Tomcat, MySQL local) | Abrí `local/` como proyecto NetBeans y ejecutá Run |
| [`render/`](render/) | Misma aplicación y código, preparado para un Web Service Docker en Render | Usá el [Blueprint `render.yaml`](render.yaml) o Root Directory `render` |
| [`tools/`](tools/) | Comprobación/sincronización de ambas versiones | `python tools/sync_to_render.py --check` |

## Trabajar en tu computadora

```bash
git clone https://github.com/Andri-Almengor/Proyecto-progamaci-n-2.git
cd Proyecto-progamaci-n-2/local
```

Abrí **esa carpeta `local/`** en NetBeans. Conserva sus archivos `nbproject/`, `build.xml`, las JSP, las librerías, el `pom.xml` y el SQL. Configurá MySQL como antes; la URL de desarrollo sigue siendo `http://localhost:8080/BracketArena/app`.

## Publicar en Render

Render ejecuta exclusivamente la copia de `render/` mediante **Java 21, Maven y Tomcat 11**. Puede usarse [`render.yaml`](render.yaml) desde **New > Blueprint**, o un Web Service Docker con **Root Directory: `render`**, **Dockerfile Path: `./Dockerfile`** y **Docker Context: `.`**. Configurá `DB_URL`, `DB_USER` y `DB_PASSWORD` como secretos. La URL de producción usa `/app` (sin `/BracketArena`).

> **Importante:** Render utiliza PostgreSQL persistente, no el MySQL de tu computadora. Configurá la base y credenciales según la guía de Render. El bootstrap aplica el esquema y las columnas nuevas sin eliminar resultados. No se transfieren automáticamente datos MySQL.

Guía completa de configuración: [`render/README.md`](render/README.md).

## Mantener ambas versiones actualizadas

Al modificar la aplicación en `local/`, desde la raíz ejecutá:

```bash
python tools/sync_to_render.py
python tools/sync_to_render.py --check
```

Esto sincroniza código Java/JSP/JavaScript, SQL, Maven y pruebas, **sin reemplazar** el `Dockerfile`, el script de inicio, la guía y la configuración exclusiva de Render. CI comprueba ambas versiones en cada PR.

Render gratuito puede suspenderse por inactividad. La transmisión persiste su reloj y avanza al recibir la siguiente consulta; no depende de una pestaña abierta.

## Actualización de Inicio dinámico

Consultá [la guía de actualización y validación](docs/INICIO_DINAMICO_ENTREGA.md). En MySQL existente se debe respaldar, detener Tomcat y aplicar `local/database/migrations/upgrade_tournament_modes.sql` antes de desplegar. En PostgreSQL la migración es automática durante el arranque. No ejecutar el instalador de demostración sobre una base existente.
