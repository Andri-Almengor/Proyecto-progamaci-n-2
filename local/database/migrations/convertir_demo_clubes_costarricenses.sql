-- BracketArena / MIGRACIÓN OPCIONAL DE CATÁLOGO LOCAL (MySQL 8+)
-- Ejecutar solo para reemplazar los equipos ficticios del paquete de demostración.
-- Conserva ID, estado, dueño y resultados. NO toca equipos en torneos,
-- inscripciones reales ni registros con teléfono/escudo personalizado.
-- Este SQL no afecta Render Postgres (su actualización está en DatabaseBootstrap).
USE torneos;
START TRANSACTION;
SELECT lock_id FROM system_lock WHERE lock_id = 1 FOR UPDATE;

CREATE TEMPORARY TABLE IF NOT EXISTS _demo_clubes_cr (
  numero INT PRIMARY KEY,
  anterior VARCHAR(100) NOT NULL UNIQUE,
  nuevo VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

INSERT IGNORE INTO _demo_clubes_cr (numero, anterior, nuevo) VALUES
  (1, 'Leones del Valle', 'Deportivo Saprissa'),
  (2, 'Aguilas Doradas FC', 'Liga Deportiva Alajuelense'),
  (3, 'Halcones del Sur', 'Club Sport Herediano'),
  (4, 'Toros de Acero', 'Club Sport Cartaginés'),
  (5, 'Pumas de la Montana', 'Sporting FC'),
  (6, 'Titanes del Norte', 'Asociación Deportiva San Carlos'),
  (7, 'Guerreros del Sol', 'Municipal Pérez Zeledón'),
  (8, 'Panteras Negras', 'Puntarenas FC'),
  (9, 'Rayos de Occidente', 'Inter San Carlos'),
  (10, 'Dragones Rojos', 'Escorpiones de Belén'),
  (11, 'Lobos de la Capital', 'Guadalupe FC'),
  (12, 'Centuriones FC', 'Municipal Liberia'),
  (13, 'Huracanes del Pacifico', 'Santos de Guápiles'),
  (14, 'Deportivo Olimpo', 'AD Guanacasteca'),
  (15, 'Fenix United', 'Municipal Grecia'),
  (16, 'Estrellas del Caribe', 'AD Carmelita'),
  (17, 'Academia Aurora', 'Uruguay de Coronado'),
  (18, 'Atletico Horizonte', 'Jicaral Sercoba'),
  (19, 'Union Esmeralda', 'Sarchí FC'),
  (20, 'Real Tempestad', 'Municipal Turrialba');

UPDATE teams t
JOIN _demo_clubes_cr c ON c.anterior=t.name
JOIN users u ON u.id=t.owner_id AND u.email='admin@torneo.local'
LEFT JOIN tournament_teams tt ON tt.team_id=t.id
LEFT JOIN teams existe ON existe.name=c.nuevo
SET t.name=c.nuevo
WHERE tt.team_id IS NULL
  AND existe.id IS NULL
  AND t.phone='00000000' AND t.shield_url='';

COMMIT;
DROP TEMPORARY TABLE IF EXISTS _demo_clubes_cr;
SELECT id,name,status FROM teams ORDER BY id;
