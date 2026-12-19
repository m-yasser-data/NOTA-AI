#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
root="$PWD"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
ln -s "$root" "$tmp/dist"
ln -s "$root/tests" "$tmp/tests"
cd "$tmp"
for test in tests/*.cjs; do node "$test"; done

