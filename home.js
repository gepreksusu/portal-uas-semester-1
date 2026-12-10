const STORAGE_THEME_KEY = "portal-uas-theme";
const STORAGE_CLASS_KEY = "portal-uas-my-class";
const STORAGE_LOCAL_ANNS_KEY = "portal-uas-local-announcements-v1";
const SESSION_GH_CACHE_KEY = "portal-uas-gh-anns-cache-v1";
const GH_CACHE_TTL_MS = 2 * 60 * 1000;

const CATEGORY_META = {
  urgent: { label: "Penting", cls: "ann-cat-urgent" },
  jadwal: { label: "Jadwal", cls: "ann-cat-jadwal" },
  materi: { label: "Materi", cls: "ann-cat-materi" },
  info: { label: "Info", cls: "ann-cat-info" },
};

const ICONS = {
  book: '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  clock: '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  code: '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
  bell: '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
  check: '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
  folder: '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
  upload: '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
  shield: '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  arrow: '<svg class="icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>',
};

let communityData = null;
let coursesData = null;
let staticAnnouncements = [];
let githubAnnouncements = [];
let githubFetchState = "idle";
let localAnnouncements = loadLocalAnnouncements();
let activeAnnFilter = "all";
let currentSlide = 0;
let slideTimer = null;
const todayIso = getTodayIso();
const selectedClass = localStorage.getItem(STORAGE_CLASS_KEY) || "";

const el = {
  brandTitle: document.getElementById("brand-title"),
  brandBadge: document.getElementById("brand-badge"),
  navDrive: document.getElementById("nav-drive"),
  topbarNav: document.getElementById("topbar-nav"),
  mobileMenuBtn: document.getElementById("mobile-menu-btn"),
  themeToggle: document.getElementById("theme-toggle"),
  themeIconMoon: document.getElementById("theme-icon-moon"),
  themeIconSun: document.getElementById("theme-icon-sun"),
  heroShowcase: document.getElementById("hero-showcase"),
  heroPrev: document.getElementById("hero-prev"),
  heroNext: document.getElementById("hero-next"),
  heroSlideSlot: document.getElementById("hero-slide-slot"),
  heroDots: document.getElementById("hero-dots"),
  homeNextExamCard: document.getElementById("home-next-exam-card"),
  quickStrip: document.getElementById("quick-strip"),
  portalGrid: document.getElementById("portal-grid"),
  homeAnnStatus: document.getElementById("home-ann-status"),
  homeRefreshAnn: document.getElementById("home-refresh-ann"),
  homeAnnList: document.getElementById("home-ann-list"),
  homeAnnEmpty: document.getElementById("home-ann-empty"),
  quickRail: document.getElementById("quick-rail"),
  agendaList: document.getElementById("agenda-list"),
  upcomingExamsList: document.getElementById("upcoming-exams-list"),
  directoryLinksList: document.getElementById("directory-links-list"),
  statsGrid: document.getElementById("stats-grid"),
  aboutContent: document.getElementById("about-content"),
  footerDriveLink: document.getElementById("footer-drive-link"),
  footerDropboxLink: document.getElementById("footer-dropbox-link"),
  footerPoskoLink: document.getElementById("footer-posko-link"),
  backToTop: document.getElementById("back-to-top"),
  homeAnnModal: document.getElementById("home-ann-modal"),
  homeAnnModalClose: document.getElementById("home-ann-modal-close"),
  homeAnnModalContent: document.getElementById("home-ann-modal-content"),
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
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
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

function resolveSafeHref(raw) {
  if (!raw || typeof raw !== "string") return "#";
  const trimmed = raw.trim();
  if (trimmed.startsWith("#") || trimmed.startsWith("uas.html") || trimmed.startsWith("index.html")) {
    return trimmed;
  }
  return sanitizeHttpUrl(trimmed) || "#";
}

function isExternalUrl(href) {
  return /^https?:\/\//i.test(href);
}

function createLink(href, className, textContent) {
  const a = document.createElement("a");
  const safeHref = resolveSafeHref(href);
  a.href = safeHref;
  if (className) a.className = className;
  if (textContent !== undefined) a.textContent = textContent;
  if (isExternalUrl(safeHref)) {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  }
  return a;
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

function createEl(tag, className, textContent) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (textContent !== undefined) node.textContent = textContent;
  return node;
}

function createIconWrap(iconKey, className) {
  const wrap = createEl("span", className || "");
  wrap.innerHTML = ICONS[iconKey] || ICONS.book;
  return wrap;
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(STORAGE_THEME_KEY, theme);
  const isDark = theme === "dark";
  el.themeIconMoon.classList.toggle("hidden", isDark);
  el.themeIconSun.classList.toggle("hidden", !isDark);
}

function loadLocalAnnouncements() {
  try {
    const arr = JSON.parse(localStorage.getItem(STORAGE_LOCAL_ANNS_KEY));
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function parseGitHubIssueToAnnouncement(issue) {
  let rawBody = (issue.body || "").replace(/\r\n/g, "\n");
  const meta = {};
  const metaMatch = rawBody.match(/<!--\s*meta:\s*([\s\S]*?)\s*-->/);
  if (metaMatch) {
    rawBody = rawBody.replace(metaMatch[0], "").trim();
    for (const part of metaMatch[1].split(";")) {
      const eq = part.indexOf("=");
      if (eq > 0) {
        meta[part.slice(0, eq).trim().toLowerCase()] = part.slice(eq + 1).trim();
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
  const repo = (communityData && communityData.site && communityData.site.githubRepo) || "gepreksusu/portal-uas-semester-1";
  const label = (communityData && communityData.site && communityData.site.announcementLabel) || "pengumuman";

  if (!forceRefresh) {
    try {
      const cached = JSON.parse(sessionStorage.getItem(SESSION_GH_CACHE_KEY));
      if (cached && Date.now() - cached.ts < GH_CACHE_TTL_MS && Array.isArray(cached.items)) {
        githubFetchState = "ok";
        return cached.items;
      }
    } catch {
      // Ignore cache error
    }
  }

  try {
    const [owner, name] = repo.split("/");
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/issues?labels=${encodeURIComponent(label)}&state=open&per_page=20`;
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
    const parsed = items.filter((item) => !item.pull_request).map(parseGitHubIssueToAnnouncement);
    githubFetchState = "ok";
    try {
      sessionStorage.setItem(SESSION_GH_CACHE_KEY, JSON.stringify({ ts: Date.now(), items: parsed }));
    } catch {
      // Ignore quota error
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

/* ==================== RENDERERS ==================== */

function renderSiteMeta() {
  const { site } = communityData;
  document.title = `${site.name} — ${site.tagline}`;
  el.brandTitle.textContent = site.name;
  el.brandBadge.textContent = site.badge || "Komunitas";
  el.navDrive.href = sanitizeHttpUrl(site.rootDriveUrl) || "#";
  el.footerDriveLink.href = sanitizeHttpUrl(site.rootDriveUrl) || "#";
  el.footerDropboxLink.href = sanitizeHttpUrl(site.dropboxUrl) || "#";
  el.footerPoskoLink.href = sanitizeHttpUrl(site.poskoUjianUrl) || "#";
}

function renderHeroSlide(index) {
  const slides = communityData.heroSlides || [];
  if (slides.length === 0) return;
  currentSlide = ((index % slides.length) + slides.length) % slides.length;
  const s = slides[currentSlide];

  el.heroSlideSlot.innerHTML = "";
  el.heroSlideSlot.appendChild(createEl("span", "eyebrow", s.eyebrow));
  el.heroSlideSlot.appendChild(createEl("h1", "", s.title));
  el.heroSlideSlot.appendChild(createEl("p", "hero-slide-sub", s.subtitle));

  const actions = createEl("div", "hero-actions");
  if (s.primaryLabel && s.primaryUrl) {
    actions.appendChild(createLink(s.primaryUrl, "btn btn-primary", s.primaryLabel));
  }
  if (s.secondaryLabel && s.secondaryUrl) {
    actions.appendChild(createLink(s.secondaryUrl, "btn btn-secondary", s.secondaryLabel));
  }
  el.heroSlideSlot.appendChild(actions);

  el.heroDots.innerHTML = "";
  slides.forEach((slide, idx) => {
    const dot = createEl("button", `hero-dot${idx === currentSlide ? " active" : ""}`);
    dot.type = "button";
    dot.setAttribute("aria-label", `Slide ${idx + 1}: ${slide.title}`);
    dot.addEventListener("click", () => renderHeroSlide(idx));
    el.heroDots.appendChild(dot);
  });
}

function startSlideAutoPlay() {
  stopSlideAutoPlay();
  slideTimer = setInterval(() => {
    if (communityData && communityData.heroSlides && communityData.heroSlides.length > 1) {
      renderHeroSlide(currentSlide + 1);
    }
  }, 7000);
}

function stopSlideAutoPlay() {
  if (slideTimer) {
    clearInterval(slideTimer);
    slideTimer = null;
  }
}

function renderNextExamCard() {
  el.homeNextExamCard.innerHTML = "";
  if (!coursesData || !Array.isArray(coursesData.courses)) return;

  const upcoming = coursesData.courses
    .filter((c) => c.examDate && c.examDate >= todayIso)
    .sort((a, b) => a.examDate.localeCompare(b.examDate));

  if (upcoming.length === 0) {
    const top = createEl("div", "spotlight-top");
    top.append(createEl("span", "spotlight-label", "Status Semester 1"), createEl("span", "countdown-pill", "Selesai"));
    el.homeNextExamCard.append(
      top,
      createEl("h3", "spotlight-title", "Rangkaian UAS telah selesai"),
      createEl("p", "spotlight-meta", "Arsip materi, kisi-kisi, dan latihan soal tetap bisa diakses kapan saja di Portal UAS."),
      createLink("uas.html", "btn btn-secondary btn-sm", "Buka Arsip Portal UAS →")
    );
    return;
  }

  const next = upcoming[0];
  const top = createEl("div", "spotlight-top");
  top.append(createEl("span", "spotlight-label", "Agenda Ujian Terdekat"), createEl("span", "countdown-pill", formatCountdownBadge(next.examDate)));
  el.homeNextExamCard.append(
    top,
    createEl("h3", "spotlight-title", next.name),
    createEl("div", "spotlight-meta", `${next.schedule} · ${next.examType}`)
  );

  if (selectedClass) {
    const slot = coursesData.schedules.find((s) => s.courseId === next.id && s.kelas === selectedClass);
    const roomText = slot ? `Kelas ${selectedClass}: Ruang ${slot.ruang}` : `Kelas ${selectedClass}: cek jadwal`;
    el.homeNextExamCard.appendChild(createEl("div", "spotlight-room", roomText));
  }

  el.homeNextExamCard.appendChild(createLink("uas.html", "btn btn-secondary btn-sm", "Buka Kisi-Kisi di Portal UAS →"));
}

function renderQuickStrip() {
  el.quickStrip.innerHTML = "";
  for (const item of communityData.quickStrip || []) {
    const a = createLink(item.url, "quick-strip-item");
    a.appendChild(createIconWrap(item.icon, "quick-strip-icon"));
    const textWrap = createEl("div", "quick-strip-text");
    textWrap.append(createEl("strong", "", item.title), createEl("span", "", item.desc));
    a.appendChild(textWrap);
    el.quickStrip.appendChild(a);
  }
}

function renderPortalGrid() {
  el.portalGrid.innerHTML = "";
  for (const item of communityData.portalMenu || []) {
    const a = createLink(item.url, "portal-tile");
    a.appendChild(createIconWrap(item.icon, "portal-tile-icon"));
    a.appendChild(createEl("strong", "", item.title));
    a.appendChild(createEl("p", "", item.desc));
    el.portalGrid.appendChild(a);
  }
}

function openHomeAnnouncementModal(item) {
  el.homeAnnModalContent.innerHTML = "";
  const badges = createEl("div", "ann-badges");
  const cat = CATEGORY_META[item.category] || CATEGORY_META.info;
  badges.appendChild(createEl("span", `ann-badge ${cat.cls}`, cat.label));
  if (item.pinned) badges.appendChild(createEl("span", "ann-pin", "Disematkan"));

  const title = createEl("h3", "ann-title", item.title);
  const meta = createEl(
    "div",
    "muted",
    `${item.author || "Admin Geprek Susu"} · ${formatIndonesianDateTime(item.createdAt) || "Baru saja"}`
  );

  const body = createEl("p", "ann-body");
  appendLinkedText(body, item.body);

  el.homeAnnModalContent.append(badges, title, meta, body);

  const actions = createEl("div", "modal-actions");
  const safeUrl = sanitizeHttpUrl(item.linkUrl);
  if (safeUrl) {
    actions.appendChild(createLink(safeUrl, "btn btn-primary btn-sm", `${item.linkLabel || "Buka Tautan"} ↗`));
  }
  actions.appendChild(createLink("uas.html#announcements-section", "btn btn-secondary btn-sm", "Buka di Portal UAS →"));
  el.homeAnnModalContent.appendChild(actions);

  el.homeAnnModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeHomeAnnouncementModal() {
  el.homeAnnModal.classList.add("hidden");
  document.body.style.overflow = "";
}

function renderAnnouncements() {
  const list = getMergedAnnouncements();
  const ghPart =
    githubFetchState === "ok"
      ? `Live GitHub (${githubAnnouncements.length})`
      : githubFetchState === "error"
        ? "Arsip repo"
        : "Memeriksa GitHub...";
  el.homeAnnStatus.textContent = `${ghPart} · ${staticAnnouncements.length} tersimpan · ${localAnnouncements.length} lokal`;

  el.homeAnnList.innerHTML = "";
  if (list.length === 0) {
    el.homeAnnEmpty.classList.remove("hidden");
    return;
  }
  el.homeAnnEmpty.classList.add("hidden");

  for (const item of list.slice(0, 6)) {
    const catKey = CATEGORY_META[item.category] ? item.category : "info";
    const btn = createEl("button", `home-ann-item ann-cat-border-${catKey}`);
    btn.type = "button";

    const topRow = createEl("div", "ann-top-row");
    const badges = createEl("div", "ann-badges");
    const cat = CATEGORY_META[catKey];
    badges.appendChild(createEl("span", `ann-badge ${cat.cls}`, cat.label));
    if (item.pinned) badges.appendChild(createEl("span", "ann-pin", "Disematkan"));
    topRow.appendChild(badges);
    topRow.appendChild(createEl("span", "ann-source", formatIndonesianDateTime(item.createdAt)));

    const title = createEl("h3", "home-ann-item-title", item.title);
    const excerpt = createEl("p", "home-ann-item-excerpt", item.body);
    const meta = createEl("div", "home-ann-item-meta");
    meta.append(createEl("span", "", item.author || "Admin Geprek Susu"), createEl("span", "ann-link-cta", "Baca selengkapnya →"));

    btn.append(topRow, title, excerpt, meta);
    btn.addEventListener("click", () => openHomeAnnouncementModal(item));
    el.homeAnnList.appendChild(btn);
  }
}

function renderQuickRail() {
  el.quickRail.innerHTML = "";
  for (const item of communityData.quickRail || []) {
    const a = createLink(item.url, "quick-rail-tile");
    const left = createEl("div");
    left.append(createEl("strong", "", item.title), createEl("span", "", item.subtitle));
    a.append(left, createIconWrap("arrow"));
    el.quickRail.appendChild(a);
  }
}

function renderTriBand() {
  el.agendaList.innerHTML = "";
  for (const ag of communityData.agenda || []) {
    const a = createLink(ag.url, "tri-item");
    a.append(
      createEl("span", "tri-item-date", ag.date),
      createEl("strong", "", ag.title),
      createEl("span", "tri-loc", ag.location)
    );
    el.agendaList.appendChild(a);
  }

  el.upcomingExamsList.innerHTML = "";
  const sortedCourses = [...(coursesData.courses || [])].sort((a, b) =>
    (a.examDate || "").localeCompare(b.examDate || "")
  );
  const upcoming = sortedCourses.filter((c) => c.examDate >= todayIso);
  const shown = upcoming.length > 0 ? upcoming.slice(0, 5) : sortedCourses.slice(-4);

  for (const c of shown) {
    const row = createEl("div", "tri-inv-item");
    const left = createEl("div");
    left.append(createEl("strong", "", `${c.number}. ${c.code}`), createEl("span", "", c.schedule));
    const cd = formatCountdownBadge(c.examDate);
    const badge = createEl("span", `tri-inv-badge${cd === "Selesai" ? " done" : ""}`, cd);
    row.append(left, badge);
    el.upcomingExamsList.appendChild(row);
  }

  el.directoryLinksList.innerHTML = "";
  for (const link of communityData.directoryLinks || []) {
    const a = createLink(link.url, "tri-link-row");
    a.append(createEl("span", "", link.label), createIconWrap("arrow"));
    el.directoryLinksList.appendChild(a);
  }
}

function renderStatsAndAbout() {
  const courses = coursesData.courses || [];
  const totalTopics = courses.reduce((acc, c) => acc + (c.topics ? c.topics.length : 0), 0);
  const totalFiles = courses.reduce((acc, c) => acc + (c.files ? c.files.length : 0), 0);
  const totalSchedules = (coursesData.schedules || []).length;

  const metrics = [
    { value: String(courses.length), label: "Matkul & Praktikum" },
    { value: String(totalTopics), label: "Topik Kisi-Kisi" },
    { value: String(totalFiles), label: "File Materi & Soal" },
    { value: String(totalSchedules), label: "Jadwal Ruang Kelas" },
  ];

  el.statsGrid.innerHTML = "";
  for (const m of metrics) {
    const card = createEl("div", "metric-card");
    card.append(createEl("div", "metric-value", m.value), createEl("div", "metric-label", m.label));
    el.statsGrid.appendChild(card);
  }

  const about = communityData.about || {};
  el.aboutContent.innerHTML = "";
  el.aboutContent.append(
    createEl("h2", "", about.title || "Tentang Komunitas Geprek Susu"),
    createEl("p", "", about.summary || "")
  );

  const ul = createEl("ul", "about-pillars");
  for (const p of about.pillars || []) {
    const li = document.createElement("li");
    li.append(createIconWrap("check", "pillar-check"), createEl("span", "", p));
    ul.appendChild(li);
  }
  el.aboutContent.appendChild(ul);

  const ctaRow = createEl("div", "hero-actions");
  ctaRow.appendChild(createLink("uas.html", "btn btn-primary", "Masuk ke Portal UAS →"));
  el.aboutContent.appendChild(ctaRow);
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

  el.heroPrev.addEventListener("click", () => renderHeroSlide(currentSlide - 1));
  el.heroNext.addEventListener("click", () => renderHeroSlide(currentSlide + 1));
  el.heroShowcase.addEventListener("mouseenter", stopSlideAutoPlay);
  el.heroShowcase.addEventListener("mouseleave", startSlideAutoPlay);
  el.heroShowcase.addEventListener("focusin", stopSlideAutoPlay);
  el.heroShowcase.addEventListener("focusout", startSlideAutoPlay);

  document.querySelectorAll("[data-home-ann-filter]").forEach((pill) => {
    pill.addEventListener("click", () => {
      activeAnnFilter = pill.dataset.homeAnnFilter;
      document.querySelectorAll("[data-home-ann-filter]").forEach((p) => {
        p.classList.toggle("active", p === pill);
      });
      renderAnnouncements();
    });
  });

  el.homeRefreshAnn.addEventListener("click", async () => {
    el.homeAnnStatus.textContent = "Menyegarkan dari GitHub...";
    githubAnnouncements = await loadGitHubAnnouncements(true);
    renderAnnouncements();
  });

  el.homeAnnModalClose.addEventListener("click", closeHomeAnnouncementModal);
  el.homeAnnModal.addEventListener("click", (e) => {
    if (e.target === el.homeAnnModal) closeHomeAnnouncementModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !el.homeAnnModal.classList.contains("hidden")) {
      closeHomeAnnouncementModal();
    }
  });

  window.addEventListener(
    "scroll",
    () => {
      el.backToTop.classList.toggle("hidden", window.scrollY < 420);
    },
    { passive: true }
  );
  el.backToTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

async function init() {
  applyTheme(localStorage.getItem(STORAGE_THEME_KEY) || "light");
  setupEvents();

  try {
    const [commRes, coursesRes, staticAnns] = await Promise.all([
      fetch("./data/community.json"),
      fetch("./data/courses.json"),
      loadStaticAnnouncements(),
    ]);
    if (!commRes.ok) throw new Error(`community.json HTTP ${commRes.status}`);
    if (!coursesRes.ok) throw new Error(`courses.json HTTP ${coursesRes.status}`);

    communityData = await commRes.json();
    coursesData = await coursesRes.json();
    staticAnnouncements = staticAnns;

    renderSiteMeta();
    renderHeroSlide(0);
    startSlideAutoPlay();
    renderNextExamCard();
    renderQuickStrip();
    renderPortalGrid();
    renderQuickRail();
    renderTriBand();
    renderStatsAndAbout();
    renderAnnouncements();

    githubAnnouncements = await loadGitHubAnnouncements(false);
    renderAnnouncements();
  } catch (err) {
    el.heroSlideSlot.innerHTML = "";
    el.heroSlideSlot.appendChild(
      createEl(
        "p",
        "hero-slide-sub",
        "Gagal memuat data portal. Jika membuka lewat file://, jalankan server lokal (python -m http.server) atau buka lewat GitHub Pages."
      )
    );
    console.error(err);
  }
}

init();
