#!/usr/bin/env bash
# Compatibility entry point for the original MySQL CI command.
set -euo pipefail
exec bash "$(dirname "$0")/ci-verify.sh" local
