"use strict";
(async function () {
  const cfg = window.MYJP_CONFIG;
  if (!cfg?.url || !cfg.key?.startsWith("sb_publishable_")) return;
  const sdk = document.createElement("script");
  sdk.src = "/vendor/supabase.js";
  const loaded = new Promise((resolve, reject) => {
    sdk.onload = resolve;
    sdk.onerror = reject;
  });
  document.head.append(sdk);
  await loaded;
  const client = window.supabase.createClient(cfg.url, cfg.key);
  const prefix = "myjp:" + new URL(cfg.url).host + ":";
  let lastSnapshot = "";
  let account = null, baseline, revision = 0, syncing = false, status = "";
  const panel = document.createElement("dialog");
  panel.id = "account-dialog";
  panel.setAttribute("aria-labelledby", "account-title");
  document.body.append(panel);
  const link = $("#account-link");
  link.hidden = false;
  const deviceKey = prefix + "device";
  if (!localStorage.getItem(deviceKey)) {
    localStorage.setItem(deviceKey, crypto.randomUUID());
  }
  const device = localStorage.getItem(deviceKey);
  const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  function fields(s) {
    const out = { stage: s.stage, time: s.reminder.time };
    for (const k of ["name", "showSetup", "motionPaused"]) {
      if (s[k] !== undefined) out[k] = s[k];
    }
    for (const [k, v] of Object.entries(s.beginner || {})) {
      out["beginner." + k] = v;
    }
    for (const i of s.mastered) out["master." + i] = true;
    for (const [date, d] of Object.entries(s.days)) {
      out["goal." + date] = d.goal;
      for (const [i, w] of Object.entries(d.work || {})) {
        out["variant." + date + "." + i] = w.variant;
        for (const n of w.done) out["task." + date + "." + i + "." + n] = true;
      }
    }
    return out;
  }
  const blankDay = () => ({ goal: 30, started: 0, elapsed: 0, work: {} });
  function restore(data) {
    const next = newState();
    next.reminder = { ...state.reminder };
    for (const [date, ms] of Object.entries(data.minutes_ms)) {
      next.days[date] = { ...blankDay(), elapsed: Number(ms) };
    }
    for (const [date, d] of Object.entries(state.days)) {
      if (d.started) (next.days[date] ||= blankDay()).started = d.started;
    }
    for (const [field, v] of Object.entries(data.fields)) {
      const [k, date, i, n] = field.split(".");
      if (k === "name" && typeof v === "string") next.name = v;
      if (["showSetup", "motionPaused"].includes(k) && typeof v === "boolean") {
        next[k] = v;
      }
      if (k === "stage" && Number.isInteger(v) && stages[v]) next.stage = v;
      if (k === "time" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)) {
        next.reminder.time = v;
      }
      if (k === "master" && v === true && /^\d$/.test(date) && stages[+date]) {
        next.mastered.push(+date);
      }
      if (k === "beginner" && ["dayZero", "review"].includes(date)) {
        (next.beginner ||= {})[date] = v === true;
      }
      if (!/^\d{4}-\d\d-\d\d$/.test(date)) continue;
      const d = next.days[date] ||= blankDay();
      if (k === "goal" && validGoal(v)) d.goal = v;
      if (!/^\d$/.test(i) || !stages[+i]) continue;
      const w = d.work[i] ||= { variant: 0, done: [] };
      if (
        k === "variant" && Number.isInteger(v) && v >= 0 &&
        v <= stages[+i].sessions.length
      ) w.variant = v;
      if (k === "task" && /^[0-2]$/.test(n) && v === true) w.done.push(+n);
    }
    return next;
  }
  let sequence = 0;
  function enqueue(before, after, importing = false) {
    const old = fields(before),
      current = fields(after),
      changes = {},
      sessions = [];
    for (const k of new Set([...Object.keys(old), ...Object.keys(current)])) {
      if (
        (importing || old[k] !== current[k]) &&
        !(importing && current[k] === undefined)
      ) {
        changes[k] = current[k] ?? false;
      }
    }
    for (const [date, d] of Object.entries(after.days)) {
      const duration = d.elapsed - (before.days[date]?.elapsed || 0);
      if (duration > 0) {
        sessions.push({
          id: importing ? "import:" + device + ":" + date : crypto.randomUUID(),
          study_day: date,
          duration_ms: duration,
        });
      }
    }
    if (!Object.keys(changes).length && !sessions.length) return;
    const operation_id = crypto.randomUUID();
    localStorage.setItem(
      deskStorage + ":op:" + Date.now() + ":" +
        String(sequence++).padStart(9, "0") + ":" + operation_id,
      JSON.stringify({ operation_id, fields: changes, sessions, importing }),
    );
    revision++;
  }
  window.myjpCheckpoint = () => {
    const d = day();
    if (account && d.started && d.elapsed < 600000 && spent(d) >= 600000) {
      const now = Date.now();
      d.elapsed = spent(d, now);
      d.started = now;
      save();
    }
  };
  window.myjpCapture = () => {
    if (!account) return;
    enqueue(baseline, state);
    baseline = structuredClone(state);
    setTimeout(sync, 0);
  };
  function pending() {
    return Object.keys(localStorage).filter((k) =>
      k.startsWith(deskStorage + ":op:")
    ).sort();
  }
  async function sync() {
    if (!account || syncing) return;
    const owner = account.id;
    syncing = true;
    try {
      if (state.reminder.pushDevice && state.reminder.pushZone !== zone()) {
        const { error } = await client.rpc("set_push_schedule", {
          alarm: state.reminder.time,
          tz: zone(),
        });
        if (error) throw error;
        if (account?.id !== owner) return;
        state.reminder.pushZone = zone();
        localStorage.setItem(deskStorage, JSON.stringify(state));
      }
      for (const k of pending()) {
        const op = JSON.parse(localStorage.getItem(k));
        if (!op || account?.id !== owner) return;
        const { error } = await client.rpc("apply_desk", {
          ...op,
          expected_user: owner,
        });
        if (error) throw error;
        localStorage.removeItem(k);
      }
      const start = revision;
      const { data, error } = await client.rpc("read_desk");
      if (error) throw error;
      if (account?.id !== owner || revision !== start || pending().length) {
        return;
      }
      const signature = JSON.stringify(data);
      if (signature === lastSnapshot) {
        status = "Changes synced.";
        return;
      }
      lastSnapshot = signature;
      const next = restore(data);
      if (JSON.stringify(next) !== JSON.stringify(state)) {
        state = next;
        const nameInput = panel.querySelector('[name="display"]');
        if (nameInput && !nameInput.dataset.edited) {
          nameInput.value = state.name || "";
        }
        localStorage.setItem(deskStorage, JSON.stringify(state));
        render();
      }
      baseline = structuredClone(state);
      status = "Changes synced.";
    } catch {
      status = "Saved on this device. Sync will retry when connected.";
    } finally {
      syncing = false;
      if (panel.open) panel.querySelector("[role=status]").textContent = status;
    }
  }
  function switchAccount(user) {
    if ((user?.id || null) === (account?.id || null)) return;
    // Settle the departing desk's timer before changing its storage namespace.
    normalizeTimers();
    const departing = state.days[dateKey()];
    if (departing?.started) {
      departing.elapsed = spent(departing);
      departing.started = 0;
      save();
    }
    account = user;
    lastSnapshot = "";
    revision++;
    deskStorage = user ? prefix + user.id : STORAGE;
    state = loadState();
    baseline = structuredClone(state);
    normalizeTimers();
    if (modal) closeDialog();
    render();
    status = "";
    if (panel.open) draw();
    if (user) sync();
  }
  function draw() {
    const guest = localStorage.getItem(STORAGE);
    const imported = localStorage.getItem(prefix + "guest-owner");
    panel.innerHTML = `<h2 id="account-title">Study account</h2>${
      account
        ? `
      <p>Signed in as ${esc(account.email || "")}</p>
      <form id="profile"><label class="field">Profile name<input class="form-input" name="display" maxlength="80" value="${
          esc(state.name || "")
        }"></label><button class="btn secondary">Save profile</button></form>
      ${
          guest && !imported
            ? '<button data-command="import" class="btn secondary">Import this device’s guest study history</button>'
            : ""
        }
      <button data-command="sync" class="btn secondary">Sync now</button>
      ${
          cfg.vapid && "PushManager" in window
            ? `<div><strong>Closed-app reminders</strong><p>Use the daily reminder time on your desk. This device uses ${
              esc(zone())
            }.</p><button data-command="push" class="btn secondary">${
              state.reminder.pushDevice
                ? "Disable push on this device"
                : "Enable push on this device"
            }</button></div>`
            : ""
        }
      <button data-command="logout" class="btn secondary">Sign out</button>`
        : `
      <p>Sync your study log and lessons across devices.</p><form id="signin">
      <label class="field">Email<input class="form-input" type="email" name="email" autocomplete="email" required></label>
      <label class="field">Password<input class="form-input" type="password" name="password" autocomplete="current-password" required></label>
      <button class="btn primary" value="login">Sign in</button> <button class="btn secondary" value="signup">Create account</button></form>`
    }
      <p role="status">${
      esc(status)
    }</p><button class="btn secondary" data-command="close">Close</button>`;
  }
  async function disablePush() {
    const sub = await (await navigator.serviceWorker.ready).pushManager
      .getSubscription();
    const { error } = await client.from("reminder_devices").delete().eq(
      "user_id",
      account.id,
    ).eq("primary_device_id", device);
    if (error) throw error;
    if (sub) await sub.unsubscribe();
    state.reminder.pushDevice = false;
    save();
  }
  async function enablePush() {
    if (await Notification.requestPermission() !== "granted") {
      throw Error("Notification permission is required.");
    }
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription() ||
      await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: cfg.vapid,
      });
    const { error } = await client.rpc("register_myjp_device", {
      target: sub.endpoint,
      device_id: device,
      alarm: state.reminder.time,
      tz: zone(),
    });
    if (error) throw error;
    state.reminder.pushZone = zone();
    state.reminder.pushDevice = true;
    save();
  }
  link.onclick = () => {
    draw();
    panel.showModal();
  };
  panel.addEventListener("input", (e) => {
    if (e.target.name === "display") e.target.dataset.edited = "true";
  });
  panel.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    if (form.id === "profile") {
      state.name = form.elements.display.value.trim();
      save();
      status = "Profile saved.";
      draw();
      return;
    }
    const args = {
      email: form.elements.email.value,
      password: form.elements.password.value,
    };
    const result = e.submitter.value === "signup"
      ? await client.auth.signUp(args)
      : await client.auth.signInWithPassword(args);
    status = result.error?.message ||
      (result.data.session
        ? "Signed in."
        : "Check your email to confirm your account.");
    draw();
  });
  panel.addEventListener("click", async (e) => {
    const cmd = e.target.dataset.command;
    if (!cmd) return;
    e.target.disabled = true;
    panel.querySelector("[role=status]").textContent = "Working…";
    try {
      if (cmd === "close") {
        panel.close();
        return;
      }
      if (cmd === "sync") {
        await sync();
        e.target.disabled = false;
        return;
      }
      if (cmd === "import" && !localStorage.getItem(prefix + "guest-owner")) {
        const guest = JSON.parse(localStorage.getItem(STORAGE));
        enqueue(newState(), guest, true);
        localStorage.setItem(prefix + "guest-owner", account.id);
        await sync();
      }
      if (cmd === "push") {
        await (state.reminder.pushDevice ? disablePush() : enablePush());
      }
      if (cmd === "logout") {
        if (state.reminder.pushDevice) await disablePush();
        const result = await client.auth.signOut({ scope: "local" });
        if (result.error) throw result.error;
        switchAccount(null);
      }
    } catch (err) {
      status = err.message || "Could not complete the request. Try again.";
    }
    draw();
  });
  client.auth.onAuthStateChange((_event, session) =>
    setTimeout(() => switchAccount(session?.user || null), 0)
  );
  window.addEventListener("storage", (event) => {
    // app.js has already loaded the other tab's saved state.
    if (account && event.key === deskStorage) {
      baseline = structuredClone(state);
      revision++;
    }
  });
  window.addEventListener("online", sync);
  window.addEventListener("focus", sync);
  setInterval(() => {
    if (!document.hidden) sync();
  }, 30000);
})();
