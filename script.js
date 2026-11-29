(function () {
  "use strict";

  const projects = Array.isArray(window.PROJECTS) ? window.PROJECTS : [];
  const projectList = document.querySelector("#project-list");
  const featuredList = document.querySelector("#featured-list");
  const featuredSection = document.querySelector("#featured");
  const searchInput = document.querySelector("#project-search");
  const resultCount = document.querySelector("#result-count");
  const emptyState = document.querySelector("#empty-state");
  const resetButton = document.querySelector("#reset-filters");
  const emptyResetButton = document.querySelector("#empty-reset");
  const filterButtons = Array.from(document.querySelectorAll(".filter-button"));

  const toolGroups = [
    {
      type: "수업용 도구",
      id: "classroom-tools",
      description: "학생과 함께 관찰하고 질문하며 결과를 만드는 도구",
    },
    {
      type: "수업 보조 도구",
      id: "classroom-support-tools",
      description: "수업의 진행과 참여를 가볍게 돕는 보조 도구",
    },
    {
      type: "업무용 도구",
      id: "work-tools",
      description: "기록과 운영을 간단하게 만들어 교사의 시간을 아끼는 도구",
    },
  ];

  let activeType = "전체";
  let searchTimer;
  const numberFormat = new Intl.NumberFormat("ko-KR");
  const icon = (name) =>
    `<svg class="icon" aria-hidden="true"><use href="#icon-${name}" /></svg>`;

  const normalize = (value) =>
    String(value || "")
      .normalize("NFKC")
      .toLocaleLowerCase("ko-KR")
      .replace(/\s+/g, " ")
      .trim();

  const escapeHTML = (value) =>
    String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  function cardTemplate(project) {
    const tags = project.tags
      .map((tag) => `<li>${escapeHTML(tag)}</li>`)
      .join("");
    const notice = project.notice
      ? `<p class="card-notice">${icon("info")}<span>${escapeHTML(project.notice)}</span></p>`
      : "";

    return `
      <article class="project-card">
        <div class="thumbnail">
          <img src="${escapeHTML(project.thumbnail)}" alt="" width="1200" height="675" loading="lazy" decoding="async" />
        </div>
        <div class="card-body">
          <h4><a class="card-link" href="${escapeHTML(project.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(project.title)}<span class="sr-only"> (새 탭에서 열기)</span></a></h4>
          <p class="card-description">${escapeHTML(project.description)}</p>
          ${notice}
          <ul class="tag-list" aria-label="태그">${tags}</ul>
          <div class="card-meta"><span>${escapeHTML(project.category)}</span>${icon("external")}</div>
        </div>
      </article>`;
  }

  function renderFeatured() {
    featuredList.innerHTML = projects
      .filter((project) => project.featured)
      .map(
        (project) => `
        <li class="featured-item">
          <a class="featured-link" href="${escapeHTML(project.url)}" target="_blank" rel="noopener noreferrer">
            <img src="${escapeHTML(project.thumbnail)}" alt="" width="1200" height="675" loading="lazy" decoding="async" />
            <span class="featured-copy"><strong>${escapeHTML(project.title)}</strong><span>${escapeHTML(project.category)} ${icon("external")}</span></span>
            <span class="sr-only"> (새 탭에서 열기)</span>
          </a>
        </li>`,
      )
      .join("");
  }

  function readURLState() {
    const params = new URLSearchParams(window.location.search);
    const type = params.get("type");
    activeType = toolGroups.some((group) => group.type === type)
      ? type
      : "전체";
    searchInput.value = params.get("q") || "";
  }

  function writeURLState(push = false, hash) {
    clearTimeout(searchTimer);
    const url = new URL(window.location.href);
    if (hash !== undefined) url.hash = hash;
    const query = searchInput.value.trim();
    if (query) url.searchParams.set("q", query);
    else url.searchParams.delete("q");
    if (activeType !== "전체") url.searchParams.set("type", activeType);
    else url.searchParams.delete("type");
    if (url.href !== window.location.href) {
      window.history[push ? "pushState" : "replaceState"](null, "", url);
    }
  }

  function updateFilterButtons() {
    filterButtons.forEach((button) => {
      const selected = button.dataset.type === activeType;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function renderProjects() {
    const query = normalize(searchInput.value);
    const filtered = projects.filter((project) => {
      const typeMatches = activeType === "전체" || project.type === activeType;
      const searchableText = normalize(
        [
          project.title,
          project.description,
          project.type,
          project.category,
          ...project.tags,
        ].join(" "),
      );
      return typeMatches && (!query || searchableText.includes(query));
    });

    projectList.innerHTML = toolGroups
      .map((group) => {
        const items = filtered.filter((project) => project.type === group.type);
        if (!items.length) return "";
        return `
          <section class="tool-group" id="${group.id}" aria-labelledby="${group.id}-title">
            <div class="tool-group-heading">
              <div class="tool-group-title">
                <div>
                  <h3 id="${group.id}-title">${escapeHTML(group.type)}</h3>
                  <p>${escapeHTML(group.description)}</p>
                </div>
              </div>
              <strong>${numberFormat.format(items.length)}개</strong>
            </div>
            <div class="project-grid">${items.map((project) => cardTemplate(project)).join("")}</div>
          </section>`;
      })
      .join("");
    projectList.hidden = filtered.length === 0;
    emptyState.hidden = filtered.length !== 0;
    featuredSection.hidden =
      !projects.length || Boolean(query) || activeType !== "전체";
    resultCount.textContent = `전체 ${numberFormat.format(projects.length)}개 중 ${numberFormat.format(filtered.length)}개의 도구`;
    if (!projects.length) {
      emptyState.querySelector("h3").textContent =
        "도구 목록을 불러오지 못했어요";
      emptyState.querySelector("p").textContent =
        "페이지를 새로고침해 다시 불러와 주세요.";
      emptyResetButton.textContent = "다시 불러오기";
    }
  }

  function resetFilters() {
    if (!projects.length) {
      window.location.reload();
      return;
    }
    activeType = "전체";
    searchInput.value = "";
    updateFilterButtons();
    renderProjects();
    writeURLState();
    searchInput.focus();
  }

  searchInput.addEventListener("input", (event) => {
    if (event.isComposing) return;
    renderProjects();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(writeURLState, 200);
  });
  searchInput.addEventListener("compositionend", () => {
    renderProjects();
    writeURLState();
  });
  searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.isComposing) {
      event.preventDefault();
      writeURLState();
      searchInput.blur();
      const target = emptyState.hidden
        ? projectList.querySelector(".card-link")
        : emptyResetButton;
      if (target) target.focus();
    }
  });
  resetButton.addEventListener("click", resetFilters);
  emptyResetButton.addEventListener("click", resetFilters);

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeType = button.dataset.type;
      updateFilterButtons();
      renderProjects();
      writeURLState(true);
    });
  });

  document.querySelectorAll('.category-nav a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        return;
      event.preventDefault();
      const group = toolGroups.find((item) => `#${item.id}` === link.hash);
      activeType = group ? group.type : "전체";
      searchInput.value = "";
      updateFilterButtons();
      renderProjects();
      writeURLState(true, link.hash);
      document.querySelector(link.hash)?.scrollIntoView({ block: "start" });
    });
  });

  window.addEventListener("popstate", () => {
    clearTimeout(searchTimer);
    readURLState();
    updateFilterButtons();
    renderProjects();
  });

  readURLState();
  renderFeatured();
  updateFilterButtons();
  renderProjects();
})();
