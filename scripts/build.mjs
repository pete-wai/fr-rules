import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const profile = JSON.parse(
  readFileSync(new URL("../data/profile.json", import.meta.url)),
);
const source = "https://github.com/FedRAMP/rules/tree/" + profile.revision;
const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const label = (key) =>
  key.replaceAll("_", " ").replace(/^./, (ch) => ch.toUpperCase());
function valueHtml(value) {
  if (Array.isArray(value))
    return (
      "<ul>" +
      value.map((item) => "<li>" + valueHtml(item) + "</li>").join("") +
      "</ul>"
    );
  if (value && typeof value === "object") return fields(value);
  if (/^https?:\/\/[^\s]+$/.test(value))
    return '<a href="' + escape(value) + '">' + escape(value) + "</a>";
  return escape(value).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}
function fields(obj) {
  return (
    "<dl>" +
    Object.entries(obj)
      .map(
        ([key, value]) =>
          "<dt>" +
          escape(label(key)) +
          "</dt><dd>" +
          valueHtml(value) +
          "</dd>",
      )
      .join("") +
    "</dl>"
  );
}
const groups = Object.entries(profile.groups)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([key, group]) => ({
    key,
    name: group.name,
    rules: Object.entries(group.rules).sort(([a], [b]) => a.localeCompare(b)),
  }));
const forces = ["MUST", "MUST NOT", "SHOULD", "SHOULD NOT", "MAY"];
const allVersions = groups.flatMap((group) =>
  group.rules.flatMap(([, variants]) => variants.map((v) => v.rule)),
);
function profileLabel(profiles) {
  const byType = new Map();
  for (const pair of profiles) {
    const [type, cls] = pair.split(":");
    if (!byType.has(type)) byType.set(type, []);
    byType.get(type).push(cls);
  }
  return [...byType]
    .map(([type, classes]) => type + " " + classes.join(", "))
    .join(" · ");
}
const count = groups.reduce((sum, group) => sum + group.rules.length, 0);
function renderVersion(
  id,
  anchor,
  profiles,
  {
    name,
    statement,
    force,
    note,
    notes,
    following_information,
    following_information_bullets,
    ...metadata
  },
) {
  const ruleId = escape(id);
  const continuation = [following_information, following_information_bullets]
    .filter(Boolean)
    .map(valueHtml)
    .join("");
  const paragraphs = [note, ...(notes ?? [])]
    .filter(Boolean)
    .map((text) => `<p>${valueHtml(text)}</p>`)
    .join("");
  const inlineNotes = paragraphs
    ? `<aside class="rule-notes" aria-label="Notes">${paragraphs}</aside>`
    : "";
  return `<div class="version" data-profiles="${escape(profiles.join("|"))}" data-force="${escape(force)}" data-affects="${escape(metadata.affects.join("|"))}">
    <span class="profile-label">${escape(profileLabel(profiles))}</span><details><summary class="rule-id" aria-label="${ruleId}, supporting details">${ruleId}</summary>
    <div class="annotations"><a href="#${escape(anchor)}">Permalink to ${ruleId}</a>${fields(metadata)}</div></details>
    <h3>${escape(name)}</h3><p>${escape(statement)}</p>${continuation}${inlineNotes}
  </div>`;
}
function renderRules(rules) {
  const buckets = new Map(forces.map(force => [force, []]));
  for (const [id, variants] of rules) {
    const byForce = Map.groupBy(variants, variant => variant.rule.force);
    let first = true;
    for (const force of byForce.keys()) {
      if (!buckets.has(force)) throw new Error("Unknown force for " + id + ": " + force);
    }
    for (const force of forces) {
      const versions = byForce.get(force);
      if (!versions) continue;
      const anchor = first ? id : id + "--" + force.toLowerCase().replaceAll(" ", "-");
      const content = versions.map(v => renderVersion(id, anchor, v.profiles, v.rule)).join("");
      buckets.get(force).push(`<article id="${escape(anchor)}" data-rule="${escape(id)}">${content}</article>`);
      first = false;
    }
  }
  return [...buckets.values()].flat().join("");
}
const index = groups
  .map(
    ({ key, name, rules }) =>
      `<a href="#${key}"><b>${key}</b><span>${escape(name)}</span><small>${rules.length}</small></a>`,
  )
  .join("");
const sections = groups
  .map(
    ({ key, name, rules }) =>
      `<section id="${key}" class="family"><details class="ruleset" open><summary><h2><span>${key}</span>${escape(name)}</h2></summary>${renderRules(rules)}</details></section>`,
  )
  .join("");
const template = readFileSync(
  new URL("../template.html", import.meta.url),
  "utf8",
);
function assetUrl(file) {
  const bytes = readFileSync(new URL("../docs/" + file, import.meta.url));
  return (
    file + "?v=" + createHash("sha256").update(bytes).digest("hex").slice(0, 12)
  );
}
const parts = {
  stylesheet: assetUrl("reader.css"),
  script: assetUrl("reader.js"),
  index,
  sections,
  count,
  families: groups.length,
  source,
  baseline: escape(profile.version),
  types: [...new Set(profile.profiles.map((p) => p.split(":")[0]))]
    .map((t) => "<option>" + escape(t) + "</option>")
    .join(""),
  classes: [...new Set(profile.profiles.map((p) => p.split(":")[1]))]
    .sort()
    .map((c) => "<option>" + escape(c) + "</option>")
    .join(""),
  profiles: escape(profile.profiles.join("|")),
  parties: [...new Set(allVersions.flatMap((rule) => rule.affects))]
    .sort()
    .map((p) => "<option>" + escape(p) + "</option>")
    .join(""),
  forces: forces.map((f) => "<option>" + escape(f) + "</option>").join(""),
};
writeFileSync(
  new URL("../docs/index.html", import.meta.url),
  template.replace(/\{\{(\w+)\}\}/g, (_, key) => parts[key]),
);
