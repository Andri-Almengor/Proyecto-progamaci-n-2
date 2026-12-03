-- BracketArena: modalidad y procedencia. Ejecutar como administrador MySQL.
-- Idempotente: conserva resultados, fechas, cuentas e IDs existentes.
USE torneos;
SET @arena_sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='tournaments' AND column_name='creation_mode'),
  'SELECT 1', 'ALTER TABLE tournaments ADD COLUMN creation_mode ENUM(''UNKNOWN'',''MANUAL'',''INSTANT'',''LIVE'') NOT NULL DEFAULT ''UNKNOWN''');
PREPARE arena_stmt FROM @arena_sql;
EXECUTE arena_stmt;
DEALLOCATE PREPARE arena_stmt;
SET @arena_sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='matches' AND column_name='result_source'),
  'SELECT 1', 'ALTER TABLE matches ADD COLUMN result_source ENUM(''UNKNOWN'',''MANUAL'',''INDIVIDUAL'',''INSTANT'',''LIVE'') NOT NULL DEFAULT ''UNKNOWN''');
PREPARE arena_stmt FROM @arena_sql;
EXECUTE arena_stmt;
DEALLOCATE PREPARE arena_stmt;
