# FR Rules

An unofficial static reader for the FedRAMP consolidated rules. Browse all rules or filter by type (20x or Rev5), class, affected party, force, and wording. Notes appear beneath the rule. Select its ID for supporting details and a permalink. The text and rule-set index work without JavaScript.

The reader uses [CR26.v33 from the pinned FedRAMP branch](https://github.com/FedRAMP/rules/tree/c08ddd375af90c6fbc609d63a57458dc48d791b7). The source publishes 20x classes A–C and Rev5 classes B–D. The build runs tools/export-profile.ts for each published profile and uses the static preview’s applicability and class-resolution helpers for all affected parties. It checks every resolved provider rule against its corresponding export. Identical records share a profile label. Different versions of a rule appear under the same ID and count once. The reader includes only FRR process rules.

With Git, jq and mise installed, run `mise install`, `mise exec -- scripts/source.sh`, then `mise exec -- node scripts/build.mjs`. GitHub Pages serves the docs directory on main. Open `?type=20x&class=A` for the original Class A view.
