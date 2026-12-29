// The download button, the version line and the release notes, from latest.json beside this page: the
// same file the app reads to tell a newer BoothSync is out (desktop/scripts/write-feed.js writes it).
// Without latest.json (or without scripts) both buttons still work: they go to the latest release's page.
"use strict";

/** A .dmg's size as the Finder says it: "556 MB", "1.2 GB" (decimal units). */
function formatSize(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return "";
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)} GB`;
  return `${Math.max(1, Math.round(n / 1e6))} MB`;
}

/** ["Version 0.1.0", "Apple silicon", "macOS 13 or later", "556 MB"]; without a feed, the Mac it needs. */
function metaParts(feed) {
  const parts = ["Apple silicon", "macOS 13 or later"];
  if (feed && typeof feed.version === "string") parts.unshift(`Version ${feed.version}`);
  const size = formatSize(feed && feed.size);
  if (size) parts.push(size);
  return parts;
}
const metaLine = (feed) => metaParts(feed).join(" · ");

/** The line under each download button, each part kept whole when it wraps on a phone. */
function showMeta(feed) {
  for (const meta of document.querySelectorAll("#meta, [data-meta]")) {
    meta.replaceChildren();
    metaParts(feed).forEach((part, i) => {
      if (i) meta.append(" · ");
      meta.append(Object.assign(document.createElement("span"), { className: "nowrap", textContent: part }));
    });
  }
}

/** The .dmg's SHA-256 from the feed (64 hex characters, lower case), or "" when it has none. */
function checksumOf(feed) {
  const sha = feed && typeof feed.sha256 === "string" ? feed.sha256.trim().toLowerCase() : "";
  return /^[0-9a-f]{64}$/.test(sha) ? sha : "";
}

/** Under the button: the checksum, selected whole on a click, and Copy. */
function showChecksum(feed) {
  const sha = checksumOf(feed);
  const box = document.getElementById("checksum");
  if (!sha || !box) return;
  document.getElementById("checksum-value").textContent = sha;
  const copy = document.getElementById("checksum-copy");
  copy.addEventListener("click", () => {
    const done = (word) => {
      copy.textContent = word;
      setTimeout(() => (copy.textContent = "Copy"), 2000);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(sha).then(() => done("Copied"), () => done("Select it to copy"));
    else done("Select it to copy");
  });
  box.hidden = false;
}

/**
 * The feed's download link, on the releases repo's current name. The feed keeps the old name on purpose
 * (older copies of the app accept only that one, and GitHub redirects it); the page's own buttons don't need it.
 */
function downloadUrl(url) {
  return String(url).replace(/^https:\/\/github\.com\/Aaron-Wickham\/multicut-releases\//, "https://github.com/Aaron-Wickham/boothsync-releases/");
}

/** The feed, when it names a version and an https download. */
function usable(feed) {
  return !!feed && typeof feed.version === "string" && typeof feed.url === "string" && /^https:\/\//.test(feed.url);
}

/**
 * What the visitor is on: "mac", "intel" (a Mac with an Intel chip) or "other". Only Chrome and its relatives say
 * which chip a Mac has (`arch`), so an Intel Mac in Safari or Firefox reads "mac". An iPad calls itself a Mac,
 * but has a touch screen (`touch`: how many fingers).
 */
function deviceKind({ ua = "", touch = 0, arch = "" }) {
  if (!/Macintosh/.test(ua) || touch > 1) return "other";
  return arch === "x86" ? "intel" : "mac";
}

/** What the page says under the download buttons on a device that can't run BoothSync; "" on one that can. */
const deviceNote = (kind) => ({
  intel: "This looks like an Intel Mac. BoothSync needs Apple silicon (M1 or newer).",
  other: "BoothSync is a Mac app. Open this page on your Mac to download it.",
})[kind] || "";

async function thisDevice() {
  const nav = navigator;
  let arch = "";
  try {
    if (nav.userAgentData) arch = (await nav.userAgentData.getHighEntropyValues(["architecture"])).architecture;
  } catch {
    /* it won't say: treated as a Mac that can run it */
  }
  return deviceKind({ ua: nav.userAgent, touch: nav.maxTouchPoints, arch });
}

/** How many of the release's changes show before "more changes" is opened. */
const NOTES_SHOWN = 4;

async function show() {
  const device = await thisDevice();
  for (const el of document.querySelectorAll("[data-device]")) {
    el.textContent = deviceNote(device);
    el.hidden = !el.textContent;
  }
  let feed = null;
  try {
    const res = await fetch("latest.json", { cache: "no-cache" });
    if (res.ok) feed = await res.json();
  } catch {
    /* no feed: the buttons keep their link to the latest release's page */
  }
  if (!usable(feed)) return;
  // a phone or a PC keeps the link to the release's page: a tap there shouldn't fetch a 120 MB Mac disk image
  if (device !== "other") for (const id of ["download", "download-2"]) document.getElementById(id).href = downloadUrl(feed.url);
  showMeta(feed);
  showChecksum(feed);
  const items = noteItems(feed);
  if (items.length) {
    document.getElementById("notes-title").textContent = `What's new in ${feed.version}`;
    const row = (t) => Object.assign(document.createElement("li"), { textContent: t });
    const rest = items.slice(NOTES_SHOWN);
    document.getElementById("notes-list").replaceChildren(...items.slice(0, NOTES_SHOWN).map(row));
    document.getElementById("notes-rest").replaceChildren(...rest.map(row));
    document.getElementById("notes-more-label").textContent = `${rest.length} more ${rest.length === 1 ? "change" : "changes"}`;
    document.getElementById("notes-more").hidden = !rest.length;
    for (const el of document.querySelectorAll("[data-notes]")) el.hidden = false;
  }
}

/** The release's notes, one line per change: the feed's `items` (the same list as its release and the
 * app's What's New), else its one-line `notes`. */
function noteItems(feed) {
  if (Array.isArray(feed.items)) return feed.items.filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim());
  return typeof feed.notes === "string" && feed.notes.trim() ? [feed.notes.trim()] : [];
}

/** m:ss, for the set strip's scale and song names. */
function clock(s) {
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

/** A song's name, or "Song 3" when the set has no tracklist (its name is null). */
const songName = (song, i) => (typeof song.name === "string" && song.name.trim()) || `Song ${i + 1}`;

/**
 * The set strip: a real set's songs as alternating bands and its drops as red lines, from shots/set.json
 * (the same capture as the images, so it changes with them). Positions are fractions of the set's length.
 */
function setStrip(set) {
  if (!set || !(set.duration > 0)) return null;
  const x = (t) => Math.max(0, Math.min(1000, (t / set.duration) * 1000));
  const songs = (set.songs || []).map((s, i) => ({ x0: x(s.start), x1: x(s.end), cls: i % 2 ? "song-b" : "song-a", title: `${clock(s.start)} ${songName(s, i)}` }));
  const drops = (set.drops || []).map((t) => ({ x: x(t), title: `Drop at ${clock(t)}` }));
  const ticks = [];
  for (let m = 0; m * 60 <= set.duration; m += 10) ticks.push({ pct: (m * 60 / set.duration) * 100, label: `${m}:00` });
  return { songs, drops, ticks };
}

function drawSet(set) {
  const strip = setStrip(set);
  if (!strip) return;
  const NS = "http://www.w3.org/2000/svg";
  const el = (name, attrs, title) => {
    const n = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    if (title) n.append(Object.assign(document.createElementNS(NS, "title"), { textContent: title }));
    return n;
  };
  const svg = el("svg", { viewBox: "0 0 1000 100", preserveAspectRatio: "none", "aria-hidden": "true" });
  for (const s of strip.songs) svg.append(el("rect", { x: s.x0, y: 0, width: Math.max(0, s.x1 - s.x0), height: 100, class: s.cls }, s.title));
  const box = document.getElementById("strip");
  // each drop turns red as the playhead passes it, once (site.css, .strip). Set through the DOM, not a style
  // attribute: the page's security policy allows no inline styles.
  const drops = strip.drops.map((d) => {
    const line = Object.assign(document.createElement("span"), { className: "strip-drop", title: d.title });
    line.style.left = `${d.x / 10}%`;
    line.style.setProperty("--at", String(d.x / 1000));
    return line;
  });
  box.replaceChildren(svg, ...drops, Object.assign(document.createElement("span"), { className: "strip-head" }));
  sweepOnce(box);
  document.getElementById("strip-scale").replaceChildren(...strip.ticks.map((t) => {
    const span = Object.assign(document.createElement("span"), { textContent: t.label });
    span.style.left = `${t.pct}%`;
    return span;
  }));
  // what a screen reader hears for the strip: the same numbers as the facts beside it
  box.setAttribute("aria-label", stripLabel(set));
  const caption = document.getElementById("set-caption");
  const words = setCaption(set);
  if (caption && words) caption.textContent = words;
  const facts = document.getElementById("set-facts");
  if (facts) facts.replaceChildren(...setFacts(set).map((p) => Object.assign(document.createElement("span"), { textContent: p })));
}

/** The playhead crosses the strip once, the first time it is on screen. Not for people who asked for less
 * motion, or in a browser that can't tell what is on screen: they see the drops red from the start. */
function sweepOnce(box) {
  if (reducedMotion() || !("IntersectionObserver" in window)) return;
  box.classList.add("waiting");
  const seen = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    seen.disconnect();
    box.classList.replace("waiting", "sweep");
  }, { threshold: 0.6 });
  seen.observe(box);
}

/** A phone or tablet, or a visitor who asked to save data: no video starts by itself, so none is downloaded unasked. */
const savesData = () => !!((navigator.connection && navigator.connection.saveData) || (window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse), (max-width: 640px)").matches));

const reducedMotion = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

/** The facts beside the strip: the set's name, length, songs, drops and tempo. */
function setFacts(set) {
  return [set.name || "", clock(set.duration), `${(set.songs || []).length} songs`, `${(set.drops || []).length} drops`, set.bpm ? `${set.bpm} BPM` : ""].filter(Boolean);
}

/** The strip in words, from the same set as the facts (so the two never disagree). */
function stripLabel(set) {
  return `The set's ${(set.songs || []).length} songs as a strip across its ${Math.floor(set.duration / 60)} minutes, with its ${(set.drops || []).length} drops marked.`;
}

/** The strip's caption from the set's own numbers: how long the analysis took and how many cuts it made. */
function setCaption(set) {
  if (!set || !(set.analysis_s > 0) || !(set.cuts > 0)) return "";
  const minutes = Math.max(1, Math.ceil(set.analysis_s / 60));
  return `Each red line is a drop. BoothSync found them from the music alone, in under ${minutes} ${minutes === 1 ? "minute" : "minutes"} on an Apple silicon Mac, then made ${set.cuts} cuts.`;
}

async function showSet() {
  try {
    const res = await fetch("shots/set.json", { cache: "no-cache" });
    if (res.ok) drawSet(await res.json());
  } catch {
    /* the strip stays as the page drew it: the facts above it still read right */
  }
}

/**
 * Should a video be playing? Only while it is on screen and no other video is (`held`), and never against the
 * visitor's wishes: not after they paused it, and only once they press Play when it waits for that
 * (`waits`: the finished clip) or when they asked for less motion.
 */
function videoShouldPlay({ visible, paused, reducedMotion, started, waits, held }) {
  if (!visible || paused || held) return false;
  return !!started || !(reducedMotion || waits);
}

/** Every video on the page. One plays at a time: starting one stops the others. */
const players = [];

/**
 * A video with its Play/Pause and Sound buttons, there for everyone. Nothing of it is fetched until it plays,
 * and it pauses when it leaves the screen. Without scripts the browser's own controls stay (the `controls`
 * attribute in the page). `waits`: it never starts by itself, nor again when it comes back on screen.
 */
function player({ videoId, controlsId, toggleId, soundId, waits = false }) {
  const video = document.getElementById(videoId);
  const controls = document.getElementById(controlsId);
  const toggle = document.getElementById(toggleId);
  const sound = document.getElementById(soundId);
  if (!video || !controls || !toggle || !sound) return null;
  const state = {
    visible: false,
    paused: false, // the visitor pressed Pause
    started: false, // the visitor pressed Play
    held: false, // another video is playing
    waits,
    reducedMotion: reducedMotion(),
  };
  const me = { video, state };
  players.push(me);
  const others = () => players.filter((p) => p !== me);
  me.apply = () => {
    if (!videoShouldPlay(state)) return video.pause();
    for (const other of others()) {
      Object.assign(other.state, { held: true, started: false });
      other.apply();
    }
    video.play().catch(() => {});
  };
  me.start = () => {
    Object.assign(state, { paused: false, started: true, visible: true, held: false });
    me.apply();
  };
  video.controls = false;
  controls.hidden = false;
  sound.removeAttribute("aria-pressed"); // its words change instead: both together read "Sound off, pressed" with the sound on
  const label = () => {
    toggle.textContent = video.paused ? "Play" : "Pause";
  };
  video.addEventListener("play", label);
  video.addEventListener("pause", () => {
    label();
    if (!video.paused) return; // started again since
    // the others may go on by themselves again, where they would have
    for (const other of others()) {
      if (!other.state.held) continue;
      other.state.held = false;
      other.apply();
    }
  });
  const press = () => {
    if (video.paused) return me.start();
    state.paused = true;
    me.apply();
  };
  toggle.addEventListener("click", press);
  if (waits) video.addEventListener("click", press);
  sound.addEventListener("click", () => {
    video.muted = !video.muted;
    sound.textContent = video.muted ? "Sound on" : "Sound off";
  });
  me.sound = sound;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      state.visible = entries[entries.length - 1].isIntersecting;
      if (waits && !state.visible) state.started = false;
      me.apply();
    }, { threshold: 0.25 }).observe(video);
  } else {
    state.visible = true;
    me.apply();
  }
  label();
  return me;
}

function watch() {
  const drop = player({ videoId: "drop-video", controlsId: "video-controls", toggleId: "playpause", soundId: "sound", waits: savesData() });
  player({ videoId: "result-video", controlsId: "result-controls", toggleId: "result-playpause", soundId: "result-sound", waits: true });
  // "Watch a drop with sound": to the video, from its start, playing with its sound on
  const link = document.getElementById("watch");
  if (!drop || !link) return;
  link.addEventListener("click", () => {
    if (drop.video.readyState > 0) drop.video.currentTime = 0;
    if (drop.video.muted) drop.sound.click();
    drop.start();
  });
}

/** Where in the set a moment of the drop video is, as a camera's clock shows it: "00:10:53". */
function setClock(start, at) {
  const t = Math.max(0, Math.floor(Number(start) + Number(at)));
  return Number.isFinite(t) ? [t / 3600, (t / 60) % 60, t % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":") : "";
}

/** A camera's tag as the app names it: "GOPRO 1 / Wide" (site.css sets it in capitals); "" without a label. */
const camTag = (shot) => (shot && shot.label ? [shot.label, shot.role].filter(Boolean).join(" / ") : "");

/** The set's own time while the drop plays: `start` is the video's first moment in the set. */
function runClock(start) {
  const video = document.getElementById("drop-video");
  const out = document.getElementById("timecode");
  if (!video || !out || !(start >= 0)) return;
  const tick = () => (out.textContent = setClock(start, video.currentTime));
  video.addEventListener("timeupdate", tick);
  tick();
}

/** What the pictures say of themselves (shots/shots.json, from the same capture): the clock over the drop, each camera's name. */
async function showShots() {
  try {
    const res = await fetch("shots/shots.json", { cache: "no-cache" });
    if (!res.ok) return;
    const { shots } = await res.json();
    const named = (name) => shots.find((s) => s.name === name);
    runClock((named("drop") || {}).start);
    for (const n of [1, 2, 3]) {
      const tag = document.getElementById(`cam-${n}-tag`);
      const words = camTag(named(`cam-${n}`));
      if (tag && words) tag.textContent = words;
    }
  } catch {
    /* the clock and the names stay as written in the page */
  }
}

/** Which step an arrow key (or Home, End) moves to in the row of step names; -1 for any other key. */
function nextStep(key, at, count) {
  if (key === "ArrowRight" || key === "ArrowDown") return (at + 1) % count;
  if (key === "ArrowLeft" || key === "ArrowUp") return (at - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return -1;
}

/**
 * How it works: the page has all eight steps one under the other; here they become a row of step names over
 * one large screen. When the section comes near, the step on screen and the next one load; the others load when they
 * are about to be picked (the pointer or the keyboard is on their name).
 */
function steps() {
  const list = document.getElementById("steps");
  const row = document.getElementById("step-tabs");
  if (!list || !row) return;
  const panels = [...list.children];
  const tabs = panels.map((panel) => {
    const tab = Object.assign(document.createElement("button"), { type: "button", className: "tab", id: `${panel.id}-tab`, textContent: panel.querySelector("h3").textContent });
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panel.id);
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    return tab;
  });
  let near = false;
  const load = (at) => {
    for (const panel of near ? panels.slice(at, at + 2) : []) for (const img of panel.querySelectorAll("img")) img.loading = "eager";
  };
  const pick = (at) => {
    load(at);
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === at));
      tab.tabIndex = i === at ? 0 : -1;
      panels[i].hidden = i !== at;
    });
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => pick(i));
    for (const about of ["pointerenter", "focus"]) tab.addEventListener(about, () => load(i));
    tab.addEventListener("keydown", (e) => {
      const to = nextStep(e.key, i, tabs.length);
      if (to < 0) return;
      e.preventDefault();
      pick(to);
      tabs[to].focus();
    });
  });
  list.setAttribute("role", "presentation");
  list.classList.add("one-at-a-time");
  row.replaceChildren(...tabs);
  row.hidden = false;
  pick(0);
  const start = () => {
    near = true;
    load(tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true"));
  };
  if (!("IntersectionObserver" in window)) return start();
  const seen = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    seen.disconnect();
    start();
  }, { rootMargin: "600px" });
  seen.observe(list);
}

if (typeof module !== "undefined") module.exports = { camTag, checksumOf, clock, deviceKind, deviceNote, downloadUrl, formatSize, metaLine, nextStep, noteItems, setCaption, setClock, setFacts, setStrip, stripLabel, usable, videoShouldPlay };
else {
  show();
  showSet();
  watch();
  steps();
  showShots();
}
