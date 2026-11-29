const form = document.querySelector("#filters");
const status = document.querySelector("#status");
const framework = form.querySelector("#framework");
const classFilter = form.querySelector("#class");
const supported = form.dataset.profiles.split("|");
const groups = [...document.querySelectorAll(".family")].map((section) => ({
  section,
  link: document.querySelector('nav a[href="#' + section.id + '"]'),
  articles: [...section.querySelectorAll("article")].map((article) => ({
    article,
    versions: [...article.querySelectorAll(".version")].map((element) => ({
      element,
      pairs: element.dataset.profiles.split("|").map((pair) => pair.split(":")),
      text: element.textContent.toLowerCase(),
    })),
  })),
}));
function filter() {
  const type = framework.value;
  for (const option of classFilter.options) {
    option.disabled = Boolean(
      type && option.value && !supported.includes(type + ":" + option.value),
    );
  }
  if (classFilter.selectedOptions[0]?.disabled) classFilter.value = "";
  const cls = classFilter.value;
  const query = form.querySelector("#query").value.toLowerCase().trim();
  const force = form.querySelector("#force").value;
  const party = form.querySelector("#party").value;
  let count = 0;
  for (const { section, link, articles } of groups) {
    const matches = new Set();
    for (const { article, versions } of articles) {
      let visible = false;
      for (const { element, pairs, text } of versions) {
        const applies = pairs.some(
          ([t, c]) => (!type || t === type) && (!cls || c === cls),
        );
        element.hidden =
          !applies ||
          !text.includes(query) ||
          Boolean(force && element.dataset.force !== force) ||
          Boolean(party && !element.dataset.affects.split("|").includes(party));
        if (!element.hidden) visible = true;
      }
      article.hidden = !visible;
      if (visible) matches.add(article.dataset.rule);
    }
    section.hidden = link.hidden = matches.size === 0;
    link.querySelector("small").textContent = matches.size;
    count += matches.size;
  }
  status.hidden = !(type || cls || query || force || party);
  status.textContent = count
    ? count + (count === 1 ? " matching rule" : " matching rules")
    : "No matching rules. Try another search or clear the filters.";
}
const params = new URLSearchParams(location.search);
for (const [param, control] of [
  ["type", framework],
  ["class", classFilter],
]) {
  if ([...control.options].some((option) => option.value === params.get(param)))
    control.value = params.get(param);
}
filter();
form.hidden = false;
form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("input", filter);
form.addEventListener("reset", () => requestAnimationFrame(filter));
const index = document.querySelector("#index");
const narrow = matchMedia("(max-width: 740px)");
function sizeIndex() {
  index.open = !narrow.matches;
}
sizeIndex();
narrow.addEventListener("change", sizeIndex);
index.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link) return;
  revealRuleSet(link.hash);
  if (narrow.matches) index.open = false;
});

function revealRuleSet(hash) {
  const target = document.getElementById(hash.slice(1));
  const section = target?.closest(".family");
  if (!section) return;
  section.querySelector(".ruleset").open = true;
  if (target.hidden && target.dataset.rule) {
    const visible = [...section.querySelectorAll("article:not([hidden])")]
      .find(article => article.dataset.rule === target.dataset.rule);
    visible?.scrollIntoView();
  }
}
window.addEventListener("hashchange", () => revealRuleSet(location.hash));
revealRuleSet(location.hash);
