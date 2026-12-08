-- BRACKET ARENA | 20 equipos de demostración, edición 2026
-- Requisitos: MySQL 8+, database/schema/torneos.sql aplicado previamente.
-- Ejecutar con una cuenta administradora de MySQL, NO con el usuario CRUD de la app.
-- Es seguro repetirlo: NO borra equipos, NO modifica equipos existentes
-- y NO inserta nada si hay un torneo ACTIVO.
--
-- Reglas de aprobación:
-- * Base nueva: 16 APROBADOS y 4 PENDIENTES, sin participantes preseleccionados.
-- * Base con otros clubes: aprueba nuevos solo hasta completar 16; no altera estados previos.
-- * Equipos que ya existan conservan nombre, estado, dueño y demás datos.
-- * Un torneo se crea desde la aplicación, no directamente por este script.

USE torneos;

DROP TEMPORARY TABLE IF EXISTS _bracket_demo20;
CREATE TEMPORARY TABLE _bracket_demo20 (
  numero TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

INSERT INTO _bracket_demo20 (numero, nombre) VALUES
  (1, 'Deportivo Saprissa'),
  (2, 'Liga Deportiva Alajuelense'),
  (3, 'Club Sport Herediano'),
  (4, 'Club Sport Cartaginés'),
  (5, 'Sporting FC'),
  (6, 'Asociación Deportiva San Carlos'),
  (7, 'Municipal Pérez Zeledón'),
  (8, 'Puntarenas FC'),
  (9, 'Inter San Carlos'),
  (10, 'Escorpiones de Belén'),
  (11, 'Guadalupe FC'),
  (12, 'Municipal Liberia'),
  (13, 'Santos de Guápiles'),
  (14, 'AD Guanacasteca'),
  (15, 'Municipal Grecia'),
  (16, 'AD Carmelita'),
  (17, 'Uruguay de Coronado'),
  (18, 'Jicaral Sercoba'),
  (19, 'Sarchí FC'),
  (20, 'Municipal Turrialba');

-- El mismo candado que usa Java para inscripciones/aprobaciones.
START TRANSACTION;
SELECT lock_id FROM system_lock WHERE lock_id = 1 FOR UPDATE;

SET @torneo_activo := (SELECT COUNT(*) FROM tournaments WHERE status = 'ACTIVO');
SET @aprobados_antes := (SELECT COUNT(*) FROM teams WHERE status = 'APROBADO');

-- Identificamos únicamente los equipos del catálogo que aún faltan.
DROP TEMPORARY TABLE IF EXISTS _bracket_demo20_faltantes;
CREATE TEMPORARY TABLE _bracket_demo20_faltantes AS
SELECT d.numero, d.nombre,
       ROW_NUMBER() OVER (ORDER BY d.numero) AS prioridad
FROM _bracket_demo20 AS d
LEFT JOIN teams AS existentes ON existentes.name = d.nombre
WHERE existentes.id IS NULL;

INSERT INTO teams (name, shield_url, phone, owner_id, status)
SELECT f.nombre, '', '00000000', u.id,
  CASE WHEN @aprobados_antes + f.prioridad <= 16 THEN 'APROBADO' ELSE 'PENDIENTE' END
FROM _bracket_demo20_faltantes AS f
JOIN users AS u
  ON u.email = 'admin@torneo.local' AND u.role = 'ADMIN'
WHERE @torneo_activo = 0
ORDER BY f.numero;

COMMIT;
DROP TEMPORARY TABLE IF EXISTS _bracket_demo20_faltantes;
DROP TEMPORARY TABLE IF EXISTS _bracket_demo20;

-- Confirmación (no crea el torneo: lo hace la aplicación).
SELECT CASE WHEN @torneo_activo > 0
  THEN 'No se agregaron equipos porque ya existe un torneo activo.'
  ELSE 'Carga finalizada. Revisar cantidad de aprobados y pendientes.'
END AS mensaje;

SELECT status, COUNT(*) AS cantidad
FROM teams
GROUP BY status
ORDER BY status;

SELECT id, name, status, owner_id
FROM teams
WHERE name IN ('Deportivo Saprissa', 'Liga Deportiva Alajuelense', 'Club Sport Herediano', 'Club Sport Cartaginés', 'Sporting FC', 'Asociación Deportiva San Carlos', 'Municipal Pérez Zeledón', 'Puntarenas FC', 'Inter San Carlos', 'Escorpiones de Belén', 'Guadalupe FC', 'Municipal Liberia', 'Santos de Guápiles', 'AD Guanacasteca', 'Municipal Grecia', 'AD Carmelita', 'Uruguay de Coronado', 'Jicaral Sercoba', 'Sarchí FC', 'Municipal Turrialba')
ORDER BY id;
