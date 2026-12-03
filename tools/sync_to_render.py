#!/usr/bin/env python3
"""Copia fuentes comunes de local/ a render/ conservando Docker y su README."""
from __future__ import annotations

import argparse
import filecmp
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOCAL = ROOT / "local"
RENDER = ROOT / "render"
DIRECTORIES = ("src", "web", "database", "scripts", "test")
FILES = ("pom.xml",)


def discrepancies() -> list[str]:
    problems = []
    for folder in DIRECTORIES:
        a, b = LOCAL / folder, RENDER / folder
        if not a.is_dir() or not b.is_dir():
            problems.append(folder + ": no existe en ambas versiones")
            continue
        left = {str(p.relative_to(a)) for p in a.rglob("*") if p.is_file()}
        right = {str(p.relative_to(b)) for p in b.rglob("*") if p.is_file()}
        for name in sorted(left ^ right):
            problems.append(folder + "/" + name + ": falta en una versión")
        for name in sorted(left & right):
            if not filecmp.cmp(a / name, b / name, shallow=False):
                problems.append(folder + "/" + name + ": contenido distinto")
    for name in FILES:
        if not (LOCAL / name).is_file() or not (RENDER / name).is_file() or not filecmp.cmp(
            LOCAL / name, RENDER / name, shallow=False
        ):
            problems.append(name + ": falta o es distinto")
    return problems


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true", help="solo comprobar, sin cambios")
    args = parser.parse_args()
    if not LOCAL.is_dir() or not RENDER.is_dir():
        parser.error("deben existir las carpetas local/ y render/")
    if not args.check:
        for folder in DIRECTORIES:
            target = RENDER / folder
            if target.exists():
                shutil.rmtree(target)
            shutil.copytree(LOCAL / folder, target)
        for name in FILES:
            shutil.copy2(LOCAL / name, RENDER / name)
    issues = discrepancies()
    if issues:
        print("\n".join(issues[:40]))
        print("ERROR: versiones desincronizadas (", len(issues), " diferencias)")
        return 1
    print("OK: mismo código Java, JSP, JavaScript, SQL y pruebas en local/ y render/")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
