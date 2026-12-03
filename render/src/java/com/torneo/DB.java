package com.torneo;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

/**
 * Versión Render: JDBC PostgreSQL. No se usa MySQL ni credenciales por defecto.
 * Render Blueprint inyecta DB_HOST, DB_NAME, DB_USER y DB_PASSWORD.
 */
public final class DB {
    private DB() {}

    private static String env(String name) {
        String val = System.getenv(name);
        return val == null ? "" : val.trim();
    }

    static String jdbcUrl(String override, String host, String port,
                          String database, String sslmode) {
        if (override != null && !override.isBlank()) {
            if (!override.startsWith("jdbc:postgresql://")) {
                throw new IllegalArgumentException("DB_URL debe ser jdbc:postgresql://...");
            }
            return override;
        }
        if (host == null || host.isBlank() || database == null || database.isBlank()) {
            throw new IllegalArgumentException("Faltan DB_HOST o DB_NAME");
        }
        if (host.contains("/") || host.contains("?") || database.contains("/") ||
                database.contains("?") || database.contains("#")) {
            throw new IllegalArgumentException("Host o base de datos inválidos");
        }
        String resolvedPort = port == null || port.isBlank() ? "5432" : port.trim();
        if (!resolvedPort.matches("[0-9]{2,5}")) {
            throw new IllegalArgumentException("DB_PORT inválido");
        }
        String tls = sslmode == null || sslmode.isBlank() ? "prefer" : sslmode;
        if (!java.util.Set.of("disable","allow","prefer","require","verify-ca","verify-full")
                .contains(tls)) throw new IllegalArgumentException("DB_SSLMODE inválido");
        return "jdbc:postgresql://" + host + ":" + resolvedPort + "/" + database +
                "?sslmode=" + tls + "&ApplicationName=BracketArena";
    }

    public static Connection open() throws SQLException {
        try {
            Class.forName("org.postgresql.Driver");
            String url = jdbcUrl(env("DB_URL"), env("DB_HOST"), env("DB_PORT"),
                    env("DB_NAME"), env("DB_SSLMODE"));
            String user = env("DB_USER");
            String password = System.getenv("DB_PASSWORD");
            if (user.isBlank() || password == null || password.isEmpty()) {
                throw new IllegalArgumentException("Faltan DB_USER o DB_PASSWORD");
            }
            return DriverManager.getConnection(url, user, password);
        } catch (ClassNotFoundException | IllegalArgumentException error) {
            throw new SQLException("Configuración de PostgreSQL inválida", "08001", error);
        }
    }

    /** Código de error seguro, sin exponer URL, usuario ni contraseña. */
    public static String publicErrorCode(SQLException error) {
        for (Throwable cause = error; cause != null; cause = cause.getCause()) {
            if (!(cause instanceof SQLException sql)) continue;
            String state = sql.getSQLState();
            if (state == null) continue;
            if (state.equals("28P01") || state.equals("28000")) return "DB_AUTH";
            if (state.equals("42501")) return "DB_PERMISSIONS";
            if (state.equals("3D000")) return "DB_NOT_FOUND";
            if (state.equals("42P01") || state.equals("42703")) return "DB_SCHEMA";
            if (state.startsWith("08") || state.equals("57P01") || state.equals("53300")) {
                return "DB_CONNECTION";
            }
        }
        return "DB_ERROR";
    }

    public static String publicErrorMessage(SQLException error) {
        return switch (publicErrorCode(error)) {
            case "DB_AUTH" -> "PostgreSQL rechazó las credenciales configuradas en Render.";
            case "DB_PERMISSIONS" -> "El usuario PostgreSQL no tiene permisos sobre las tablas.";
            case "DB_NOT_FOUND" -> "La base PostgreSQL no existe. Revisá DB_NAME.";
            case "DB_SCHEMA" -> "Falta una tabla o columna de PostgreSQL. Revisá el inicio del servicio.";
            case "DB_CONNECTION" -> "No se puede conectar con Render Postgres. Revisá la red y las variables DB_HOST, DB_NAME, DB_USER y DB_PASSWORD.";
            default -> "No fue posible consultar PostgreSQL. Revisá los registros del servicio en Render.";
        };
    }
}
