const STORAGE_THEME_KEY = "portal-uas-theme";
const STORAGE_PROGRESS_KEY = "portal-uas-progress-v1";
const STORAGE_CLASS_KEY = "portal-uas-my-class";
const STORAGE_LOCAL_ANNS_KEY = "portal-uas-local-announcements-v1";
const STORAGE_AUTHOR_KEY = "portal-uas-ann-author";
const SESSION_GH_CACHE_KEY = "portal-uas-gh-anns-cache-v1";
const GH_CACHE_TTL_MS = 2 * 60 * 1000;

const CATEGORY_META = {
  urgent: { label: "Penting", cls: "ann-cat-urgent" },
  jadwal: { label: "Jadwal", cls: "ann-cat-jadwal" },
  materi: { label: "Materi", cls: "ann-cat-materi" },
  info: { label: "Info", cls: "ann-cat-info" },
};

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

let appData = null;
let staticAnnouncements = [];
let githubAnnouncements = [];
let githubFetchState = "idle"; // idle | ok | error
let localAnnouncements = loadLocalAnnouncements();
let progressState = loadProgress();
let selectedClass = localStorage.getItem(STORAGE_CLASS_KEY) || "";
let activeAnnFilter = "all";
let activeFilter = "all";
let searchQuery = "";
let sortBy = "date";
let viewMode = "card";
let todayIso = getTodayIso();
let calYear = 2026;
let calMonth = 11; // December 2026
let selectedCalDate = todayIso;
let currentModalCourse = null;
let modalDriveMode = "list";
let modalFileTag = "ALL";

const el = {
  brandTitle: document.getElementById("brand-title"),
  brandBadge: document.getElementById("brand-badge"),
  heroTitle: document.getElementById("hero-title"),
  statCourses: document.getElementById("stat-courses"),
  statAnnouncements: document.getElementById("stat-announcements"),
  statProgress: document.getElementById("stat-progress"),
  navDrive: document.getElementById("nav-drive"),
  btnDropbox: document.getElementById("btn-dropbox"),
  btnRootDrive: document.getElementById("btn-root-drive"),
  nextExamCard: document.getElementById("next-exam-card"),
  uapStatusBadge: document.getElementById("uap-status-badge"),
  uapDriveBtn: document.getElementById("uap-drive-btn"),
  poskoFooterLink: document.getElementById("posko-footer-link"),
  tataTertibLoc: document.getElementById("tata-tertib-loc"),
  fridayNote: document.getElementById("friday-note"),
  lastUpdatedChip: document.getElementById("last-updated-chip"),
  footerDriveLink: document.getElementById("footer-drive-link"),
  themeToggle: document.getElementById("theme-toggle"),
  themeIconMoon: document.getElementById("theme-icon-moon"),
  themeIconSun: document.getElementById("theme-icon-sun"),
  topbarNav: document.getElementById("topbar-nav"),
  mobileMenuBtn: document.getElementById("mobile-menu-btn"),
  myClassSelect: document.getElementById("my-class-select"),
  quickJumpList: document.getElementById("quick-jump-list"),
  overallProgressText: document.getElementById("overall-progress-text"),
  overallProgressFill: document.getElementById("overall-progress-fill"),
  overallProgressWrap: document.getElementById("overall-progress-wrap"),
  resetProgressBtn: document.getElementById("reset-progress-btn"),
  calPrevBtn: document.getElementById("cal-prev-btn"),
  calNextBtn: document.getElementById("cal-next-btn"),
  calMonthTitle: document.getElementById("cal-month-title"),
  calGrid: document.getElementById("cal-grid"),
  calDayDetail: document.getElementById("cal-day-detail"),
  announcementCount: document.getElementById("announcement-count"),
  announcementSourceStatus: document.getElementById("announcement-source-status"),
  refreshAnnouncementsBtn: document.getElementById("refresh-announcements-btn"),
  openAnnounceModalHero: document.getElementById("open-announce-modal-hero"),
  openAnnounceModalBtn: document.getElementById("open-announce-modal-btn"),
  announcementsList: document.getElementById("announcements-list"),
  announcementsEmpty: document.getElementById("announcements-empty"),
  searchInput: document.getElementById("search-input"),
  sortSelect: document.getElementById("sort-select"),
  viewSelect: document.getElementById("view-select"),
  courseGrid: document.getElementById("course-grid"),
  emptyState: document.getElementById("empty-state"),
  resetFiltersBtn: document.getElementById("reset-filters-btn"),
  uapRoomsStrip: document.getElementById("uap-rooms-strip"),
  openUapModalBtn: document.getElementById("open-uap-modal-btn"),
  schedCourseFilter: document.getElementById("sched-course-filter"),
  schedClassFilter: document.getElementById("sched-class-filter"),
  schedDateFilter: document.getElementById("sched-date-filter"),
  schedRoomSearch: document.getElementById("sched-room-search"),
  scheduleTbody: document.getElementById("schedule-tbody"),
  scheduleCountNote: document.getElementById("schedule-count-note"),
  courseModal: document.getElementById("course-modal"),
  modalCloseBtn: document.getElementById("modal-close-btn"),
  modalCode: document.getElementById("modal-code"),
  modalTitle: document.getElementById("modal-title"),
  modalSchedule: document.getElementById("modal-schedule"),
  modalExamType: document.getElementById("modal-exam-type"),
  modalClassRoomBox: document.getElementById("modal-class-room-box"),
  modalNotes: document.getElementById("modal-notes"),
  modalActions: document.getElementById("modal-actions"),
  modalTopicsSection: document.getElementById("modal-topics-section"),
  modalTopicProgress: document.getElementById("modal-topic-progress"),
  modalTopicsList: document.getElementById("modal-topics-list"),
  modalFilesSection: document.getElementById("modal-files-section"),
  modalFileFilterWrap: document.getElementById("modal-file-filter-wrap"),
  modalFilesList: document.getElementById("modal-files-list"),
  modalDriveToggleBtn: document.getElementById("modal-drive-toggle-btn"),
  modalDriveFallback: document.getElementById("modal-drive-fallback"),
  modalDriveEmbedWrap: document.getElementById("modal-drive-embed-wrap"),
  modalDriveViewBtn: document.getElementById("modal-drive-view-btn"),
  modalDriveIframe: document.getElementById("modal-drive-iframe"),
  announceModal: document.getElementById("announce-modal"),
  announceModalClose: document.getElementById("announce-modal-close"),
  annForm: document.getElementById("ann-form"),
  annTitle: document.getElementById("ann-title"),
  annCategory: document.getElementById("ann-category"),
  annAuthor: document.getElementById("ann-author"),
  annBody: document.getElementById("ann-body"),
  annLinkLabel: document.getElementById("ann-link-label"),
  annLinkUrl: document.getElementById("ann-link-url"),
  annPinned: document.getElementById("ann-pinned"),
  annPreview: document.getElementById("ann-preview"),
  annFormError: document.getElementById("ann-form-error"),
  annPublishGithubBtn: document.getElementById("ann-publish-github-btn"),
  annSaveLocalBtn: document.getElementById("ann-save-local-btn"),
  annCopyJsonBtn: document.getElementById("ann-copy-json-btn"),
  annEditJsonLink: document.getElementById("ann-edit-json-link"),
};

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDayDiff(fromIso, toIso) {
  const [fy, fm, fd] = fromIso.split("-").map(Number);
  const [ty, tm, td] = toIso.split("-").map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86400000);
}

function formatCountdownBadge(examDate) {
  if (!examDate) return "";
  const diff = getDayDiff(todayIso, examDate);
  if (diff === 0) return "Hari Ini";
  if (diff === 1) return "Besok (H-1)";
  if (diff > 1) return `H-${diff}`;
  return "Selesai";
}

function formatIndonesianDateTime(isoString) {
  if (!isoString) return "";
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return isoString;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(dt);
}

function sanitizeHttpUrl(raw) {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
  } catch {
    return "";
  }
  return "";
}

function appendLinkedText(container, text) {
  if (!text) return;
  const urlRe = /(https?:\/\/[^\s<>()]+)/g;
  let lastIndex = 0;
  let match = urlRe.exec(text);
  while (match !== null) {
    if (match.index > lastIndex) {
      container.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
    }
    const safeUrl = sanitizeHttpUrl(match[0]);
    if (safeUrl) {
      const a = document.createElement("a");
      a.href = safeUrl;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = match[0];
      container.appendChild(a);
    } else {
      container.appendChild(document.createTextNode(match[0]));
    }
    lastIndex = urlRe.lastIndex;
    match = urlRe.exec(text);
  }
  if (lastIndex < text.length) {
    container.appendChild(document.createTextNode(text.slice(lastIndex)));
  }
}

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

function loadLocalAnnouncements() {
  try {
    const arr = JSON.parse(localStorage.getItem(STORAGE_LOCAL_ANNS_KEY));
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveLocalAnnouncements() {
  localStorage.setItem(STORAGE_LOCAL_ANNS_KEY, JSON.stringify(localAnnouncements));
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(STORAGE_THEME_KEY, theme);
  const isDark = theme === "dark";
  el.themeIconMoon.classList.toggle("hidden", isDark);
  el.themeIconSun.classList.toggle("hidden", !isDark);
}

function createEl(tag, className, textContent) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (textContent !== undefined) node.textContent = textContent;
  return node;
}

function getCourseTopicProgress(course) {
  const total = course.topics.length;
  if (!total) return { done: 0, total: 0, pct: 0 };
  const map = progressState[course.id] || {};
  let done = 0;
  for (let i = 0; i < total; i += 1) {
    if (map[i]) done += 1;
  }
  return { done, total, pct: Math.round((done / total) * 100) };
}

function updateOverallProgress() {
  if (!appData) return;
  let total = 0;
  let done = 0;
  for (const c of appData.courses) {
    const p = getCourseTopicProgress(c);
    total += p.total;
    done += p.done;
  }
  const pct = total ? Math.round((done / total) * 100) : 0;
  el.overallProgressText.textContent = `${done} / ${total} topik selesai (${pct}%)`;
  el.overallProgressFill.style.width = `${pct}%`;
  el.overallProgressWrap.setAttribute("aria-valuenow", String(pct));
  if (el.statProgress) {
    el.statProgress.textContent = `${done}/${total} Topik Selesai`;
  }
}

function getScheduleForCourseAndClass(courseId, cls) {
  if (!appData || !cls) return null;
  return appData.schedules.find((s) => s.courseId === courseId && s.kelas === cls) || null;
}

function renderSiteMeta() {
  const { site } = appData;
  document.title = `${site.title} — ${site.subtitle}`;
  el.brandTitle.textContent = site.title;
  el.brandBadge.textContent = site.brandBadge || "Komunitas";
  el.heroTitle.textContent = site.title;
  if (el.statCourses) {
    el.statCourses.textContent = `${appData.courses.length} Matkul & Praktikum`;
  }
  el.navDrive.href = site.rootDriveUrl;
  el.btnRootDrive.href = site.rootDriveUrl;
  el.footerDriveLink.href = site.rootDriveUrl;
  el.btnDropbox.href = site.dropboxUrl;
  el.poskoFooterLink.href = site.poskoUjianUrl;
  el.tataTertibLoc.textContent = site.tataTertibLocation;
  el.fridayNote.textContent = site.fridayNote;
  el.lastUpdatedChip.textContent = `Update: ${site.lastUpdated}`;

  const repo = site.githubRepo || "gepreksusu/portal-uas-semester-1";
  el.annEditJsonLink.href = `https://github.com/${repo}/edit/main/data/announcements.json`;

  const uapCourse = appData.courses.find((c) => c.id === "uap");
  if (uapCourse) {
    el.uapDriveBtn.href = uapCourse.driveUrl;
    const uapDiff = getDayDiff(todayIso, uapCourse.examDate);
    if (uapDiff < 0) {
      el.uapStatusBadge.textContent = "Sudah Berlangsung";
      el.uapStatusBadge.className = "status-badge status-ready";
    } else if (uapDiff === 0) {
      el.uapStatusBadge.textContent = "Hari Ini";
      el.uapStatusBadge.className = "status-badge status-pending";
    } else {
      el.uapStatusBadge.textContent = `H-${uapDiff}`;
      el.uapStatusBadge.className = "status-badge status-partial";
    }
  }
}

function renderNextExamSpotlight() {
  el.nextExamCard.innerHTML = "";
  const upcoming = appData.courses
    .filter((c) => c.examDate && c.examDate >= todayIso)
    .sort((a, b) => a.examDate.localeCompare(b.examDate));

  if (upcoming.length === 0) {
    const top = createEl("div", "spotlight-top");
    top.appendChild(createEl("span", "spotlight-label", "Status Ujian"));
    top.appendChild(createEl("span", "countdown-pill", "Selesai"));
    el.nextExamCard.appendChild(top);
    el.nextExamCard.appendChild(createEl("h3", "spotlight-title", "Seluruh jadwal UAS Semester 1 telah lewat"));
    el.nextExamCard.appendChild(createEl("p", "spotlight-meta", "Semua materi dan arsip kisi-kisi tetap tersimpan di Drive terpusat."));
    return;
  }

  const next = upcoming[0];
  const top = createEl("div", "spotlight-top");
  top.appendChild(createEl("span", "spotlight-label", "Ujian Berikutnya"));
  top.appendChild(createEl("span", "countdown-pill", formatCountdownBadge(next.examDate)));

  const title = createEl("h3", "spotlight-title", next.name);
  const meta = createEl("div", "spotlight-meta", `${next.schedule} · ${next.examType}`);

  el.nextExamCard.append(top, title, meta);

  if (selectedClass) {
    const slot = getScheduleForCourseAndClass(next.id, selectedClass);
    const roomText = slot
      ? `Kelas ${selectedClass}: Ruang ${slot.ruang}`
      : `Kelas ${selectedClass}: cek tabel jadwal`;
    el.nextExamCard.appendChild(createEl("div", "spotlight-room", roomText));
  }

  const actionBtn = createEl("button", "btn btn-secondary btn-sm", "Buka Kisi-Kisi & Materi →");
  actionBtn.type = "button";
  actionBtn.addEventListener("click", () => openCourseModal(next));
  el.nextExamCard.appendChild(actionBtn);
}

/* ==================== HYBRID ANNOUNCEMENTS ==================== */

function parseGitHubIssueToAnnouncement(issue) {
  let rawBody = (issue.body || "").replace(/\r\n/g, "\n");
  const meta = {};
  const metaMatch = rawBody.match(/<!--\s*meta:\s*([\s\S]*?)\s*-->/);
  if (metaMatch) {
    rawBody = rawBody.replace(metaMatch[0], "").trim();
    for (const part of metaMatch[1].split(";")) {
      const eq = part.indexOf("=");
      if (eq > 0) {
        const k = part.slice(0, eq).trim().toLowerCase();
        const v = part.slice(eq + 1).trim();
        meta[k] = v;
      }
    }
  }

  let title = (issue.title || "Pengumuman").trim();
  const labelNames = (issue.labels || []).map((l) => (l.name || "").toLowerCase());

  let category = meta.category || "info";
  if (!CATEGORY_META[category]) category = "info";
  if (labelNames.includes("urgent") || labelNames.includes("penting")) category = "urgent";
  else if (labelNames.includes("jadwal")) category = "jadwal";
  else if (labelNames.includes("materi")) category = "materi";

  let pinned = meta.pinned === "true" || labelNames.includes("pinned") || labelNames.includes("pin");

  const prefixMatch = title.match(/^\[(PENTING|URGENT|JADWAL|MATERI|INFO|PIN)\]\s*/i);
  if (prefixMatch) {
    const tag = prefixMatch[1].toUpperCase();
    title = title.slice(prefixMatch[0].length).trim();
    if (tag === "PENTING" || tag === "URGENT") category = "urgent";
    else if (tag === "JADWAL") category = "jadwal";
    else if (tag === "MATERI") category = "materi";
    else if (tag === "PIN") pinned = true;
  }

  const linkUrl = sanitizeHttpUrl(meta.linkurl || meta.link || "");
  const linkLabel = (meta.linklabel || "").trim() || (linkUrl ? "Buka Tautan" : "");

  return {
    id: `gh-${issue.number}`,
    title,
    category,
    pinned,
    author: meta.author || (issue.user && issue.user.login) || "Kontributor GitHub",
    createdAt: issue.created_at,
    body: rawBody,
    linkLabel,
    linkUrl,
    source: "github",
    issueUrl: sanitizeHttpUrl(issue.html_url),
  };
}

async function loadStaticAnnouncements() {
  try {
    const res = await fetch("./data/announcements.json");
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data.announcements)) return [];
    return data.announcements.map((a) => ({
      ...a,
      category: CATEGORY_META[a.category] ? a.category : "info",
      pinned: Boolean(a.pinned),
      linkUrl: sanitizeHttpUrl(a.linkUrl),
      source: "static",
    }));
  } catch {
    return [];
  }
}

async function loadGitHubAnnouncements(forceRefresh = false) {
  const repo = (appData && appData.site && appData.site.githubRepo) || "gepreksusu/portal-uas-semester-1";
  const label = (appData && appData.site && appData.site.announcementLabel) || "pengumuman";

  if (!forceRefresh) {
    try {
      const cached = JSON.parse(sessionStorage.getItem(SESSION_GH_CACHE_KEY));
      if (cached && Date.now() - cached.ts < GH_CACHE_TTL_MS && Array.isArray(cached.items)) {
        githubFetchState = "ok";
        return cached.items;
      }
    } catch {
      // Ignore invalid cache
    }
  }

  try {
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(repo.split("/")[0])}/${encodeURIComponent(repo.split("/")[1])}/issues?labels=${encodeURIComponent(label)}&state=open&per_page=20`;
    const res = await fetch(apiUrl, { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) {
      githubFetchState = "error";
      return [];
    }
    const items = await res.json();
    if (!Array.isArray(items)) {
      githubFetchState = "error";
      return [];
    }
    const parsed = items
      .filter((item) => !item.pull_request)
      .map(parseGitHubIssueToAnnouncement);

    githubFetchState = "ok";
    try {
      sessionStorage.setItem(SESSION_GH_CACHE_KEY, JSON.stringify({ ts: Date.now(), items: parsed }));
    } catch {
      // Ignore storage quota issues
    }
    return parsed;
  } catch {
    githubFetchState = "error";
    return [];
  }
}

function getMergedAnnouncements() {
  const all = [
    ...localAnnouncements.map((a) => ({
      ...a,
      category: CATEGORY_META[a.category] ? a.category : "info",
      pinned: Boolean(a.pinned),
      linkUrl: sanitizeHttpUrl(a.linkUrl),
      source: "local",
    })),
    ...githubAnnouncements,
    ...staticAnnouncements,
  ];

  all.sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    const tA = Date.parse(a.createdAt || "") || 0;
    const tB = Date.parse(b.createdAt || "") || 0;
    return tB - tA;
  });

  if (activeAnnFilter === "all") return all;
  return all.filter((a) => a.category === activeAnnFilter);
}

function createAnnouncementCardNode(item, options = {}) {
  const { isPreview = false } = options;
  const catKey = CATEGORY_META[item.category] ? item.category : "info";
  const card = createEl("article", `ann-card ann-cat-border-${catKey}`);

  const topRow = createEl("div", "ann-top-row");
  const badges = createEl("div", "ann-badges");
  const cat = CATEGORY_META[item.category] || CATEGORY_META.info;
  badges.appendChild(createEl("span", `ann-badge ${cat.cls}`, cat.label));
  if (item.pinned) {
    badges.appendChild(createEl("span", "ann-pin", "Disematkan"));
  }
  topRow.appendChild(badges);

  const sourceText = isPreview
    ? "Preview"
    : item.source === "github"
      ? "Live GitHub"
      : item.source === "local"
        ? "Lokal (Browser ini)"
        : "Tersimpan di Repo";
  topRow.appendChild(createEl("span", "ann-source", sourceText));
  card.appendChild(topRow);

  card.appendChild(createEl("h3", "ann-title", item.title || "Judul pengumuman"));

  const bodyP = createEl("p", "ann-body");
  appendLinkedText(bodyP, item.body || "Isi pengumuman akan tampil di sini.");
  card.appendChild(bodyP);

  const footer = createEl("div", "ann-footer");
  const metaText = `${item.author || "Kontributor"} · ${formatIndonesianDateTime(item.createdAt) || "Baru saja"}`;
  footer.appendChild(createEl("span", "", metaText));

  const ctaGroup = createEl("div", "ann-cta-group");
  const safeUrl = sanitizeHttpUrl(item.linkUrl);
  if (safeUrl) {
    const linkA = createEl("a", "ann-link-cta", `${item.linkLabel || "Buka Tautan"} ↗`);
    linkA.href = safeUrl;
    linkA.target = "_blank";
    linkA.rel = "noopener noreferrer";
    ctaGroup.appendChild(linkA);
  }
  if (item.source === "github" && item.issueUrl) {
    const issueA = createEl("a", "ann-link-cta", "Diskusi ↗");
    issueA.href = item.issueUrl;
    issueA.target = "_blank";
    issueA.rel = "noopener noreferrer";
    ctaGroup.appendChild(issueA);
  }
  if (!isPreview && item.source === "local") {
    const delBtn = createEl("button", "ann-delete-btn", "Hapus");
    delBtn.type = "button";
    delBtn.addEventListener("click", () => {
      localAnnouncements = localAnnouncements.filter((x) => x.id !== item.id);
      saveLocalAnnouncements();
      renderAnnouncements();
    });
    ctaGroup.appendChild(delBtn);
  }

  footer.appendChild(ctaGroup);
  card.appendChild(footer);
  return card;
}

function renderAnnouncements() {
  const list = getMergedAnnouncements();
  const totalAll = localAnnouncements.length + githubAnnouncements.length + staticAnnouncements.length;
  el.announcementCount.textContent = String(totalAll);
  if (el.statAnnouncements) {
    el.statAnnouncements.textContent = `${totalAll} Pengumuman`;
  }

  const ghPart =
    githubFetchState === "ok"
      ? `Sinkron Live GitHub (${githubAnnouncements.length})`
      : githubFetchState === "error"
        ? "Mode offline/arsip repo"
        : "Memeriksa GitHub...";
  el.announcementSourceStatus.textContent = `${ghPart} · ${staticAnnouncements.length} arsip repo · ${localAnnouncements.length} lokal`;

  el.announcementsList.innerHTML = "";
  if (list.length === 0) {
    el.announcementsEmpty.classList.remove("hidden");
    return;
  }
  el.announcementsEmpty.classList.add("hidden");

  for (const item of list) {
    el.announcementsList.appendChild(createAnnouncementCardNode(item));
  }
}

function buildAnnouncementDraft() {
  const title = el.annTitle.value.trim();
  const category = CATEGORY_META[el.annCategory.value] ? el.annCategory.value : "info";
  const author = el.annAuthor.value.trim() || "Mahasiswa TIF";
  const body = el.annBody.value.trim();
  const linkLabel = el.annLinkLabel.value.trim();
  const linkUrlRaw = el.annLinkUrl.value.trim();
  const linkUrl = sanitizeHttpUrl(linkUrlRaw);
  const pinned = el.annPinned.checked;

  return {
    id: `ann-${Date.now()}`,
    title,
    category,
    pinned,
    author,
    createdAt: new Date().toISOString(),
    body,
    linkLabel: linkLabel || (linkUrl ? "Buka Tautan" : ""),
    linkUrl,
    linkUrlInvalid: Boolean(linkUrlRaw && !linkUrl),
  };
}

function validateAnnouncementDraft(draft) {
  if (!draft.title) return "Judul pengumuman wajib diisi.";
  if (!draft.body) return "Isi pengumuman wajib diisi.";
  if (draft.linkUrlInvalid) return "URL link harus diawali http:// atau https://.";
  return "";
}

function updateAnnouncePreview() {
  const draft = buildAnnouncementDraft();
  el.annPreview.innerHTML = "";
  el.annPreview.appendChild(createAnnouncementCardNode(draft, { isPreview: true }));
}

function openAnnounceModal() {
  el.annFormError.classList.add("hidden");
  el.annFormError.textContent = "";
  if (!el.annAuthor.value) {
    el.annAuthor.value = localStorage.getItem(STORAGE_AUTHOR_KEY) || "";
  }
  updateAnnouncePreview();
  el.announceModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  el.annTitle.focus();
}

function closeAnnounceModal() {
  el.announceModal.classList.add("hidden");
  document.body.style.overflow = "";
}

/* ==================== NAVIGATION, CALENDAR, COURSES & SCHEDULE ==================== */

function renderQuickJumpList() {
  el.quickJumpList.innerHTML = "";
  for (const c of appData.courses) {
    const btn = createEl("button", "jump-btn");
    btn.type = "button";
    const left = createEl("span", "jump-left");
    const dot = createEl("span", "jump-dot");
    dot.style.background = c.color || "var(--accent)";
    left.append(dot, createEl("span", "", `${c.number}. ${c.code}`));

    const badge = createEl("span", "muted", formatCountdownBadge(c.examDate) || c.examDate.slice(5));
    btn.append(left, badge);
    btn.addEventListener("click", () => openCourseModal(c));
    el.quickJumpList.appendChild(btn);
  }
}

function renderCalendar() {
  el.calMonthTitle.textContent = `${MONTH_NAMES[calMonth]} ${calYear}`;
  const prevIdx = (calMonth + 11) % 12;
  const nextIdx = (calMonth + 1) % 12;
  el.calPrevBtn.textContent = `◂ ${MONTH_NAMES[prevIdx].slice(0, 3)}`;
  el.calNextBtn.textContent = `${MONTH_NAMES[nextIdx].slice(0, 3)} ▸`;

  el.calGrid.innerHTML = "";
  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const offset = (firstDay + 6) % 7;
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  for (let i = 0; i < offset; i += 1) {
    el.calGrid.appendChild(createEl("div", "cal-cell cal-empty"));
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const iso = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const coursesOnDay = appData.courses.filter((c) => c.examDate === iso);
    const cell = createEl("button", "cal-cell");
    cell.type = "button";
    if (iso === todayIso) cell.classList.add("cal-today");
    if (iso === selectedCalDate) cell.classList.add("cal-selected");

    cell.appendChild(createEl("span", "cal-num", String(day)));

    if (coursesOnDay.length > 0) {
      cell.classList.add("cal-has-exam");
      const dotRow = createEl("div", "cal-dot-row");
      for (const c of coursesOnDay) {
        dotRow.appendChild(createEl("span", `dot ${c.id === "uap" ? "dot-uap" : "dot-uas"}`));
      }
      cell.appendChild(dotRow);
      cell.title = coursesOnDay.map((c) => c.name).join(", ");
    }

    cell.addEventListener("click", () => {
      selectedCalDate = iso;
      renderCalendar();
    });
    el.calGrid.appendChild(cell);
  }

  renderCalendarDayDetail();
}

function renderCalendarDayDetail() {
  const courses = appData.courses.filter((c) => c.examDate === selectedCalDate);
  el.calDayDetail.innerHTML = "";
  if (courses.length === 0) {
    el.calDayDetail.appendChild(createEl("h4", "", selectedCalDate));
    el.calDayDetail.appendChild(createEl("span", "muted", "Tidak ada jadwal UAS/UAP pada tanggal ini."));
    return;
  }

  for (const c of courses) {
    el.calDayDetail.appendChild(createEl("h4", "", c.name));
    el.calDayDetail.appendChild(createEl("div", "", c.schedule));
    if (selectedClass) {
      const slot = getScheduleForCourseAndClass(c.id, selectedClass);
      const roomLine = createEl(
        "div",
        "",
        slot
          ? `Kelas ${selectedClass}: Ruang ${slot.ruang}`
          : `Kelas ${selectedClass}: cek daftar kelas`
      );
      roomLine.style.marginTop = "4px";
      roomLine.style.fontWeight = "700";
      el.calDayDetail.appendChild(roomLine);
    }
    const openBtn = createEl("button", "link-btn", "Buka kisi-kisi & materi →");
    openBtn.type = "button";
    openBtn.style.marginTop = "6px";
    openBtn.addEventListener("click", () => openCourseModal(c));
    el.calDayDetail.appendChild(openBtn);
  }
}

function getFilteredSortedCourses() {
  const filtered = appData.courses.filter((course) => {
    if (activeFilter === "ready" && course.status !== "ready") return false;
    if (activeFilter === "pending" && course.status !== "pending") return false;
    if (activeFilter === "gform" && course.practiceLinks.length === 0) return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const hay = [
      course.code,
      course.name,
      course.schedule,
      course.examType,
      course.notes,
      ...course.topics,
      ...course.files.map((f) => f.name),
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });

  filtered.sort((a, b) => {
    if (sortBy === "name") return a.name.localeCompare(b.name);
    return (a.examDate || "").localeCompare(b.examDate || "");
  });
  return filtered;
}

function renderCourses() {
  el.courseGrid.innerHTML = "";
  el.courseGrid.classList.toggle("list-mode", viewMode === "list");

  const list = getFilteredSortedCourses();
  if (list.length === 0) {
    el.emptyState.classList.remove("hidden");
    return;
  }
  el.emptyState.classList.add("hidden");

  for (const course of list) {
    const card = createEl("article", "course-card");
    card.style.setProperty("--course-color", course.color);

    const topPart = createEl("div");
    const headRow = createEl("div", "course-head-row");

    const codePill = createEl("span", "course-code-pill");
    codePill.append(createEl("span", "course-dot"), createEl("span", "", `${course.number} · ${course.code}`));
    headRow.appendChild(codePill);

    const badgesWrap = createEl("div", "course-head-badges");
    const countdown = formatCountdownBadge(course.examDate);
    if (countdown) {
      const cdCls = countdown === "Selesai" ? "countdown-chip countdown-chip-done" : "countdown-chip";
      badgesWrap.appendChild(createEl("span", cdCls, countdown));
    }

    const statusCls =
      course.status === "ready"
        ? "status-ready"
        : course.status === "partial"
          ? "status-partial"
          : "status-pending";
    badgesWrap.appendChild(createEl("span", `status-badge ${statusCls}`, course.statusLabel));
    headRow.appendChild(badgesWrap);
    topPart.appendChild(headRow);

    const titleBtn = createEl("button", "course-title-btn", course.name);
    titleBtn.type = "button";
    titleBtn.addEventListener("click", () => openCourseModal(course));
    topPart.appendChild(titleBtn);

    const meta = createEl("div", "course-meta");
    meta.appendChild(createEl("span", "", course.schedule));
    meta.appendChild(createEl("span", "", course.examType));
    topPart.appendChild(meta);

    if (selectedClass) {
      const slot = getScheduleForCourseAndClass(course.id, selectedClass);
      const chipText = slot
        ? `Kelas ${selectedClass}: Ruang ${slot.ruang}`
        : `Kelas ${selectedClass}: cek daftar kelas`;
      topPart.appendChild(createEl("div", "room-chip", chipText));
    }

    if (course.topics.length > 0 && viewMode === "card") {
      const ul = createEl("ul", "topic-preview-list");
      for (const topic of course.topics.slice(0, 2)) {
        ul.appendChild(createEl("li", "", topic));
      }
      if (course.topics.length > 2) {
        ul.appendChild(createEl("li", "", `+ ${course.topics.length - 2} topik lainnya...`));
      }
      topPart.appendChild(ul);
    }

    card.appendChild(topPart);

    const bottomPart = createEl("div");
    const prog = getCourseTopicProgress(course);
    if (prog.total > 0) {
      const mini = createEl("div", "mini-progress");
      const mHead = createEl("div", "mini-progress-head");
      mHead.append(createEl("span", "", "Checklist topik"), createEl("strong", "", `${prog.done}/${prog.total} selesai`));
      const track = createEl("div", "mini-track");
      const fill = createEl("div", "mini-fill");
      fill.style.width = `${prog.pct}%`;
      track.appendChild(fill);
      mini.append(mHead, track);
      bottomPart.appendChild(mini);
    }

    const actions = createEl("div", "card-actions");
    const detailBtn = createEl("button", "btn btn-primary btn-sm", "Kisi-Kisi & File");
    detailBtn.type = "button";
    detailBtn.addEventListener("click", () => openCourseModal(course));
    actions.appendChild(detailBtn);

    const driveA = createEl("a", "btn btn-secondary btn-sm", "Folder Drive ↗");
    driveA.href = course.driveUrl;
    driveA.target = "_blank";
    driveA.rel = "noopener noreferrer";
    actions.appendChild(driveA);

    if (course.practiceLinks.length > 0) {
      const formA = createEl("a", "btn btn-ghost btn-sm", "Latihan GForm ↗");
      formA.href = course.practiceLinks[0].url;
      formA.target = "_blank";
      formA.rel = "noopener noreferrer";
      actions.appendChild(formA);
    }

    bottomPart.appendChild(actions);
    card.appendChild(bottomPart);
    el.courseGrid.appendChild(card);
  }
}

function renderUapRoomsStrip() {
  el.uapRoomsStrip.innerHTML = "";
  const uapRows = appData.schedules.filter((s) => s.courseId === "uap");
  for (const r of uapRows) {
    const pill = createEl(
      "span",
      `uap-room-pill${selectedClass === r.kelas ? " highlight-room" : ""}`,
      `Kelas ${r.kelas} = ${r.ruang}`
    );
    el.uapRoomsStrip.appendChild(pill);
  }
}

function populateScheduleDropdowns() {
  const courseNames = [...new Set(appData.schedules.map((s) => s.courseName))];
  for (const name of courseNames) {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    el.schedCourseFilter.appendChild(opt);
  }

  const dates = [...new Set(appData.schedules.map((s) => s.dateLabel))];
  for (const d of dates) {
    const opt = document.createElement("option");
    opt.value = d;
    opt.textContent = d;
    el.schedDateFilter.appendChild(opt);
  }
}

function renderScheduleTable() {
  const cFilter = el.schedCourseFilter.value;
  const clsFilter = el.schedClassFilter.value;
  const dFilter = el.schedDateFilter.value;
  const roomQ = el.schedRoomSearch.value.trim().toLowerCase();

  const rows = appData.schedules.filter((row) => {
    if (cFilter !== "ALL" && row.courseName !== cFilter) return false;
    if (clsFilter !== "ALL" && row.kelas !== clsFilter) return false;
    if (dFilter !== "ALL" && row.dateLabel !== dFilter) return false;
    if (roomQ && !`${row.ruang} ${row.kelas} ${row.courseName}`.toLowerCase().includes(roomQ)) {
      return false;
    }
    return true;
  });

  el.scheduleTbody.innerHTML = "";
  if (rows.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 7;
    td.textContent = "Tidak ada jadwal yang cocok dengan filter.";
    td.style.textAlign = "center";
    tr.appendChild(td);
    el.scheduleTbody.appendChild(tr);
  } else {
    for (const r of rows) {
      const tr = document.createElement("tr");
      if (selectedClass && r.kelas === selectedClass) {
        tr.classList.add("row-highlight");
      }
      const tdNo = createEl("td", "", String(r.no));
      const tdDate = createEl("td", "", r.dateLabel);
      const tdTime = createEl("td", "", r.time);
      const tdCourse = createEl("td");
      tdCourse.appendChild(createEl("strong", "", r.courseName));
      tdCourse.appendChild(createEl("div", "muted", r.prodi));
      const tdKelas = createEl("td");
      tdKelas.appendChild(createEl("strong", "", r.kelas));
      const tdMhs = createEl("td", "", r.jmlMhs !== null ? String(r.jmlMhs) : "-");
      const tdRuang = createEl("td");
      tdRuang.appendChild(createEl("span", "room-badge", r.ruang));

      tr.append(tdNo, tdDate, tdTime, tdCourse, tdKelas, tdMhs, tdRuang);
      el.scheduleTbody.appendChild(tr);
    }
  }

  el.scheduleCountNote.textContent = `Menampilkan ${rows.length} dari ${appData.schedules.length} entri jadwal (baris 19–20 belum ada di data yang disalin).`;
}

function renderModalTopics(course) {
  el.modalTopicsList.innerHTML = "";
  if (course.topics.length === 0) {
    el.modalTopicsSection.classList.add("hidden");
    return;
  }
  el.modalTopicsSection.classList.remove("hidden");

  const prog = getCourseTopicProgress(course);
  el.modalTopicProgress.textContent = `${prog.done} / ${prog.total} selesai`;

  const map = progressState[course.id] || {};
  course.topics.forEach((topic, idx) => {
    const li = createEl("li", `checklist-item${map[idx] ? " done" : ""}`);
    const label = createEl("label");
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = Boolean(map[idx]);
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
    el.modalTopicsList.appendChild(li);
  });
}

function renderModalFiles(course) {
  el.modalFilesList.innerHTML = "";
  if (course.files.length === 0) {
    el.modalFilesSection.classList.add("hidden");
    return;
  }
  el.modalFilesSection.classList.remove("hidden");

  const hasDiffTags = course.files.some((f) => f.tag === "EASY" || f.tag === "MEDIUM");
  el.modalFileFilterWrap.classList.toggle("hidden", !hasDiffTags);

  const visible = course.files.filter(
    (f) => !hasDiffTags || modalFileTag === "ALL" || f.tag === modalFileTag
  );

  for (const file of visible) {
    const a = createEl("a", "file-row");
    a.href = file.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.appendChild(createEl("span", "", file.name));
    const cls =
      file.tag === "EASY" ? "tag-easy" : file.tag === "MEDIUM" ? "tag-medium" : "tag-default";
    a.appendChild(createEl("span", `tag-chip ${cls}`, file.tag || "FILE"));
    el.modalFilesList.appendChild(a);
  }
}

function openCourseModal(course) {
  currentModalCourse = course;
  modalDriveMode = "list";
  modalFileTag = "ALL";
  document.querySelectorAll("[data-modal-tag]").forEach((p) => {
    p.classList.toggle("active", p.dataset.modalTag === "ALL");
  });

  el.modalCode.textContent = `${course.number} · ${course.code}`;
  el.modalTitle.textContent = course.name;
  el.modalSchedule.textContent = course.schedule;
  el.modalExamType.textContent = course.examType;
  el.modalNotes.textContent = course.notes || "";

  if (selectedClass) {
    const slot = getScheduleForCourseAndClass(course.id, selectedClass);
    if (slot) {
      el.modalClassRoomBox.textContent = `Ruang Kelas ${selectedClass}: ${slot.ruang} (${slot.dateLabel}, ${slot.time})`;
      el.modalClassRoomBox.classList.remove("hidden");
    } else {
      el.modalClassRoomBox.classList.add("hidden");
    }
  } else {
    el.modalClassRoomBox.classList.add("hidden");
  }

  el.modalActions.innerHTML = "";
  const driveBtn = createEl("a", "btn btn-primary btn-sm", "Buka Folder Drive ↗");
  driveBtn.href = course.driveUrl;
  driveBtn.target = "_blank";
  driveBtn.rel = "noopener noreferrer";
  el.modalActions.appendChild(driveBtn);

  for (const link of course.practiceLinks) {
    const formBtn = createEl("a", "btn btn-secondary btn-sm", `${link.label} ↗`);
    formBtn.href = link.url;
    formBtn.target = "_blank";
    formBtn.rel = "noopener noreferrer";
    el.modalActions.appendChild(formBtn);
  }

  renderModalTopics(course);
  renderModalFiles(course);

  el.modalDriveFallback.href = course.driveUrl;
  el.modalDriveEmbedWrap.classList.add("hidden");
  el.modalDriveIframe.src = "about:blank";
  el.modalDriveToggleBtn.textContent = "Muat Preview Folder";
  el.modalDriveViewBtn.textContent = "Mode: List";

  el.courseModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeCourseModal() {
  el.courseModal.classList.add("hidden");
  el.modalDriveIframe.src = "about:blank";
  document.body.style.overflow = "";
  currentModalCourse = null;
}

function updateModalDriveSrc() {
  if (!currentModalCourse) return;
  el.modalDriveIframe.src = `https://drive.google.com/embeddedfolderview?id=${currentModalCourse.driveFolderId}#${modalDriveMode}`;
  el.modalDriveViewBtn.textContent = `Mode: ${modalDriveMode === "list" ? "List" : "Grid"}`;
}

function syncClassSelection(cls) {
  selectedClass = cls;
  localStorage.setItem(STORAGE_CLASS_KEY, cls);
  el.myClassSelect.value = cls;
  el.schedClassFilter.value = cls || "ALL";
  renderNextExamSpotlight();
  renderCalendarDayDetail();
  renderCourses();
  renderUapRoomsStrip();
  renderScheduleTable();
}

function setupEvents() {
  el.themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });

  if (el.mobileMenuBtn && el.topbarNav) {
    el.mobileMenuBtn.addEventListener("click", () => {
      const isOpen = el.topbarNav.classList.toggle("open");
      el.mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
    });
  }

  el.myClassSelect.addEventListener("change", (e) => {
    syncClassSelection(e.target.value);
  });

  el.schedClassFilter.addEventListener("change", renderScheduleTable);
  el.schedCourseFilter.addEventListener("change", renderScheduleTable);
  el.schedDateFilter.addEventListener("change", renderScheduleTable);
  el.schedRoomSearch.addEventListener("input", renderScheduleTable);

  el.calPrevBtn.addEventListener("click", () => {
    calMonth -= 1;
    if (calMonth < 0) {
      calMonth = 11;
      calYear -= 1;
    }
    renderCalendar();
  });

  el.calNextBtn.addEventListener("click", () => {
    calMonth += 1;
    if (calMonth > 11) {
      calMonth = 0;
      calYear += 1;
    }
    renderCalendar();
  });

  document.querySelectorAll("[data-ann-filter]").forEach((pill) => {
    pill.addEventListener("click", () => {
      activeAnnFilter = pill.dataset.annFilter;
      document.querySelectorAll("[data-ann-filter]").forEach((p) => {
        p.classList.toggle("active", p === pill);
      });
      renderAnnouncements();
    });
  });

  el.refreshAnnouncementsBtn.addEventListener("click", async () => {
    el.announcementSourceStatus.textContent = "Menyegarkan dari GitHub...";
    githubAnnouncements = await loadGitHubAnnouncements(true);
    renderAnnouncements();
  });

  el.openAnnounceModalHero.addEventListener("click", openAnnounceModal);
  el.openAnnounceModalBtn.addEventListener("click", openAnnounceModal);
  el.announceModalClose.addEventListener("click", closeAnnounceModal);
  el.announceModal.addEventListener("click", (e) => {
    if (e.target === el.announceModal) closeAnnounceModal();
  });

  [el.annTitle, el.annCategory, el.annAuthor, el.annBody, el.annLinkLabel, el.annLinkUrl, el.annPinned].forEach(
    (inputEl) => {
      inputEl.addEventListener("input", updateAnnouncePreview);
      inputEl.addEventListener("change", updateAnnouncePreview);
    }
  );

  el.annSaveLocalBtn.addEventListener("click", () => {
    const draft = buildAnnouncementDraft();
    const err = validateAnnouncementDraft(draft);
    if (err) {
      el.annFormError.textContent = err;
      el.annFormError.classList.remove("hidden");
      return;
    }
    el.annFormError.classList.add("hidden");
    localStorage.setItem(STORAGE_AUTHOR_KEY, draft.author);
    localAnnouncements.unshift({
      id: draft.id,
      title: draft.title,
      category: draft.category,
      pinned: draft.pinned,
      author: draft.author,
      createdAt: draft.createdAt,
      body: draft.body,
      linkLabel: draft.linkLabel,
      linkUrl: draft.linkUrl,
    });
    saveLocalAnnouncements();
    renderAnnouncements();
    el.annForm.reset();
    closeAnnounceModal();
  });

  el.annPublishGithubBtn.addEventListener("click", () => {
    const draft = buildAnnouncementDraft();
    const err = validateAnnouncementDraft(draft);
    if (err) {
      el.annFormError.textContent = err;
      el.annFormError.classList.remove("hidden");
      return;
    }
    el.annFormError.classList.add("hidden");
    localStorage.setItem(STORAGE_AUTHOR_KEY, draft.author);

    const repo = (appData && appData.site && appData.site.githubRepo) || "gepreksusu/portal-uas-semester-1";
    const label = (appData && appData.site && appData.site.announcementLabel) || "pengumuman";
    const prefix =
      draft.category === "urgent"
        ? "[PENTING] "
        : draft.category === "jadwal"
          ? "[JADWAL] "
          : draft.category === "materi"
            ? "[MATERI] "
            : "";
    const metaComment = `\n\n<!-- meta: category=${draft.category}; pinned=${draft.pinned}; author=${draft.author}; linkLabel=${draft.linkLabel}; linkUrl=${draft.linkUrl} -->`;
    const issueTitle = `${prefix}${draft.title}`;
    const issueBody = `${draft.body}${metaComment}`;
    const url = `https://github.com/${repo}/issues/new?labels=${encodeURIComponent(label)}&title=${encodeURIComponent(issueTitle)}&body=${encodeURIComponent(issueBody)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  });

  el.annCopyJsonBtn.addEventListener("click", async () => {
    const draft = buildAnnouncementDraft();
    const err = validateAnnouncementDraft(draft);
    if (err) {
      el.annFormError.textContent = err;
      el.annFormError.classList.remove("hidden");
      return;
    }
    el.annFormError.classList.add("hidden");
    const jsonObj = {
      id: draft.id,
      title: draft.title,
      category: draft.category,
      pinned: draft.pinned,
      author: draft.author,
      createdAt: draft.createdAt,
      body: draft.body,
      linkLabel: draft.linkLabel,
      linkUrl: draft.linkUrl,
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(jsonObj, null, 2));
      const orig = el.annCopyJsonBtn.textContent;
      el.annCopyJsonBtn.textContent = "JSON Tersalin!";
      setTimeout(() => {
        el.annCopyJsonBtn.textContent = orig;
      }, 1800);
    } catch {
      el.annFormError.textContent = "Browser memblokir akses clipboard otomatis.";
      el.annFormError.classList.remove("hidden");
    }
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

  el.searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderCourses();
  });

  el.sortSelect.addEventListener("change", (e) => {
    sortBy = e.target.value;
    renderCourses();
  });

  el.viewSelect.addEventListener("change", (e) => {
    viewMode = e.target.value;
    renderCourses();
  });

  el.resetFiltersBtn.addEventListener("click", () => {
    activeFilter = "all";
    searchQuery = "";
    el.searchInput.value = "";
    document.querySelectorAll("[data-filter]").forEach((p) => {
      p.classList.toggle("active", p.dataset.filter === "all");
    });
    renderCourses();
  });

  el.resetProgressBtn.addEventListener("click", () => {
    progressState = {};
    saveProgress();
    renderCourses();
    updateOverallProgress();
    if (currentModalCourse) renderModalTopics(currentModalCourse);
  });

  el.openUapModalBtn.addEventListener("click", () => {
    const uap = appData.courses.find((c) => c.id === "uap");
    if (uap) openCourseModal(uap);
  });

  document.querySelectorAll("[data-modal-tag]").forEach((btn) => {
    btn.addEventListener("click", () => {
      modalFileTag = btn.dataset.modalTag;
      document.querySelectorAll("[data-modal-tag]").forEach((p) => {
        p.classList.toggle("active", p === btn);
      });
      if (currentModalCourse) renderModalFiles(currentModalCourse);
    });
  });

  el.modalCloseBtn.addEventListener("click", closeCourseModal);
  el.courseModal.addEventListener("click", (e) => {
    if (e.target === el.courseModal) closeCourseModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!el.courseModal.classList.contains("hidden")) closeCourseModal();
      if (!el.announceModal.classList.contains("hidden")) closeAnnounceModal();
    }
  });

  el.modalDriveToggleBtn.addEventListener("click", () => {
    const isHidden = el.modalDriveEmbedWrap.classList.contains("hidden");
    if (isHidden) {
      updateModalDriveSrc();
      el.modalDriveEmbedWrap.classList.remove("hidden");
      el.modalDriveToggleBtn.textContent = "Sembunyikan Preview";
    } else {
      el.modalDriveEmbedWrap.classList.add("hidden");
      el.modalDriveIframe.src = "about:blank";
      el.modalDriveToggleBtn.textContent = "Muat Preview Folder";
    }
  });

  el.modalDriveViewBtn.addEventListener("click", () => {
    modalDriveMode = modalDriveMode === "list" ? "grid" : "list";
    updateModalDriveSrc();
  });
}

async function init() {
  applyTheme(localStorage.getItem(STORAGE_THEME_KEY) || "light");
  setupEvents();
  try {
    const [coursesRes, staticAnns] = await Promise.all([
      fetch("./data/courses.json"),
      loadStaticAnnouncements(),
    ]);
    if (!coursesRes.ok) throw new Error(`HTTP ${coursesRes.status}`);
    appData = await coursesRes.json();
    staticAnnouncements = staticAnns;

    const upcoming = appData.courses
      .filter((c) => c.examDate && c.examDate >= todayIso)
      .sort((a, b) => a.examDate.localeCompare(b.examDate));
    selectedCalDate = upcoming.length > 0 ? upcoming[0].examDate : todayIso;

    renderSiteMeta();
    renderQuickJumpList();
    populateScheduleDropdowns();

    if (selectedClass) {
      el.myClassSelect.value = selectedClass;
      el.schedClassFilter.value = selectedClass;
    }

    renderNextExamSpotlight();
    renderCalendar();
    renderCourses();
    renderUapRoomsStrip();
    renderScheduleTable();
    updateOverallProgress();
    renderAnnouncements();

    githubAnnouncements = await loadGitHubAnnouncements(false);
    renderAnnouncements();
  } catch (err) {
    el.courseGrid.innerHTML = "";
    const msg = createEl("div", "empty-box");
    msg.textContent =
      "Gagal memuat data/courses.json. Jika membuka langsung lewat file://, jalankan server lokal (python -m http.server) atau buka lewat GitHub Pages.";
    el.courseGrid.appendChild(msg);
    console.error(err);
  }
}

init();
