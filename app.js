"use strict";

const STORAGE_KEY = "habit-tracker:v1";
const UNREADABLE_KEY = STORAGE_KEY + ":unreadable";
const VERSION = 1;
const DAY = 86_400_000;
const THEMES = ["light", "dark", "system"];
const COLORS = ["violet", "blue", "green", "amber", "rose", "teal"];
const SUGGESTIONS = [
  { name: "Drink water", emoji: "💧", color: "blue" },
  { name: "Take a walk", emoji: "👟", color: "green" },
  { name: "Read 10 pages", emoji: "📚", color: "amber" },
];
const EMOJI_OPTIONS = [
  ["✨", "Sparkles"], ["💧", "Water"], ["👟", "Sneaker"],
  ["📚", "Books"], ["🌱", "Seedling"], ["🎯", "Target"],
];
const EMOJI_PATTERN = /^(?:\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3|(?:\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?(?:[\u{E0020}-\u{E007E}]+\u{E007F})?)(?:\u200D\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?)*)$/u;
const MILESTONES = [7, 30, 100];
const DATE_FORMAT = new Intl.DateTimeFormat(undefined, { dateStyle: "full", timeZone: "UTC" });
const WEEKDAY_FORMAT = new Intl.DateTimeFormat(undefined, { weekday: "short", timeZone: "UTC" });
const MONTH_FORMAT = new Intl.DateTimeFormat(undefined, { month: "short", timeZone: "UTC" });

function localDay(now = new Date()) {
  const year = String(now.getFullYear()).padStart(4, "0");
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

// UTC is only used to do arithmetic on calendar labels, never to choose today.
function dayNumber(key) {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getTime() / DAY;
}

function dayKey(number) {
  return new Date(number * DAY).toISOString().slice(0, 10);
}

function formatDay(number, format = DATE_FORMAT) {
  return format.format(number * DAY);
}

function validDay(key) {
  return typeof key === "string" && /^\d{4}-\d{2}-\d{2}$/.test(key) && dayKey(dayNumber(key)) === key;
}

function streakStats(days, today) {
  const marks = new Set(days);
  let end = marks.has(dayKey(today)) ? today : today - 1;
  let current = 0;
  while (marks.has(dayKey(end))) {
    current++;
    end--;
  }

  let best = 0;
  let run = 0;
  let previous = -Infinity;
  for (const key of [...marks].sort()) {
    const number = dayNumber(key);
    if (number > today) break;
    run = number === previous + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = number;
  }

  let recent = 0;
  for (let offset = 0; offset < 30; offset++) {
    if (marks.has(dayKey(today - offset))) recent++;
  }
  return { current, best, recent };
}

function emptyState() {
  return { version: VERSION, theme: "system", welcome: { dismissed: false, added: [] }, habits: [] };
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validName(name) {
  return typeof name === "string" && name.trim().length > 0 && name.length <= 60 && !/[\u0000-\u001f\u007f]/.test(name);
}

function validEmoji(emoji) {
  return typeof emoji === "string" && emoji.length <= 48 && EMOJI_PATTERN.test(emoji);
}

function validateBackup(value) {
  if (!isObject(value) || value.version !== VERSION) throw new Error("This backup has an unsupported format or version.");
  if (!THEMES.includes(value.theme) || !isObject(value.welcome) ||
      typeof value.welcome.dismissed !== "boolean" || !Array.isArray(value.welcome.added) ||
      !Array.isArray(value.habits)) {
    throw new Error("The backup is missing valid settings or habits.");
  }

  const added = value.welcome.added;
  if (added.some((index) => !Number.isInteger(index) || index < 0 || index >= SUGGESTIONS.length) ||
      new Set(added).size !== added.length) {
    throw new Error("The backup contains invalid welcome settings.");
  }

  const ids = new Set();
  const habits = value.habits.map((habit, index) => {
    if (!isObject(habit) || typeof habit.id !== "string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(habit.id) ||
        ids.has(habit.id) || !validName(habit.name) || !validEmoji(habit.emoji) || !COLORS.includes(habit.color) ||
        !Array.isArray(habit.days) || !habit.days.every(validDay) ||
        new Set(habit.days).size !== habit.days.length) {
      throw new Error("Habit " + (index + 1) + " contains invalid details or dates.");
    }
    ids.add(habit.id);
    return { id: habit.id, name: habit.name.trim(), emoji: habit.emoji, color: habit.color, days: [...habit.days].sort() };
  });

  return { version: VERSION, theme: value.theme, welcome: { dismissed: value.welcome.dismissed, added: [...added] }, habits };
}

const main = document.querySelector("#main");
const dialog = document.querySelector("#dialog");
const notice = document.querySelector("#notice");
const celebration = document.querySelector("#celebration");
const scheme = matchMedia("(prefers-color-scheme: dark)");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const celebrated = new Set();
let storageProblem = "";
let unreadableData = null;
let storageWarningDismissed = false;
let state = readState();
let renderedDay = "";
let lastRoute = "";
let noticeTimer;
let celebrationTimer;

const ICONS = {
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  flame: '<path d="M12 22a6 6 0 0 0 6-6c0-3-2-5-3.5-6.5.2 2-1.2 2.5-1.2 2.5C13.4 7.5 10 5 10 2c-2 2.5-3 5.5-2 8-1 .9-2 2.5-2 5a6.5 6.5 0 0 0 6 7Z"/>',
  edit: '<path d="m4 20 4.5-1L20 7.5 16.5 4 5 15.5 4 20Zm10.5-14 3.5 3.5"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/>',
  upload: '<path d="M12 16V4m-4 4 4-4 4 4M5 16v4h14v-4"/>',
};

function icon(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24">' + ICONS[name] + '</svg>';
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}

function readState() {
  storageProblem = "";
  unreadableData = null;
  let saved = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
    return saved === null ? emptyState() : validateBackup(JSON.parse(saved));
  } catch {
    unreadableData = saved;
    storageProblem = "Saved data couldn’t be loaded. You can import a backup in Settings.";
    return emptyState();
  }
}

function* unreadableCopies() {
  for (let index = 1; ; index++) {
    const key = index === 1 ? UNREADABLE_KEY : UNREADABLE_KEY + ":" + index;
    const raw = localStorage.getItem(key);
    yield { key, raw };
    if (raw === null) return;
  }
}

function preserveUnreadableData() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === null) return;
  try {
    validateBackup(JSON.parse(saved));
    return;
  } catch {
    for (const { key, raw } of unreadableCopies()) {
      if (raw === saved) return;
      if (raw === null) {
        localStorage.setItem(key, saved);
        return;
      }
    }
  }
}

function persist(next) {
  try {
    preserveUnreadableData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    const error = dialog.open && dialog.querySelector("#dialog-error");
    const message = "Couldn’t save your changes. Check that browser storage is available and has space.";
    if (error) {
      error.textContent = message;
      error.hidden = false;
    } else {
      showNotice(message);
      render();
    }
    return false;
  }
  state = next;
  storageProblem = "";
  unreadableData = null;
  storageWarningDismissed = false;
  applyTheme();
  return true;
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  const dark = state.theme === "dark" || (state.theme === "system" && scheme.matches);
  document.querySelector('meta[name="theme-color"]').content = dark ? "#171321" : "#f8f7fb";
}

function showNotice(message) {
  clearTimeout(noticeTimer);
  notice.textContent = message;
  noticeTimer = setTimeout(() => { notice.textContent = ""; }, 4200);
}

function newHabit(details) {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const id = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return { ...details, id, days: [] };
}

function replaceHabit(updated) {
  return persist({ ...state, habits: state.habits.map((habit) => habit.id === updated.id ? updated : habit) });
}

function dayToggle(habit, key) {
  const today = dayNumber(localDay());
  if (dayNumber(key) > today) {
    render();
    return;
  }
  const adding = !habit.days.includes(key);
  const days = adding ? [...habit.days, key].sort() : habit.days.filter((day) => day !== key);
  if (!replaceHabit({ ...habit, days })) return;
  render();
  const { current } = streakStats(days, today);
  const previous = streakStats(habit.days, today).current;
  if (adding && current > previous && MILESTONES.includes(current)) {
    const end = days.includes(dayKey(today)) ? today : today - 1;
    const milestone = habit.id + "/" + dayKey(end) + "/" + current;
    if (!celebrated.has(milestone)) {
      celebrated.add(milestone);
      celebrate(habit, current);
      return;
    }
  }
  showNotice(habit.name + (adding ? " marked done." : " marked not done."));
}

function celebrate(habit, days) {
  showNotice(habit.emoji + " " + days + "-day streak for " + habit.name + "!");
  if (reducedMotion.matches) return;
  clearTimeout(celebrationTimer);
  const colors = ["#7955dc", "#e7a22e", "#db647d", "#36a486"];
  const pieces = Array.from({ length: 24 }, (_, index) => {
    const piece = document.createElement("i");
    const angle = index * 2 * Math.PI / 24;
    const distance = 55 + Math.random() * 108;
    piece.style.setProperty("--x", Math.cos(angle) * distance + "px");
    piece.style.setProperty("--y", Math.sin(angle) * distance + "px");
    piece.style.setProperty("--piece", colors[index % colors.length]);
    return piece;
  });
  celebration.replaceChildren(...pieces);
  celebrationTimer = setTimeout(() => celebration.replaceChildren(), 950);
}

function habitCard(habit, today) {
  const name = escapeHTML(habit.name);
  const { current } = streakStats(habit.days, today);
  const done = habit.days.includes(dayKey(today));
  const days = Array.from({ length: 7 }, (_, index) => {
    const number = today - 6 + index;
    const key = dayKey(number);
    const checked = habit.days.includes(key);
    return `<button type="button" class="day" data-action="toggle" data-id="${habit.id}" data-day="${key}"
      data-focus="day-${habit.id}-${key}" aria-label="${name}, ${formatDay(number)}"
      aria-pressed="${checked}" ${number === today ? 'aria-current="date"' : ""}>
      <span aria-hidden="true">${formatDay(number, WEEKDAY_FORMAT)}</span>
      <span class="day-box" aria-hidden="true">${checked ? icon("check") : ""}</span>
    </button>`;
  }).join("");

  return `<article class="habit-card" data-color="${habit.color}">
    <div class="habit-top">
      <a class="habit-link" href="#habit/${habit.id}" data-focus="habit-${habit.id}">
        <span class="emoji" aria-hidden="true">${habit.emoji}</span>
        <span><strong class="habit-name">${name}</strong>
          <span class="streak">${icon("flame")} ${current} ${current === 1 ? "day" : "days"}</span></span>
      </a>
      <button type="button" class="today-toggle" data-action="toggle" data-id="${habit.id}"
        data-focus="toggle-${habit.id}" aria-label="${name}, today" aria-pressed="${done}" title="Toggle today">
        ${icon("check")}
      </button>
    </div>
    <div class="week" role="group" aria-label="Last 7 days for ${name}">${days}</div>
  </article>`;
}

function welcomePanel() {
  if (state.habits.length || state.welcome.dismissed) return "";
  const suggestions = SUGGESTIONS.map((item, index) => {
    const added = state.welcome.added.includes(index);
    return `<button type="button" class="suggestion" data-color="${item.color}" data-action="suggestion"
      data-index="${index}" data-focus="suggestion-${index}" aria-label="${added ? "Added" : "Add"} ${item.name}"
      ${added ? "disabled" : ""}>
      <span class="emoji" aria-hidden="true">${item.emoji}</span>
      <span>${item.name}</span>
      <span class="suggestion-action">${icon(added ? "check" : "plus")}</span>
    </button>`;
  }).join("");
  return `<section class="panel welcome" aria-labelledby="welcome-title">
    <div class="welcome-head">
      <div><h2 id="welcome-title">Welcome to Habit Tracker</h2>
        <p>Pick a habit to start, or add one of your own.</p></div>
      <button class="button subtle" type="button" data-action="skip" data-focus="skip">Skip</button>
    </div>
    <div class="suggestions">${suggestions}</div>
  </section>`;
}

function todayView(today) {
  const count = state.habits.length;
  const done = state.habits.filter((habit) => habit.days.includes(dayKey(today))).length;
  const percent = count ? Math.round(done / count * 100) : 0;
  return `<header class="page-heading">
    <div><p class="eyebrow"><time datetime="${dayKey(today)}">${formatDay(today)}</time></p>
      <h1 tabindex="-1">Today</h1></div>
    <button type="button" class="button primary" data-action="add" data-focus="add">${icon("plus")} Add habit</button>
  </header>
  <section class="progress" aria-labelledby="progress-title">
    <div><p class="progress-label" id="progress-title">Daily progress</p>
      <h2>${done} of ${count} completed</h2>
      <p>${count ? (done === count ? "You finished every habit for today." : "Tap a checkmark to log a habit.") : "Add a habit to start tracking your day."}</p></div>
    <div class="progress-ring" style="--progress: ${percent}%" aria-hidden="true"><span>${percent}%</span></div>
  </section>
  ${welcomePanel()}
  <section aria-labelledby="habits-title">
    <div class="section-title"><h2 id="habits-title">Your habits</h2>${count ? "<p>Last 7 days</p>" : ""}</div>
    ${count ? `<div class="habits">${state.habits.map((habit) => habitCard(habit, today)).join("")}</div>`
      : '<div class="panel empty"><strong>No habits yet</strong>Habits you add will show up here.</div>'}
  </section>`;
}

function historyGrid(habit, today) {
  const first = today - 83;
  const marked = new Set(habit.days);
  const headings = Array.from({ length: 12 }, (_, index) => {
    const start = first + index * 7;
    const label = index === 0 || dayKey(start).slice(0, 7) !== dayKey(start - 7).slice(0, 7);
    return "<span>" + (label ? formatDay(start, MONTH_FORMAT) : "") + "</span>";
  }).join("");
  const weekdays = Array.from({ length: 7 }, (_, index) => "<span>" +
    (index % 2 === 0 ? formatDay(first + index, WEEKDAY_FORMAT) : "") + "</span>").join("");
  const cells = Array.from({ length: 84 }, (_, index) => {
    const number = first + index;
    const done = marked.has(dayKey(number));
    const label = formatDay(number) + ": " + (done ? "done" : "not done");
    return `<li class="graph-cell${done ? " done" : ""}${number === today ? " is-today" : ""}"
      title="${escapeHTML(label)}"><span class="sr-only">${escapeHTML(label)}</span>${done ? icon("check") : ""}</li>`;
  }).join("");
  return `<section class="panel history" aria-labelledby="history-title">
    <h2 id="history-title">12-week history</h2>
    <p class="history-description">${formatDay(first)} – ${formatDay(today)}</p>
    <div class="graph" data-color="${habit.color}">
      <div class="graph-dates" aria-hidden="true">${headings}</div>
      <div class="graph-labels" aria-hidden="true">${weekdays}</div>
      <ol class="graph-days" role="list" aria-label="Daily completion history">${cells}</ol>
    </div>
    <div class="legend" data-color="${habit.color}"><span><i class="legend-dot done" aria-hidden="true"></i>Done</span>
      <span><i class="legend-dot" aria-hidden="true"></i>Not done</span></div>
  </section>`;
}

function detailView(habit, today) {
  const { current, best, recent } = streakStats(habit.days, today);
  return `<a class="button subtle back-link" href="#today">Back to Today</a>
    <header class="page-heading" data-color="${habit.color}">
      <div class="detail-name"><span class="emoji" aria-hidden="true">${habit.emoji}</span>
        <h1 tabindex="-1">${escapeHTML(habit.name)}</h1></div>
      <div class="actions">
        <button type="button" class="button" data-action="edit" data-id="${habit.id}" data-focus="edit">${icon("edit")} Edit</button>
        <button type="button" class="button danger" data-action="delete" data-id="${habit.id}" data-focus="delete">${icon("trash")} Delete</button>
      </div>
    </header>
    <div class="stats">
      <div class="stat"><p>Current streak</p><strong>${current} ${current === 1 ? "day" : "days"}</strong></div>
      <div class="stat"><p>Best streak</p><strong>${best} ${best === 1 ? "day" : "days"}</strong></div>
      <div class="stat"><p>30-day completion</p><strong>${Math.round(recent / 30 * 100)}%</strong><p>${recent} of 30 days</p></div>
    </div>
    ${historyGrid(habit, today)}`;
}

function unreadableDownloadButton(key = "", label = "") {
  return `<button type="button" class="button" data-action="download-unreadable"
    data-key="${key}" data-focus="download-unreadable-${key}">${icon("download")} Download unreadable data${label}</button>`;
}

function unreadableDownloads() {
  const copies = [];
  try {
    for (const { key, raw } of unreadableCopies()) {
      if (raw !== null) copies.push({ key, raw });
    }
  } catch {
    // A loaded value is still downloadable if browser storage becomes unavailable.
  }
  if (unreadableData !== null && !copies.some(({ raw }) => raw === unreadableData)) {
    copies.push({ key: "" });
  }
  return copies.map(({ key }, index) =>
    unreadableDownloadButton(key, copies.length > 1 ? " (" + (index + 1) + ")" : "")
  ).join("");
}

function storageWarning() {
  if (!storageProblem || storageWarningDismissed) return "";
  return `<div class="storage-warning"><p role="status">${storageProblem}</p>
    <div class="actions">
      ${unreadableData === null ? "" : unreadableDownloadButton()}
      <button type="button" class="button subtle" data-action="dismiss-warning"
        data-focus="dismiss-warning">Dismiss</button>
    </div>
  </div>`;
}

function settingsView() {
  const choices = THEMES.map((theme) => `<label class="choice">
    <input type="radio" name="theme" value="${theme}" data-focus="theme-${theme}" ${state.theme === theme ? "checked" : ""}>
    <span>${theme[0].toUpperCase() + theme.slice(1)}</span></label>`).join("");
  return `<header class="page-heading"><div><h1 tabindex="-1">Settings</h1></div></header>
    <section class="panel settings-panel" aria-labelledby="appearance-title">
      <h2 id="appearance-title">Appearance</h2>
      <p>Choose a theme for this device.</p>
      <fieldset><legend>Theme</legend><div class="choices">${choices}</div></fieldset>
    </section>
    <section class="panel settings-panel" aria-labelledby="backup-title">
      <h2 id="backup-title">Backup</h2>
      <p>Save a JSON backup of your habits and settings, or restore them from a file.</p>
      <div class="actions">
        <button type="button" class="button" data-action="export" data-focus="export">${icon("download")} Export data</button>
        <button type="button" class="button" data-action="import" data-focus="import">${icon("upload")} Import data</button>
        ${unreadableDownloads()}
        <input id="backup-file" type="file" accept=".json,application/json" aria-label="Choose a JSON backup" hidden>
      </div>
      <p id="import-error" class="form-error" role="alert" hidden></p>
    </section>`;
}

function render() {
  const previousFocus = main.contains(document.activeElement) ? document.activeElement.dataset.focus : "";
  const key = localDay();
  const today = dayNumber(key);
  const hash = location.hash;
  const habit = hash.startsWith("#habit/") ? state.habits.find((item) => item.id === hash.slice(7)) : null;
  const route = hash === "#settings" ? "settings" : habit ? "habit/" + habit.id : "today";
  const changedRoute = lastRoute && lastRoute !== route;
  const markup = route === "settings" ? settingsView() : habit ? detailView(habit, today) : todayView(today);
  main.innerHTML = storageWarning() + markup;
  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === (route === "settings" ? "settings" : "today")) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  if (!dialog.open && changedRoute) {
    main.querySelector("h1").focus();
    window.scrollTo(0, 0);
  } else if (previousFocus) {
    const matching = Array.from(main.querySelectorAll("[data-focus]")).find(
      (element) => element.dataset.focus === previousFocus && !element.disabled
    );
    (matching || main.querySelector('button[data-action="suggestion"]:not(:disabled)') ||
      main.querySelector("h1")).focus({ preventScroll: true });
  }
  renderedDay = key;
  lastRoute = route;
}

function openEditor(habit) {
  const initial = habit || { name: "", emoji: "✨", color: "violet" };
  const choices = COLORS.map((color) => `<label class="choice" data-color="${color}">
    <input type="radio" name="color" value="${color}" aria-label="${color}" ${color === initial.color ? "checked" : ""}>
    <span class="swatch" title="${color}" aria-hidden="true"></span></label>`).join("");
  const emojiOptions = EMOJI_OPTIONS.map(([emoji, label]) =>
    `<button class="button emoji-option" type="button" data-emoji="${emoji}" aria-label="${label}">${emoji}</button>`
  ).join("");

  dialog.innerHTML = `<h2 id="dialog-title">${habit ? "Edit habit" : "Add a habit"}</h2>
    <form>
      <label class="field">Name<input name="name" value="${escapeHTML(initial.name)}" maxlength="60" required autofocus></label>
      <div class="field"><label for="habit-emoji">Emoji</label><div class="emoji-entry">
        <input id="habit-emoji" name="emoji" value="${escapeHTML(initial.emoji)}" maxlength="48" required>
        ${emojiOptions}</div></div>
      <fieldset><legend>Color</legend><div class="choices">${choices}</div></fieldset>
      <p id="dialog-error" class="form-error" role="alert" hidden></p>
      <div class="dialog-actions">
        <button type="button" class="button" data-close>Cancel</button>
        <button type="submit" class="button primary">${habit ? "Save changes" : "Add habit"}</button>
      </div>
    </form>`;
  const form = dialog.querySelector("form");
  const name = form.elements.namedItem("name");
  const emoji = form.elements.namedItem("emoji");
  dialog.querySelectorAll("[data-emoji]").forEach((button) => {
    button.addEventListener("click", () => {
      emoji.value = button.dataset.emoji;
      emoji.setCustomValidity("");
    });
  });
  name.addEventListener("input", () => name.setCustomValidity(""));
  emoji.addEventListener("input", () => emoji.setCustomValidity(""));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const details = { name: name.value.trim(), emoji: emoji.value.trim(), color: new FormData(form).get("color") };
    if (!validName(details.name)) {
      name.setCustomValidity("Enter a name between 1 and 60 characters.");
      name.reportValidity();
      return;
    }
    if (!validEmoji(details.emoji)) {
      emoji.setCustomValidity("Enter one emoji or choose a suggestion.");
      emoji.reportValidity();
      return;
    }

    const savedHabit = habit && state.habits.find((item) => item.id === habit.id);
    if (habit && !savedHabit) {
      dialog.close();
      showNotice("This habit is no longer available.");
      render();
      return;
    }
    const saved = savedHabit ? replaceHabit({ ...savedHabit, ...details })
      : persist({ ...state, habits: [...state.habits, newHabit(details)] });
    if (saved) {
      dialog.close();
      render();
      showNotice(details.name + (habit ? " updated." : " added."));
    }
  });
  dialog.showModal();
}

function confirmAction(title, message, label, callback, danger = false) {
  dialog.innerHTML = `<h2 id="dialog-title">${title}</h2>
    <p id="confirm-description">${escapeHTML(message)}</p>
    <p id="dialog-error" class="form-error" role="alert" hidden></p>
    <div class="dialog-actions">
      <button type="button" class="button" data-close autofocus>Cancel</button>
      <button type="button" class="button ${danger ? "danger" : "primary"}" data-confirm>${label}</button>
    </div>`;
  dialog.setAttribute("aria-describedby", "confirm-description");
  dialog.querySelector("[data-confirm]").addEventListener("click", callback);
  dialog.showModal();
}

dialog.addEventListener("click", (event) => {
  if (event.target.closest("[data-close]")) dialog.close();
});
dialog.addEventListener("close", () => dialog.removeAttribute("aria-describedby"));

function downloadData(data, filename) {
  const file = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function importBackup(input) {
  const file = input.files[0];
  input.value = "";
  const error = main.querySelector("#import-error");
  error.hidden = true;
  if (!file) return;

  let backup;
  try {
    let value;
    try {
      value = JSON.parse(await file.text());
    } catch {
      throw new Error("The file couldn’t be read as JSON.");
    }
    backup = validateBackup(value);
  } catch (problem) {
    if (error.isConnected) {
      error.hidden = false;
      error.textContent = "Invalid backup. " + problem.message;
    }
    return;
  }

  if (location.hash !== "#settings" || dialog.open) return;
  confirmAction("Restore backup?",
    "This will replace the habits and settings on this device with the contents of the backup.", "Restore", () => {
      if (!persist(backup)) return;
      dialog.close();
      render();
      showNotice("Backup restored.");
    });
}

main.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const { action, id, day, index } = button.dataset;
  const habit = state.habits.find((item) => item.id === id);
  switch (action) {
    case "add":
      openEditor();
      break;
    case "edit":
      if (habit) openEditor(habit);
      break;
    case "delete":
      if (!habit) break;
      confirmAction("Delete habit?", "Delete “" + habit.name + "” and all its history? This cannot be undone.", "Delete", () => {
        if (!persist({ ...state, habits: state.habits.filter((item) => item.id !== id) })) return;
        dialog.close();
        location.hash = "#today";
        showNotice(habit.name + " deleted.");
      }, true);
      break;
    case "toggle":
      if (habit) dayToggle(habit, day || localDay());
      break;
    case "skip":
      if (persist({ ...state, welcome: { ...state.welcome, dismissed: true } })) render();
      break;
    case "suggestion": {
      const added = [...state.welcome.added, Number(index)];
      const suggestion = SUGGESTIONS[index];
      if (persist({
        ...state,
        habits: [...state.habits, newHabit(suggestion)],
        welcome: { dismissed: added.length === SUGGESTIONS.length, added },
      })) {
        render();
        showNotice(suggestion.name + " added.");
      }
      break;
    }
    case "export":
      downloadData(JSON.stringify(state, null, 2) + "\n", "habit-tracker-" + localDay() + ".json");
      break;
    case "download-unreadable": {
      let raw = unreadableData;
      try {
        if (button.dataset.key) raw = localStorage.getItem(button.dataset.key);
      } catch {
        showNotice("Couldn’t read the saved copy.");
        break;
      }
      if (raw !== null) downloadData(raw, "habit-tracker-unreadable-" + localDay() + ".json");
      break;
    }
    case "dismiss-warning":
      storageWarningDismissed = true;
      render();
      break;
    case "import":
      main.querySelector("#backup-file").click();
      break;
  }
});

main.addEventListener("change", (event) => {
  if (event.target.name === "theme") {
    if (persist({ ...state, theme: event.target.value })) render();
  } else if (event.target.id === "backup-file") {
    void importBackup(event.target);
  }
});

function refreshDate() {
  if (!document.hidden && localDay() !== renderedDay) render();
}

document.querySelector(".skip-link").addEventListener("click", (event) => {
  event.preventDefault();
  main.focus();
});
scheme.addEventListener("change", applyTheme);
window.addEventListener("hashchange", render);
window.addEventListener("pageshow", refreshDate);
window.addEventListener("focus", refreshDate);
document.addEventListener("visibilitychange", refreshDate);
window.addEventListener("storage", (event) => {
  if (event.storageArea !== localStorage || (event.key !== STORAGE_KEY && event.key !== null)) return;
  storageWarningDismissed = false;
  state = readState();
  applyTheme();
  render();
});
setInterval(refreshDate, 1000);

applyTheme();
render();

function bindUpdateNotice(serviceWorker) {
  const updateNotice = document.querySelector("#update-notice");
  if (!updateNotice) return;
  const reloadButton = updateNotice.querySelector("button");
  const checkUpdate = () => serviceWorker.controller?.postMessage("check-update");

  serviceWorker.addEventListener("message", (event) => {
    if (event.data === "update-available") {
      updateNotice.hidden = false;
    } else if (event.data === "update-activated") {
      location.reload();
    } else if (event.data === "update-failed") {
      reloadButton.disabled = false;
      showNotice("Couldn’t apply the update. Try again.");
    }
  });
  serviceWorker.addEventListener("controllerchange", checkUpdate);
  reloadButton.addEventListener("click", () => {
    if (!serviceWorker.controller) return;
    reloadButton.disabled = true;
    serviceWorker.controller.postMessage("activate-update");
  });
  checkUpdate();
}

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.protocol === "http:")) {
  const { serviceWorker } = navigator;
  bindUpdateNotice(serviceWorker);
  serviceWorker.register("./sw.js").catch((error) => {
    console.warn("Habit Tracker couldn’t enable offline mode.", error);
  });
}
