"use strict";

const { stages, resources, lessons, sources, deckCount } = window.COURSE;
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
const THEME_STORAGE = "kotoba-theme";
const root = document.documentElement;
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
    showSetup: true,
    days: {},
    stage: 0,
    mastered: [],
    reminder: { time: "19:00", browser: false, last: "" },
  };
}
let deskStorage = STORAGE;
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(deskStorage));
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
  resourceView = "library",
  resourceQuery = "",
  resourceFilter = "All",
  lessonQuery = "",
  sampleIndex = 0,
  flipped = false,
  modal = null,
  taskIndex = 0,
  toastHandle;
function save() {
  try {
    window.myjpCapture?.();
    localStorage.setItem(deskStorage, JSON.stringify(state));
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
  return !!d && spent(d) >= 600000;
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
  updateStudyStatus();
}
function updateStudyStatus() {
  const days = streak();
  $("#streak").innerHTML =
    icon("flame", 19) + `<span>${days}<span class="streak-label"> day streak</span></span>`;
  $("#streak").setAttribute("aria-label", `${days}-day streak. View study activity`);
  $("#bell").innerHTML = icon("bell", 18);
  $("#bell").classList.toggle("enabled", state.reminder.browser || state.reminder.inApp);
}
function updateTheme(theme) {
  root.dataset.theme = theme;
  $("#theme-toggle").setAttribute("aria-pressed", theme === "yoru");
  $('meta[name="theme-color"]').content = theme === "yoru" ? "#0e1924" : "#f8f9f5";
  if (page === "dashboard" && $(".hero-scene")) {
    disposeLandscape?.();
    disposeLandscape = null;
    const layer = $(".hero-scene");
    layer.style.removeProperty("--scene-x");
    layer.style.removeProperty("--scene-y");
    mountLandscape();
  }
}
function stageHref(index) {
  return "#roadmap/" + stages[index].id;
}
function route(event) {
  const previousPage = page;
  const [id, section, anchor] = location.hash.slice(1).split("/");
  page = id === "beginner" ? id : pages.some(([name]) => name === id) ? id : "dashboard";
  if (modal) closeDialog();
  const stageIndex = page === "roadmap" ? stages.findIndex((stage) => stage.id === section) : -1;
  const hasStage = stageIndex !== -1;
  selectedStage = hasStage ? stageIndex : state.stage;
  resourceView = section === "lessons" ? "lessons" : "library";
  render();
  let target = null;
  if (page === "dashboard" && section === "checklist") {
    target = document.getElementById("dashboard/checklist");
  } else if (hasStage && anchor === "check") {
    target = $("#stage-check");
  } else if (hasStage && previousPage === page) {
    target = $("#stage-heading");
  }
  if (target) target.scrollIntoView({ block: "start" });
  else window.scrollTo({ top: 0, behavior: "instant" });
  if (event) (target || $("#page-title")).focus({ preventScroll: true });
  document.title = (hasStage
    ? stages[stageIndex].title
    : page === "resources" && resourceView === "lessons"
      ? "Irodori Starter lessons"
      : page === "beginner" ? "Beginner journey" : pages.find(([name]) => name === page)[1]) + " · Kotoba";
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
          : page === "beginner" ? beginnerPage() : deckPage();
  if (page === "dashboard") mountLandscape();
}
function sourceLink(source, cls = "resource-inline", compact = false) {
  const external = source.url.startsWith("https://");
  const download = source.url.endsWith(".apkg");
  const label = compact ? source.shortLabel : source.label;
  const shortened = label !== source.label;
  const attributes = external ? 'target="_blank" rel="noopener noreferrer"' : download ? "download" : "";
  const hint = shortened ? `title="${esc(source.label)}"` : "";
  return `<a class="${cls}" href="${esc(source.url)}" ${attributes} ${hint}>${esc(label)}
    ${shortened ? `<span class="sr-only"> · ${esc(source.label)}</span>` : ""}
    ${icon(external ? "external" : download ? "download" : "arrow", 14)}
    ${external ? '<span class="sr-only"> (opens in a new tab)</span>' : ""}
  </a>`;
}
const taskStyles = {
  hiragana: ["mint", '<span class="kana" lang="ja" aria-hidden="true">あ</span>', "Kana"],
  katakana: ["aqua", '<span class="kana" lang="ja" aria-hidden="true">カ</span>', "Kana"],
  audio: ["apricot", icon("headphones", 20), "Listening"],
  lesson: ["aqua", icon("book", 20), "Lesson"],
  deck: ["lilac", icon("cards", 20), "Flashcards"],
  reading: ["lemon", icon("book", 20), "Reading"],
};
function studyText(value) {
  return esc(value).replace(
    /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]+(?:[ ー・、。！？]*[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]+)*[ー。！？]*/gu,
    (match) => `<span lang="ja">${match}</span>`,
  );
}
function practiceLinks(task) {
  return `<div class="practice-links">${sourceLink(task.source)}${task.companion ? sourceLink(task.companion) : ""}</div>`;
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
    .map((task, i) => {
      const done = work().done.includes(i),
        [tone, glyph, section] = taskStyles[task.kind];
      return `<div class="task-row ${done ? "done" : ""}">
        <button class="task-check ${done ? "checked" : ""}" aria-label="Complete ${esc(task.title)}" aria-pressed="${done}" data-action="check" data-i="${i}">${done ? icon("check", 15) : ""}</button>
        <button class="task-link" data-action="task" data-i="${i}">
          <span class="tile task-tile ${tone}">${glyph}</span>
          <span class="task-info"><strong>${esc(task.title)}</strong><small>${section} · ${budget(times[i])}</small></span>
          ${icon("chevron", 14)}
        </button>
        ${sourceLink(task.source, "task-source", true)}
      </div>`;
    })
    .join("");
}
function planner() {
  const key = dateKey(offsetDate(planOffset)),
    d = day(key),
    g = d.goal;
  return `<div class="panel-title"><span class="tile apricot">${icon("clock", 23)}</span><div><h3>Study planner</h3><p>Your time goal sets the session timer.</p></div></div>
  <div class="segmented" aria-label="Day to plan">${["Today", "Tomorrow"].map((name, i) => `<button data-action="plan-day" data-i="${i}" class="${i === planOffset ? "selected" : ""}" aria-pressed="${i === planOffset}">${name}</button>`).join("")}</div>
  <div class="goal-row"><div><p class="goal-label">Study time goal</p><button class="time-value" data-action="duration" aria-label="Edit ${labelDay(key)}’s study time: ${budget(g)}">${g >= 60 ? Math.floor(g / 60) : g}<span>${g >= 60 ? "hr" + (g % 60 ? " " + (g % 60) + " min" : "") : "min"}</span>${icon("pencil", 13)}</button></div><div class="stepper"><button class="square" data-action="minus" aria-label="Subtract five minutes" ${g <= 10 ? "disabled" : ""}>${icon("minus", 16)}</button><button class="square" data-action="plus" aria-label="Add five minutes">${icon("plus", 16)}</button></div></div>
  <button class="planner-foot" data-action="reminders">${icon("bell", 17)} Daily reminder <span class="state">${state.reminder.browser || state.reminder.inApp || state.reminder.calendar ? formatTime(state.reminder.time) : "Set reminder"}</span>${icon("chevron", 14)}</button>`;
}
function stageNum(n) {
  return pad(n + 1);
}
function dashJourney() {
  return `<section class="journey"><div class="section-head"><h2>Learning roadmap</h2><a class="subtle-link" href="#roadmap">View roadmap ${icon("chevron", 15)}</a></div><div class="panel journey-strip">${stages.map((s, i) => `<a href="${stageHref(i)}" class="station ${state.stage === i ? "current" : ""} ${state.mastered.includes(i) ? "done" : ""}" ${state.stage === i ? 'aria-current="step"' : ""}><span class="stamp" lang="ja" aria-hidden="true">${state.mastered.includes(i) ? icon("check") : stageMarks[i]}</span><small>Stage ${stageNum(i)}${state.mastered.includes(i) ? '<span class="sr-only">, complete</span>' : ""}</small><strong>${esc(s.title)}</strong></a>`).join("")}</div></section>`;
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
  return `<section class="hero ${state.motionPaused ? "still" : ""}" aria-labelledby="page-title">
    <div class="hero-scene" aria-hidden="true"></div><div class="petals" aria-hidden="true">${petals}</div>
    <div class="hero-copy"><h1 id="page-title" tabindex="-1">Your study desk</h1><p>Practice Japanese with three guided tasks a day.</p>
      <div class="hero-actions">${beginnerButton()}<button class="btn secondary" data-action="session">${icon("play", 17)}${running ? "View session" : spent(current) >= current.goal * 60000 ? "Review session" : current.elapsed ? "Resume session" : "Start session"}</button><a class="btn plain" href="#dashboard/checklist">Today’s checklist ${icon("chevron", 15)}</a></div>
    </div>
    <div class="scene-tools"><button class="scene-control" data-action="motion" aria-label="${state.motionPaused ? "Play" : "Pause"} landscape animation" title="${state.motionPaused ? "Play" : "Pause"} landscape animation">${icon(state.motionPaused ? "play" : "pause", 12)}</button><span class="hero-caption">${icon("pin", 12)} Mount Fuji <span lang="ja">· 富士山</span></span></div>
  </section>
  ${firstRunSetup()}<div class="workspace-head"><h2>Daily overview</h2><div class="date">${icon("calendar", 15)}${esc(prettyDate(new Date(), { weekday: "short", month: "long", day: "numeric" }))}</div></div>
  <div class="panel daily-panel" id="study-summary">${studySummary()}</div>
  <div class="daily-grid">
    <section class="panel daily-panel">
      <div class="panel-title"><span class="tile mint">${icon("list", 23)}</span><div><h3 id="dashboard/checklist" tabindex="-1">Today’s checklist</h3><p><a class="inline" href="${stageHref(state.stage)}">Stage ${stageNum(state.stage)} · ${esc(stages[state.stage].title)}</a></p></div><span class="count-pill push">${count} / 3 done</span></div>
      <div class="progress" role="progressbar" aria-label="Daily checklist" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${count}"><i style="width:${(count / 3) * 100}%"></i></div>
      <div>${checkRows()}</div>
      ${count === 3 ? `<div class="checklist-next"><span>Today’s tasks are done.</span><a class="subtle-link" href="${stageHref(state.stage)}/check">Try the stage self-check ${icon("chevron", 14)}</a></div>` : ""}
    </section>
    <section class="panel planner" id="planner">${planner()}</section>
  </div>${dashJourney()}`;
}
function pageTitle(title, description, action = "") {
  return `<header class="page-head"><div><h1 id="page-title" tabindex="-1">${title}</h1><p>${description}</p></div>${action}</header>`;
}
function practiceList(tasks) {
  return `<ol class="practice-list">${tasks.map((task) => `<li>
    <div><strong>${esc(task.title)}</strong><p>${studyText(task.detail)}</p>${practiceLinks(task)}</div>
  </li>`).join("")}</ol>`;
}
function roadmap() {
  const stage = stages[selectedStage];
  const completedStage = state.mastered.includes(selectedStage);
  const current = selectedStage === state.stage;
  const [japanese, reading, meaning] = stage.example;
  const [prompt, answer] = stage.selfCheck;
  const next = stages[selectedStage + 1];
  return `
    ${pageTitle("Learning roadmap", "Work from your first kana to a short conversation. Each stage gives you an example, guided practice, and a self-check.")}
    <div class="stage-layout">
      <aside class="stage-sidebar">
        <div class="stage-nav-heading"><h2>Choose a stage</h2><span>${state.mastered.length} of ${stages.length} complete</span></div>
        <nav class="stage-list" aria-label="Roadmap stages">${stages.map((item, i) => {
          const status = state.mastered.includes(i) ? "Complete" : i === state.stage ? "Studying" : "";
          return `<a class="stage-button ${selectedStage === i ? "chosen" : ""}" href="${stageHref(i)}" ${selectedStage === i ? 'aria-current="step"' : ""}>
            <span class="stamp ${colors[i]}" lang="ja" aria-hidden="true">${stageMarks[i]}</span>
            <span><small>Stage ${stageNum(i)}${status ? ` · ${status}` : ""}</small><strong>${esc(item.title)}</strong></span>
            ${icon("chevron", 15)}
          </a>`;
        }).join("")}</nav>
      </aside>
      <article class="panel stage-detail" aria-labelledby="stage-heading">
        <header class="stage-intro">
          <div class="stage-intro-title">
            <span class="stage-tag">Stage ${stageNum(selectedStage)} · <span lang="ja">${esc(stage.jp)}</span>${completedStage ? icon("check", 14) : ""}</span>
            <h2 id="stage-heading" tabindex="-1">${esc(stage.title)}</h2>
            <p>${studyText(stage.description)}</p>
          </div>
          ${current
            ? '<a class="btn primary" href="#dashboard/checklist">Open today’s checklist</a>'
            : '<button class="btn primary" data-action="use-stage">Study this stage</button>'}
        </header>
        <div class="stage-overview">
          <section class="stage-notes">
            <h3>What to learn</h3>
            <ul>${stage.notes.map((note) => `<li>${studyText(note)}</li>`).join("")}</ul>
          </section>
          <figure class="study-example">
            <figcaption>Try saying it</figcaption>
            <p lang="ja">${esc(japanese)}</p>
            <p class="example-reading">${esc(reading)}</p>
            <p class="example-meaning">${esc(meaning)}</p>
          </figure>
        </div>
        <section class="stage-practice">
          <h3>First practice</h3>
          ${practiceList(stage.tasks)}
          <details class="practice-more" id="more-practice">
            <summary>More practice · ${stage.sessions.length} follow-up sets</summary>
            <p>After you finish the first checklist, Kotoba rotates these sets on later study days.</p>
            ${stage.sessions.map((tasks, i) => `<h4>Follow-up ${i + 1}</h4>${practiceList(tasks)}`).join("")}
          </details>
        </section>
        <section class="stage-check">
          <h3 id="stage-check" tabindex="-1">Check what you can do</h3>
          <p>${studyText(stage.outcome)}</p>
          <div class="self-check">
            <p><strong>${studyText(prompt)}</strong></p>
            <details id="self-check-answer"><summary>Show a sample answer</summary><p>${studyText(answer)}</p></details>
          </div>
          <div class="button-row stage-actions">
            <button class="btn secondary" data-action="master">${completedStage ? "Mark incomplete" : "Mark stage complete"}</button>
            ${state.beginner ? '<a class="subtle-link" href="#beginner">Return to beginner journey</a>' : ""}
            ${next
              ? `<a class="subtle-link" href="${stageHref(selectedStage + 1)}">Next · ${esc(next.title)} ${icon("chevron", 15)}</a>`
              : sourceLink(sources.elementary, "subtle-link")}
          </div>
        </section>
      </article>
    </div>
  `;
}
const resourceStyles = {
  Kana: ["mint", "book"],
  Lessons: ["aqua", "map"],
  Reading: ["lemon", "leaf"],
  Vocabulary: ["rose", "list"],
  Grammar: ["lilac", "pencil"],
  Listening: ["apricot", "headphones"],
  Flashcards: ["lilac", "cards"],
  "Next level": ["aqua", "flag"],
};
const resourceCategories = ["All", ...new Set(resources.map((item) => item.category))];
function matchesQuery(query, fields) {
  const text = fields.join(" ").normalize("NFKC").toLowerCase();
  return query.trim().normalize("NFKC").toLowerCase().split(/\s+/)
    .every((word) => text.includes(word));
}
function resourceMatches() {
  if (resourceView === "lessons") {
    const number = lessonQuery.trim().normalize("NFKC").match(/^(?:lesson\s*)?(\d+)$/i);
    return lessons.filter((lesson) => number
      ? lesson.number === Number(number[1])
      : matchesQuery(lessonQuery, [lesson.title, lesson.topic, lesson.detail, "Lesson " + lesson.number]));
  }
  return resources.filter((resource) =>
    (resourceFilter === "All" || resource.category === resourceFilter) &&
    matchesQuery(resourceQuery, [
      resource.name, resource.provider, resource.category, resource.description,
      resource.keywords, ...resource.links.map((source) => source.label),
    ]),
  );
}
function resultCount(count) {
  const unit = resourceView === "lessons" ? "lesson" : "resource";
  return `${count} ${unit}${count === 1 ? "" : "s"}`;
}
function resourceCards(matches) {
  return `<div class="resource-grid">${matches.map((resource) => {
    const [tone, glyph] = resourceStyles[resource.category];
    return `<article class="resource-card panel">
      <header class="resource-card-heading"><span class="tile ${tone}">${icon(glyph, 20)}</span><div><h2>${esc(resource.name)}</h2><p>${esc(resource.provider)}</p></div></header>
      <p>${studyText(resource.description)}</p>
      <div class="resource-card-links">${resource.links.map((source) => sourceLink(source)).join("")}</div>
    </article>`;
  }).join("")}</div>`;
}
function lessonList(matches) {
  const topics = [...new Set(matches.map((lesson) => lesson.topic))];
  return `<div class="lesson-list">${topics.map((topic) => `<section class="lesson-group">
    <h2>${esc(topic)}</h2>
    <ul class="panel">${matches.filter((lesson) => lesson.topic === topic).map((lesson) => `<li class="lesson-row">
      <div><span class="lesson-number">Lesson ${pad(lesson.number)}</span><h3>${esc(lesson.title)}</h3><p>${esc(lesson.detail)}</p></div>
      <div class="practice-links">
        ${sourceLink(lesson.pdf, "btn secondary", true)}
        ${sourceLink(lesson.audio, "btn secondary", true)}
      </div>
    </li>`).join("")}</ul>
  </section>`).join("")}</div>`;
}
function resourceResults(matches) {
  if (matches.length === 0) {
    const label = resourceView === "lessons" ? "No lessons match your search." : "No resources match your search and filters.";
    return `<div class="panel empty"><p>${label}</p><button class="btn secondary" data-action="clear-resources">Clear ${resourceView === "lessons" ? "search" : "search and filters"}</button></div>`;
  }
  return resourceView === "lessons" ? lessonList(matches) : resourceCards(matches);
}
function updateResourceResults() {
  const matches = resourceMatches();
  $("#resource-count").textContent = resultCount(matches.length);
  $("#resource-results").innerHTML = resourceResults(matches);
}
function library() {
  const showLessons = resourceView === "lessons";
  const matches = resourceMatches();
  const searchLabel = showLessons ? "Find a lesson" : "Search resources";
  return `
    ${showLessons
      ? pageTitle("Irodori Starter lessons", "Open the PDF or play the audio for any of the Japan Foundation’s 18 Starter (A1) lessons.")
      : pageTitle("Resource library", "Find a kana drill, a lesson, or a first book. Publisher materials open in a new tab.")}
    <nav class="resource-tabs" aria-label="Resource views">
      <a href="#resources" ${showLessons ? "" : 'aria-current="page"'}>${icon("book", 16)} All resources</a>
      <a href="#resources/lessons" ${showLessons ? 'aria-current="page"' : ""}>${icon("headphones", 16)} Irodori lessons</a>
    </nav>
    <div class="resource-tools">
      <label class="resource-search-label">
        <span>${searchLabel}</span>
        <span class="search-box">${icon("search", 17)}<input type="search" id="resource-search" placeholder="${showLessons ? "Lesson number or topic" : "Skill, title, or publisher"}" value="${esc(showLessons ? lessonQuery : resourceQuery)}"></span>
      </label>
      <div class="resource-filters ${showLessons ? "course-links" : ""}" ${showLessons ? "" : 'role="group" aria-label="Filter by skill"'}>
        ${showLessons
          ? sourceLink(sources.answers) + sourceLink(sources.starter)
          : resourceCategories.map((category) => `<button class="preset" aria-pressed="${category === resourceFilter}" data-action="filter" data-name="${esc(category)}">${esc(category)}</button>`).join("")}
      </div>
    </div>
    <p class="result-count" id="resource-count" role="status">${resultCount(matches.length)}</p>
    <div id="resource-results">${resourceResults(matches)}</div>
  `;
}
const samples = [
  ["あ", "a", "The first hiragana vowel."],
  ["カ", "ka", "A katakana syllable."],
  ["みず", "mizu", "Water."],
  ["ねこ", "neko", "Cat."],
  ["ありがとう", "arigatō", "Thank you."],
];
function previewCard() {
  const [japanese, reading, meaning] = samples[sampleIndex];
  return `<div class="flash-stack">
    <button class="flash ${flipped ? "revealed" : ""}" data-action="flip" aria-labelledby="${flipped ? "sample-back" : "sample-front"}">
      <span class="flash-face front" id="sample-front" aria-hidden="${flipped}"><small>Read the card</small><b lang="ja">${esc(japanese)}</b><em>Reveal answer</em></span>
      <span class="flash-face back" id="sample-back" aria-hidden="${!flipped}"><small>Answer</small><b>${esc(reading)}</b><em>${esc(meaning)}</em><span class="sr-only">Show card front</span></span>
    </button>
  </div>
  <div class="deck-controls">
    <button class="square prev-sample" aria-label="Previous sample" data-action="prev-card">${icon("chevron", 16)}</button>
    <span>Sample ${sampleIndex + 1} of ${samples.length}</span>
    <button class="square" aria-label="Next sample" data-action="next-card">${icon("chevron", 16)}</button>
  </div>`;
}
function deckPage() {
  return `
    ${pageTitle(
      "Anki starter deck",
      "Say each answer before you flip. Try a few cards here, then use Anki to schedule your reviews.",
      sourceLink(sources.deckDownload, "btn primary"),
    )}
    <div class="deck-layout">
      <section class="panel deck-showcase" aria-labelledby="sample-heading">
        <h2 id="sample-heading">Try a sample card</h2>
        <div id="card-showcase">${previewCard()}</div>
        <p class="sr-only" id="sample-status" role="status"></p>
      </section>
      <section class="panel deck-details">
        <h2>What’s in the deck</h2>
        <p>${deckCount} cards across four subdecks.</p>
        <dl class="deck-breakdown">
          <div><dt>01 Hiragana</dt><dd>46 cards</dd></div>
          <div><dt>02 Katakana</dt><dd>46 cards</dd></div>
          <div><dt>03 Sound patterns</dt><dd>8 cards</dd></div>
          <div><dt>04 Everyday words</dt><dd>60 cards</dd></div>
        </dl>
        <h3>Import the deck and start reviewing</h3>
        <ol>
          <li>Install Anki for your device. On desktop, choose <b>File → Import</b> and select the downloaded file. On mobile, open the file in your Anki app.</li>
          <li>In <b>Kotoba Starter</b>, open <b>01 Hiragana</b> and try five new cards.</li>
          <li>Say each sound before you flip. Choose <b>Again</b> if you missed the answer. On later days, review due cards before adding new ones.</li>
        </ol>
        <div class="practice-links">${sourceLink(sources.anki)}${sourceLink(sources.ankiImport)}</div>
      </section>
    </div>
  `;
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
  for (const cls of ["#study-summary", ".daily-grid", ".journey", ".hero-actions", ".date"])
    $(cls).replaceWith(fragment.content.querySelector(cls));
  updateStudyStatus();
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
  const artwork = root.dataset.theme === "yoru" ? "/assets/hero-yoru.webp" : "/assets/hero.webp";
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
      if (scene === undefined) scene = paperLandscape(el, layer, artwork);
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
  const returnToSession = modal === "session" && page === "dashboard";
  modal = null;
  if ($("#dialog").open) $("#dialog").close();
  if (returnToSession) focusAfterChange("session");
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
      ? '<div class="focus-task"><h3 id="focus-task-heading" tabindex="-1">Checklist complete</h3><p>Use any remaining time to review a sound or phrase you want to remember.</p></div>'
      : `<div class="focus-task"><span class="goal-label">Next practice · ${next + 1} of 3</span><h3 id="focus-task-heading" tabindex="-1">${esc(tasks[next].title)}</h3><p>${studyText(tasks[next].detail)}</p>${practiceLinks(tasks[next])}<button class="btn secondary" data-action="focus-check" data-i="${next}">${icon("check", 15)} Mark task done</button></div>`;
  return dialogLayout(
    "Study session",
    "clock",
    "mint",
    `<p>${esc(stages[state.stage].title)} · ${budget(d.goal)} goal</p><div class="focus-clock" id="focus-clock" role="timer" aria-label="Time remaining">${timeLeft()}</div><span class="goal-label">${finished ? "Time goal reached" : d.started ? "Session in progress" : "Session paused"}</span>${nextTask}<div class="button-row">${finished ? "" : `<button class="btn primary" data-action="timer-toggle">${icon(d.started ? "pause" : "play", 15)} ${d.started ? "Pause timer" : "Resume timer"}</button>`}<button class="btn secondary" data-action="close">Return to desk</button></div>`,
  );
}
function taskContent() {
  const task = getTasks()[taskIndex];
  const [tone] = taskStyles[task.kind];
  return dialogLayout(
    esc(task.title),
    task.kind === "audio" ? "headphones" : task.kind === "deck" ? "cards" : "book",
    tone,
    `<p>${studyText(task.detail)}</p><p class="helper">Suggested practice · ${budget(estimates()[taskIndex])}</p>
      <div class="task-materials">${sourceLink(task.source, "btn primary")}${task.companion ? sourceLink(task.companion) : ""}</div>
      <div class="button-row"><button class="btn secondary" data-action="task-toggle">${work().done.includes(taskIndex) ? "Mark incomplete" : "Mark task done"}</button></div>`,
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
    `<p>Choose a daily study time in your local time zone. In-app and browser alerts skip days with 10 minutes logged.</p><label class="field" for="reminder-time">Reminder time · ${esc(zone)}</label><input class="form-input" id="reminder-time" type="time" required value="${esc(r.time)}"><div class="alarm-choice"><strong>In-app reminder</strong><p>Show an alert while your desk is open.</p><button class="btn secondary" data-action="app-reminder">${r.inApp ? "Turn off in-app reminders" : "Enable in-app reminders"}</button></div><div class="alarm-choice"><strong>Calendar reminder</strong><p>Import the recurring event into your calendar and enable its event alert. It can remind you even when Kotoba is closed. Your calendar cannot check your study log. Edit or cancel the imported series in your calendar.</p><button class="btn secondary" data-action="calendar">${icon("calendar", 15)} Download calendar reminder</button>${r.calendar ? '<p class="helper">Calendar file exported. Edit or remove the imported event in your calendar.</p>' : ""}</div><div class="alarm-choice"><strong>Browser reminder</strong><p>Get a notification on this device while Kotoba is open.</p><button class="btn secondary" data-action="browser-reminder">${r.browser ? "Turn off browser reminders" : "Enable browser reminders"}</button><div id="reminder-status" class="helper" role="status"></div></div><div class="button-row"><button class="btn primary" data-action="save-reminder">Save time</button></div>`,
  );
}
function activityContent() {
  const days = Array.from({ length: 7 }, (_, i) => offsetDate(i - 6));
  return dialogLayout(
    "Study activity",
    "flame",
    "apricot",
    `<p>Log at least 10 minutes in one local day to count a study day.</p><div class="week">${days.map((d) => `<span>${esc(prettyDate(d, { weekday: "narrow" }))}<b class="${completed(state.days[dateKey(d)]) ? "studied" : ""}" title="${esc(prettyDate(d, { dateStyle: "full" }))}">${completed(state.days[dateKey(d)]) ? icon("check", 17) : d.getDate()}</b></span>`).join("")}</div><p><strong>${streak()}-day streak</strong> · ${Object.values(state.days).filter(completed).length} completed study days</p><p class="helper">Progress is saved in this browser on this device.</p>`,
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
    focusAfterChange("session");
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
    notify("All three tasks complete.");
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
  if (state.reminder.pushDevice || completed(day()) || (!r.inApp && !r.browser) || r.last === dateKey() || deliveringReminder) return;
  if (r.browser && (!("Notification" in window) || Notification.permission !== "granted")) {
    r.browser = false;
    save();
    if (page === "dashboard") refreshDesk();
    if (!r.inApp) return;
  }
  const now = new Date(),
    [hours, minutes] = r.time.split(":").map(Number),
    lag = now.getHours() * 60 + now.getMinutes() - hours * 60 - minutes;
  if (lag < 0) return;
  deliveringReminder = true;
  try {
    const options = {
      body: "Your " + budget(day().goal) + " Japanese practice is ready.",
      tag: "kotoba-study-" + dateKey(),
      icon: "/assets/mark.svg",
    };
    if (r.inApp) notify("Time for Japanese practice.");
    if (r.browser) {
      const sw = await swReady;
      if (sw?.active) await sw.showNotification("Time for Japanese", options);
      else new Notification("Time for Japanese", options);
    }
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
let lastSummary = "";
function tick() {
  const rolled = activeDay !== dateKey();
  if (rolled) {
    activeDay = dateKey();
    planOffset = 0;
  }
  const changed = normalizeTimers();
  window.myjpCheckpoint?.();
  if (rolled || changed) {
    if (page === "dashboard") refreshDesk();
    else if (page === "beginner") render();
    else updateStudyStatus();
    if (modal === "session" || modal === "activity" || (rolled && modal === "task")) drawDialog();
  }
  if (modal === "session" && $("#focus-clock"))
    $("#focus-clock").textContent = timeLeft();
  const summary = $("#study-summary");
  if (summary) {
    const content = studySummary();
    if (content !== lastSummary) {
      summary.innerHTML = content;
      lastSummary = content;
      updateStudyStatus();
    }
  }
  reminderTick();
}
document.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action,
    i = Number(el.dataset.i);
  switch (action) {
    case "beginner":
      state.beginner ||= { dayZero: false };
      state.showSetup = false;
      save();
      if (location.hash === "#beginner") render();
      else location.hash = "beginner";
      break;
    case "skip-setup":
      state.showSetup = false;
      save();
      render();
      focusAfterChange("beginner");
      break;
    case "journey-timer": {
      const d = day();
      normalizeTimers();
      if (d.started) {
        d.elapsed = spent(d);
        d.started = 0;
      } else if (spent(d) < d.goal * 60000) d.started = Date.now();
      save();
      render();
      focusAfterChange(action);
      break;
    }
    case "vowel":
      if (i !== 1) {
        $("#vowel-feedback").textContent = "Try again. Look for the two separate strokes of い.";
        break;
      }
      state.beginner.dayZero = true;
      save();
      render();
      $("#page-title").focus();
      notify("Correct · い reads i. Day 0 lesson complete.");
      break;
    case "finish-review":
      state.beginner.review = !state.beginner.review;
      save();
      render();
      focusAfterChange(action);
      break;
    case "app-reminder":
      if (!readAlarmTime()) break;
      state.reminder.inApp = !state.reminder.inApp;
      save();
      drawDialog();
      updateStudyStatus();
      focusAfterChange(action);
      break;
    case "close":
      closeDialog();
      break;
    case "activity":
    case "about":
    case "reminders":
    case "duration":
      showDialog(action);
      break;
    case "theme": {
      const theme = root.dataset.theme === "yoru" ? "day" : "yoru";
      updateTheme(theme);
      try {
        localStorage.setItem(THEME_STORAGE, theme);
      } catch {
        notify("This browser could not save your theme choice.");
      }
      break;
    }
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
      $("#focus-task-heading").focus();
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
    case "use-stage":
      state.stage = selectedStage;
      save();
      location.hash = "dashboard/checklist";
      break;
    case "master": {
      const idx = state.mastered.indexOf(selectedStage);
      const openSections = Array.from(document.querySelectorAll(".stage-detail details[open]"), ({ id }) => id);
      if (idx === -1) state.mastered.push(selectedStage);
      else state.mastered.splice(idx, 1);
      save();
      render();
      for (const id of openSections) document.getElementById(id).open = true;
      focusAfterChange("master");
      notify(idx === -1 ? "Stage marked complete." : "Stage marked incomplete.");
      break;
    }
    case "filter":
      resourceFilter = el.dataset.name;
      for (const button of document.querySelectorAll('[data-action="filter"]'))
        button.setAttribute("aria-pressed", button === el);
      updateResourceResults();
      break;
    case "clear-resources":
      if (resourceView === "lessons") lessonQuery = "";
      else {
        resourceQuery = "";
        resourceFilter = "All";
      }
      render();
      $("#resource-search").focus();
      break;
    case "flip":
      flipped = !flipped;
      el.classList.toggle("revealed", flipped);
      el.setAttribute("aria-labelledby", flipped ? "sample-back" : "sample-front");
      el.querySelector(".front").setAttribute("aria-hidden", flipped);
      el.querySelector(".back").setAttribute("aria-hidden", !flipped);
      $("#sample-status").textContent = flipped
        ? `${samples[sampleIndex][1]}. ${samples[sampleIndex][2]}`
        : "Card front.";
      break;
    case "next-card":
    case "prev-card":
      sampleIndex =
        (sampleIndex + (action === "next-card" ? 1 : -1) + samples.length) %
        samples.length;
      flipped = false;
      $("#card-showcase").innerHTML = previewCard();
      $("#sample-status").textContent = `Sample ${sampleIndex + 1} of ${samples.length}.`;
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
            : state.reminder.browser || state.reminder.inApp
              ? "Reminder time saved."
              : "Time saved. Enable a reminder channel to receive alerts.",
        );
      }
      break;
  }
});
document.addEventListener("submit", (e) => {
  if (e.target.id === "offline-form") {
    e.preventDefault();
    const minutes = e.target.elements.minutes.valueAsNumber;
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) return;
    normalizeTimers();
    const d = day();
    d.elapsed += minutes * 60000;
    if (d.started && spent(d) >= d.goal * 60000) {
      d.elapsed = spent(d);
      d.started = 0;
    }
    save();
    render();
    $("#offline-form input").focus();
    notify("Offline study saved.");
    return;
  }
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
    if (resourceView === "lessons") lessonQuery = e.target.value;
    else resourceQuery = e.target.value;
    updateResourceResults();
  }
});
$("#dialog").addEventListener("cancel", (event) => {
  event.preventDefault();
  closeDialog();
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
  if (e.key === THEME_STORAGE) updateTheme(e.newValue === "yoru" ? "yoru" : "day");
  if (e.key === deskStorage) {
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
$("#theme-toggle").innerHTML = icon("moon", 17) + "<span>Yoru</span>";
updateTheme(root.dataset.theme);
normalizeTimers();
route();
setInterval(tick, 1000);
