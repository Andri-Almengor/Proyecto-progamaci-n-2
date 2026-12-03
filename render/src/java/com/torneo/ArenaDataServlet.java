package com.torneo;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Endpoint de solo lectura que conecta la interfaz original de Stitch con MySQL.
 *
 * <p>Responde con el torneo más reciente, equipos, enfrentamientos, eventos de partidos y sus
 * estadísticas. No expone teléfonos de equipos a visitantes ni presenta sanciones deportivas que la
 * base todavía no registre.
 *
 * <p>Las estadísticas de los reportes son ilustrativas: se generan y guardan mediante {@link
 * MatchSimulation}, no se recopilan de encuentros reales.
 */
@WebServlet("/arena-data")
public final class ArenaDataServlet extends HttpServlet {

    /** Crea un objeto JSON ordenado a partir de pares clave-valor. */
    private static Map<String, Object> object(Object... fields) {
        Map<String, Object> result = new LinkedHashMap<>();
        for (int index = 0; index < fields.length; index += 2) {
            result.put((String) fields[index], fields[index + 1]);
        }
        return result;
    }

    private static String safe(String value) {
        return value == null ? "" : value;
    }

    /** Convierte las estadísticas de un tiempo a la estructura esperada por Stitch. */
    private static Map<String, Object> half(MatchSimulation.Half period, MatchSimulation.Report report) {
        return object(
                "period", period.number,
                "possessionA", period.possessionA,
                "possessionB", 100 - period.possessionA,
                "passesA", period.passesA,
                "passesB", period.passesB,
                "shotsA", period.shotsA,
                "shotsB", period.shotsB,
                "onA", period.onA,
                "onB", period.onB,
                "dangerousA", period.dangerousA,
                "dangerousB", period.dangerousB,
                "cornersA", period.cornersA,
                "cornersB", period.cornersB,
                "foulsA", period.foulsA,
                "foulsB", period.foulsB,
                "goalsA", period.goalsA,
                "goalsB", period.goalsB,
                "yellowA", report.disciplineRecorded ? MatchSimulation.countCards(report.events, period.number, "A", "AMARILLA", 90) : null,
                "yellowB", report.disciplineRecorded ? MatchSimulation.countCards(report.events, period.number, "B", "AMARILLA", 90) : null,
                "redA", report.disciplineRecorded ? MatchSimulation.countCards(report.events, period.number, "A", "ROJA", 90) : null,
                "redB", report.disciplineRecorded ? MatchSimulation.countCards(report.events, period.number, "B", "ROJA", 90) : null);
    }

    /**
     * Serializador JSON pequeño para las estructuras conocidas de la API. Escapa <, > y & para
     * impedir que cadenas de usuario formen HTML ejecutable.
     */
    private static void appendJson(StringBuilder output, Object value) {
        if (value == null) {
            output.append("null");
            return;
        }
        if (value instanceof Number || value instanceof Boolean) {
            output.append(value);
            return;
        }
        if (value instanceof Map<?, ?> map) {
            output.append('{');
            boolean first = true;
            for (Map.Entry<?, ?> field : map.entrySet()) {
                if (!first) {
                    output.append(',');
                }
                first = false;
                appendJson(output, String.valueOf(field.getKey()));
                output.append(':');
                appendJson(output, field.getValue());
            }
            output.append('}');
            return;
        }
        if (value instanceof Iterable<?> collection) {
            output.append('[');
            boolean first = true;
            for (Object item : collection) {
                if (!first) {
                    output.append(',');
                }
                first = false;
                appendJson(output, item);
            }
            output.append(']');
            return;
        }

        output.append('"');
        for (char character : value.toString().toCharArray()) {
            switch (character) {
                case '"' -> output.append("\\\"");
                case '\\' -> output.append("\\\\");
                case '\n' -> output.append("\\n");
                case '\r' -> output.append("\\r");
                case '\t' -> output.append("\\t");
                case '<' -> output.append("\\u003c");
                case '>' -> output.append("\\u003e");
                case '&' -> output.append("\\u0026");
                default -> {
                    if (character < 0x20 || character == 0x2028 || character == 0x2029) {
                        output.append(String.format("\\u%04x", (int) character));
                    } else {
                        output.append(character);
                    }
                }
            }
        }
        output.append('"');
    }

    /**
     * Consulta los datos persistidos y devuelve JSON al navegador. No requiere login porque el
     * tablero y las estadísticas son públicos.
     */
    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        response.setContentType("application/json;charset=UTF-8");
        response.setHeader("Cache-Control", "no-store");

        try {
            // La petición pública adelanta los partidos cuyo reloj venció.
            Store.ArenaSnapshot snapshot = Store.loadArenaSnapshot(null);
            Map<String, Object> live = snapshot.live();
            Store.State state = snapshot.state();
            Store.User currentUser = Web.user(request);

            List<Object> teams = new ArrayList<>();
            List<Object> matches = new ArrayList<>();
            List<Object> scorers = new ArrayList<>();
            Map<String, Map<String, Object>> scorersByKey = new HashMap<>();

            int finalizedGoals = 0, liveGoals = 0;
            int totalFouls = 0, yellow = 0, red = 0, disciplineCovered = 0, disciplineExpected = 0;

            // Los números de contacto son privados para visitantes y otros usuarios.
            for (Store.Team team : state.teams) {
                boolean mayReadPhone =
                        currentUser != null
                                && (currentUser.admin() || currentUser.id == team.ownerId);

                teams.add(
                        object(
                                "id", team.id,
                                "name", team.name,
                                "shield", safe(team.shield),
                                "status", team.status,
                                "owner", team.owner,
                                "phone", mayReadPhone ? team.phone : "",
                                "ownedByUser", currentUser != null && currentUser.id == team.ownerId,
                                "participant", state.participantIds.contains(team.id)));
            }

            // Cada encuentro puede tener un reporte con estadísticas y eventos.
            for (Store.Match game : state.matches) {
                Map<String, Object> match =
                        object(
                                "id", game.id,
                                "tournamentId", game.tournamentId,
                                "resultSource", game.resultSource,
                                "playedAt", game.playedAt == null ? null : game.playedAt.toString(),
                                "round", game.round,
                                "position", game.position,
                                "aId", game.aId,
                                "bId", game.bId,
                                "aName", safe(game.aName),
                                "bName", safe(game.bName),
                                "aShield", safe(game.aShield),
                                "bShield", safe(game.bShield),
                                "scoreA", game.scoreA,
                                "scoreB", game.scoreB,
                                "winnerId", game.winnerId,
                                "done", game.done(),
                                "ready", !game.done() && game.aId != null && game.bId != null);

                if (game.done()) {
                    disciplineExpected++;
                    if (game.scoreA != null && game.scoreB != null) finalizedGoals += game.scoreA + game.scoreB;
                    MatchSimulation.Report report = snapshot.reports().get(game.id);
                    if (report != null) {
                        Map<String, Object> reportJson =
                                object(
                                        "mode", report.mode,
                                        "disciplineRecorded", report.disciplineRecorded,
                                        "first", half(report.first, report),
                                        "second", half(report.second, report),
                                        "total", half(report.total(), report));
                        if (report.disciplineRecorded) {
                            disciplineCovered++;
                            yellow += MatchSimulation.countCards(report.events, 0, null, "AMARILLA", 90);
                            red += MatchSimulation.countCards(report.events, 0, null, "ROJA", 90);
                        }

                        List<Object> events = new ArrayList<>();
                        for (MatchSimulation.Event event : report.events) {
                            boolean homeTeam = "A".equals(event.side);
                            Long teamId = homeTeam ? game.aId : game.bId;
                            String teamName = homeTeam ? safe(game.aName) : safe(game.bName);

                            events.add(
                                    object(
                                            "minute", event.minute,
                                            "type", event.type,
                                            "side", event.side,
                                            "player", event.player,
                                            "outgoing", event.outgoing,
                                            "team", teamName));

                            // Solo eventos GOL contribuyen a la tabla de goleadores.
                            if ("GOL".equals(event.type) && teamId != null) {
                                String key = teamId + "/" + event.player;
                                Map<String, Object> scorer = scorersByKey.get(key);
                                if (scorer == null) {
                                    scorer =
                                            object(
                                                    "player",
                                                    event.player,
                                                    "team",
                                                    teamName,
                                                    "teamId",
                                                    teamId,
                                                    "goals",
                                                    0,
                                                    "matches",
                                                    0);
                                    scorersByKey.put(key, scorer);
                                }
                                int goals = ((Number) scorer.get("goals")).intValue();
                                scorer.put("goals", goals + 1);
                            }
                        }

                        reportJson.put("events", events);
                        match.put("report", reportJson);
                        totalFouls += report.total().foulsA + report.total().foulsB;
                    }
                }
                if (!game.done() && "PLAYING".equals(live.get("phase"))
                        && Long.valueOf(game.tournamentId).equals(live.get("tournamentId"))
                        && game.id == ((Number) live.get("matchId")).longValue()) {
                    // La tabla matches conserva el resultado final en NULL
                    // hasta cerrar este partido; no se filtran goles futuros.
                    match.put("live", true);
                    match.put("liveMinute", live.get("minute"));
                    match.put("scoreA", live.get("scoreA"));
                    match.put("scoreB", live.get("scoreB"));
                    liveGoals += ((Number) live.get("scoreA")).intValue()
                            + ((Number) live.get("scoreB")).intValue();
                    Map<?, ?> first = (Map<?, ?>) live.get("first");
                    Map<?, ?> second = (Map<?, ?>) live.get("second");
                    totalFouls += ((Number) first.get("foulsA")).intValue()
                            + ((Number) first.get("foulsB")).intValue()
                            + ((Number) second.get("foulsA")).intValue()
                            + ((Number) second.get("foulsB")).intValue();

                    disciplineExpected++;
                    if (Boolean.TRUE.equals(live.get("disciplineRecorded"))) disciplineCovered++;
                    // Actualizar temporalmente la tabla de goleadores y disciplina visible.
                    for (Object item : (List<?>) live.get("events")) {
                        Map<?, ?> event = (Map<?, ?>) item;
                        if ("AMARILLA".equals(event.get("type"))) yellow++;
                        if ("ROJA".equals(event.get("type"))) red++;
                        if (!"GOL".equals(event.get("type"))) continue;
                        boolean home = "A".equals(event.get("side"));
                        Long teamId = home ? game.aId : game.bId;
                        if (teamId == null) continue;
                        String player = String.valueOf(event.get("player"));
                        String key = teamId + "/" + player;
                        Map<String, Object> scorer = scorersByKey.get(key);
                        if (scorer == null) {
                            scorer = object("player", player,
                                    "team", home ? safe(game.aName) : safe(game.bName),
                                    "teamId", teamId, "goals", 0, "matches", 0);
                            scorersByKey.put(key, scorer);
                        }
                        scorer.put("goals", ((Number) scorer.get("goals")).intValue() + 1);
                    }
                }
                matches.add(match);
            }

            // Goleadores agrupados por ID de equipo y número ficticio de jugador.
            for (Map<String, Object> scorer : scorersByKey.values()) {
                long teamId = ((Number) scorer.get("teamId")).longValue();
                long gamesPlayed =
                        state.matches.stream()
                                .filter(
                                        game ->
                                                game.done()
                                                        && (Long.valueOf(teamId).equals(game.aId)
                                                                || Long.valueOf(teamId)
                                                                        .equals(game.bId)))
                                .count();
                scorer.put("matches", gamesPlayed);
                scorers.add(scorer);
            }
            scorers.sort(
                    (left, right) -> {
                        Map<?, ?> a = (Map<?, ?>) left;
                        Map<?, ?> b = (Map<?, ?>) right;
                        int goalsA = ((Number) a.get("goals")).intValue();
                        int goalsB = ((Number) b.get("goals")).intValue();
                        int comparison = Integer.compare(goalsB, goalsA);
                        return comparison != 0
                                ? comparison
                                : String.valueOf(a.get("player"))
                                        .compareTo(String.valueOf(b.get("player")));
                    });

            Map<String, Object> tournament = null;
            if (state.tournament != null) {
                Store.Tournament cup = state.tournament;
                tournament =
                        object(
                                "id",
                                cup.id,
                                "name",
                                cup.name,
                                "image",
                                safe(cup.image),
                                "start",
                                cup.start.toString(),
                                "end",
                                cup.end.toString(),
                                "prize",
                                cup.prize,
                                "status",
                                cup.status,
                                "creationMode", cup.creationMode,
                                "completedAt", state.round(4).stream().filter(Store.Match::done)
                                        .filter(m -> m.playedAt != null).map(m -> m.playedAt.toString())
                                        .findFirst().orElse(null),
                                "championName",
                                safe(cup.championName),
                                "championId",
                                cup.championId,
                                "championShield",
                                safe(cup.championShield));
            }

            Map<String, Object> user =
                    currentUser == null
                            ? null
                            : object(
                                    "id", currentUser.id,
                                    "name", currentUser.name,
                                    "role", currentUser.role,
                                    "admin", currentUser.admin());

            // Las tarjetas no forman parte del esquema; nunca inventar sanciones.
            Map<String, Object> root =
                    object(
                            "ok",
                            true,
                            "year",
                            2026,
                            "tournament",
                            tournament,
                            "user",
                            user,
                            "csrf",
                            Web.token(request),
                            "approved",
                            state.approved,
                            "pending",
                            state.pending,
                            "finalized",
                            state.finalized,
                            "totalMatches",
                            15,
                            "totalGoals",
                            finalizedGoals + liveGoals,
                            "finalizedGoals", finalizedGoals,
                            "liveGoals", liveGoals,
                            "participantCount", state.participantIds.size(),
                            "registrationOpen", state.tournament == null || !"ACTIVO".equals(state.tournament.status),
                            "live",
                            live,
                            "totalFouls",
                            totalFouls,
                            "teams",
                            teams,
                            "matches",
                            matches,
                            "scorers",
                            scorers,
                            "discipline",
                            object(
                                    "fouls",
                                    totalFouls,
                                    "yellow", disciplineCovered > 0 ? yellow : null,
                                    "red", disciplineCovered > 0 ? red : null,
                                    "covered", disciplineCovered,
                                    "expected", disciplineExpected,
                                    "explanation", disciplineCovered < disciplineExpected
                                        ? "Cobertura parcial: los partidos históricos no registraban tarjetas."
                                        : "Tarjetas simuladas registradas hasta el minuto actual."));

            StringBuilder output = new StringBuilder(19000);
            appendJson(output, root);
            response.getWriter().write(output.toString());
        } catch (SQLException ex) {
            log("Error preparando los datos del tablero de Stitch", ex);
            response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
            StringBuilder errorJson = new StringBuilder(384);
            appendJson(errorJson,
                    object("ok", false,
                            "code", DB.publicErrorCode(ex),
                            "error", DB.publicErrorMessage(ex)));
            response.getWriter().write(errorJson.toString());
        }
    }
}
