const STORAGE_THEME_KEY = "portal-uas-theme";
const STORAGE_PROGRESS_KEY = "portal-uas-progress-v1";

let appData = null;
let progressState = loadProgress();
let activeTab = "courses";
let activeFilter = "all";
let searchQuery = "";
let uapFilter = "ALL";
let currentModalCourse = null;
let modalDriveMode = "list";

const elements = {
  brandTitle: document.getElementById("brand-title"),
  brandUpdated: document.getElementById("brand-updated"),
  heroBadge: document.getElementById("hero-badge"),
  heroTitle: document.getElementById("hero-title"),
  heroSubtitle: document.getElementById("hero-subtitle"),
  heroAnnouncement: document.getElementById("hero-announcement"),
  btnDropboxTop: document.getElementById("btn-dropbox-top"),
  btnDropbox: document.getElementById("btn-dropbox"),
  btnRootDrive: document.getElementById("btn-root-drive"),
  btnMasterSheet: document.getElementById("btn-master-sheet"),
  footerDriveLink: document.getElementById("footer-drive-link"),
  themeToggle: document.getElementById("theme-toggle"),
  themeIcon: document.getElementById("theme-icon"),
  themeLabel: document.getElementById("theme-label"),
  overallProgressText: document.getElementById("overall-progress-text"),
  overallProgressFill: document.getElementById("overall-progress-fill"),
  overallProgressBarWrap: document.getElementById("overall-progress-bar-wrap"),
  resetProgressBtn: document.getElementById("reset-progress-btn"),
  searchControls: document.getElementById("search-controls"),
  searchInput: document.getElementById("search-input"),
  clearSearchBtn: document.getElementById("clear-search-btn"),
  courseGrid: document.getElementById("course-grid"),
  emptyState: document.getElementById("empty-state"),
  scheduleTbody: document.getElementById("schedule-tbody"),
  toggleSheetEmbedBtn: document.getElementById("toggle-sheet-embed-btn"),
  sheetEmbedContainer: document.getElementById("sheet-embed-container"),
  sheetDirectLink: document.getElementById("sheet-direct-link"),
  sheetIframe: document.getElementById("sheet-iframe"),
  gformList: document.getElementById("gform-list"),
  uapGrid: document.getElementById("uap-grid"),
  courseModal: document.getElementById("course-modal"),
  modalCloseBtn: document.getElementById("modal-close-btn"),
  modalCode: document.getElementById("modal-code"),
  modalTitle: document.getElementById("modal-title"),
  modalSchedule: document.getElementById("modal-schedule"),
  modalExamType: document.getElementById("modal-exam-type"),
  modalNotes: document.getElementById("modal-notes"),
  modalActions: document.getElementById("modal-actions"),
  modalTopicsSection: document.getElementById("modal-topics-section"),
  modalTopicProgress: document.getElementById("modal-topic-progress"),
  modalTopicsList: document.getElementById("modal-topics-list"),
  modalFilesSection: document.getElementById("modal-files-section"),
  modalFilesCount: document.getElementById("modal-files-count"),
  modalFilesList: document.getElementById("modal-files-list"),
  modalDriveToggleBtn: document.getElementById("modal-drive-toggle-btn"),
  modalDriveFallback: document.getElementById("modal-drive-fallback"),
  modalDriveEmbedWrap: document.getElementById("modal-drive-embed-wrap"),
  modalDriveViewBtn: document.getElementById("modal-drive-view-btn"),
  modalDriveIframe: document.getElementById("modal-drive-iframe"),
};

function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_PROGRESS_KEY)) || {};
  } catch {
    return {};
  }
}

function saveProgress() {
  localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(progressState));
}

function initTheme() {
  const saved = localStorage.getItem(STORAGE_THEME_KEY) || "light";
  applyTheme(saved);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(STORAGE_THEME_KEY, theme);
  elements.themeIcon.textContent = theme === "dark" ? "☀️" : "🌙";
  elements.themeLabel.textContent = theme === "dark" ? "Terang" : "Gelap";
}

function getCourseTopicProgress(course) {
  const total = course.topics.length;
  if (!total) return { done: 0, total: 0, pct: 0 };
  const checkedMap = progressState[course.id] || {};
  let done = 0;
  for (let i = 0; i < total; i += 1) {
    if (checkedMap[i]) done += 1;
  }
  return { done, total, pct: Math.round((done / total) * 100) };
}

function updateOverallProgress() {
  if (!appData) return;
  let totalTopics = 0;
  let totalDone = 0;
  for (const course of appData.courses) {
    const p = getCourseTopicProgress(course);
    totalTopics += p.total;
    totalDone += p.done;
  }
  const pct = totalTopics ? Math.round((totalDone / totalTopics) * 100) : 0;
  elements.overallProgressText.textContent = `${totalDone} / ${totalTopics} topik (${pct}%)`;
  elements.overallProgressFill.style.width = `${pct}%`;
  elements.overallProgressBarWrap.setAttribute("aria-valuenow", String(pct));
}

function renderSiteMeta() {
  const { site } = appData;
  document.title = `${site.title} — Materi, Kisi-Kisi & Latihan`;
  elements.brandTitle.textContent = site.title;
  elements.brandUpdated.textContent = `Update: ${site.lastUpdated}`;
  elements.heroBadge.textContent = site.badge;
  elements.heroTitle.textContent = site.title;
  elements.heroSubtitle.textContent = site.subtitle;
  elements.heroAnnouncement.textContent = site.announcement;

  elements.btnDropboxTop.href = site.dropboxUrl;
  elements.btnDropbox.href = site.dropboxUrl;
  elements.btnRootDrive.href = site.rootDriveUrl;
  elements.btnMasterSheet.href = site.masterSheetUrl;
  elements.footerDriveLink.href = site.rootDriveUrl;
  elements.sheetDirectLink.href = site.masterSheetUrl;
}

function matchesSearchAndFilter(course) {
  if (activeFilter === "ready" && course.status !== "ready") return false;
  if (activeFilter === "pending" && course.status !== "pending") return false;
  if (activeFilter === "gform" && course.practiceLinks.length === 0) return false;

  if (!searchQuery.trim()) return true;
  const q = searchQuery.toLowerCase();
  const haystack = [
    course.code,
    course.name,
    course.examType,
    course.notes,
    ...course.topics,
    ...course.files.map((f) => f.name),
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

function createEl(tag, className, textContent) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (textContent !== undefined) el.textContent = textContent;
  return el;
}

function renderCourses() {
  elements.courseGrid.innerHTML = "";
  const filtered = appData.courses.filter(matchesSearchAndFilter);

  if (filtered.length === 0) {
    elements.emptyState.classList.remove("hidden");
    return;
  }
  elements.emptyState.classList.add("hidden");

  for (const course of filtered) {
    const card = createEl("article", "course-card");
    card.style.setProperty("--course-color", course.color);

    const topSection = createEl("div");

    const cardTop = createEl("div", "card-top");
    cardTop.appendChild(createEl("span", "course-code-badge", `${course.number}. ${course.code}`));
    const statusCls =
      course.status === "ready"
        ? "status-ready"
        : course.status === "partial"
          ? "status-partial"
          : "status-pending";
    cardTop.appendChild(createEl("span", `status-badge ${statusCls}`, course.statusLabel));
    topSection.appendChild(cardTop);

    topSection.appendChild(createEl("h3", "course-title", course.name));

    const meta = createEl("div", "course-meta");
    meta.appendChild(createEl("span", "", `📅 Jadwal: ${course.schedule}`));
    meta.appendChild(createEl("span", "", `📝 Ujian: ${course.examType}`));
    topSection.appendChild(meta);

    if (course.topics.length > 0) {
      const preview = createEl("ul", "course-topics-preview");
      for (const topic of course.topics.slice(0, 3)) {
        preview.appendChild(createEl("li", "", topic));
      }
      if (course.topics.length > 3) {
        preview.appendChild(createEl("li", "", `+ ${course.topics.length - 3} topik lainnya...`));
      }
      topSection.appendChild(preview);
    }

    card.appendChild(topSection);

    const bottomSection = createEl("div");
    const prog = getCourseTopicProgress(course);
    if (prog.total > 0) {
      const miniProg = createEl("div", "mini-progress");
      const labelRow = createEl("div", "mini-progress-label");
      labelRow.appendChild(createEl("span", "", "Checklist topik"));
      labelRow.appendChild(createEl("strong", "", `${prog.done}/${prog.total}`));
      const track = createEl("div", "mini-track");
      const fill = createEl("div", "mini-fill");
      fill.style.width = `${prog.pct}%`;
      track.appendChild(fill);
      miniProg.append(labelRow, track);
      bottomSection.appendChild(miniProg);
    }

    const actions = createEl("div", "card-actions");
    const detailBtn = createEl("button", "btn btn-primary btn-sm", "Detail & Checklist");
    detailBtn.type = "button";
    detailBtn.addEventListener("click", () => openCourseModal(course));
    actions.appendChild(detailBtn);

    const driveLink = createEl("a", "btn btn-outline btn-sm", "Folder Drive ↗");
    driveLink.href = course.driveUrl;
    driveLink.target = "_blank";
    driveLink.rel = "noopener noreferrer";
    actions.appendChild(driveLink);

    if (course.practiceLinks.length > 0) {
      const formLink = createEl("a", "btn btn-ghost btn-sm", "Latihan GForm ↗");
      formLink.href = course.practiceLinks[0].url;
      formLink.target = "_blank";
      formLink.rel = "noopener noreferrer";
      actions.appendChild(formLink);
    }

    bottomSection.appendChild(actions);
    card.appendChild(bottomSection);
    elements.courseGrid.appendChild(card);
  }
}

function renderScheduleTable() {
  elements.scheduleTbody.innerHTML = "";
  for (const course of appData.courses) {
    const tr = createEl("tr");
    const tdName = createEl("td");
    tdName.appendChild(createEl("strong", "", `${course.number}. ${course.code}`));
    tdName.appendChild(createEl("div", "muted", course.name));

    const tdSched = createEl("td", "", course.schedule);
    const tdExam = createEl("td", "", course.examType);
    const tdStatus = createEl("td");
    const statusCls =
      course.status === "ready"
        ? "status-ready"
        : course.status === "partial"
          ? "status-partial"
          : "status-pending";
    tdStatus.appendChild(createEl("span", `status-badge ${statusCls}`, course.statusLabel));

    const tdAction = createEl("td");
    const btn = createEl("button", "btn btn-outline btn-sm", "Buka");
    btn.type = "button";
    btn.addEventListener("click", () => openCourseModal(course));
    tdAction.appendChild(btn);

    tr.append(tdName, tdSched, tdExam, tdStatus, tdAction);
    elements.scheduleTbody.appendChild(tr);
  }
}

function renderPracticeTab() {
  elements.gformList.innerHTML = "";
  for (const course of appData.courses) {
    for (const link of course.practiceLinks) {
      const a = createEl("a", "gform-item");
      a.href = link.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      const left = createEl("div");
      left.appendChild(createEl("div", "", `${course.code} — ${course.name}`));
      left.appendChild(createEl("div", "muted", link.label));
      a.appendChild(left);
      a.appendChild(createEl("span", "", "↗"));
      elements.gformList.appendChild(a);
    }
  }

  renderUapList();
}

function renderUapList() {
  elements.uapGrid.innerHTML = "";
  const uapCourse = appData.courses.find((c) => c.id === "uap");
  if (!uapCourse) return;

  const files = uapCourse.files.filter((f) => uapFilter === "ALL" || f.tag === uapFilter);
  for (const file of files) {
    const a = createEl("a", "uap-item");
    a.href = file.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.appendChild(createEl("span", "", file.name.replace(".pdf", "")));
    const tagCls = file.tag === "EASY" ? "tag-easy" : "tag-medium";
    a.appendChild(createEl("span", `tag-chip ${tagCls}`, file.tag));
    elements.uapGrid.appendChild(a);
  }
}

function renderModalTopics(course) {
  elements.modalTopicsList.innerHTML = "";
  if (course.topics.length === 0) {
    elements.modalTopicsSection.classList.add("hidden");
    return;
  }
  elements.modalTopicsSection.classList.remove("hidden");

  const prog = getCourseTopicProgress(course);
  elements.modalTopicProgress.textContent = `${prog.done} / ${prog.total} selesai`;

  const checkedMap = progressState[course.id] || {};
  course.topics.forEach((topic, idx) => {
    const li = createEl("li", `checklist-item${checkedMap[idx] ? " done" : ""}`);
    const label = createEl("label");
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = Boolean(checkedMap[idx]);
    cb.addEventListener("change", () => {
      if (!progressState[course.id]) progressState[course.id] = {};
      progressState[course.id][idx] = cb.checked;
      saveProgress();
      renderModalTopics(course);
      renderCourses();
      updateOverallProgress();
    });
    label.append(cb, createEl("span", "", topic));
    li.appendChild(label);
    elements.modalTopicsList.appendChild(li);
  });
}

function openCourseModal(course) {
  currentModalCourse = course;
  modalDriveMode = "list";
  elements.modalCode.textContent = `${course.number}. ${course.code}`;
  elements.modalTitle.textContent = course.name;
  elements.modalSchedule.textContent = course.schedule;
  elements.modalExamType.textContent = course.examType;
  elements.modalNotes.textContent = course.notes || "";

  elements.modalActions.innerHTML = "";
  const driveBtn = createEl("a", "btn btn-primary btn-sm", "Buka Folder Drive ↗");
  driveBtn.href = course.driveUrl;
  driveBtn.target = "_blank";
  driveBtn.rel = "noopener noreferrer";
  elements.modalActions.appendChild(driveBtn);

  for (const link of course.practiceLinks) {
    const formBtn = createEl("a", "btn btn-outline btn-sm", `${link.label} ↗`);
    formBtn.href = link.url;
    formBtn.target = "_blank";
    formBtn.rel = "noopener noreferrer";
    elements.modalActions.appendChild(formBtn);
  }

  renderModalTopics(course);

  elements.modalFilesList.innerHTML = "";
  if (course.files.length === 0) {
    elements.modalFilesSection.classList.add("hidden");
  } else {
    elements.modalFilesSection.classList.remove("hidden");
    elements.modalFilesCount.textContent = `${course.files.length} file`;
    for (const file of course.files) {
      const a = createEl("a", "file-row");
      a.href = file.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.appendChild(createEl("span", "", file.name));
      const tagCls =
        file.tag === "EASY" ? "tag-easy" : file.tag === "MEDIUM" ? "tag-medium" : "tag-default";
      a.appendChild(createEl("span", `tag-chip ${tagCls}`, file.tag || "FILE"));
      elements.modalFilesList.appendChild(a);
    }
  }

  elements.modalDriveFallback.href = course.driveUrl;
  elements.modalDriveEmbedWrap.classList.add("hidden");
  elements.modalDriveIframe.src = "about:blank";
  elements.modalDriveToggleBtn.textContent = "Muat Preview Folder";
  elements.modalDriveViewBtn.textContent = "Mode: List";

  elements.courseModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeCourseModal() {
  elements.courseModal.classList.add("hidden");
  elements.modalDriveIframe.src = "about:blank";
  document.body.style.overflow = "";
  currentModalCourse = null;
}

function updateModalDriveSrc() {
  if (!currentModalCourse) return;
  elements.modalDriveIframe.src = `https://drive.google.com/embeddedfolderview?id=${currentModalCourse.driveFolderId}#${modalDriveMode}`;
  elements.modalDriveViewBtn.textContent = `Mode: ${modalDriveMode === "list" ? "List" : "Grid"}`;
}

function setupEvents() {
  elements.themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });

  elements.resetProgressBtn.addEventListener("click", () => {
    progressState = {};
    saveProgress();
    renderCourses();
    updateOverallProgress();
    if (currentModalCourse) renderModalTopics(currentModalCourse);
  });

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      activeTab = tab.dataset.tab;
      document.querySelectorAll(".tab").forEach((t) => {
        const selected = t.dataset.tab === activeTab;
        t.classList.toggle("active", selected);
        t.setAttribute("aria-selected", String(selected));
      });
      document.getElementById("tab-courses").classList.toggle("hidden", activeTab !== "courses");
      document.getElementById("tab-schedule").classList.toggle("hidden", activeTab !== "schedule");
      document.getElementById("tab-practice").classList.toggle("hidden", activeTab !== "practice");
      elements.searchControls.classList.toggle("hidden", activeTab !== "courses");
    });
  });

  elements.searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderCourses();
  });

  elements.clearSearchBtn.addEventListener("click", () => {
    searchQuery = "";
    activeFilter = "all";
    elements.searchInput.value = "";
    document.querySelectorAll("[data-filter]").forEach((p) => {
      p.classList.toggle("active", p.dataset.filter === "all");
    });
    renderCourses();
  });

  document.querySelectorAll("[data-filter]").forEach((pill) => {
    pill.addEventListener("click", () => {
      activeFilter = pill.dataset.filter;
      document.querySelectorAll("[data-filter]").forEach((p) => {
        p.classList.toggle("active", p === pill);
      });
      renderCourses();
    });
  });

  document.querySelectorAll("[data-uap-filter]").forEach((pill) => {
    pill.addEventListener("click", () => {
      uapFilter = pill.dataset.uapFilter;
      document.querySelectorAll("[data-uap-filter]").forEach((p) => {
        p.classList.toggle("active", p === pill);
      });
      renderUapList();
    });
  });

  elements.toggleSheetEmbedBtn.addEventListener("click", () => {
    const isHidden = elements.sheetEmbedContainer.classList.contains("hidden");
    if (isHidden) {
      elements.sheetIframe.src = `https://docs.google.com/spreadsheets/d/${appData.site.masterSheetId}/preview`;
      elements.sheetEmbedContainer.classList.remove("hidden");
      elements.toggleSheetEmbedBtn.textContent = "Sembunyikan Live Google Sheet";
    } else {
      elements.sheetEmbedContainer.classList.add("hidden");
      elements.sheetIframe.src = "about:blank";
      elements.toggleSheetEmbedBtn.textContent = "Tampilkan Live Google Sheet";
    }
  });

  elements.modalCloseBtn.addEventListener("click", closeCourseModal);
  elements.courseModal.addEventListener("click", (e) => {
    if (e.target === elements.courseModal) closeCourseModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !elements.courseModal.classList.contains("hidden")) {
      closeCourseModal();
    }
  });

  elements.modalDriveToggleBtn.addEventListener("click", () => {
    const isHidden = elements.modalDriveEmbedWrap.classList.contains("hidden");
    if (isHidden) {
      updateModalDriveSrc();
      elements.modalDriveEmbedWrap.classList.remove("hidden");
      elements.modalDriveToggleBtn.textContent = "Sembunyikan Preview";
    } else {
      elements.modalDriveEmbedWrap.classList.add("hidden");
      elements.modalDriveIframe.src = "about:blank";
      elements.modalDriveToggleBtn.textContent = "Muat Preview Folder";
    }
  });

  elements.modalDriveViewBtn.addEventListener("click", () => {
    modalDriveMode = modalDriveMode === "list" ? "grid" : "list";
    updateModalDriveSrc();
  });
}

async function init() {
  initTheme();
  setupEvents();
  try {
    const res = await fetch("./data/courses.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    appData = await res.json();
    renderSiteMeta();
    renderCourses();
    renderScheduleTable();
    renderPracticeTab();
    updateOverallProgress();
  } catch (err) {
    elements.courseGrid.innerHTML = "";
    const msg = createEl("div", "empty-state");
    msg.innerHTML =
      "<p><strong>Gagal memuat <code>data/courses.json</code>.</strong><br/>Jika membuka langsung lewat <code>file://</code>, jalankan server lokal (mis. <code>python -m http.server</code>) atau deploy ke GitHub Pages.</p>";
    elements.courseGrid.appendChild(msg);
    console.error(err);
  }
}

init();
