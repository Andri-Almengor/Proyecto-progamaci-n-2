package com.torneo;

import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;
import java.sql.SQLException;

/** Diagnósticos sin exponer credenciales para la versión PostgreSQL. */
public class DatabaseErrorTest {
    @Test
    void classifiesAuthenticationWithoutLeakingSecrets() {
        SQLException error = new SQLException("password rejected", "28P01");
        assertEquals("DB_AUTH", DB.publicErrorCode(error));
        assertFalse(DB.publicErrorMessage(error).contains("password rejected"));
    }

    @Test
    void checksPermissionsAndSchema() {
        assertEquals("DB_PERMISSIONS", DB.publicErrorCode(new SQLException("forbidden", "42501")));
        assertEquals("DB_NOT_FOUND", DB.publicErrorCode(new SQLException("database absent", "3D000")));
        assertEquals("DB_SCHEMA", DB.publicErrorCode(new SQLException("table absent", "42P01")));
        assertEquals("DB_SCHEMA", DB.publicErrorCode(new SQLException("column absent", "42703")));
    }

    @Test
    void nestedNetworkFailure() {
        SQLException outer = new SQLException("wrapper", new SQLException("connection refused", "08001"));
        assertEquals("DB_CONNECTION", DB.publicErrorCode(outer));
    }

    @Test
    void validatesRenderJdbcConfig() {
        String url = DB.jdbcUrl("", "postgres.internal", "5432", "torneos", "prefer");
        assertEquals("jdbc:postgresql://postgres.internal:5432/torneos?sslmode=prefer&ApplicationName=BracketArena", url);
        assertEquals("jdbc:postgresql://db:5432/x", DB.jdbcUrl("jdbc:postgresql://db:5432/x", "", "", "", ""));
        assertThrows(IllegalArgumentException.class,
                () -> DB.jdbcUrl("jdbc:mysql://db/x", "", "", "", ""));
    }
}
