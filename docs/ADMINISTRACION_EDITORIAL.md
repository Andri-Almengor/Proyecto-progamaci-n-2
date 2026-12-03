# Administración editorial

Misma identidad de Inicio: hero negro, acentos ámbar, indicadores y flujo integrado sin cajas redundantes. Gestor de partidos con 4 por página, filtros por ronda y estado, edición de marcador bajo demanda, simulación individual y ficha técnica. Mantiene borradores de marcador al filtrar y actualizar dentro de la página; no persiste borradores tras recargar. Equipos: 8 por página, búsqueda sin acentos, filtro de estado y conteos globales; búsqueda y filtro reinician página. Se conservan alta de equipo, perfil, aprobación/rechazo, CSRF, controles en vivo y confirmaciones. Nuevo torneo bloqueado mientras activo. Sin cambios de backend administrativos ni footer.

Pruebas nuevas: 19 equipos/8 partidos, búsqueda sin acentos, filtros, páginas, borradores, empate, bloqueo de transmisión y 5 anchos × 2 temas. CI anterior: MySQL aprobado; PostgreSQL HTTP 429 de Maven Central. Ambos jobs ahora comparten clave de caché. No se omiten pruebas.
