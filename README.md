# Class A rules

An unofficial static reader for the FedRAMP 20x Class A provider rules. Search the full text, filter by rule force, or follow a rule ID permalink. Click a rule ID to disclose its supporting fields and permalink. The full rule text and linked rule-set index are available without JavaScript.

The [pinned FedRAMP revision](https://github.com/FedRAMP/rules/tree/c08ddd375af90c6fbc609d63a57458dc48d791b7) comes from the pwx-59-refactor-class-a branch. Its tools/export-profile.ts validates fedramp-consolidated-rules.json and resolves the 20x A profile. This reader retains the FRR collection and renders the resolved statements and supporting fields. KSIs and the definition collection are omitted.

With Git, jq and mise installed, run `mise install`, then `mise exec -- scripts/source.sh` to reproduce the profile and `mise exec -- node scripts/build.mjs` to rebuild the HTML. GitHub Pages publishes the docs directory on main.
