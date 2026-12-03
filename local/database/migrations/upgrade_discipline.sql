-- Tarjetas simuladas. Detener Tomcat y finalizar la transmisión antes de aplicar.
USE torneos;
SET @arena_sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='match_simulations' AND column_name='discipline_recorded'),
  'SELECT 1', 'ALTER TABLE match_simulations ADD COLUMN discipline_recorded BOOLEAN NOT NULL DEFAULT FALSE');
PREPARE arena_stmt FROM @arena_sql;
EXECUTE arena_stmt;
DEALLOCATE PREPARE arena_stmt;
SET @arena_sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='match_events' AND column_name='event_type' AND column_type LIKE '%AMARILLA%' AND column_type LIKE '%ROJA%'),
  'SELECT 1', 'ALTER TABLE match_events MODIFY COLUMN event_type ENUM(''GOL'',''CAMBIO'',''AMARILLA'',''ROJA'') NOT NULL');
PREPARE arena_stmt FROM @arena_sql;
EXECUTE arena_stmt;
DEALLOCATE PREPARE arena_stmt;
