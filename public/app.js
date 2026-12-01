"use strict";

const { stages, resources, deckCount, deckGuide } = window.COURSE;
const $ = (selector) => document.querySelector(selector);
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const STORAGE = "kotoba-study-desk-v1";
const stageMarks = ["あ", "カ", "話", "日", "円", "会"];
const colors = ["mint", "apricot", "lilac", "aqua", "lemon", "rose"];
const pages = [
  ["dashboard", "Dashboard", "grid"],
  ["roadmap", "Roadmap", "map"],
  ["resources", "Resources", "book"],
  ["deck", "Anki deck", "cards"],
];
const dateKey = (date = new Date()) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
function offsetDate(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}
const prettyDate = (date, opts) =>
  new Intl.DateTimeFormat(undefined, opts).format(date);
const labelDay = (key) => (key === dateKey() ? "today" : "tomorrow");
const pad = (value) => String(value).padStart(2, "0");
function newState() {
  return {
    days: {},
    stage: 0,
    mastered: [],
    reminder: { time: "19:00", browser: false, last: "" },
  };
}
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE));
    if (
      saved &&
      saved.days &&
      Array.isArray(saved.mastered) &&
      saved.reminder &&
      stages[saved.stage]
    )
      return saved;
  } catch {}
  return newState();
}
let state = loadState(),
  activeDay = dateKey(),
  page = "dashboard",
  planOffset = 0,
  selectedStage = state.stage,
  resourceQuery = "",
  resourceFilter = "All",
  sampleIndex = 0,
  flipped = false,
  modal = null,
  taskIndex = 0,
  toastHandle;
function save() {
  try {
    localStorage.setItem(STORAGE, JSON.stringify(state));
  } catch {
    notify("This browser could not save your changes.");
  }
}
function day(key = dateKey()) {
  return (state.days[key] ||= { goal: 30, elapsed: 0, started: 0, work: {} });
}
function work() {
  const today = day();
  if (!today.work[state.stage]) {
    const past = Object.entries(state.days).filter(
      ([date, d]) =>
        date < activeDay && d.work?.[state.stage]?.done?.length === 3,
    ).length;
    const variant =
      past === 0 ? 0 : 1 + ((past - 1) % stages[state.stage].sessions.length);
    today.work[state.stage] = { variant, done: [] };
  }
  return today.work[state.stage];
}
function getTasks() {
  const w = work();
  return w.variant === 0
    ? stages[state.stage].tasks
    : stages[state.stage].sessions[w.variant - 1];
}
function spent(d, now = Date.now()) {
  return d.elapsed + (d.started ? Math.max(0, now - d.started) : 0);
}
function budget(value) {
  const hours = Math.floor(value / 60),
    minutes = value % 60;
  return hours
    ? hours + "h" + (minutes ? " " + minutes + "m" : "")
    : value + " min";
}
function completed(d) {
  return (
    !!d &&
    (Object.values(d.work || {}).some((w) => w.done.length === 3) ||
      spent(d) >= d.goal * 60000)
  );
}
function streak() {
  let start = completed(state.days[dateKey()]) ? 0 : -1,
    total = 0;
  while (completed(state.days[dateKey(offsetDate(start - total))])) total++;
  return total;
}
function notify(message) {
  const t = $("#toast");
  t.textContent = message;
  t.classList.add("show");
  clearTimeout(toastHandle);
  toastHandle = setTimeout(() => t.classList.remove("show"), 3000);
}
function nav() {
  $("#nav").innerHTML = pages
    .map(
      ([id, label, glyph]) =>
        `<a class="nav-link ${page === id ? "active" : ""}" ${page === id ? 'aria-current="page"' : ""} href="#${id}">${icon(glyph, 17)}${label}</a>`,
    )
    .join("");
  $("#streak").innerHTML =
    icon("flame", 19) + "<span>" + streak() + " day streak</span>";
  $("#bell").innerHTML = icon("bell", 18);
  $("#bell").classList.toggle("enabled", state.reminder.browser);
}
function route() {
  const id = location.hash.slice(1);
  page = pages.some(([name]) => name === id) ? id : "dashboard";
  if (modal) closeDialog();
  selectedStage = state.stage;
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
  document.title = pages.find(([name]) => name === page)[1] + " · Kotoba";
}
let disposeLandscape;
function render() {
  disposeLandscape?.();
  disposeLandscape = null;
  nav();
  $("#main-content").innerHTML =
    page === "dashboard"
      ? dashboard()
      : page === "roadmap"
        ? roadmap()
        : page === "resources"
          ? library()
          : deckPage();
  if (page === "dashboard") mountLandscape();
}
function sourceLink(task, label, cls = "resource-inline") {
  const local = task.url.startsWith("/");
  return `<a class="${cls}" href="${esc(task.url)}" ${local ? "download" : 'target="_blank" rel="noopener noreferrer"'}>${esc(label)} ${icon(local ? "download" : "external", 14)}</a>`;
}
function taskMark(t, i) {
  if (t.url.endsWith(".apkg"))
    return ["lilac", icon("cards", 20), "Flashcards"];
  if (/listen|echo|hear/i.test(t.title))
    return ["apricot", icon("headphones", 20), "Listening"];
  if (t.url.includes("hiragana"))
    return ["mint", '<span class="kana" lang="ja">あ</span>', "Hiragana"];
  if (t.url.includes("katakana"))
    return ["aqua", '<span class="kana" lang="ja">カ</span>', "Katakana"];
  return [
    colors[i],
    icon(/read/i.test(t.title) ? "book" : "volume", 19),
    t.resource,
  ];
}
function estimates() {
  const m = day().goal;
  const a = Math.max(1, Math.floor(m * 0.4)),
    b = Math.max(1, Math.floor(m * 0.3));
  return [a, b, m - a - b];
}
function checkRows() {
  const times = estimates();
  return getTasks()
    .map((t, i) => {
      const done = work().done.includes(i),
        [tone, glyph, section] = taskMark(t, i);
      return `<div class="task-row ${done ? "done" : ""}"><button class="task-check ${done ? "checked" : ""}" aria-label="${done ? "Uncheck" : "Complete"} ${esc(t.title)}" aria-pressed="${done}" data-action="check" data-i="${i}">${done ? icon("check", 15) : ""}</button><button class="task-link" data-action="task" data-i="${i}"><span class="tile task-tile ${tone}">${glyph}</span><span class="task-info"><strong>${esc(t.title)}</strong><small>${esc(section)}</small></span><span class="duration push">${icon("clock", 13)}${budget(times[i])}</span>${icon("chevron", 14)}</button></div>`;
    })
    .join("");
}
function planner() {
  const key = dateKey(offsetDate(planOffset)),
    d = day(key),
    g = d.goal;
  return `<div class="panel-title"><span class="tile apricot">${icon("clock", 23)}</span><div><h3>Study planner</h3><p>Make time for your practice.</p></div></div>
  <div class="segmented" aria-label="Day to plan">${["Today", "Tomorrow"].map((name, i) => `<button data-action="plan-day" data-i="${i}" class="${i === planOffset ? "selected" : ""}" aria-pressed="${i === planOffset}">${name}</button>`).join("")}</div>
  <div class="goal-row"><div><p class="goal-label">Study time goal</p><button class="time-value" data-action="duration" aria-label="Edit ${labelDay(key)}’s study time: ${budget(g)}">${g >= 60 ? Math.floor(g / 60) : g}<span>${g >= 60 ? "hr" + (g % 60 ? " " + (g % 60) + " min" : "") : "min"}</span>${icon("pencil", 13)}</button></div><div class="stepper"><button class="square" data-action="minus" aria-label="Subtract five minutes" ${g <= 10 ? "disabled" : ""}>${icon("minus", 16)}</button><button class="square" data-action="plus" aria-label="Add five minutes">${icon("plus", 16)}</button></div></div>
  <button class="planner-foot" data-action="reminders">${icon("bell", 17)} Daily reminder <span class="state">${state.reminder.browser || state.reminder.calendar ? formatTime(state.reminder.time) : "Set reminder"}</span>${icon("chevron", 14)}</button>`;
}
function stageNum(n) {
  return pad(n + 1);
}
function dashJourney() {
  return `<section class="journey"><div class="section-head"><h2>Learning roadmap</h2><a class="subtle-link" href="#roadmap">View roadmap ${icon("chevron", 15)}</a></div><div class="panel journey-strip">${stages.map((s, i) => `<button data-action="view-stage" data-i="${i}" class="station ${state.stage === i ? "current" : ""} ${state.mastered.includes(i) ? "done" : ""}"><span class="stamp" lang="ja">${state.mastered.includes(i) ? icon("check") : stageMarks[i]}</span><small>STAGE ${stageNum(i)}</small><strong>${esc(s.title)}</strong></button>`).join("")}</div></section>`;
}
function dashboard() {
  const count = work().done.length,
    current = day(),
    running = current.started > 0;
  const petals = Array.from(
    { length: 9 },
    (_, i) =>
      `<i class="petal" style="--left:${54 + ((i * 13) % 46)}%;--top:${6 + ((i * 17) % 72)}%;--speed:${6 + (i % 3)}s;--delay:-${i * 1.7}s"></i>`,
  ).join("");
  return `<section class="hero ${state.motionPaused ? "still" : ""}" aria-labelledby="hero-heading"><div class="hero-scene" aria-hidden="true"></div><div class="petals" aria-hidden="true">${petals}</div><div class="hero-copy"><div class="eyebrow"><span class="short-line"></span>日本語 <span aria-hidden="true">/</span> Daily practice</div><h1 id="hero-heading">Your study desk.</h1><p>A daily space to plan, practice, and learn Japanese.</p><div class="hero-actions"><button class="btn primary" data-action="session">${icon("play", 17)}${running ? "View session" : spent(current) >= current.goal * 60000 ? "Review session" : current.elapsed ? "Resume session" : "Start session"}</button><a class="btn plain" href="#roadmap">Explore roadmap ${icon("chevron", 15)}</a></div></div><div class="scene-tools"><button class="scene-control" data-action="motion" aria-label="${state.motionPaused ? "Play" : "Pause"} landscape animation" title="${state.motionPaused ? "Play" : "Pause"} landscape animation">${icon(state.motionPaused ? "play" : "pause", 12)}</button><span class="hero-caption">${icon("pin", 12)} Mount Fuji <span lang="ja">· 富士山</span></span></div></section>
  <div class="workspace-head"><h2>Daily overview</h2><div class="date">${icon("calendar", 15)}${esc(prettyDate(new Date(), { weekday: "short", month: "long", day: "numeric" }))}</div></div>
  <div class="daily-grid"><section class="panel daily-panel"><div class="panel-title"><span class="tile mint">${icon("list", 23)}</span><div><h3>Today’s checklist</h3><p>Stage ${stageNum(state.stage)} · ${esc(stages[state.stage].title)}</p></div><span class="count-pill push">${count} / 3 done</span></div><div class="progress" role="progressbar" aria-label="Daily checklist" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${count}"><i style="width:${(count / 3) * 100}%"></i></div><div>${checkRows()}</div></section><section class="panel planner" id="planner">${planner()}</section></div>${dashJourney()}`;
}
function pageTitle(kicker, title, description) {
  return `<div class="page-head"><div class="section-label"><span class="short-line"></span>${kicker}</div><h1>${title}</h1><p>${description}</p></div>`;
}
function roadmap() {
  const s = stages[selectedStage],
    completedStage = state.mastered.includes(selectedStage);
  return `<div class="page-appear">${pageTitle("学習の道 · Six stages", "Learning roadmap", "Start with a single sound and work toward a conversation. Choose a stage to see its practice and the skill to aim for.")}<div class="stage-layout"><div class="stage-list">${stages.map((s, i) => `<button class="stage-button ${selectedStage === i ? "chosen" : ""}" data-action="select-stage" data-i="${i}" aria-pressed="${selectedStage === i}"><span class="stamp ${colors[i]}" lang="ja">${stageMarks[i]}</span><span><small>Stage ${stageNum(i)} · ${esc(s.jp)}${state.mastered.includes(i) ? " · Completed" : i === state.stage ? " · On your desk" : ""}</small><strong>${esc(s.title)}</strong></span>${icon("chevron", 18)}</button>`).join("")}</div><section class="panel stage-detail"><span class="stage-tag">Stage ${stageNum(selectedStage)} of 06</span><h2>${esc(s.title)}</h2><p>${esc(s.description)}</p><h3>Ready to move on?</h3><p>${esc(s.outcome)}</p><h3>First practice</h3><div class="stage-links">${s.tasks.map((t) => sourceLink(t, t.title)).join("")}</div><div class="button-row"><button class="btn primary" data-action="use-stage">${selectedStage === state.stage ? "Open today’s checklist" : "Study this stage"}</button><button class="btn secondary" data-action="master">${completedStage ? "Mark incomplete" : "Mark complete"}</button></div></section></div></div>`;
}
const resourceIcons = ["book", "book", "map", "headphones", "leaf", "cards"];
function resourceCards() {
  const query = resourceQuery.toLowerCase().trim();
  const list = resources
    .map((r, i) => ({ r, i }))
    .filter(
      ({ r }) =>
        (resourceFilter === "All" || r.category === resourceFilter) &&
        [r.name, r.category, r.description]
          .join(" ")
          .toLowerCase()
          .includes(query),
    );
  return (
    list
      .map(
        ({ r, i }) =>
          `<article class="resource-card panel"><span class="tile ${colors[i]}">${icon(resourceIcons[i], 22)}</span><small>${esc(r.category)}</small><h2>${esc(r.name)}</h2><p>${esc(r.description)}</p>${sourceLink(r, "Open resource", "subtle-link")}</article>`,
      )
      .join("") || '<p class="panel empty">No resources match this search.</p>'
  );
}
function library() {
  return `<div class="page-appear">${pageTitle("教材 · Study library", "Resource library", "Go straight to the kana chart, audio lesson, or book you need for today’s practice.")}<div class="resource-tools"><div class="preset-list">${["All", ...new Set(resources.map((r) => r.category))].map((c) => `<button class="preset ${c === resourceFilter ? "active-filter" : ""}" aria-pressed="${c === resourceFilter}" data-action="filter" data-name="${esc(c)}">${esc(c)}</button>`).join("")}</div><label class="search-box">${icon("search", 17)}<input id="resource-search" aria-label="Search resources" placeholder="Search resources" value="${esc(resourceQuery)}"></label></div><div class="resource-grid" id="resources-grid">${resourceCards()}</div></div>`;
}
const samples = [
  ["あ", "a", "The first hiragana vowel."],
  ["カ", "ka", "A katakana syllable."],
  ["みず", "mizu", "Water."],
  ["ねこ", "neko", "Cat."],
  ["ありがとう", "arigatō", "Thank you."],
];
function previewCard() {
  const card = samples[sampleIndex];
  return `<div class="flash-stack"><button class="flash ${flipped ? "revealed" : ""}" data-action="flip" aria-label="Flip sample card" aria-pressed="${flipped}"><span class="flash-face front" aria-hidden="${flipped}"><small>READ THE CARD</small><b lang="ja">${esc(card[0])}</b><em>Tap to reveal</em></span><span class="flash-face back" aria-hidden="${!flipped}"><small>ANSWER</small><b>${esc(card[1])}</b><em>${esc(card[2])}</em></span></button></div><div class="deck-controls"><button class="square" aria-label="Previous sample" data-action="prev-card">‹</button> Sample ${sampleIndex + 1} of ${samples.length}<button class="square" aria-label="Next sample" data-action="next-card">›</button></div>`;
}
function deckPage() {
  return `<div class="page-appear">${pageTitle("単語カード · Flashcards", "Anki starter deck", "Begin with the five Japanese vowels. Add new cards at your own pace as you move through the roadmap.")}<div class="deck-layout"><div class="panel deck-showcase" id="card-showcase">${previewCard()}</div><section class="panel deck-details"><span class="stage-tag">${icon("layers", 13)} ${deckCount} cards · Beginner</span><h2>Kotoba starter deck</h2><p>46 hiragana, 46 katakana, 8 sound patterns, and 60 everyday words and phrases.</p><h3>Start your first review</h3><ol><li>Install <a class="inline" href="https://apps.ankiweb.net/" target="_blank" rel="noopener noreferrer">Anki</a> and import the downloaded .apkg file.</li><li>Open <b>01 Hiragana</b> and try five new cards. Say the sound aloud before you flip.</li><li>Choose <b>Again</b> for a missed card. Finish due reviews before adding more.</li></ol><a class="btn primary" href="/assets/kotoba-starter.apkg" download>${icon("download", 17)} Download Anki deck</a></section></div></div>`;
}

function focusAfterChange(action, i) {
  const selector = `[data-action="${action}"]${i === undefined ? "" : '[data-i="' + i + '"]'}`;
  $(selector)?.focus({ preventScroll: true });
}
function refreshDesk() {
  if (page !== "dashboard") {
    render();
    return;
  }
  const fragment = document.createElement("template");
  fragment.innerHTML = dashboard();
  for (const cls of [".daily-grid", ".journey", ".hero-actions", ".date"])
    $(cls).replaceWith(fragment.content.querySelector(cls));
  nav();
}
function mountLandscape() {
  // Pointer state adapted from Bruno Simon's MIT-licensed Folio 2025 Pointer.
  // The moving image and drifting petals share one scene. Restricted to precise pointing devices.
  if (
    state.motionPaused ||
    !matchMedia(
      "(min-width:761px) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
    ).matches
  )
    return;
  const el = $(".hero"),
    layer = $(".hero-scene"),
    current = { x: 0, y: 0 },
    upcoming = { x: 0, y: 0 };
  let frame = 0;
  let scene;
  const controller = new AbortController();
  disposeLandscape = () => {
    controller.abort();
    if (frame) cancelAnimationFrame(frame);
    scene?.dispose();
  };
  function move() {
    current.x += (upcoming.x - current.x) * 0.1;
    current.y += (upcoming.y - current.y) * 0.1;
    scene?.paint(current.x, current.y);
    layer.style.setProperty("--scene-x", current.x.toFixed(2) + "px");
    layer.style.setProperty("--scene-y", current.y.toFixed(2) + "px");
    frame = 0;
    if (
      el.isConnected &&
      Math.abs(current.x - upcoming.x) + Math.abs(current.y - upcoming.y) > 0.06
    )
      frame = requestAnimationFrame(move);
  }
  el.addEventListener(
    "pointermove",
    (e) => {
      if (scene === undefined) scene = paperLandscape(el, layer);
      const b = el.getBoundingClientRect();
      upcoming.x = ((e.clientX - b.left) / b.width - 0.5) * 17;
      upcoming.y = ((e.clientY - b.top) / b.height - 0.5) * 9;
      if (!frame) frame = requestAnimationFrame(move);
    },
    { signal: controller.signal },
  );
  el.addEventListener(
    "pointerleave",
    () => {
      upcoming.x = upcoming.y = 0;
      if (!frame) frame = requestAnimationFrame(move);
    },
    { signal: controller.signal },
  );
}
function showDialog(kind) {
  modal = kind;
  drawDialog();
  if (!$("#dialog").open) $("#dialog").showModal();
}
function closeDialog() {
  modal = null;
  if ($("#dialog").open) $("#dialog").close();
}
function dialogLayout(title, glyph, tone, content) {
  return `<div class="dialog-content"><button class="dialog-close icon-button" data-action="close" aria-label="Close dialog">${icon("x", 18)}</button><span class="tile ${tone}">${icon(glyph, 22)}</span><h2 id="dialog-title">${title}</h2>${content}</div>`;
}
function formatTime(value) {
  const [h, m] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(h, m, 0, 0);
  return prettyDate(date, { hour: "numeric", minute: "2-digit" });
}
function timeLeft() {
  const d = day(),
    left = Math.ceil(Math.max(0, d.goal * 60000 - spent(d)) / 1000),
    hours = Math.floor(left / 3600);
  return (
    (hours ? hours + ":" : "") +
    (hours ? pad(Math.floor(left / 60) % 60) : Math.floor(left / 60)) +
    ":" +
    pad(left % 60)
  );
}
function focusContent() {
  const d = day(),
    w = work(),
    tasks = getTasks(),
    next = tasks.findIndex((t, i) => !w.done.includes(i)),
    finished = spent(d) >= d.goal * 60000;
  const nextTask =
    next === -1
      ? '<div class="focus-task"><strong>Checklist complete</strong><p>Use any remaining time to review a sound or phrase you want to remember.</p></div>'
      : `<div class="focus-task"><span class="goal-label">Next practice · ${next + 1} of 3</span><br><strong>${esc(tasks[next].title)}</strong><p>${esc(tasks[next].detail)}</p>${sourceLink(tasks[next], tasks[next].resource)}<button class="btn secondary" data-action="focus-check" data-i="${next}">${icon("check", 15)} Mark task done</button></div>`;
  return dialogLayout(
    "Study session",
    "clock",
    "mint",
    `<p>${esc(stages[state.stage].title)} · ${budget(d.goal)} goal</p><div class="focus-clock" id="focus-clock" role="timer" aria-label="Time remaining">${timeLeft()}</div><span class="goal-label">${finished ? "Time goal reached" : d.started ? "Session in progress" : "Session paused"}</span>${nextTask}<div class="button-row">${finished ? "" : `<button class="btn primary" data-action="timer-toggle">${icon(d.started ? "pause" : "play", 15)} ${d.started ? "Pause timer" : "Resume timer"}</button>`}<button class="btn secondary" data-action="close">Return to desk</button></div>`,
  );
}
function taskContent() {
  const t = getTasks()[taskIndex],
    [tone] = taskMark(t, taskIndex);
  return dialogLayout(
    esc(t.title),
    "book",
    tone,
    `<p>${esc(t.detail)}</p><p class="helper">Suggested practice · ${budget(estimates()[taskIndex])}</p><div class="button-row">${sourceLink(t, t.url.startsWith("/") ? "Download deck" : "Open resource", "btn primary")}<button class="btn secondary" data-action="task-toggle">${work().done.includes(taskIndex) ? "Mark incomplete" : "Mark done"}</button></div>`,
  );
}
function durationContent() {
  const key = dateKey(offsetDate(planOffset)),
    d = day(key);
  return dialogLayout(
    "Plan " + labelDay(key) + "’s study",
    "clock",
    "apricot",
    `<p>Choose at least 10 minutes. Enter hours and minutes for a longer session.</p><form id="goal-form"><div class="time-fields"><label class="field">Hours<input class="form-input" type="number" id="goal-hours" value="${Math.floor(d.goal / 60)}" min="0" step="1" inputmode="numeric"></label><label class="field">Minutes<input class="form-input" type="number" id="goal-minutes" value="${d.goal % 60}" min="0" step="1" inputmode="numeric"></label></div><div class="preset-list">${[10, 30, 60, 120].map((n) => `<button type="button" class="preset" data-action="preset-time" data-i="${n}">${budget(n)}</button>`).join("")}</div><div id="goal-error" class="form-error" role="alert"></div><div class="button-row"><button class="btn primary" type="submit">Save study time</button></div></form>`,
  );
}
function reminderContent() {
  const r = state.reminder,
    zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "device time";
  return dialogLayout(
    "Daily reminder",
    "bell",
    "apricot",
    `<p>Choose a daily study time in your local time zone.</p><label class="field" for="reminder-time">Reminder time · ${esc(zone)}</label><input class="form-input" id="reminder-time" type="time" required value="${esc(r.time)}"><div class="alarm-choice"><strong>Calendar reminder</strong><p>Import the recurring event into your calendar and enable its event alert. It can remind you even when Kotoba is closed.</p><button class="btn secondary" data-action="calendar">${icon("calendar", 15)} Download calendar reminder</button>${r.calendar ? '<p class="helper">Calendar file exported. Edit or remove the imported event in your calendar.</p>' : ""}</div><div class="alarm-choice"><strong>Browser reminder</strong><p>Get a notification on this device while Kotoba is open.</p><button class="btn secondary" data-action="browser-reminder">${r.browser ? "Turn off browser reminders" : "Enable browser reminders"}</button><div id="reminder-status" class="helper" role="status"></div></div><div class="button-row"><button class="btn primary" data-action="save-reminder">Save time</button></div>`,
  );
}
function activityContent() {
  const days = Array.from({ length: 7 }, (_, i) => offsetDate(i - 6));
  return dialogLayout(
    "Study activity",
    "flame",
    "apricot",
    `<p>Finish a daily checklist or reach your time goal to count a study day.</p><div class="week">${days.map((d) => `<span>${esc(prettyDate(d, { weekday: "narrow" }))}<b class="${completed(state.days[dateKey(d)]) ? "studied" : ""}" title="${esc(prettyDate(d, { dateStyle: "full" }))}">${completed(state.days[dateKey(d)]) ? icon("check", 17) : d.getDate()}</b></span>`).join("")}</div><p><strong>${streak()}-day streak</strong> · ${Object.values(state.days).filter(completed).length} completed study days</p><p class="helper">Progress is saved in this browser on this device.</p>`,
  );
}
function drawDialog() {
  const content =
    modal === "task"
      ? taskContent()
      : modal === "duration"
        ? durationContent()
        : modal === "reminders"
          ? reminderContent()
          : modal === "session"
            ? focusContent()
            : modal === "activity"
              ? activityContent()
              : dialogLayout(
                  "About Kotoba",
                  "leaf",
                  "mint",
                  `<p>Kotoba (ことば) means “word” or “language.” This desk pairs guided practice with materials from the Japan Foundation and Tadoku.</p><p class="helper">Your schedule, checklist and timer are stored in this browser.</p><div class="stage-links"><a class="resource-inline" href="#resources">Study resources</a><a class="resource-inline" href="https://github.com/brunosimon/folio-2025" target="_blank" rel="noopener noreferrer">Landscape pointer interaction · Bruno Simon</a><a class="resource-inline" href="/assets/folio-license.txt" target="_blank">MIT license</a></div>`,
                );
  $("#dialog-body").innerHTML = content;
  $("#dialog").setAttribute("aria-labelledby", "dialog-title");
}
function validGoal(n) {
  return Number.isSafeInteger(n) && n >= 10 && Number.isSafeInteger(n * 60000);
}
function setGoal(value) {
  if (!validGoal(value)) return false;
  const d = day(dateKey(offsetDate(planOffset)));
  settleTimer(d);
  d.goal = value;
  settleTimer(d);
  save();
  refreshDesk();
  return true;
}
function settleTimer(d, end = Date.now()) {
  if (!d.started) return false;
  const total = spent(d, end),
    target = d.goal * 60000;
  if (total >= target) {
    d.elapsed = Math.max(d.elapsed, target);
    d.started = 0;
    return true;
  }
  return false;
}
function normalizeTimers() {
  let changed = false;
  for (const [key, d] of Object.entries(state.days)) {
    if (!d.started) continue;
    if (key !== dateKey()) {
      const [y, m, n] = key.split("-").map(Number),
        midnight = new Date(y, m - 1, n + 1).getTime();
      d.elapsed = Math.max(
        d.elapsed,
        Math.min(d.goal * 60000, spent(d, midnight)),
      );
      d.started = 0;
      changed = true;
    } else if (settleTimer(d)) {
      changed = true;
      notify("Daily study time complete.");
    }
  }
  if (changed) save();
  return changed;
}
function enterSession() {
  const d = day();
  normalizeTimers();
  if (!d.started && spent(d) < d.goal * 60000) {
    d.started = Date.now();
    save();
    refreshDesk();
  }
  showDialog("session");
}
function timerToggle() {
  const d = day();
  if (d.started) {
    d.elapsed = spent(d);
    d.started = 0;
  } else if (spent(d) < d.goal * 60000) d.started = Date.now();
  save();
  refreshDesk();
  drawDialog();
  focusAfterChange("timer-toggle");
}
function toggleTask(i, button) {
  const done = work().done,
    index = done.indexOf(i);
  if (index < 0) {
    done.push(i);
    if (button) celebrate(button);
  } else done.splice(index, 1);
  save();
  refreshDesk();
  if (index < 0 && done.length === 3)
    notify("All three tasks complete. Study day recorded.");
}
function celebrate(el) {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const b = el.getBoundingClientRect(),
    parent = el.closest("dialog") || document.body;
  for (let i = 0; i < 8; i++) {
    const p = document.createElement("i");
    p.className = "spark";
    p.setAttribute("aria-hidden", "true");
    p.style.cssText = `left:${b.left + b.width / 2}px;top:${b.top + b.height / 2}px;background:${["#e89476", "#76ac8b", "#e8bb6f"][i % 3]};--dx:${Math.cos((i * Math.PI) / 4) * 40}px;--dy:${Math.sin((i * Math.PI) / 4) * 33 - 8}px`;
    parent.append(p);
    p.addEventListener("animationend", () => p.remove(), { once: true });
  }
}
function readAlarmTime() {
  const input = $("#reminder-time");
  if (!input.reportValidity()) return false;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.value)) return false;
  state.reminder.time = input.value;
  return true;
}
function calendarDownload() {
  if (!readAlarmTime()) return;
  const r = state.reminder,
    [h, m] = r.time.split(":").map(Number),
    start = new Date();
  start.setHours(h, m, 0, 0);
  if (start <= new Date()) start.setDate(start.getDate() + 1);
  const localStamp =
    dateKey(start).replaceAll("-", "") + "T" + pad(h) + pad(m) + "00";
  const now = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
  r.uid ||=
    (globalThis.crypto?.randomUUID?.() || "kotoba-" + Date.now()) +
    "@kotoba.study";
  r.sequence = (r.sequence || 0) + 1;
  r.calendar = true;
  save();
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Kotoba//Japanese study desk//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:" + r.uid,
    "DTSTAMP:" + now,
    "SEQUENCE:" + r.sequence,
    "DTSTART:" + localStamp,
    "DURATION:PT10M",
    "RRULE:FREQ=DAILY",
    "SUMMARY:Study Japanese with Kotoba",
    "DESCRIPTION:Open your Kotoba desk for today’s study plan.",
    "URL:" + location.origin + "/",
    "BEGIN:VALARM",
    "TRIGGER:PT0M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Time for Japanese practice",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];
  const url = URL.createObjectURL(
    new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "kotoba-daily-reminder.ics";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  drawDialog();
  refreshDesk();
  $("#reminder-status").textContent =
    "File downloaded. Import it into your calendar to activate the reminder.";
}
const swReady =
  "serviceWorker" in navigator
    ? navigator.serviceWorker.register("/sw.js").catch(() => null)
    : Promise.resolve(null);
async function browserReminder() {
  const r = state.reminder;
  if (!readAlarmTime()) return;
  if (r.browser) {
    r.browser = false;
    save();
    drawDialog();
    refreshDesk();
    return;
  }
  const status = $("#reminder-status");
  if (!("Notification" in window)) {
    status.textContent =
      "This browser does not support notifications. Use the calendar reminder above.";
    return;
  }
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      status.textContent =
        "Permission was not granted. Allow notifications in your browser settings or use the calendar reminder.";
      return;
    }
    r.browser = true;
    save();
    drawDialog();
    refreshDesk();
    $("#reminder-status").textContent =
      "Browser reminder enabled for " + formatTime(r.time) + ".";
  } catch {
    status.textContent =
      "This device could not enable browser alerts. Use the calendar reminder above.";
  }
}
let deliveringReminder = false;
async function reminderTick() {
  const r = state.reminder;
  if (!r.browser || r.last === dateKey() || deliveringReminder) return;
  if (!("Notification" in window) || Notification.permission !== "granted") {
    r.browser = false;
    save();
    if (page === "dashboard") refreshDesk();
    return;
  }
  const now = new Date(),
    [hours, minutes] = r.time.split(":").map(Number),
    lag = now.getHours() * 60 + now.getMinutes() - hours * 60 - minutes;
  if (lag < 0 || lag > 4) return;
  deliveringReminder = true;
  try {
    const options = {
      body: "Your " + budget(day().goal) + " Japanese practice is ready.",
      tag: "kotoba-study-" + dateKey(),
      icon: "/assets/mark.svg",
    };
    const sw = await swReady;
    if (sw?.active) await sw.showNotification("Time for Japanese", options);
    else new Notification("Time for Japanese", options);
    r.last = dateKey();
    save();
  } catch {
    notify("Time for Japanese practice.");
    r.last = dateKey();
    save();
  } finally {
    deliveringReminder = false;
  }
}
function tick() {
  const rolled = activeDay !== dateKey();
  if (rolled) {
    activeDay = dateKey();
    planOffset = 0;
  }
  const changed = normalizeTimers();
  if (rolled || changed) {
    render();
    if (modal) drawDialog();
  }
  if (modal === "session" && $("#focus-clock"))
    $("#focus-clock").textContent = timeLeft();
  reminderTick();
}
document.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action,
    i = Number(el.dataset.i);
  switch (action) {
    case "close":
      closeDialog();
      break;
    case "activity":
    case "about":
    case "reminders":
    case "duration":
      showDialog(action);
      break;
    case "motion":
      state.motionPaused = !state.motionPaused;
      save();
      render();
      focusAfterChange("motion");
      break;
    case "session":
      enterSession();
      break;
    case "timer-toggle":
      timerToggle();
      break;
    case "task":
      taskIndex = i;
      showDialog("task");
      break;
    case "check":
      toggleTask(i, el);
      focusAfterChange("check", i);
      break;
    case "focus-check":
      toggleTask(i, el);
      drawDialog();
      break;
    case "task-toggle":
      toggleTask(taskIndex, el);
      closeDialog();
      focusAfterChange("task", taskIndex);
      break;
    case "plan-day":
      planOffset = i;
      $("#planner").innerHTML = planner();
      focusAfterChange("plan-day", i);
      break;
    case "plus":
    case "minus": {
      const g = day(dateKey(offsetDate(planOffset))).goal;
      setGoal(Math.max(10, g + (action === "plus" ? 5 : -5)));
      focusAfterChange(action);
      break;
    }
    case "preset-time":
      $("#goal-hours").value = Math.floor(i / 60);
      $("#goal-minutes").value = i % 60;
      break;
    case "select-stage":
      selectedStage = i;
      render();
      focusAfterChange(action, i);
      if (matchMedia("(max-width:760px)").matches)
        $(".stage-detail").scrollIntoView({ block: "start" });
      break;
    case "view-stage":
      location.hash = "roadmap";
      setTimeout(() => {
        selectedStage = i;
        render();
        if (matchMedia("(max-width:760px)").matches)
          $(".stage-detail").scrollIntoView({ block: "start" });
      }, 0);
      break;
    case "use-stage":
      state.stage = selectedStage;
      save();
      location.hash = "dashboard";
      break;
    case "master": {
      const idx = state.mastered.indexOf(selectedStage);
      if (idx === -1) state.mastered.push(selectedStage);
      else state.mastered.splice(idx, 1);
      save();
      render();
      focusAfterChange("master");
      break;
    }
    case "filter":
      resourceFilter = el.dataset.name;
      render();
      document
        .querySelector('[data-action="filter"][aria-pressed="true"]')
        ?.focus({ preventScroll: true });
      break;
    case "flip":
      flipped = !flipped;
      el.classList.toggle("revealed", flipped);
      el.setAttribute("aria-pressed", flipped);
      el.querySelector(".front").setAttribute("aria-hidden", flipped);
      el.querySelector(".back").setAttribute("aria-hidden", !flipped);
      break;
    case "next-card":
    case "prev-card":
      sampleIndex =
        (sampleIndex + (action === "next-card" ? 1 : -1) + samples.length) %
        samples.length;
      flipped = false;
      $("#card-showcase").innerHTML = previewCard();
      focusAfterChange(action);
      break;
    case "calendar":
      calendarDownload();
      break;
    case "browser-reminder":
      browserReminder();
      break;
    case "save-reminder":
      if (readAlarmTime()) {
        save();
        refreshDesk();
        closeDialog();
        notify(
          state.reminder.calendar
            ? "Time saved. Update the imported event in your calendar."
            : state.reminder.browser
              ? "Browser reminder time saved."
              : "Time saved. Enable a reminder channel to receive alerts.",
        );
      }
      break;
  }
});
document.addEventListener("submit", (e) => {
  if (e.target.id !== "goal-form") return;
  e.preventDefault();
  const h = Number($("#goal-hours").value),
    m = Number($("#goal-minutes").value);
  if (
    !Number.isSafeInteger(h) ||
    !Number.isSafeInteger(m) ||
    h < 0 ||
    m < 0 ||
    !setGoal(h * 60 + m)
  ) {
    $("#goal-error").textContent =
      h * 60 + m < 10
        ? "Choose at least 10 minutes."
        : "Enter valid whole hours and minutes.";
    return;
  }
  closeDialog();
  focusAfterChange("duration");
  notify((planOffset ? "Tomorrow’s" : "Today’s") + " study time saved.");
});
document.addEventListener("input", (e) => {
  if (e.target.id === "resource-search") {
    resourceQuery = e.target.value;
    $("#resources-grid").innerHTML = resourceCards();
  }
});
$("#dialog").addEventListener("close", () => {
  modal = null;
});
$("#dialog").addEventListener("click", (e) => {
  if (e.target === $("#dialog")) {
    const b = e.target.getBoundingClientRect();
    if (
      e.clientX < b.left ||
      e.clientX > b.right ||
      e.clientY < b.top ||
      e.clientY > b.bottom
    )
      closeDialog();
  }
});
window.addEventListener("storage", (e) => {
  if (e.key === STORAGE) {
    state = loadState();
    render();
    if (modal && modal !== "duration" && modal !== "reminders") drawDialog();
  }
});
$(".skip").addEventListener("click", (event) => {
  event.preventDefault();
  $("#main-content").focus();
});
window.addEventListener("hashchange", route);
window.addEventListener("focus", tick);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) tick();
});
normalizeTimers();
route();
setInterval(tick, 1000);
