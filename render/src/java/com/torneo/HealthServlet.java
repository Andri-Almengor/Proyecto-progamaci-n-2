package com.torneo;

import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

/** Comprobación real para Render, sin divulgar información privada de la base. */
@WebServlet("/health")
public final class HealthServlet extends HttpServlet {
    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws IOException {
        response.setContentType("text/plain; charset=UTF-8");
        response.setHeader("Cache-Control", "no-store");
        try (Connection connection = DB.open();
             PreparedStatement query = connection.prepareStatement(
                     "SELECT 1 FROM system_lock WHERE lock_id=1");
             ResultSet result = query.executeQuery()) {
            if (!result.next()) throw new SQLException("Esquema no inicializado");
            response.setStatus(200);
            response.getWriter().print("ok");
        } catch (SQLException error) {
            response.setStatus(503);
            response.getWriter().print("unavailable");
        }
    }
}
