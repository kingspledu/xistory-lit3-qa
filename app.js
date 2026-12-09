const STORAGE_KEY = "xistory_lit3_checked_v1";

const state = {
  manifest: null,
  filteredPages: [],
  currentPageNum: null,
  currentPageData: null,
  partFilter: "all",
  typeFilter: "all",
  searchQuery: "",
  showEvidence: true,
  checkedSet: new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]")),
};

const els = {
  sidebar: document.getElementById("sidebar"),
  backdrop: document.getElementById("backdrop"),
  menuToggle: document.getElementById("menuToggle"),
  mobileProgress: document.getElementById("mobileProgress"),
  statPages: document.getElementById("statPages"),
  statQA: document.getElementById("statQA"),
  statChecked: document.getElementById("statChecked"),
  updatedAt: document.getElementById("updatedAt"),
  searchInput: document.getElementById("searchInput"),
  partFilters: document.getElementById("partFilters"),
  typeFilter: document.getElementById("typeFilter"),
  pageList: document.getElementById("pageList"),
  welcomeState: document.getElementById("welcomeState"),
  pageView: document.getElementById("pageView"),
  pageBreadcrumb: document.getElementById("pageBreadcrumb"),
  pageNumBadge: document.getElementById("pageNumBadge"),
  pageTypeBadge: document.getElementById("pageTypeBadge"),
  pageDayBadge: document.getElementById("pageDayBadge"),
  pageTitle: document.getElementById("pageTitle"),
  pageSummary: document.getElementById("pageSummary"),
  paragraphsContainer: document.getElementById("paragraphsContainer"),
  revealAllBtn: document.getElementById("revealAllBtn"),
  hideAllBtn: document.getElementById("hideAllBtn"),
  showEvidenceToggle: document.getElementById("showEvidenceToggle"),
  prevPageBtn: document.getElementById("prevPageBtn"),
  nextPageBtn: document.getElementById("nextPageBtn"),
  prevPageBtnBottom: document.getElementById("prevPageBtnBottom"),
  nextPageBtnBottom: document.getElementById("nextPageBtnBottom"),
  pageFooterInfo: document.getElementById("pageFooterInfo"),
};

function saveChecked() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...state.checkedSet]));
  updateCheckedStats();
}

function updateCheckedStats() {
  els.statChecked.textContent = state.checkedSet.size;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function closeSidebar() {
  els.sidebar.classList.remove("open");
  els.backdrop.classList.remove("open");
}

function openSidebar() {
  els.sidebar.classList.add("open");
  els.backdrop.classList.add("open");
}

async function init() {
  bindEvents();
  try {
    const res = await fetch(`data/manifest.json?t=${Date.now()}`);
    if (!res.ok) throw new Error("manifest not found");
    state.manifest = await res.json();
    renderStats();
    applyFilters();

    if (state.manifest.pages.length === 0) {
      els.welcomeState.classList.remove("hidden");
      els.pageView.classList.add("hidden");
      return;
    }

    const hashMatch = location.hash.match(/^#p(\d+)$/);
    const initialPage = hashMatch
      ? Number(hashMatch[1])
      : state.manifest.pages[0].page;
    const exists = state.manifest.pages.some((p) => p.page === initialPage);
    await loadPage(exists ? initialPage : state.manifest.pages[0].page);
  } catch (err) {
    console.error(err);
    els.welcomeState.classList.remove("hidden");
  }
}

function renderStats() {
  const m = state.manifest;
  els.statPages.textContent = `${m.pageCount}p`;
  els.statQA.textContent = `${m.totalQA}`;
  els.mobileProgress.textContent = `${m.pageCount}p`;
  els.updatedAt.textContent = `최근 업데이트: ${m.updatedAt}`;
  updateCheckedStats();
}

function applyFilters() {
  const q = state.searchQuery.trim().toLowerCase();
  state.filteredPages = (state.manifest?.pages || []).filter((p) => {
    if (state.partFilter !== "all" && p.part !== state.partFilter) return false;
    if (state.typeFilter !== "all" && p.type !== state.typeFilter) return false;
    if (q) {
      const hay = `${p.page} p.${p.page} ${p.part} ${p.step} ${p.day} ${p.type} ${p.title} ${p.summary}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  renderSidebarList();
}

function renderSidebarList() {
  const container = els.pageList;
  if (state.filteredPages.length === 0) {
    container.innerHTML = `<div style="padding:20px;text-align:center;color:#64748b;font-size:13px;">조건에 맞는 페이지가 없습니다.</div>`;
    return;
  }

  let html = "";
  let lastGroup = "";
  for (const p of state.filteredPages) {
    const group = `${p.part}${p.step ? " · " + p.step : ""}`;
    if (group !== lastGroup) {
      html += `<div class="group-header">${escapeHtml(group)}</div>`;
      lastGroup = group;
    }
    const isActive = p.page === state.currentPageNum;
    const paraDoneCount = countCheckedForPage(p.page);
    const doneMark = paraDoneCount > 0 ? `<span class="done-dot">✓${paraDoneCount}</span>` : "";
    html += `
      <button class="page-item ${isActive ? "active" : ""}" data-page="${p.page}">
        <span class="page-item-num">p.${p.page}</span>
        <div class="page-item-body">
          <div class="page-item-title">${escapeHtml(p.title)}</div>
          <div class="page-item-meta">
            <span>${escapeHtml(p.day || p.type)}</span>
            <span>·</span>
            <span>문답 ${p.qaCount}개</span>
            ${doneMark}
          </div>
        </div>
      </button>
    `;
  }
  container.innerHTML = html;
}

function countCheckedForPage(pageNum) {
  let c = 0;
  const prefix = `p${pageNum}-`;
  for (const k of state.checkedSet) {
    if (k.startsWith(prefix)) c++;
  }
  return c;
}

async function loadPage(pageNum) {
  const meta = state.manifest.pages.find((p) => p.page === pageNum);
  if (!meta) return;

  state.currentPageNum = pageNum;
  if (location.hash !== `#p${pageNum}`) {
    history.replaceState(null, "", `#p${pageNum}`);
  }

  try {
    const res = await fetch(`${meta.file}?t=${Date.now()}`);
    const data = await res.json();
    state.currentPageData = data;
    renderPage(data);
    renderSidebarList();
    closeSidebar();
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (err) {
    console.error("Failed to load page:", err);
  }
}

function renderPage(data) {
  els.welcomeState.classList.add("hidden");
  els.pageView.classList.remove("hidden");

  const crumbs = [data.part, data.step, data.day].filter(Boolean).join("  ›  ");
  els.pageBreadcrumb.textContent = crumbs;
  els.pageNumBadge.textContent = `p.${data.page}`;
  els.pageTypeBadge.textContent = data.type || "학습 내용";
  els.pageDayBadge.textContent = data.day || "";
  els.pageDayBadge.classList.toggle("hidden", !data.day);
  els.pageTitle.textContent = data.title;
  els.pageSummary.textContent = data.summary || "";

  const pages = state.manifest.pages;
  const idx = pages.findIndex((p) => p.page === data.page);
  const prev = idx > 0 ? pages[idx - 1] : null;
  const next = idx >= 0 && idx < pages.length - 1 ? pages[idx + 1] : null;

  for (const btn of [els.prevPageBtn, els.prevPageBtnBottom]) {
    btn.disabled = !prev;
    btn.onclick = prev ? () => loadPage(prev.page) : null;
  }
  for (const btn of [els.nextPageBtn, els.nextPageBtnBottom]) {
    btn.disabled = !next;
    btn.onclick = next ? () => loadPage(next.page) : null;
  }
  els.pageFooterInfo.textContent = `${idx + 1} / ${pages.length} 페이지 (p.${data.page})`;

  let html = "";
  (data.paragraphs || []).forEach((para, pIdx) => {
    const checkKey = `p${data.page}-${para.id || pIdx}`;
    const isChecked = state.checkedSet.has(checkKey);
    const qaHtml = (para.qa || [])
      .map((item, qIdx) => {
        const tag = item.tag || "";
        const tagClass = tag.includes("상징") || tag.includes("함축")
          ? "tag-symbol"
          : tag.includes("문항") || tag.includes("문제")
          ? "tag-problem"
          : tag.includes("행")
          ? "tag-line"
          : "";
        const tagHtml = tag
          ? `<span class="qa-tag ${tagClass}">${escapeHtml(tag)}</span>`
          : "";
        return `
      <div class="qa-item" data-qa="${pIdx}-${qIdx}">
        <div class="qa-question-row">
          <p class="qa-q"><span class="q-badge">Q${qIdx + 1}.</span><span>${tagHtml}${escapeHtml(item.q)}</span></p>
          <button class="answer-toggle" type="button">정답 보기</button>
        </div>
        <div class="answer-box hidden">
          <p class="qa-a"><span class="a-badge">A.</span><span>${escapeHtml(item.a)}</span></p>
          ${
            item.explanation
              ? `<div class="qa-explanation"><strong>상세 해설:</strong> ${escapeHtml(item.explanation)}</div>`
              : ""
          }
          ${
            item.evidence
              ? `<div class="qa-evidence ${state.showEvidence ? "" : "hidden"}"><strong>지문 근거:</strong> ${escapeHtml(item.evidence)}</div>`
              : ""
          }
        </div>
      </div>
    `;
      })
      .join("");

    html += `
      <div class="para-card">
        <div class="para-header">
          <div class="para-title-wrap">
            <span class="para-label">${escapeHtml(para.label)}</span>
            <h3 class="para-topic">${escapeHtml(para.topic)}</h3>
          </div>
          <button class="check-btn ${isChecked ? "checked" : ""}" data-check-key="${checkKey}" type="button">
            ${isChecked ? "✓ 이해 완료" : "이해했어요 체크"}
          </button>
        </div>
        <div class="qa-list">${qaHtml}</div>
      </div>
    `;
  });

  els.paragraphsContainer.innerHTML = html;
}

function bindEvents() {
  els.menuToggle.addEventListener("click", openSidebar);
  els.backdrop.addEventListener("click", closeSidebar);

  els.searchInput.addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    applyFilters();
  });

  els.partFilters.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-chip");
    if (!btn) return;
    els.partFilters.querySelectorAll(".filter-chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.partFilter = btn.dataset.part;
    applyFilters();
  });

  els.typeFilter.addEventListener("change", (e) => {
    state.typeFilter = e.target.value;
    applyFilters();
  });

  els.pageList.addEventListener("click", (e) => {
    const item = e.target.closest(".page-item");
    if (!item) return;
    loadPage(Number(item.dataset.page));
  });

  els.paragraphsContainer.addEventListener("click", (e) => {
    const toggle = e.target.closest(".answer-toggle");
    if (toggle) {
      const box = toggle.closest(".qa-item").querySelector(".answer-box");
      const nowHidden = box.classList.toggle("hidden");
      toggle.textContent = nowHidden ? "정답 보기" : "정답 숨기기";
      return;
    }

    const checkBtn = e.target.closest(".check-btn");
    if (checkBtn) {
      const key = checkBtn.dataset.checkKey;
      if (state.checkedSet.has(key)) {
        state.checkedSet.delete(key);
        checkBtn.classList.remove("checked");
        checkBtn.textContent = "이해했어요 체크";
      } else {
        state.checkedSet.add(key);
        checkBtn.classList.add("checked");
        checkBtn.textContent = "✓ 이해 완료";
      }
      saveChecked();
      renderSidebarList();
    }
  });

  els.revealAllBtn.addEventListener("click", () => {
    els.paragraphsContainer.querySelectorAll(".answer-box").forEach((b) => b.classList.remove("hidden"));
    els.paragraphsContainer.querySelectorAll(".answer-toggle").forEach((t) => (t.textContent = "정답 숨기기"));
  });

  els.hideAllBtn.addEventListener("click", () => {
    els.paragraphsContainer.querySelectorAll(".answer-box").forEach((b) => b.classList.add("hidden"));
    els.paragraphsContainer.querySelectorAll(".answer-toggle").forEach((t) => (t.textContent = "정답 보기"));
  });

  els.showEvidenceToggle.addEventListener("change", (e) => {
    state.showEvidence = e.target.checked;
    els.paragraphsContainer.querySelectorAll(".qa-evidence").forEach((ev) => {
      ev.classList.toggle("hidden", !state.showEvidence);
    });
  });

  window.addEventListener("hashchange", () => {
    const m = location.hash.match(/^#p(\d+)$/);
    if (m && Number(m[1]) !== state.currentPageNum) {
      loadPage(Number(m[1]));
    }
  });
}

init();
