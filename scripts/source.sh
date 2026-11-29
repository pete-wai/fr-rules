#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
revision=c08ddd375af90c6fbc609d63a57458dc48d791b7
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git -C "$work" init -q
git -C "$work" fetch -q --depth=1 https://github.com/FedRAMP/rules.git "$revision"
git -C "$work" checkout -q --detach FETCH_HEAD
bun install --cwd "$work/tools" --frozen-lockfile
bun "$work/tools/export-profile.ts" 20x A > "$work/profile.json"
cp scripts/affected-parties.ts "$work/tools/reader-affected-parties.ts"
bun "$work/tools/reader-affected-parties.ts" "$work/profile.json" "$revision" > "$work/reader.json"
mv "$work/reader.json" data/profile.json
