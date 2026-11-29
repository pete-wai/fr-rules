const form = document.querySelector("#filters");
const status = document.querySelector("#status");
const groups = [...document.querySelectorAll(".family")].map((section) => ({
  section,
  link: document.querySelector('nav a[href="#' + section.id + '"]'),
  articles: [...section.querySelectorAll("article")].map((article) => ({
    article,
    text: article.textContent.toLowerCase(),
  })),
}));
function filter() {
  const query = form.querySelector("input").value.toLowerCase().trim();
  const force = form.querySelector("#force").value;
  const party = form.querySelector("#party").value;
  let count = 0;
  for (const { section, link, articles } of groups) {
    let matches = 0;
    for (const { article, text } of articles) {
      article.hidden =
        !text.includes(query) ||
        Boolean(force && article.dataset.force !== force) ||
        Boolean(party && !article.dataset.affects.split("|").includes(party));
      if (!article.hidden) matches++;
    }
    section.hidden = link.hidden = matches === 0;
    link.querySelector("small").textContent = matches;
    count += matches;
  }
  status.hidden = !(query || force || party);
  status.textContent = count
    ? count + (count === 1 ? " matching rule" : " matching rules")
    : "No matching rules. Try another search or clear the filters.";
}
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
  if (narrow.matches && event.target.closest("a")) index.open = false;
});
