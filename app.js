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
let selectedCalDate = "2026-12-06";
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
  heroTitle: document.getElementById("hero-title"),
  heroSubtitle: document.getElementById("hero-subtitle"),
  heroAnnouncement: document.getElementById("hero-announcement"),
  topAlertBar: document.getElementById("top-alert-bar"),
  closeAlertBtn: document.getElementById("close-alert-btn"),
  navPosko: document.getElementById("nav-posko"),
  navDrive: document.getElementById("nav-drive"),
  btnDropbox: document.getElementById("btn-dropbox"),
  btnRootDrive: document.getElementById("btn-root-drive"),
  uapDriveBtn: document.getElementById("uap-drive-btn"),
  poskoFooterLink: document.getElementById("posko-footer-link"),
  tataTertibLoc: document.getElementById("tata-tertib-loc"),
  fridayNote: document.getElementById("friday-note"),
  lastUpdatedChip: document.getElementById("last-updated-chip"),
  footerDriveLink: document.getElementById("footer-drive-link"),
  themeToggle: document.getElementById("theme-toggle"),
  themeIcon: document.getElementById("theme-icon"),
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
  el.overallProgressText.textContent = `${done} / ${total} topik selesai (${pct}%)`;
  el.overallProgressFill.style.width = `${pct}%`;
  el.overallProgressWrap.setAttribute("aria-valuenow", String(pct));
}

function getScheduleForCourseAndClass(courseId, cls) {
  if (!appData || !cls) return null;
  return appData.schedules.find((s) => s.courseId === courseId && s.kelas === cls) || null;
}

function renderSiteMeta() {
  const { site } = appData;
  document.title = `${site.title} — ${site.subtitle}`;
  el.brandTitle.textContent = site.title;
  el.brandBadge.textContent = site.brandBadge;
  el.heroTitle.textContent = site.title;
  el.heroSubtitle.textContent = site.subtitle;
  el.heroAnnouncement.textContent = site.announcement;
  el.navDrive.href = site.rootDriveUrl;
  el.btnRootDrive.href = site.rootDriveUrl;
  el.footerDriveLink.href = site.rootDriveUrl;
  el.btnDropbox.href = site.dropboxUrl;
  el.navPosko.href = site.poskoUjianUrl;
  el.poskoFooterLink.href = site.poskoUjianUrl;
  el.tataTertibLoc.textContent = site.tataTertibLocation;
  el.fridayNote.textContent = site.fridayNote;
  el.lastUpdatedChip.textContent = `Update: ${site.lastUpdated}`;

  const uapCourse = appData.courses.find((c) => c.id === "uap");
  if (uapCourse) {
    el.uapDriveBtn.href = uapCourse.driveUrl;
  }
}

function renderQuickJumpList() {
  el.quickJumpList.innerHTML = "";
  for (const c of appData.courses) {
    const btn = createEl("button", "jump-btn");
    btn.type = "button";
    btn.appendChild(createEl("span", "", `${c.number}. ${c.code}`));
    btn.appendChild(createEl("span", "muted", c.examDate.slice(5)));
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
    if (iso === TODAY_ISO) cell.classList.add("cal-today");
    if (iso === selectedCalDate) cell.classList.add("cal-selected");

    cell.appendChild(createEl("span", "cal-num", String(day)));

    if (coursesOnDay.length > 0) {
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
    el.calDayDetail.innerHTML = `<h4>${selectedCalDate}</h4><span class="muted">Tidak ada jadwal UAS/UAP pada tanggal ini.</span>`;
    return;
  }

  for (const c of courses) {
    el.calDayDetail.appendChild(createEl("h4", "", c.name));
    el.calDayDetail.appendChild(createEl("div", "", `⏰ ${c.schedule}`));
    if (selectedClass) {
      const slot = getScheduleForCourseAndClass(c.id, selectedClass);
      const roomLine = createEl(
        "div",
        "",
        slot
          ? `📍 Kelas ${selectedClass}: Ruang ${slot.ruang}`
          : `📍 Kelas ${selectedClass}: cek posko / daftar kelas`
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
    headRow.appendChild(createEl("span", "course-code-pill", `${course.number} • ${course.code}`));
    const statusCls =
      course.status === "ready"
        ? "status-ready"
        : course.status === "partial"
          ? "status-partial"
          : "status-pending";
    headRow.appendChild(createEl("span", `status-badge ${statusCls}`, course.statusLabel));
    topPart.appendChild(headRow);

    const titleBtn = createEl("button", "course-title-btn", course.name);
    titleBtn.type = "button";
    titleBtn.addEventListener("click", () => openCourseModal(course));
    topPart.appendChild(titleBtn);

    const meta = createEl("div", "course-meta");
    meta.appendChild(createEl("span", "", `📅 ${course.schedule}`));
    meta.appendChild(createEl("span", "", `📝 ${course.examType}`));
    topPart.appendChild(meta);

    if (selectedClass) {
      const slot = getScheduleForCourseAndClass(course.id, selectedClass);
      const chipText = slot
        ? `📍 Kelas ${selectedClass}: Ruang ${slot.ruang}`
        : `📍 Kelas ${selectedClass}: cek daftar kelas`;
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
    const detailBtn = createEl("button", "btn btn-accent btn-sm", "Kisi-Kisi & File");
    detailBtn.type = "button";
    detailBtn.addEventListener("click", () => openCourseModal(course));
    actions.appendChild(detailBtn);

    const driveA = createEl("a", "btn btn-outline btn-sm", "Folder Drive ↗");
    driveA.href = course.driveUrl;
    driveA.target = "_blank";
    driveA.rel = "noopener noreferrer";
    actions.appendChild(driveA);

    if (course.practiceLinks.length > 0) {
      const formA = createEl("a", "btn btn-outline btn-sm", "Latihan GForm ↗");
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

  el.scheduleCountNote.textContent = `Menampilkan ${rows.length} dari ${appData.schedules.length} entri jadwal (baris 19–20 & 39–40 belum ada di data yang disalin).`;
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
  const driveBtn = createEl("a", "btn btn-accent btn-sm", "Buka Folder Drive ↗");
  driveBtn.href = course.driveUrl;
  driveBtn.target = "_blank";
  driveBtn.rel = "noopener noreferrer";
  el.modalActions.appendChild(driveBtn);

  for (const link of course.practiceLinks) {
    const formBtn = createEl("a", "btn btn-outline btn-sm", `${link.label} ↗`);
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
    renderQuickJumpList();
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
