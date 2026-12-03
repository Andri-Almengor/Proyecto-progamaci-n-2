package com.torneo;

import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;

/** Roles y validaciones de las nuevas acciones de administración (sin conexión DB). */
public class AdminToolsTest {
    @Test
    void onlyAdministratorsCanApproveDuringManualRegistration() {
        Store.User visitor = new Store.User(33L, "Invitado", "guest@example.test", "USUARIO");
        Store.RuleException denied = assertThrows(Store.RuleException.class,
                () -> Store.addTeam(visitor, "Club Prueba", "88888888", "", true));
        assertTrue(denied.getMessage().contains("administrador"));
        assertThrows(Store.RuleException.class,
                () -> Store.addTeam(null, "Club Prueba", "88888888", "", true));
    }

    @Test
    void onlyAdminsCanChangeTheirProfileAndNamesMustBeValid() {
        Store.User visitor = new Store.User(33L, "Invitado", "guest@example.test", "USUARIO");
        Store.User admin = new Store.User(1L, "Administrador", "admin@example.test", "ADMIN");
        assertThrows(Store.RuleException.class, () -> Store.updateAdminName(visitor, "Otro nombre"));
        assertThrows(Store.RuleException.class, () -> Store.updateAdminName(null, "Otro nombre"));
        assertThrows(Store.RuleException.class, () -> Store.updateAdminName(admin, "X"));
        assertThrows(Store.RuleException.class,
                () -> Store.updateAdminName(admin, "X".repeat(121)));
    }
}
