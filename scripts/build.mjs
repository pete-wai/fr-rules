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
const groups = Object.entries(profile.FRR).map(([key, { info, data }]) => {
  const rules = Object.values(data).flatMap((bucket) =>
    Object.values(bucket).flatMap((subset) => Object.entries(subset)),
  );
  return { key, name: info.name, rules };
});
const count = groups.reduce((sum, group) => sum + group.rules.length, 0);
function renderRule([
  id,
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
]) {
  const ruleId = escape(id);
  const continuation = [following_information, following_information_bullets]
    .filter(Boolean)
    .map(valueHtml)
    .join("");
  const paragraphs = [note, ...(notes ?? [])]
    .filter(Boolean)
    .map(text => `<p>${valueHtml(text)}</p>`)
    .join("");
  const inlineNotes = paragraphs ? `<aside class="rule-notes" aria-label="Notes">${paragraphs}</aside>` : "";
  return `<article id="${ruleId}" data-force="${escape(force)}" data-affects="${escape(metadata.affects.join("|"))}">
    <details><summary class="rule-id" aria-label="${ruleId}, supporting details">${ruleId}</summary>
    <div class="annotations"><a href="#${ruleId}">Permalink to ${ruleId}</a>${fields(metadata)}</div></details>
    <h3>${escape(name)}</h3><p>${escape(statement)}</p>${continuation}${inlineNotes}
  </article>`;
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
      `<section id="${key}" class="family"><h2><span>${key}</span>${escape(name)}</h2>${rules.map(renderRule).join("")}</section>`,
  )
  .join("");
const forces = [
  ...new Set(groups.flatMap((g) => g.rules.map(([, rule]) => rule.force))),
].sort();
const template = readFileSync(
  new URL("../template.html", import.meta.url),
  "utf8",
);
function assetUrl(file) {
  const bytes = readFileSync(new URL("../docs/" + file, import.meta.url));
  return file + "?v=" + createHash("sha256").update(bytes).digest("hex").slice(0, 12);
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
  parties: [
    ...new Set(
      groups.flatMap((group) =>
        group.rules.flatMap(([, rule]) => rule.affects),
      ),
    ),
  ]
    .sort()
    .map((p) => "<option>" + escape(p) + "</option>")
    .join(""),
  forces: forces.map((f) => "<option>" + escape(f) + "</option>").join(""),
};
writeFileSync(
  new URL("../docs/index.html", import.meta.url),
  template.replace(/\{\{(\w+)\}\}/g, (_, key) => parts[key]),
);
