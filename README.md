# BracketArena — Sistema de gestión de torneos eliminatorios

**Universidad Castro Carazo**  
2026C3-G01 — Programación de Computadoras II  
Proyecto II · Grupo 3  
**Integrantes:** Andrick Ivan Almengor Quirós e Isaac Andrés Naranjo Ruiz  
**Profesor:** Braulio Asdrúbal Sandi Morales  
**Fecha:** 8 de diciembre de 2026

**[Abrir aplicación desplegada](https://bracketarena.onrender.com)**

## 1. Tabla de contenidos

- [2. Repositorio GitHub y aplicación desplegada](#2-repositorio-github-y-aplicación-desplegada)
- [3. Objetivo y alcance](#3-objetivo-y-alcance)
  - [3.1 Objetivo general](#31-objetivo-general)
  - [3.2 Objetivos específicos y requisitos](#32-objetivos-específicos-y-requisitos)
- [4. Base de datos MySQL](#4-base-de-datos-mysql)
  - [4.1 Estructura de las tablas](#41-estructura-de-las-tablas)
  - [4.2 Instalación inicial y actualización](#42-instalación-inicial-y-actualización)
- [5. Arquitectura de la aplicación](#5-arquitectura-de-la-aplicación)
  - [5.1 Modelo de datos y conexión JDBC](#51-modelo-de-datos-y-conexión-jdbc)
  - [5.2 Acceso a datos y transacciones](#52-acceso-a-datos-y-transacciones)
  - [5.3 Servlets, validaciones y generación de llaves](#53-servlets-validaciones-y-generación-de-llaves)
  - [5.4 Inicio de sesión y seguridad](#54-inicio-de-sesión-y-seguridad)
  - [5.5 Vistas JSP y diseño responsivo](#55-vistas-jsp-y-diseño-responsivo)
  - [5.6 Simulación de encuentros y actualización en tiempo real](#56-simulación-de-encuentros-y-actualización-en-tiempo-real)
- [6. Configuración y ejecución](#6-configuración-y-ejecución)
  - [6.1 Versión local (MySQL)](#61-versión-local-mysql)
  - [6.2 Versión desplegada (Render y PostgreSQL)](#62-versión-desplegada-render-y-postgresql)
- [7. Pruebas funcionales y evidencias](#7-pruebas-funcionales-y-evidencias)
  - [7.1 Recorrido de usuario y administrador](#71-recorrido-de-usuario-y-administrador)
  - [7.2 Evidencias visuales](#72-evidencias-visuales)
- [8. Conclusiones](#8-conclusiones)
- [9. Referencias](#9-referencias)

## 2. Repositorio GitHub y aplicación desplegada

El código fuente de BracketArena se encuentra en un repositorio GitHub que contiene dos versiones completas de la aplicación: local/ para desarrollo académico con MySQL y render/ para el despliegue mediante Docker y PostgreSQL. Se incluyen las vistas JSP, los archivos Java, los recursos gráficos, los scripts de base de datos y las pruebas automatizadas (Almengor Quirós & Naranjo Ruiz, 2026b).

Repositorio: https://github.com/Andri-Almengor/Proyecto-progamaci-n-2

Aplicación desplegada: https://bracketarena.onrender.com

La versión local constituye la implementación académica conforme al requisito de MySQL. El servicio en línea es una adaptación adicional que permite consultar y demostrar la aplicación desde un navegador sin instalar el entorno de desarrollo. Cada versión dispone de su propia base de datos; no existe una transferencia automática de información entre ambas.

| Carpeta | Uso |
| --- | --- |
| [`local/`](local/) | Versión académica con MySQL; [guía local](local/README.md). |
| [`render/`](render/) | Versión Docker con PostgreSQL; [guía de despliegue](render/README.md). |
| [`tools/`](tools/) | Herramientas de sincronización y validación. |

## 3. Objetivo y alcance

### 3.1 Objetivo general

Desarrollar una aplicación web para administrar torneos deportivos de eliminación directa, desde la inscripción y aprobación de equipos hasta la generación automática de llaves, el registro de resultados y la determinación del campeón. Se busca facilitar el trabajo del organizador y ofrecer a los participantes y aficionados una interfaz intuitiva para consultar el progreso, con persistencia e integridad de los datos.

### 3.2 Objetivos específicos y requisitos

El sistema responde a los siete requisitos funcionales del Proyecto II de Programación de Computadoras II (Universidad Castro Carazo, 2026). El registro y autenticación de usuarios representa un 15 %; la gestión de equipos, un 10 %; la gestión del torneo, un 10 %; la generación automática de llaves, un 15 %; el registro de resultados y avance, un 20 %; la determinación del campeón, un 20 %; y las consultas para usuarios, un 10 %.

Los visitantes pueden consultar el campeonato, los resultados y los clubes. Los usuarios registrados pueden inscribir equipos y consultar la competición. El administrador tiene permisos para gestionar solicitudes, crear torneos, registrar marcadores y utilizar las modalidades de simulación. Estas acciones se diferencian tanto en la interfaz como en el servidor.

La competición requiere exactamente 16 equipos aprobados y seleccionados, un único torneo activo y cuatro rondas: ocho encuentros preliminares u octavos de final, cuatro de cuartos de final, dos semifinales y una gran final. En total se generan 15 partidos. No se permiten empates ni modificaciones de llaves o resultados definitivos.

Como funcionalidades adicionales, se integraron el cálculo de estadísticas, la tabla de goleo, las tarjetas disciplinarias, el resumen del campeonato, la simulación instantánea, la transmisión secuencial en vivo y la reproducción 2D. Se emplean marcadores y eventos simulados; no se trata de retransmisiones de partidos deportivos reales.

## 4. Base de datos MySQL

### 4.1 Estructura de las tablas

La versión académica utiliza la base de datos torneos, implementada en MySQL con el motor InnoDB. El diseño relacional utiliza llaves primarias, llaves foráneas, índices y restricciones para mantener la coherencia de las cuentas, los equipos, las ediciones y los encuentros. El esquema se encuentra en local/database/schema/torneos.sql (Almengor Quirós & Naranjo Ruiz, 2026b).

- `system_lock`: registro de coordinación utilizado para serializar operaciones que deben respetar las reglas globales del sistema.
- `users`: almacena las cuentas de usuario, el correo único, el hash de contraseña y el rol.

- `teams`: identifica cada club, su nombre único, el escudo mediante URL, teléfono, propietario y estado de aprobación. owner_id referencia a users.
- `tournaments`: conserva los datos de cada edición, fechas, premio en colones, modalidad, estado y campeón. champion_team_id referencia a teams. Una restricción de unicidad impide mantener más de una edición activa.

- `tournament_teams`: relaciona las ediciones con sus equipos participantes mediante una llave primaria compuesta por tournament_id y team_id.
- `matches`: almacena la ronda, posición, equipos, goles, ganador, estado, origen del resultado y fecha de juego. La combinación de torneo, ronda y posición es única.

- `match_simulations`: relaciona cada encuentro con el informe deportivo y la cobertura de datos disciplinarios.
- `match_half_stats`: conserva las estadísticas de cada tiempo, como posesión, pases, tiros, córners y faltas; su llave incluye el encuentro y el número de tiempo.

- `match_events`: registra los eventos de la simulación, su minuto, equipo, tipo y jugador. Incluye goles, sustituciones, amarillas y rojas.
- `tournament_live_runs`: mantiene el estado persistente de la transmisión secuencial, el encuentro actual, las fechas de ejecución, el marcador previsto y la semilla aleatoria.

Las relaciones entre las tablas garantizan que un participante pertenezca a un equipo registrado y una edición existente. Los resultados definitivos deben tener un ganador válido. Las restricciones de fechas, premio, rondas, marcadores y posesión se complementan con las validaciones realizadas en Java.

Ejemplos de restricciones presentes en el esquema: UNIQUE KEY uq_users_email (email); UNIQUE KEY uq_teams_name (name); PRIMARY KEY (tournament_id, team_id); y UNIQUE KEY uq_match_position (tournament_id, round_no, match_no). La primera evita correos repetidos; la segunda impide nombres duplicados conforme a la comparación de la base de datos; las restantes protegen las relaciones y posiciones del cuadro.

### 4.2 Instalación inicial y actualización

Para una instalación nueva se utiliza local/database/instalacion_completa_2026.sql. El archivo crea la base torneos, sus diez tablas y los registros de demostración. La semilla actual está preparada para 20 clubes registrados, 16 aprobados y cuatro pendientes, de manera que se pueda comprobar la regla del cupo antes de crear una edición.

En una base existente se deben conservar los datos y aplicar únicamente las migraciones necesarias, después de efectuar un respaldo y finalizar cualquier transmisión activa. El repositorio incluye upgrade_tournament_modes.sql para las modalidades y fechas de resultados, upgrade_match_simulations.sql para los informes y upgrade_discipline.sql para el registro disciplinario.

La conexión se configura por variables de entorno: DB_URL, DB_USER y DB_PASSWORD. Se recomienda utilizar un usuario de base de datos destinado a la aplicación y no incorporar contraseñas reales al repositorio. En el entorno de producción, PostgreSQL utiliza su propio esquema y proceso de inicialización; los scripts MySQL no deben ejecutarse allí.

## 5. Arquitectura de la aplicación

BracketArena sigue una arquitectura web en capas. El navegador presenta las páginas JSP generadas por el servidor y utiliza JavaScript para las interacciones dinámicas. Las solicitudes HTTP llegan a los Servlets, que validan los permisos y parámetros; las operaciones de negocio y acceso a datos se concentran en Store.java y se comunican con la base mediante JDBC. El sistema devuelve HTML o JSON según la solicitud.

El recorrido principal es navegador (HTML, CSS y JavaScript) → JSP y Servlets → lógica de negocio Java y JDBC → MySQL o PostgreSQL. Esta separación permite adaptar la presentación sin modificar las reglas esenciales del torneo.

### 5.1 Modelo de datos y conexión JDBC

DB.java centraliza la conexión con el gestor relacional utilizando las variables de entorno del proceso. Store.java contiene las estructuras que representan usuarios, equipos, torneos y partidos, además de las consultas que recuperan su estado. Los identificadores permiten relacionar los objetos Java con los registros de las tablas. El proyecto se compila con Java 21 y el conector JDBC correspondiente a cada motor.

### 5.2 Acceso a datos y transacciones

Store.java realiza las operaciones de registro, aprobación, creación del torneo, consulta de encuentros y actualización de resultados. El uso de PreparedStatement permite parametrizar las consultas, sin concatenar directamente los valores de los formularios en las sentencias SQL. Las operaciones críticas se ejecutan en transacciones para impedir que un resultado quede guardado sin que su ganador avance.

Por ejemplo, al confirmar un marcador válido, el servidor comprueba que el partido se encuentre pendiente, determina el ganador, actualiza su estado y completa la posición correspondiente en la ronda siguiente. Si ocurre un fallo durante la operación, la transacción permite revertir los cambios en lugar de conservar un campeonato incoherente.

### 5.3 Servlets, validaciones y generación de llaves

AppServlet.java está asociado a /app. Las solicitudes GET permiten abrir las vistas de Inicio, Cuadro, Equipos, registro, acceso, Administración, creación y ficha de partido. Las solicitudes POST procesan las acciones de autenticación, inscripción, aprobación, creación del torneo, simulación y registro de marcadores.

Antes de crear la edición, Java comprueba que no exista otro torneo activo, que haya exactamente 16 clubes aprobados y que los seleccionados coincidan con ese conjunto. La interfaz muestra las cantidades y deshabilita la creación cuando no se cumple el requisito. La comprobación también existe en el servidor, por lo que modificar el HTML del navegador no permite eludirla.

Una vez validada la selección, se aplica un sorteo aleatorio y se generan 15 registros de encuentros: 8 + 4 + 2 + 1. Las posiciones de las rondas posteriores se completan automáticamente al finalizar los enfrentamientos anteriores. El resultado de la gran final determina el campeón, cambia el torneo a FINALIZADO y guarda el identificador del club ganador.

### 5.4 Inicio de sesión y seguridad

Los formularios de registro solicitan nombre completo, correo electrónico y contraseña. El correo debe ser único y el registro de usuarios normales asigna un rol sin privilegios administrativos. Passwords.java utiliza PBKDF2-HMAC-SHA256 con una sal aleatoria para generar y verificar hashes de contraseñas.

El servidor conserva la sesión autenticada y comprueba el rol antes de permitir operaciones administrativas. Web.java contribuye al manejo de sesión, tokens CSRF y tratamiento seguro de valores HTML y URL. Las validaciones del cliente mejoran la experiencia, pero las reglas y los permisos decisivos se verifican en el servidor.

Los resultados y las estadísticas públicas pueden consultarse sin iniciar sesión. La aprobación de equipos y el registro de marcadores se reservan al administrador. El servicio desplegado debe configurarse con credenciales propias y no reutilizar contraseñas de demostración.

### 5.5 Vistas JSP y diseño responsivo

Las páginas activas se encuentran en web/WEB-INF/views/arena/. home.jsp presenta el estado de la edición, el progreso, los resultados y el campeón; bracket.jsp representa las llaves y los accesos a cada encuentro; teams.jsp contiene el catálogo y el registro de clubes; login.jsp y register.jsp gestionan el acceso y la creación de cuentas.

admin.jsp organiza los indicadores del torneo, las opciones de simulación, el gestor de marcadores y las solicitudes de inscripción. create.jsp permite definir la nueva edición y seleccionar participantes. match.jsp muestra la ficha técnica y la reproducción deportiva.

La interfaz combina HTML5, CSS3, Tailwind CSS y JavaScript, con archivos de estilos propios para adaptar el diseño de Stitch a la aplicación dinámica. Se incorporaron temas claro y oscuro, estados de carga tipo esqueleto, filtros, paginación, indicadores y ajustes para móviles y tablets. Las opciones administrativas se muestran únicamente cuando corresponden al rol.

### 5.6 Simulación de encuentros y actualización en tiempo real

El motor de simulación se implementa en Java. En los encuentros automáticos genera marcadores aleatorios sin empate; MatchSimulation.java construye un informe compatible con ese marcador, distribuyendo goles y otros eventos a lo largo de los 90 minutos simulados. Se calculan estadísticas de ambos tiempos y se incorporan sustituciones y tarjetas amarillas o rojas. Los datos son simulados y no representan mediciones de deportistas reales.

Existen tres modalidades de competición: creación manual con registro de resultados, simulación instantánea de encuentros pendientes y transmisión secuencial. En la modalidad en vivo, LiveTournament.java coordina un reloj persistente, el marcador previsto y una semilla aleatoria. Esto permite obtener los mismos eventos en consultas sucesivas, sin generar resultados diferentes para cada espectador.

Cada partido de 90 minutos simulados ocupa 60 segundos reales. Entre encuentros se establece una pausa de 20 segundos. El servidor determina el minuto actual a partir del tiempo transcurrido y devuelve solamente los eventos que ya deben conocerse. Al finalizar el encuentro, el resultado definitivo se registra y el ganador avanza de forma automática.

La actualización de la interfaz se realiza mediante polling. El código JavaScript envía solicitudes HTTP asíncronas con fetch al endpoint /arena-data, que devuelve información JSON. Durante un partido, las consultas se programan aproximadamente cada 1,5 segundos y durante las pausas, cada segundo; la frecuencia se reduce cuando no hay transmisión. El sistema evita superponer solicitudes y reintenta la conexión ante fallos.

La visualización 2D reutiliza el motor gráfico de reproducción para representar jugadores y balón, incluyendo goles, cambios y tarjetas. La transmisión no permite adelantar el encuentro y utiliza los datos confirmados del servidor. El replay, por su parte, permite revisar un partido finalizado. Los movimientos visuales son ilustrativos; no son los que determinan el resultado.

Esta arquitectura permite que diferentes usuarios consulten la misma competición desde sus dispositivos. La persistencia de la ejecución permite recuperar el estado tras una interrupción; cuando el servicio está suspendido, el avance se reconcilia al recibir una nueva consulta. No se utilizan WebSockets ni se necesita mantener abierta una pestaña administrativa para conservar los datos.

## 6. Configuración y ejecución

### 6.1 Versión local (MySQL)

Para ejecutar el proyecto académico se requiere JDK 21, Apache NetBeans con soporte Java Web, Apache Tomcat 10.1 u 11 y MySQL 8 o superior. El repositorio incluye la estructura de NetBeans, los archivos de compilación Ant y una configuración Maven para pruebas y empaquetado WAR.

1. Clonar el repositorio GitHub y abrir la carpeta local/ como proyecto en NetBeans.

   ```bash
   git clone https://github.com/Andri-Almengor/Proyecto-progamaci-n-2.git
   cd Proyecto-progamaci-n-2/local
   ```

1. Crear la base torneos mediante el instalador SQL indicado en la sección 4.2. Si existe una base, respaldar los registros y aplicar las migraciones requeridas en lugar de reiniciar la instalación.

1. Configurar DB_URL, DB_USER y DB_PASSWORD para que Tomcat pueda conectarse a la instancia MySQL. Verificar host, puerto, nombre de base y permisos.

1. Seleccionar Tomcat, ejecutar Clean and Build y Run. Abrir la aplicación en la ruta de ejemplo indicada a continuación.

http://localhost:8080/BracketArena/app

En una instalación de demostración se deben comprobar las cuentas, los estados de aprobación y el número de equipos antes de generar un torneo. El recorrido funcional parte de 16 aprobados, continúa con el registro de resultados y termina con la consulta del campeón. Se recomienda modificar las credenciales temporales antes de publicar la aplicación.

### 6.2 Versión desplegada (Render y PostgreSQL)

La carpeta render/ adapta la aplicación a un servicio web Docker. El Dockerfile utiliza Maven y Java 21 para compilar el archivo WAR y Tomcat 11 para publicarlo en el contexto raíz. La configuración render.yaml permite definir el servicio y la base PostgreSQL. Los valores de conexión y las credenciales administrativas se configuran como variables de entorno del alojamiento.

DatabaseBootstrap.java aplica el esquema web/WEB-INF/postgres-schema.sql y las ampliaciones necesarias en el arranque, sin reiniciar automáticamente los registros históricos. El endpoint /health permite comprobar si el servicio puede comunicarse con su base de datos. La ruta /arena-data suministra los datos dinámicos de la aplicación.

Sitio publicado: https://bracketarena.onrender.com

El entorno desplegado conserva la funcionalidad del proyecto, pero su base PostgreSQL es independiente de MySQL. Por ello, debe presentarse como una adaptación de alojamiento, no como sustitución del motor exigido en la rúbrica. El repositorio incluye pruebas para ambos entornos y un script de sincronización de componentes compartidos.

**Configuración de Render y mantenimiento de ambas versiones**

Usá [`render.yaml`](render.yaml) desde **New > Blueprint**, o un Web Service Docker con **Root Directory:** `render`, **Dockerfile Path:** `./Dockerfile` y **Docker Context:** `.`. Configurá `DB_URL`, `DB_USER` y `DB_PASSWORD` como secretos. La URL de producción utiliza `/app` sin el contexto `/BracketArena`.

Desde la raíz del repositorio, para mantener los componentes compartidos sincronizados:

```bash
python tools/sync_to_render.py
python tools/sync_to_render.py --check
```

El script conserva las configuraciones específicas del despliegue. Consultá también [la guía de actualización y validación de Inicio dinámico](docs/INICIO_DINAMICO_ENTREGA.md). En MySQL existente, respaldá los datos y detené Tomcat antes de aplicar `local/database/migrations/upgrade_tournament_modes.sql`; en PostgreSQL la migración se realiza al iniciar. No ejecutes el instalador de demostración sobre una base existente.

## 7. Pruebas funcionales y evidencias

### 7.1 Recorrido de usuario y administrador

La evaluación funcional se organiza de acuerdo con los requisitos del curso. Para el acceso público se revisan Inicio, Cuadro y Equipos sin autenticación. Para el registro se comprueban campos obligatorios, correo único y acceso mediante sesión. Para la administración se revisan las solicitudes, filtros y paginación, la aprobación de clubes y la creación condicionada al cupo.

En una edición activa se debe comprobar que los participantes no puedan modificarse, que los marcadores empatados se rechacen, que el ganador avance al encuentro correspondiente y que no se puedan editar resultados definitivos. Al finalizar la gran final, se verifica que el campeón aparezca en Inicio y permanezca registrado tras recargar la aplicación.

Las pruebas automatizadas del repositorio incluyen comprobaciones de Java con JUnit, pruebas de comportamiento JavaScript y recorridos de navegador mediante Playwright, además de ejecuciones de GitHub Actions para MySQL y PostgreSQL. Las descripciones siguientes corresponden a evidencias visuales de la interfaz proporcionadas por el grupo en el documento académico; no sustituyen una ejecución completa de las pruebas ni acreditan por sí solas todos los casos de error.

### 7.2 Evidencias visuales

Las once descripciones de figuras de la documentación académica documentan la navegación de un torneo finalizado y el acceso administrativo. El torneo de ejemplo se denomina Wombatsfc; se observan 16 participantes, 15 encuentros finalizados, 68 goles y el campeonato de Municipal Liberia. Las cifras son específicas de esa edición de demostración.

**Figura 1. Página principal y progreso del campeonato.** Inicio presenta la portada, el estado del torneo, el avance por ronda y los indicadores de participantes, partidos y goles.

**Figura 2. Resultado de la gran final y campeón.** Municipal Liberia figura como campeón tras vencer 4–3 a Santos de Guápiles; se ofrecen accesos a la ficha técnica y al replay.

**Figura 3. Estadísticas comparativas de la final.** La comparación incluye posesión, tiros, pases, córners, faltas y tarjetas. Los valores proceden de la simulación de ese encuentro.

**Figura 4. Camino hacia la final y enfrentamientos destacados.** La interfaz muestra los resultados por ronda de los finalistas y permite consultar otros partidos mediante filtros.

**Figura 5. Desempeño de equipos por ronda.** Se observan los equipos eliminados en octavos y sus indicadores de partidos, victorias, derrotas, goles y rendimiento; al final aparece el acceso a la próxima inscripción.

**Figura 6. Cuadro eliminatorio completo.** El cuadro representa los 15 encuentros de las cuatro rondas, clasificados y finalistas; incorpora búsqueda, filtros, ocultación de marcadores y controles de escala.

**Figura 7. Catálogo de equipos e inscripciones.** La vista pública muestra los clubes registrados y su estado. Para inscribir un equipo es necesario disponer de una cuenta.

**Figura 8. Formulario de inicio de sesión.** Se solicitan correo electrónico y contraseña. El formulario también permite acceder al registro de una cuenta nueva.

**Figura 9. Formulario de creación de cuenta.** El registro solicita nombre completo, correo electrónico y contraseña de al menos ocho caracteres.

**Figura 10. Panel administrativo y opciones de simulación.** Se muestran indicadores, simulación instantánea y en vivo, y filtros del gestor de marcadores. El contador 17/16 evidencia que hay una aprobación sobrante y la creación de una nueva edición está bloqueada.

**Figura 11. Gestor de inscripciones y solicitudes.** Se observan los estados de los clubes, acciones de aprobación y rechazo, filtros y paginación de ocho registros.

## 8. Conclusiones

BracketArena integra el ciclo de gestión de un torneo de eliminación directa en una aplicación web. La inscripción y aprobación de clubes, el sorteo de 16 participantes, los 15 encuentros, la validación de marcadores y la determinación del campeón se articulan mediante reglas de negocio y persistencia relacional. La separación de roles permite ofrecer consultas públicas sin exponer las operaciones administrativas.

El uso de JSP, Servlets, Java, JDBC, HTML5, CSS3, JavaScript y MySQL responde al alcance técnico del Proyecto II. Las transacciones, las llaves primarias y foráneas y los parámetros SQL contribuyen a la integridad de los datos. La versión desplegada en Render amplía las posibilidades de demostración con PostgreSQL sin sustituir el entorno académico.

Las mejoras de simulación, transmisión secuencial, replay, estadísticas y diseño responsivo aportan valor a la experiencia de organizadores y aficionados. Las evidencias descritas permiten observar el recorrido desde Inicio hasta Administración y la regla de aprobaciones. Como trabajo futuro, se podrían incorporar equipos con plantillas de jugadores personalizadas y modelos deportivos más detallados, manteniendo el carácter ilustrativo de la simulación actual.

## 9. Referencias

Almengor Quirós, A. I., & Naranjo Ruiz, I. A. (2026b). BracketArena: Sistema de gestión de torneos eliminatorios [Código fuente]. GitHub. https://github.com/Andri-Almengor/Proyecto-progamaci-n-2

Almengor Quirós, A. I., & Naranjo Ruiz, I. A. (2026a). BracketArena [Aplicación web]. https://bracketarena.onrender.com

Universidad Castro Carazo. (2026). Proyecto: Sistema de gestión de torneos eliminatorios
