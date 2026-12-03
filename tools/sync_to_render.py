#!/usr/bin/env python3
"""Sincroniza componentes COMPARTIDOS sin sobrescribir las diferencias PostgreSQL."""
from __future__ import annotations

import argparse
import filecmp
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOCAL = ROOT / "local"
RENDER = ROOT / "render"

# El backend SQL, la configuración Maven y las pruebas de integración son diferentes.
EXCLUDE = {
    "src/java/com/torneo/DB.java",
    "src/java/com/torneo/Store.java",
    "src/java/com/torneo/LiveTournament.java",
    "src/java/com/torneo/DatabaseBootstrap.java",
    "src/java/com/torneo/HealthServlet.java",
    "test/com/torneo/DatabaseErrorTest.java",
    "test/com/torneo/TournamentFlowTest.java",
    "web/WEB-INF/postgres-schema.sql",
}
SHARED_DIRS = ("src", "web", "scripts", "test")
# render/database/ contiene referencias heredadas de MySQL y no debe sobrescribir
# el esquema PostgreSQL empaquetado en render/web/WEB-INF/postgres-schema.sql.


def common_files(base: Path) -> set[str]:
    return {
        p.relative_to(base).as_posix()
        for folder in SHARED_DIRS
        for p in (base / folder).rglob("*")
        if p.is_file() and p.relative_to(base).as_posix() not in EXCLUDE
    }


def discrepancies() -> list[str]:
    a, b = common_files(LOCAL), common_files(RENDER)
    problems = [f"{path}: archivo exclusivo de una versión" for path in sorted(a ^ b)]
    for name in sorted(a & b):
        if not filecmp.cmp(LOCAL / name, RENDER / name, shallow=False):
            problems.append(f"{name}: contenido diferente")
    return problems


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if not LOCAL.is_dir() or not RENDER.is_dir():
        parser.error("Faltan local/ o render/")
    if not args.check:
        for name in sorted(common_files(LOCAL)):
            destination = RENDER / name
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(LOCAL / name, destination)
    issues = discrepancies()
    if issues:
        print("\n".join(issues[:40]))
        print(f"ERROR: {len(issues)} diferencias en archivos compartidos")
        return 1
    print("OK: interfaz y archivos comunes sincronizados; PostgreSQL protegido")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
