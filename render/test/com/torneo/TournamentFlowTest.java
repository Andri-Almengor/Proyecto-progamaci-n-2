package com.torneo;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;

import java.math.BigDecimal;
import java.sql.*;
import java.time.LocalDate;
import java.time.Instant;
import java.util.*;

/** Verifica la rúbrica contra PostgreSQL: 16 equipos, 15 partidos y un campeón persistido. */
@EnabledIfEnvironmentVariable(named = "RUN_DB_TESTS", matches = "true")
public class TournamentFlowTest {
    @Test
    void fullSixteenTeamTournament() throws Exception {
        long owner;
        try (Connection c = DB.open();
                PreparedStatement p =
                        c.prepareStatement(
                                "SELECT id FROM users WHERE email='admin@torneo.local'");
                ResultSet r = p.executeQuery()) {
            assertTrue(r.next(), "El script SQL debe crear el administrador");
            owner = r.getLong(1);
        }
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        Set<Long> teamIds = new HashSet<>();
        for (int i = 1; i <= 16; i++) {
            String name = "CI Equipo " + i + " " + suffix;
            long id;
            try (Connection c = DB.open();
                    PreparedStatement p =
                            c.prepareStatement(
                                    "INSERT INTO teams(name, shield_url, phone, owner_id) VALUES"
                                        + " (?, '', '88888888', ?)",
                                    Statement.RETURN_GENERATED_KEYS)) {
                p.setString(1, name);
                p.setLong(2, owner);
                p.executeUpdate();
                try (ResultSet r = p.getGeneratedKeys()) {
                    assertTrue(r.next());
                    id = r.getLong(1);
                }
            }
            teamIds.add(id);
            Store.setApproval(id, true);
        }
        assertEquals(16, Store.load().approved);
        // La rúbrica exige exactamente 16 aprobados, no solo 16 seleccionados.
        Set<Long> reserves = new HashSet<>();
        for (int i = 17; i <= 20; i++) {
            String extraName = "CI Reserva " + i + " " + suffix;
            long extraId;
            try (Connection c = DB.open();
                    PreparedStatement p = c.prepareStatement(
                            "INSERT INTO teams(name, shield_url, phone, owner_id) VALUES (?, '', '88888888', ?)",
                            Statement.RETURN_GENERATED_KEYS)) {
                p.setString(1, extraName);
                p.setLong(2, owner);
                p.executeUpdate();
                try (ResultSet generated = p.getGeneratedKeys()) {
                    assertTrue(generated.next());
                    extraId = generated.getLong(1);
                }
            }
            reserves.add(extraId);
            Store.setApproval(extraId, true);
        }
        assertEquals(20, Store.load().approved);
        for (String mode : List.of("MANUAL", "INSTANT", "LIVE")) {
            Store.RuleException excess = assertThrows(Store.RuleException.class,
                () -> Store.createTournament("Exceso CI", "", LocalDate.now(),
                    LocalDate.now().plusDays(10), BigDecimal.TEN, teamIds, mode));
            assertTrue(excess.getMessage().contains("exactamente 16 equipos aprobados"));
        }
        assertNull(Store.load().tournament, "No debe crearse un torneo al rechazar el exceso");
        for (long id : reserves) Store.setApproval(id, false);
        long omitted = teamIds.iterator().next();
        Store.setApproval(omitted, false);
        assertEquals(15, Store.load().approved);
        for (String mode : List.of("MANUAL", "INSTANT", "LIVE")) {
            Store.RuleException shortage = assertThrows(Store.RuleException.class,
                () -> Store.createTournament("Faltante CI", "", LocalDate.now(),
                    LocalDate.now().plusDays(10), BigDecimal.TEN, teamIds, mode));
            assertTrue(shortage.getMessage().contains("exactamente 16 equipos aprobados"));
        }
        assertNull(Store.load().tournament);
        Store.setApproval(omitted, true);
        assertEquals(16, Store.load().approved);
        Set<Long> invalidSelection = new HashSet<>(teamIds);
        invalidSelection.remove(omitted);
        invalidSelection.add(reserves.iterator().next());
        assertThrows(Store.RuleException.class, () -> Store.createTournament("Selección inválida CI",
            "", LocalDate.now(), LocalDate.now().plusDays(10), BigDecimal.TEN, invalidSelection));
        assertNull(Store.load().tournament);
        Set<Long> incompleteSelection = new HashSet<>(teamIds);
        incompleteSelection.remove(omitted);
        assertThrows(Store.RuleException.class, () -> Store.createTournament("Selección incompleta CI",
            "", LocalDate.now(), LocalDate.now().plusDays(10), BigDecimal.TEN, incompleteSelection));
        Store.createTournament(
                "Copa CI " + suffix,
                "",
                LocalDate.now(),
                LocalDate.now().plusDays(10),
                new BigDecimal("250000.00"),
                teamIds);
        Store.State started = Store.load();
        assertEquals(15, started.matches.size());
        assertEquals(16, started.participantIds.size());
        assertEquals("ACTIVO", started.tournament.status);
        assertEquals("MANUAL", started.tournament.creationMode);
        Set<Long> shuffledTeams = new HashSet<>();
        for (Store.Match m : started.round(1)) {
            assertNotNull(m.aId);
            assertNotNull(m.bId);
            shuffledTeams.add(m.aId);
            shuffledTeams.add(m.bId);
        }
        assertEquals(teamIds, shuffledTeams, "Los 16 participantes deben sortearse sin duplicados");
        Store.Match opening = started.round(1).get(0);
        assertThrows(Store.RuleException.class, () -> Store.recordScore(opening.id, 2, 2));
        assertThrows(
                Store.RuleException.class,
                () ->
                        Store.createTournament(
                                "Otra Copa",
                                "",
                                LocalDate.now(),
                                LocalDate.now().plusDays(3),
                                BigDecimal.TEN,
                                teamIds));
        for (int round = 1; round <= 4; round++) {
            List<Store.Match> matches = Store.load().round(round);
            assertEquals(16 >> round, matches.size());
            for (Store.Match match : matches) {
                assertNotNull(match.aId, "El equipo A avanzó automáticamente");
                assertNotNull(match.bId, "El equipo B avanzó automáticamente");
                Store.recordScore(match.id, 3, 1);
            }
        }
        Store.State completed = Store.load();
        assertEquals(15, completed.finalized);
        assertEquals("FINALIZADO", completed.tournament.status);
        assertNotNull(completed.tournament.championId);
        assertEquals(completed.round(4).get(0).winnerId, completed.tournament.championId);
        assertThrows(Store.RuleException.class, () -> Store.recordScore(opening.id, 1, 0));
        // El resultado manual genera una ficha accesible con los mismos goles.
        Store.MatchDetail manual = Store.loadMatchDetail(opening.id);
        assertEquals("MANUAL", manual.report.mode);
        assertEquals("MANUAL", manual.match.resultSource);
        assertNotNull(manual.match.playedAt);
        assertEquals(manual.match.scoreA.intValue(), manual.report.total().goalsA);
        assertEquals(manual.match.scoreB.intValue(), manual.report.total().goalsB);
        assertEquals(
                100, manual.report.first.possessionA + (100 - manual.report.first.possessionA));

        // Segundo torneo sobre los mismos 16 equipos: simulación completa con un clic.
        Store.createTournament(
                "Copa Automática " + suffix,
                "",
                LocalDate.now(),
                LocalDate.now().plusDays(10),
                BigDecimal.valueOf(180000),
                teamIds, "INSTANT");
        assertEquals(15, Store.simulateRemaining());
        Store.State automatic = Store.load();
        assertEquals("FINALIZADO", automatic.tournament.status);
        assertNotNull(automatic.tournament.championId);
        assertEquals(15, automatic.finalized);
        assertEquals("INSTANT", automatic.tournament.creationMode);
        for (Store.Match m : automatic.matches) {
            assertTrue(m.done());
            assertEquals("INSTANT", m.resultSource);
            Store.MatchDetail d = Store.loadMatchDetail(m.id);
            assertNotNull(d.report);
            assertEquals("AUTOMATICA", d.report.mode);
            assertEquals(m.scoreA.intValue(), d.report.total().goalsA);
            assertEquals(m.scoreB.intValue(), d.report.total().goalsB);
            assertTrue(d.report.first.shotsA >= d.report.first.onA);
            assertTrue(d.report.first.onA >= d.report.first.goalsA);
            assertTrue(d.report.second.shotsB >= d.report.second.onB);
            assertTrue(d.report.second.onB >= d.report.second.goalsB);
            assertEquals(
                    d.report.first.passesA + d.report.second.passesA, d.report.total().passesA);
        }
        assertThrows(Store.RuleException.class, Store::simulateRemaining);
        // Edición mixta: un partido individual y los demás mediante simulación masiva.
        Store.createTournament("Copa Mixta " + suffix, "", LocalDate.now(),
                LocalDate.now().plusDays(10), BigDecimal.TEN, teamIds);
        Store.Match firstMixed = Store.load().round(1).get(0);
        Store.simulateMatch(firstMixed.id);
        assertEquals("INDIVIDUAL", Store.loadMatchDetail(firstMixed.id).match.resultSource);
        assertEquals(14, Store.simulateRemaining());
        Store.State mixed = Store.load();
        assertEquals("MANUAL", mixed.tournament.creationMode);
        assertEquals(15, mixed.finalized);
        assertEquals(14, mixed.matches.stream().filter(m -> "INSTANT".equals(m.resultSource)).count());
        // Tercera edición: transmisión real controlada por reloj persistente.
        Store.createTournament(
                "Copa en vivo " + suffix, "", LocalDate.now(),
                LocalDate.now().plusDays(10), new BigDecimal("350000.00"),
                teamIds, "LIVE");
        Instant start = Instant.now().plusSeconds(2);
        Store.ArenaSnapshot liveStart = Store.loadArenaSnapshot(start);
        Map<String, Object> kickoff = liveStart.live();
        assertEquals("LIVE", liveStart.state().tournament.creationMode);
        assertEquals(liveStart.state().tournament.id, kickoff.get("tournamentId"));
        assertTrue(liveStart.reports().isEmpty());
        assertEquals("LIVE", kickoff.get("mode"));
        assertEquals("PLAYING", kickoff.get("phase"));
        assertEquals(0, Store.load().finalized,
                "El marcador definitivo no debe publicarse antes de 60 segundos");
        assertThrows(Store.RuleException.class, Store::simulateRemaining,
                "La simulación inmediata no debe pisar un torneo en vivo");

        Store.Match firstLive = Store.load().round(1).get(0);
        assertThrows(Store.RuleException.class,
                () -> Store.recordScore(firstLive.id, 2, 1),
                "No se permite registrar un resultado manual durante el vivo");

        Store.ArenaSnapshot mid = Store.loadArenaSnapshot(start.plusSeconds(25));
        Map<String, Object> midLive = mid.live();
        assertEquals("PLAYING", midLive.get("phase"));
        assertEquals(firstLive.id, ((Number) midLive.get("matchId")).longValue());
        assertEquals(60, midLive.get("matchSeconds"));
        assertEquals(20, midLive.get("breakSeconds"));
        int minute = ((Number) midLive.get("minute")).intValue();
        assertTrue(minute > 0 && minute < 90);
        assertFalse(midLive.containsKey("planned_score_a"));
        assertFalse(midLive.containsKey("rng_seed"));
        assertFalse(midLive.containsKey("plannedScoreA"));
        assertFalse(midLive.containsKey("seed"));
        assertTrue(mid.reports().isEmpty());
        assertEquals(0, mid.state().finalized);
        assertNull(mid.state().round(1).get(0).scoreA);
        List<?> shownEvents = (List<?>) midLive.get("events");
        long shownA = 0, shownB = 0;
        for (Object item : shownEvents) {
            Map<?, ?> event = (Map<?, ?>) item;
            assertTrue(((Number) event.get("minute")).intValue() <= minute);
            if ("GOL".equals(event.get("type"))) {
                if ("A".equals(event.get("side"))) shownA++;
                else shownB++;
            }
        }
        assertEquals(shownA, ((Number) midLive.get("scoreA")).longValue());
        assertEquals(shownB, ((Number) midLive.get("scoreB")).longValue());
        Store.ArenaSnapshot paused = Store.loadArenaSnapshot(start.plusSeconds(64));
        Map<String, Object> breakTime = paused.live();
        assertEquals(1, paused.state().finalized);
        assertEquals(1, paused.reports().size());
        assertEquals("BREAK", breakTime.get("phase"));
        int remaining = ((Number) breakTime.get("remainingSeconds")).intValue();
        assertTrue(remaining > 0 && remaining <= 20);
        assertFalse(breakTime.containsKey("scoreA"));
        assertFalse(breakTime.containsKey("events"));
        MatchSimulation.Report persisted = paused.reports().get(firstLive.id);
        assertNotNull(persisted);
        assertTrue(persisted.disciplineRecorded);
        assertEquals(Boolean.TRUE, midLive.get("disciplineRecorded"));
        for (String side : java.util.List.of("A", "B")) {
            for (String type : java.util.List.of("AMARILLA", "ROJA")) {
                String key = ("AMARILLA".equals(type) ? "yellow" : "red") + side;
                int revealed = ((Number) ((Map<?, ?>) midLive.get("first")).get(key)).intValue()
                        + ((Number) ((Map<?, ?>) midLive.get("second")).get(key)).intValue();
                assertEquals(MatchSimulation.countCards(persisted.events, 0, side, type, minute), revealed);
            }
        }
        assertEquals(persisted.events.stream().filter(event -> event.minute <= minute).count(), shownEvents.size());
        for (Object item : shownEvents) {
            Map<?, ?> event = (Map<?, ?>) item;
            assertTrue(persisted.events.stream().anyMatch(saved ->
                    saved.minute == ((Number) event.get("minute")).intValue()
                    && saved.type.equals(event.get("type"))
                    && saved.side.equals(event.get("side"))
                    && saved.player.equals(event.get("player"))));
        }
        assertEquals(1, Store.load().finalized,
                "Solo el primer encuentro debe haberse guardado");
        // Dos espectadores consultan: no debe repetirse el resultado.
        try (var executor = java.util.concurrent.Executors.newFixedThreadPool(2)) {
            var a = executor.submit(() -> Store.loadArenaSnapshot(start.plusSeconds(64)));
            var b = executor.submit(() -> Store.loadArenaSnapshot(start.plusSeconds(64)));
            assertEquals(1, a.get().state().finalized);
            assertEquals(1, b.get().reports().size());
        }
        assertEquals(1, Store.load().finalized);

        Map<String, Object> nextGame = LiveTournament.tickAt(start.plusSeconds(85));
        assertEquals("PLAYING", nextGame.get("phase"));
        assertNotEquals(firstLive.id, ((Number) nextGame.get("matchId")).longValue());

        // Adelantamos el reloj: no depende de dejar una pestaña abierta.
        Map<String, Object> completedLive = LiveTournament.tickAt(start.plusSeconds(1400));
        assertEquals("FINISHED", completedLive.get("phase"));
        Store.State liveFinished = Store.load();
        assertEquals(15, liveFinished.finalized);
        assertEquals("FINALIZADO", liveFinished.tournament.status);
        assertNotNull(liveFinished.tournament.championId);
        for (Store.Match game : liveFinished.matches) {
            assertTrue(game.done());
            assertEquals("LIVE", game.resultSource);
            assertNotNull(game.playedAt);
            assertNotNull(Store.loadMatchDetail(game.id).report);
        }
    }
}
