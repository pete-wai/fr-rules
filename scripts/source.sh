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
jq --arg revision "$revision" '{revision:$revision, version:.info.version, baseline:.info.meta.baseline, FRR}' "$work/profile.json" > "$work/reader.json"
mv "$work/reader.json" data/profile.json
