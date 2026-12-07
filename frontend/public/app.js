"use strict";

const mainPanels = [...document.querySelectorAll("[data-main-panel]")];
const sectionSwitches = [...document.querySelectorAll("[data-section-switch]")];
const mainTabs = [...document.querySelectorAll('.main-nav [role="tab"]')];

function activateMainPanel(target, { updateAddress = false, scroll = false } = {}) {
  const chapter = target?.closest("[data-main-panel]");
  if (!chapter) return false;

  const categories = [...chapter.querySelectorAll("[data-category-panel]")];
  const activeCategory = target.closest("[data-category-panel]") ?? categories[0];
  for (const panel of mainPanels) panel.hidden = panel !== chapter;
  for (const category of categories) category.hidden = category !== activeCategory;
  for (const link of chapter.querySelectorAll("[data-category-nav] a")) {
    if (link.hash === "#" + activeCategory.id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  for (const control of sectionSwitches) {
    const selected = control.dataset.sectionSwitch === chapter.id;
    if (control.matches('[role="tab"]')) {
      control.setAttribute("aria-selected", String(selected));
      control.tabIndex = selected ? 0 : -1;
    } else {
      control.setAttribute("aria-pressed", String(selected));
    }
  }

  const hash = "#" + target.id;
  if (updateAddress && location.hash !== hash) history.pushState(null, "", hash);
  if (scroll) {
    const destination = target === activeCategory ? chapter : target;
    destination.scrollIntoView({ block: "start" });
  }
  return true;
}

for (const control of sectionSwitches) {
  control.addEventListener("click", () => {
    activateMainPanel(document.getElementById(control.dataset.sectionSwitch), { updateAddress: true, scroll: true });
  });
}

for (const [index, tab] of mainTabs.entries()) {
  tab.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const last = mainTabs.length - 1;
    const next = event.key === "Home" ? 0 : event.key === "End" ? last :
      (index + (event.key === "ArrowRight" ? 1 : last)) % mainTabs.length;
    mainTabs[next].focus();
    mainTabs[next].click();
  });
}

for (const link of document.querySelectorAll('a[href^="#"]')) {
  link.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(link.hash.slice(1));
    if (activateMainPanel(target, { updateAddress: true, scroll: true })) event.preventDefault();
  });
}

const initialTarget = document.getElementById(location.hash.slice(1));
if (initialTarget?.closest("[data-main-panel]")) {
  requestAnimationFrame(() => activateMainPanel(initialTarget, { scroll: true }));
} else {
  activateMainPanel(mainPanels[0]);
}
window.addEventListener("hashchange", () => {
  const target = document.getElementById(location.hash.slice(1));
  if (location.hash) activateMainPanel(target, { scroll: true });
  else activateMainPanel(mainPanels[0]);
});

function normalizeSearch(value) {
  return value.toLocaleLowerCase(document.documentElement.lang)
    .replace(/['’‘ʻʼ]/g, "")
    .replace(/[–—]/g, "-")
    .trim();
}

for (const list of document.querySelectorAll("[data-list]")) {
  const controls = list.querySelector(".controls");
  const filters = [...controls.querySelectorAll("[data-filter]")];
  const search = controls.querySelector("input");
  const empty = list.querySelector(".empty");
  const count = list.querySelector("[data-result-count]");
  const more = list.querySelector("[data-list-more]");
  const pageSize = more ? Number(more.dataset.listMore) : Infinity;
  const items = [...list.querySelectorAll("[data-item]")].map((element) => ({
    element,
    category: element.dataset.item,
    text: normalizeSearch(element.textContent),
  }));
  let activeCategory = "all";
  let limit = pageSize;

  function updateResults() {
    const terms = normalizeSearch(search.value).split(/\s+/).filter(Boolean);
    let matches = 0;

    for (const item of items) {
      const matchesCategory = activeCategory === "all" || activeCategory === item.category;
      const matchesSearch = terms.every((term) => item.text.includes(term));
      const matchesFilter = matchesCategory && matchesSearch;
      if (matchesFilter) matches++;
      item.element.hidden = !matchesFilter || matches > limit;
    }

    empty.hidden = matches > 0;
    if (more) more.hidden = matches <= limit;
    count.textContent = list.dataset.count.replace("{n}", String(matches));
  }

  for (const button of filters) {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.filter;
      limit = pageSize;
      for (const filter of filters) {
        filter.setAttribute("aria-pressed", String(filter === button));
      }
      updateResults();
    });
  }

  search.addEventListener("input", () => {
    limit = pageSize;
    updateResults();
  });
  more?.addEventListener("click", () => {
    const hiddenItems = items.filter(({ element }) => element.hidden);
    limit += pageSize;
    updateResults();
    hiddenItems.find(({ element }) => !element.hidden)?.element.querySelector("a")?.focus();
  });
  controls.hidden = false;
  updateResults();
}

for (const image of document.querySelectorAll(".headline-image img")) {
  const removeBrokenImage = () => image.closest(".headline-image").remove();
  image.addEventListener("error", removeBrokenImage, { once: true });
  if (image.complete && !image.naturalWidth) removeBrokenImage();
}

const viewer = document.querySelector("#photo-viewer");
const viewerImage = viewer.querySelector("img");
const viewerTitle = viewer.querySelector("#photo-title");

for (const link of document.querySelectorAll("[data-photo]")) {
  link.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || typeof viewer.showModal !== "function") return;

    event.preventDefault();
    const caption = link.querySelector("img").alt;
    viewerTitle.textContent = caption;
    viewerImage.alt = caption;
    viewerImage.src = link.href;
    viewer.showModal();
  });
}

viewer.addEventListener("click", (event) => {
  if (event.target === viewer) viewer.close();
});
