const STORAGE_THEME_KEY = "portal-uas-theme";
const STORAGE_PROGRESS_KEY = "portal-uas-progress-v1";
const STORAGE_CLASS_KEY = "portal-uas-my-class";
const TODAY_ISO = "2026-12-05";

let appData = null;
let progressState = loadProgress();
let selectedClass = localStorage.getItem(STORAGE_CLASS_KEY) || "";
let activeFilter = "all";
let searchQuery = "";
let sortBy = "date";
let viewMode = "card";
let calYear = 2026;
let calMonth = 11; // 0-indexed: 11 = December
let selectedCalDate = "2026-12-06"; // Highlight upcoming UAP by default
let currentModalCourse = null;
let modalDriveMode = "list";
let modalFileTag = "ALL";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const el = {
  brandTitle: document.getElementById("brand-title"),
  brandBadge: document.getElementById("brand-badge"),
  heroSubtitle: document.getElementById("hero-subtitle"),
  heroAnnouncement: document.getElementById("hero-announcement"),
  topAlertBar: document.getElementById("top-alert-bar"),
  closeAlertBtn: document.getElementById("close-alert-btn"),
  navDriveGrid: document.getElementById("nav-drive-grid"),
  navPosko: document.getElementById("nav-posko"),
  navDrive: document.getElementById("nav-drive"),
  treeDriveHome: document.getElementById("tree-drive-home"),
  btnDropbox: document.getElementById("btn-dropbox"),
  calPoskoLink: document.getElementById("cal-posko-link"),
  uapDriveBtn: document.getElementById("uap-drive-btn"),
  poskoFooterLink: document.getElementById("posko-footer-link"),
  tataTertibLoc: document.getElementById("tata-tertib-loc"),
  fridayNote: document.getElementById("friday-note"),
  lastUpdatedChip: document.getElementById("last-updated-chip"),
  footerDriveLink: document.getElementById("footer-drive-link"),
  themeToggle: document.getElementById("theme-toggle"),
  themeIcon: document.getElementById("theme-icon"),
  myClassSelect: document.getElementById("my-class-select"),
  toggleCoursesTree: document.getElementById("toggle-courses-tree"),
  navCourseList: document.getElementById("nav-course-list"),
  overallProgressText: document.getElementById("overall-progress-text"),
  overallProgressFill: document.getElementById("overall-progress-fill"),
  overallProgressWrap: document.getElementById("overall-progress-wrap"),
  resetProgressBtn: document.getElementById("reset-progress-btn"),
  calPrevBtn: document.getElementById("cal-prev-btn"),
  calNextBtn: document.getElementById("cal-next-btn"),
  calMonthTitle: document.getElementById("cal-month-title"),
  calGrid: document.getElementById("cal-grid"),
  calDayDetail: document.getElementById("cal-day-detail"),
  filterSelect: document.getElementById("filter-select"),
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

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(STORAGE_THEME_KEY, theme);
  el.themeIcon.textContent = theme === "dark" ? "☀️" : "🌙";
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
  el.overallProgressText.textContent = `${done} / ${total} topik (${pct}%)`;
  el.overallProgressFill.style.width = `${pct}%`;
  el.overallProgressWrap.setAttribute("aria-valuenow", String(pct));
}

function getScheduleForCourseAndClass(courseId, cls) {
  if (!appData || !cls) return null;
  return appData.schedules.find((s) => s.courseId === courseId && s.kelas === cls) || null;
}

function buildPatternSvg(pattern, color, lightColor) {
  const bg = color;
  const fg = lightColor || "#ffffff";
  if (pattern === "grid") {
    return `<svg viewBox="0 0 400 130" preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="130" fill="${bg}"/>
      <g fill="${fg}" opacity="0.28">
        <rect x="0" y="0" width="90" height="60"/><rect x="180" y="0" width="90" height="60"/>
        <rect x="90" y="60" width="90" height="70"/><rect x="270" y="60" width="130" height="70"/>
      </g>
      <g stroke="#ffffff" stroke-opacity="0.22" stroke-width="2">
        <line x1="90" y1="0" x2="90" y2="130"/><line x1="180" y1="0" x2="180" y2="130"/>
        <line x1="270" y1="0" x2="270" y2="130"/><line x1="0" y1="60" x2="400" y2="60"/>
      </g>
    </svg>`;
  }
  if (pattern === "circles") {
    return `<svg viewBox="0 0 400 130" preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="130" fill="${bg}"/>
      <circle cx="70" cy="35" r="52" fill="${fg}" opacity="0.35"/>
      <circle cx="170" cy="95" r="58" fill="${fg}" opacity="0.28"/>
      <circle cx="290" cy="30" r="48" fill="${fg}" opacity="0.32"/>
      <circle cx="365" cy="100" r="45" fill="#ffffff" opacity="0.18"/>
    </svg>`;
  }
  if (pattern === "triangles") {
    return `<svg viewBox="0 0 400 130" preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="130" fill="${bg}"/>
      <polygon points="0,130 110,10 210,130" fill="${fg}" opacity="0.3"/>
      <polygon points="150,130 265,0 380,130" fill="#ffffff" opacity="0.2"/>
      <polygon points="290,130 400,25 400,130" fill="${fg}" opacity="0.35"/>
    </svg>`;
  }
  if (pattern === "rings") {
    return `<svg viewBox="0 0 400 130" preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="130" fill="${bg}"/>
      <circle cx="95" cy="70" r="46" fill="none" stroke="${fg}" stroke-width="18" opacity="0.38"/>
      <circle cx="220" cy="40" r="38" fill="none" stroke="#ffffff" stroke-width="14" opacity="0.25"/>
      <circle cx="330" cy="85" r="48" fill="none" stroke="${fg}" stroke-width="16" opacity="0.34"/>
    </svg>`;
  }
  if (pattern === "plaid") {
    return `<svg viewBox="0 0 400 130" preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="130" fill="${bg}"/>
      <g fill="${fg}" opacity="0.28">
        <rect x="40" y="0" width="44" height="130"/><rect x="170" y="0" width="52" height="130"/>
        <rect x="305" y="0" width="40" height="130"/>
        <rect x="0" y="25" width="400" height="28"/><rect x="0" y="85" width="400" height="24"/>
      </g>
    </svg>`;
  }
  return `<svg viewBox="0 0 400 130" preserveAspectRatio="xMidYMid slice">
    <rect width="400" height="130" fill="${bg}"/>
    <polygon points="0,0 140,0 70,70" fill="${fg}" opacity="0.3"/>
    <polygon points="140,0 280,0 210,75" fill="#ffffff" opacity="0.18"/>
    <polygon points="70,70 210,75 130,130" fill="${fg}" opacity="0.26"/>
    <polygon points="280,0 400,0 400,95 250,115" fill="${fg}" opacity="0.34"/>
  </svg>`;
}

function renderSiteMeta() {
  const { site } = appData;
  document.title = `Dashboard — ${site.title}`;
  el.brandTitle.textContent = site.title;
  el.brandBadge.textContent = site.brandBadge;
  el.heroSubtitle.textContent = site.subtitle;
  el.heroAnnouncement.textContent = site.announcement;
  el.navDriveGrid.href = site.rootDriveUrl;
  el.navDrive.href = site.rootDriveUrl;
  el.treeDriveHome.href = site.rootDriveUrl;
  el.footerDriveLink.href = site.rootDriveUrl;
  el.btnDropbox.href = site.dropboxUrl;
  el.navPosko.href = site.poskoUjianUrl;
  el.calPoskoLink.href = site.poskoUjianUrl;
  el.poskoFooterLink.href = site.poskoUjianUrl;
  el.tataTertibLoc.textContent = site.tataTertibLocation;
  el.fridayNote.textContent = site.fridayNote;
  el.lastUpdatedChip.textContent = `Last Updated: ${site.lastUpdated}`;

  const uapCourse = appData.courses.find((c) => c.id === "uap");
  if (uapCourse) {
    el.uapDriveBtn.href = uapCourse.driveUrl;
  }
}

function renderNavCourseTree() {
  el.navCourseList.innerHTML = "";
  for (const c of appData.courses) {
    const li = document.createElement("li");
    const btn = createEl("button", "tree-course-btn");
    btn.type = "button";
    btn.innerHTML = `<span>🎓</span><span>${c.name}</span>`;
    btn.addEventListener("click", () => openCourseModal(c));
    li.appendChild(btn);
    el.navCourseList.appendChild(li);
  }
}

function renderCalendar() {
  el.calMonthTitle.textContent = `${MONTH_NAMES[calMonth]} ${calYear}`;
  const prevIdx = (calMonth + 11) % 12;
  const nextIdx = (calMonth + 1) % 12;
  el.calPrevBtn.textContent = `◂ ${MONTH_NAMES[prevIdx].slice(0, 3)}`;
  el.calNextBtn.textContent = `${MONTH_NAMES[nextIdx].slice(0, 3)} ▸`;

  el.calGrid.innerHTML = "";
  const firstDay = new Date(calYear, calMonth, 1).getDay(); // 0=Sun..6=Sat
  const offset = (firstDay + 6) % 7; // Convert to Mon=0..Sun=6
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  for (let i = 0; i < offset; i += 1) {
    el.calGrid.appendChild(createEl("div", "cal-cell cal-empty"));
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const iso = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const coursesOnDay = appData.courses.filter((c) => c.examDate === iso);
    const cell = createEl("button", "cal-cell");
    cell.type = "button";
    if (iso === TODAY_ISO) cell.classList.add("cal-today");
    if (iso === selectedCalDate) cell.classList.add("cal-selected");

    const numSpan = createEl("span", "cal-num", String(day));
    cell.appendChild(numSpan);

    if (coursesOnDay.length > 0) {
      const dotRow = createEl("div", "cal-dot-row");
      for (const c of coursesOnDay) {
        const dot = createEl("span", `dot ${c.id === "uap" ? "dot-uap" : "dot-uas"}`);
        dotRow.appendChild(dot);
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
    el.calDayDetail.innerHTML = `<h4>${selectedCalDate}</h4><span class="muted">Tidak ada jadwal UAS/UAP pada tanggal ini.</span>`;
    return;
  }

  for (const c of courses) {
    const head = createEl("h4", "", `${c.name}`);
    const schedLine = createEl("div", "", `⏰ ${c.schedule}`);
    el.calDayDetail.append(head, schedLine);
    if (selectedClass) {
      const slot = getScheduleForCourseAndClass(c.id, selectedClass);
      const roomLine = createEl(
        "div",
        "",
        slot
          ? `📍 Kelas ${selectedClass}: Ruang ${slot.ruang}`
          : `📍 Kelas ${selectedClass}: cek posko/daftar kelas`
      );
      roomLine.style.marginTop = "4px";
      roomLine.style.fontWeight = "600";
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

    const cover = createEl("div", "course-cover");
    cover.innerHTML = buildPatternSvg(course.pattern, course.color, course.colorLight);
    cover.appendChild(createEl("span", "cover-pill", `${course.number}. ${course.code}`));
    cover.appendChild(createEl("span", "cover-status", course.statusLabel));
    cover.addEventListener("click", () => openCourseModal(course));
    card.appendChild(cover);

    const body = createEl("div", "course-body");
    const topPart = createEl("div");

    const titleBtn = createEl("button", "course-title-btn", course.name);
    titleBtn.type = "button";
    titleBtn.addEventListener("click", () => openCourseModal(course));
    topPart.appendChild(titleBtn);

    topPart.appendChild(createEl("div", "course-sub", `${course.term} • ${course.schedule}`));
    topPart.appendChild(createEl("div", "course-sub", `📝 ${course.examType}`));

    if (selectedClass) {
      const slot = getScheduleForCourseAndClass(course.id, selectedClass);
      const chipText = slot
        ? `📍 Kelas ${selectedClass}: Ruang ${slot.ruang}`
        : `📍 Kelas ${selectedClass}: belum ada di daftar`;
      const chip = createEl("div", "room-chip", chipText);
      chip.style.marginTop = "6px";
      topPart.appendChild(chip);
    }

    body.appendChild(topPart);

    const prog = getCourseTopicProgress(course);
    const footer = createEl("div", "course-footer");
    footer.appendChild(
      createEl(
        "span",
        "muted",
        prog.total > 0 ? `${prog.pct}% complete (${prog.done}/${prog.total})` : "Belum ada kisi-kisi"
      )
    );

    const links = createEl("div", "course-mini-links");
    const driveA = createEl("a", "mini-link", "Drive ↗");
    driveA.href = course.driveUrl;
    driveA.target = "_blank";
    driveA.rel = "noopener noreferrer";
    links.appendChild(driveA);

    if (course.practiceLinks.length > 0) {
      const formA = createEl("a", "mini-link", "GForm ↗");
      formA.href = course.practiceLinks[0].url;
      formA.target = "_blank";
      formA.rel = "noopener noreferrer";
      links.appendChild(formA);
    }
    footer.appendChild(links);

    body.appendChild(footer);
    card.appendChild(body);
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
      tr.innerHTML = `
        <td>${r.no}</td>
        <td>${r.dateLabel}</td>
        <td>${r.time}</td>
        <td><strong>${r.courseName}</strong><div class="muted">${r.prodi}</div></td>
        <td><strong>${r.kelas}</strong></td>
        <td>${r.jmlMhs !== null ? r.jmlMhs : "-"}</td>
        <td><span class="room-badge">${r.ruang}</span></td>
      `;
      el.scheduleTbody.appendChild(tr);
    }
  }

  el.scheduleCountNote.textContent = `Menampilkan ${rows.length} dari ${appData.schedules.length} entri jadwal (catatan: baris 19–20 & 39–40 tidak tercantum di data sumber yang disalin).`;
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

  el.modalCode.textContent = `${course.number}. ${course.code}`;
  el.modalTitle.textContent = course.name;
  el.modalSchedule.textContent = course.schedule;
  el.modalExamType.textContent = course.examType;
  el.modalNotes.textContent = course.notes || "";

  if (selectedClass) {
    const slot = getScheduleForCourseAndClass(course.id, selectedClass);
    if (slot) {
      el.modalClassRoomBox.textContent = `📍 Ruang Kelas ${selectedClass}: ${slot.ruang} (${slot.dateLabel}, ${slot.time})`;
      el.modalClassRoomBox.classList.remove("hidden");
    } else {
      el.modalClassRoomBox.classList.add("hidden");
    }
  } else {
    el.modalClassRoomBox.classList.add("hidden");
  }

  el.modalActions.innerHTML = "";
  const driveBtn = createEl("a", "btn-moodle-blue", "Buka Folder Drive ↗");
  driveBtn.href = course.driveUrl;
  driveBtn.target = "_blank";
  driveBtn.rel = "noopener noreferrer";
  el.modalActions.appendChild(driveBtn);

  for (const link of course.practiceLinks) {
    const formBtn = createEl("a", "btn-moodle-outline", `${link.label} ↗`);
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

  el.closeAlertBtn.addEventListener("click", () => {
    el.topAlertBar.classList.add("hidden");
  });

  el.toggleCoursesTree.addEventListener("click", () => {
    const expanded = el.toggleCoursesTree.getAttribute("aria-expanded") === "true";
    el.toggleCoursesTree.setAttribute("aria-expanded", String(!expanded));
    el.navCourseList.classList.toggle("hidden", expanded);
    el.toggleCoursesTree.querySelector(".caret").textContent = expanded ? "▸" : "▾";
  });

  el.myClassSelect.addEventListener("change", (e) => {
    syncClassSelection(e.target.value);
  });

  el.schedClassFilter.addEventListener("change", () => {
    renderScheduleTable();
  });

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

  el.filterSelect.addEventListener("change", (e) => {
    activeFilter = e.target.value;
    renderCourses();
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
    el.filterSelect.value = "all";
    el.searchInput.value = "";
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
    if (e.key === "Escape" && !el.courseModal.classList.contains("hidden")) {
      closeCourseModal();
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
    const res = await fetch("./data/courses.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    appData = await res.json();

    renderSiteMeta();
    renderNavCourseTree();
    populateScheduleDropdowns();

    if (selectedClass) {
      el.myClassSelect.value = selectedClass;
      el.schedClassFilter.value = selectedClass;
    }

    renderCalendar();
    renderCourses();
    renderUapRoomsStrip();
    renderScheduleTable();
    updateOverallProgress();
  } catch (err) {
    el.courseGrid.innerHTML = "";
    const msg = createEl("div", "empty-box");
    msg.innerHTML =
      "<p><strong>Gagal memuat <code>data/courses.json</code>.</strong><br/>Jika membuka langsung lewat <code>file://</code>, jalankan server lokal (<code>python -m http.server</code>) atau buka lewat GitHub Pages.</p>";
    el.courseGrid.appendChild(msg);
    console.error(err);
  }
}

init();
