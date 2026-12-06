#!/usr/bin/env bash

# abort on errors
set -e

# serves the last build in ../docs (what deploy.sh produced), not the current sources
cd "$(dirname "$0")"
bun run preview --open
