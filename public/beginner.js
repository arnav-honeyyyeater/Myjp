"use strict";

function beginnerButton() {
  return `<button class="btn primary" data-action="beginner">${state.beginner ? "Continue Beginner Journey" : "Beginner"}</button>`;
}

function firstRunSetup() {
  if (!state.showSetup) return "";
  return `<section class="panel daily-panel"><h2>Set up your study desk</h2><p>New to Japanese? Start with three sounds and a ten-minute practice.</p><div class="button-row">${beginnerButton()}<button class="btn plain" data-action="skip-setup">Skip setup</button></div></section>`;
}

function studySummary() {
  const minutes = Math.floor(spent(day()) / 60000);
  const left = Math.max(0, day().goal - minutes);
  const recent = [1, 2, 3].map(offset => state.days[dateKey(offsetDate(-offset))]);
  const previous = recent.filter(d => d && spent(d) > 0);
  const average = previous.length
    ? Math.floor(previous.reduce((sum, d) => sum + spent(d), 0) / previous.length / 60000)
    : null;
  const next = stages.findIndex((_, i) => !state.mastered.includes(i));
  const nextSkill = !state.beginner?.dayZero ? "Day 0" : next < 0 ? "the final checkpoint" : stages[next].title;
  let suggestion = `Continue with ${nextSkill}.`;
  if (left < 10 || (average !== null && average < 10))
    suggestion = `Try a short review from ${nextSkill}.`;
  else if (left >= 20) suggestion += " If time allows, replay a listening exercise.";
  const history = average === null ? "No study logged in the previous three days" : `${average} min on average across recent active days`;
  return `<strong>${minutes} / ${day().goal} min today · ${minutes >= 10 ? "Study day complete" : (10 - minutes) + " min to complete the day"}</strong><p>${suggestion} ${left} min left in your plan. ${history}. ${state.mastered.length} of ${stages.length} stage self-checks marked complete.</p>`;
}

function nextJourneyStep() {
  const next = stages.findIndex((_, i) => !state.mastered.includes(i));
  if (next >= 0) return `<h2>Next lesson · ${stages[next].title}</h2><p>Work through the examples and practice sets, then try the stage self-check before marking it complete.</p><a class="btn primary" href="${stageHref(next)}">Open lesson</a>`;
  return `<h2>Final reading and listening checkpoint</h2><p>Read a new Level 0 story and retell who did what. Listen to an unfamiliar Irodori shopping exchange without the transcript. Write down the item and price, then check your answers. Revisit any stage that felt difficult.</p>${sourceLink(sources.readers)} · ${sourceLink(lessons[15].audio)}<p><button class="btn secondary" data-action="finish-review">${state.beginner.review ? "Review complete · practice again" : "I checked my reading and listening"}</button></p>`;
}

function beginnerPage() {
  const journey = state.beginner;
  if (!journey) return pageTitle("Beginner journey", "Start learning Japanese from Day 0.", beginnerButton());
  const lesson = journey.dayZero ? nextJourneyStep() : `<h2>Day 0 · Your first three sounds</h2>
    <ol class="practice-list">
    <li><div><strong>Meet あ, い and う · 3 min</strong><p>Read あ (a, as in father), い (i, as in machine) and う (u, a short oo with relaxed lips). Trace each five times while saying its sound.</p></div></li>
    <li><div><strong>Listen and echo · 3 min</strong><p>Open the hiragana chart, play each of the three vowels, and echo it. Look away, replay one, then point to the matching kana.</p>${sourceLink(sources.hiragana)}</div></li>
    <li><div><strong>Read from memory · 3 min</strong><p>Cover the guide. Read い・う・あ, then あい (ai, love). Shuffle three handwritten kana cards and read each aloud twice.</p></div></li>
    <li><div><strong>Check your reading · 1 min</strong><p>Which kana reads “i”?</p><div class="button-row">${["あ","い","う"].map((kana,i) => `<button class="btn secondary" data-action="vowel" data-i="${i}" lang="ja">${kana}</button>`).join("")}</div><p id="vowel-feedback" role="status"></p></div></li></ol>`;
  return `${pageTitle("Beginner journey", "A guided path toward foundational JLPT N5 reading and listening. This independent roadmap is neither an official syllabus nor a promise of exam readiness.")}
    <section class="panel daily-panel">${lesson}</section>
    <section class="panel daily-panel"><h2>Study log</h2><div id="study-summary">${studySummary()}</div>
    <button class="btn secondary" data-action="journey-timer" ${!day().started && spent(day()) >= day().goal * 60000 ? "disabled" : ""}>${day().started ? "Pause and save timer" : "Start study timer"}</button>
    <form id="offline-form"><label class="field">Offline minutes today<input class="form-input" name="minutes" required type="number" min="1" max="1440" step="1"></label><button class="btn secondary">Log offline study</button></form></section>
    ${dashJourney()}<p>Supplementary reading and listening from the Japan Foundation · ${sourceLink(sources.starter)}</p>`;
}
