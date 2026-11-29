# Class A rules

An unofficial static reader for the FedRAMP 20x Class A rules. Search the full text, filter by affected party and rule force, or follow a rule ID permalink. Click a rule ID to disclose its supporting fields and permalink. The full rule text and linked rule-set index are available without JavaScript.

The [pinned FedRAMP revision](https://github.com/FedRAMP/rules/tree/c08ddd375af90c6fbc609d63a57458dc48d791b7) comes from the pwx-59-refactor-class-a branch. Its tools/export-profile.ts validates fedramp-consolidated-rules.json and resolves the 20x A profile. The exporter selects providers. To cover all affected parties, the reader also uses the static preview’s subset, framework, class-applicability and field-resolution helpers. A build-time comparison requires every provider rule to match the official profile export in full. The reader uses the explicit affects field on each rule. KSIs and the definition collection are omitted.

With Git and mise installed, run `mise install`, then `mise exec -- scripts/source.sh` to reproduce the profile and `mise exec -- node scripts/build.mjs` to rebuild the HTML. GitHub Pages publishes the docs directory on main.
