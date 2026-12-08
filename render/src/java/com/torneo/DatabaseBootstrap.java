package com.torneo;

import jakarta.servlet.ServletContextEvent;
import jakarta.servlet.ServletContextListener;
import jakarta.servlet.annotation.WebListener;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.Locale;

/**
 * Inicialización idempotente exclusivamente para la distribución Render.
 * Crea tablas PostgreSQL y una cuenta administrativa con secreto externo.
 * Nunca borra tablas, reinicia estadísticas ni publica credenciales de prueba.
 */
@WebListener
public final class DatabaseBootstrap implements ServletContextListener {
    private static final String SCHEMA = "/WEB-INF/postgres-schema.sql";
    private static final String[] TEAM_NAMES = {
        "Deportivo Saprissa",
        "Liga Deportiva Alajuelense",
        "Club Sport Herediano",
        "Club Sport Cartaginés",
        "Sporting FC",
        "Asociación Deportiva San Carlos",
        "Municipal Pérez Zeledón",
        "Puntarenas FC",
        "Inter San Carlos",
        "Escorpiones de Belén",
        "Guadalupe FC",
        "Municipal Liberia",
        "Santos de Guápiles",
        "AD Guanacasteca",
        "Municipal Grecia",
        "AD Carmelita",
        "Uruguay de Coronado",
        "Jicaral Sercoba",
        "Sarchí FC",
        "Municipal Turrialba"
    };
    private static final String[] LEGACY_TEAMS = {
        "Leones del Valle",
        "Aguilas Doradas FC",
        "Halcones del Sur",
        "Toros de Acero",
        "Pumas de la Montana",
        "Titanes del Norte",
        "Guerreros del Sol",
        "Panteras Negras",
        "Rayos de Occidente",
        "Dragones Rojos",
        "Lobos de la Capital",
        "Centuriones FC",
        "Huracanes del Pacifico",
        "Deportivo Olimpo",
        "Fenix United",
        "Estrellas del Caribe",
        "Academia Aurora",
        "Atletico Horizonte",
        "Union Esmeralda",
        "Real Tempestad"
    };

    @Override
    public void contextInitialized(ServletContextEvent event) {
        String email = System.getenv("ADMIN_EMAIL");
        String password = System.getenv("ADMIN_PASSWORD");
        if (email == null || email.isBlank() || password == null || password.length() < 12) {
            throw new IllegalStateException(
                    "Configurá ADMIN_EMAIL y ADMIN_PASSWORD (mínimo 12 caracteres) en Render.");
        }
        email = email.trim().toLowerCase(Locale.ROOT);
        if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new IllegalStateException("ADMIN_EMAIL no tiene formato válido.");
        }
        try (InputStream input = event.getServletContext().getResourceAsStream(SCHEMA)) {
            if (input == null) throw new IllegalStateException("Falta el esquema PostgreSQL en el WAR.");
            String schema = new String(input.readAllBytes(), StandardCharsets.UTF_8);
            try (Connection connection = DB.open()) {
                connection.setAutoCommit(false);
                try {
                    // Evita carreras entre dos despliegues que comparten la misma base.
                    try (Statement sql = connection.createStatement()) {
                        sql.execute("SELECT pg_advisory_xact_lock(20261203)");
                        for (String part : schema.split(";")) {
                            if (!part.isBlank()) sql.execute(part);
                        }
                    }
                    String adminName = System.getenv("ADMIN_NAME");
                    if (adminName == null || adminName.isBlank())
                        adminName = "Administrador del Torneo";
                    adminName = adminName.trim();
                    if (adminName.length() < 3 || adminName.length() > 120)
                        throw new IllegalStateException("ADMIN_NAME debe contener entre 3 y 120 caracteres.");
                    long adminId = ensureAdmin(connection, email, password, adminName);
                    renameLegacyDemoTeams(connection, adminId);
                    if ("true".equalsIgnoreCase(System.getenv("SEED_DEMO"))) {
                        seedDemoIfEmpty(connection, adminId);
                    }
                    connection.commit();
                    event.getServletContext().log("BracketArena PostgreSQL: esquema listo.");
                } catch (Exception error) {
                    connection.rollback();
                    throw error;
                }
            }
        } catch (Exception error) {
            throw new IllegalStateException(
                    "Error inicializando PostgreSQL; revisá las variables y permisos del servicio Render.", error);
        }
    }

    private static long ensureAdmin(Connection connection, String email, String password, String adminName)
            throws Exception {
        // ON CONFLICT preserva contraseñas ya cambiadas y cuentas existentes.
        try (PreparedStatement statement = connection.prepareStatement(
                "INSERT INTO users (full_name, email, password_hash, role) " +
                "VALUES (?, ?, ?, 'ADMIN') ON CONFLICT (email) DO NOTHING")) {
            statement.setString(1, adminName);
            statement.setString(2, email);
            statement.setString(3, Passwords.hash(password));
            statement.executeUpdate();
        }
        // Actualiza solo el nombre de plantilla de instalaciones anteriores.
        // Los nombres personalizados nunca se sobrescriben.
        try (PreparedStatement statement = connection.prepareStatement(
                "UPDATE users SET full_name=? WHERE email=? AND role='ADMIN' " +
                "AND full_name='Administrador del Torneo'")) {
            statement.setString(1, adminName);
            statement.setString(2, email);
            statement.executeUpdate();
        }
        try (PreparedStatement statement = connection.prepareStatement(
                "SELECT id, role FROM users WHERE email=?")) {
            statement.setString(1, email);
            try (ResultSet rows = statement.executeQuery()) {
                if (!rows.next() || !"ADMIN".equals(rows.getString("role"))) {
                    throw new IllegalStateException(
                            "ADMIN_EMAIL pertenece a una cuenta sin permisos ADMIN.");
                }
                return rows.getLong("id");
            }
        }
    }

    /**
     * Actualiza exclusivamente los nombres sintéticos instalados por la demo previa.
     * Conserva ID, estado de aprobación, responsable y todos los datos históricos.
     * No renombra equipos incluidos en torneos ni registros personalizados.
     */
    private static void renameLegacyDemoTeams(Connection connection, long adminId)
            throws Exception {
        try (PreparedStatement change = connection.prepareStatement(
                "UPDATE teams SET name=? WHERE name=? AND owner_id=? " +
                "AND phone='00000000' AND shield_url='' " +
                "AND NOT EXISTS (SELECT 1 FROM tournament_teams tt WHERE tt.team_id=teams.id) " +
                "AND NOT EXISTS (SELECT 1 FROM teams existing WHERE existing.name=?)")) {
            for (int i = 0; i < LEGACY_TEAMS.length; i++) {
                change.setString(1, TEAM_NAMES[i]);
                change.setString(2, LEGACY_TEAMS[i]);
                change.setLong(3, adminId);
                change.setString(4, TEAM_NAMES[i]);
                change.executeUpdate();
            }
        }
    }

    private static void seedDemoIfEmpty(Connection connection, long adminId)
            throws Exception {
        try (Statement statement = connection.createStatement();
             ResultSet teams = statement.executeQuery("SELECT COUNT(*) FROM teams")) {
            teams.next();
            if (teams.getLong(1) != 0) return; // No altera inscripciones existentes.
        }
        try (PreparedStatement p = connection.prepareStatement(
                "INSERT INTO teams (name, shield_url, phone, owner_id, status) " +
                "VALUES (?, '', '00000000', ?, ?) ON CONFLICT (name) DO NOTHING")) {
            for (int index = 0; index < TEAM_NAMES.length; index++) {
                p.setString(1, TEAM_NAMES[index]);
                p.setLong(2, adminId);
                p.setString(3, index < 16 ? "APROBADO" : "PENDIENTE");
                p.addBatch();
            }
            p.executeBatch();
        }
    }
}
