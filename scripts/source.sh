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
for pair in $(jq -r '.info.meta.profiles | to_entries[] | .key as $type | .value[] | $type + ":" + .' "$work/fedramp-consolidated-rules.json"); do
  bun "$work/tools/export-profile.ts" "${pair%:*}" "${pair#*:}" > "$work/$pair.json"
done
cp scripts/affected-parties.ts "$work/tools/reader-affected-parties.ts"
bun "$work/tools/reader-affected-parties.ts" "$work" "$revision" > "$work/reader.json"
mv "$work/reader.json" data/profile.json
