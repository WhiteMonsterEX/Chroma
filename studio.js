"use strict";
const $ = (id) => document.getElementById(id),
  body = document.body,
  video = document.querySelector("video"),
  main = document.querySelector("main"),
  dialog = document.querySelector("dialog");
const icons = {
  start:
    "M3 6H7L9 3H15L17 6H21Q23 6 23 8V18Q23 20 21 20H3Q1 20 1 18V8Q1 6 3 6 M16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13",
  replace:
    "M5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19V5Q3 3 5 3 M3 17L9 11L15 17M12 14L16 10L21 15M10 8A1 1 0 1 1 8 8A1 1 0 1 1 10 8",
  adjust:
    "M3 7H7M11 7H21M3 17H13M17 17H21M11 7A2 2 0 1 1 7 7A2 2 0 1 1 11 7M17 17A2 2 0 1 1 13 17A2 2 0 1 1 17 17",
  sketch: "M3 21L4 16L17 3Q18 2 19 3L21 5Q22 6 21 7L8 20ZM14 6L18 10M13 21H21",
  grid: "M4 4H20V20H4ZM4 12H20M12 4V20",
  ghost: "M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12",
  lock: "M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 15V17",
  focusMode: "M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15",
  settings:
    "M9 5L10 2H14L15 5L18 6L21 6L23 10L20 12L21 16L18 20L15 19L14 22H10L9 19L6 18L3 18L1 14L4 12L3 8L6 4ZM16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12",
  close: "M6 6L18 18M6 18L18 6",
  swap: "M3 10Q7 0 18 6L21 10M21 4V10H15M21 14Q17 24 6 18L3 14M3 20V14H9",
};
icons.browse = icons.add = icons.replace;
for (const [id, path] of Object.entries(icons)) {
  const b = $(id);
  if (b.title) b.setAttribute("aria-label", b.title);
  b.insertAdjacentHTML(
    "afterbegin",
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
      path +
      '"/></svg>',
  );
}
// Woven spectral loop
function art(canvas, icon = false) {
  const c = canvas.getContext("2d"),
    pi = Math.PI;
  if (icon) {
    c.fillStyle = "#101116";
    c.fillRect(0, 0, 512, 512);
  }
  c.translate(canvas.width / 2, canvas.height / 2);
  if (icon) c.scale(0.86, 0.86);
  const g = c.createLinearGradient(-260, 120, 255, -100);
  [
    "#8ce9db",
    "#69e8ec",
    "#8f8aff",
    "#ce94ff",
    "#ee9bd9",
    "#f6d9a5",
    "#8ce9db",
  ].forEach((v, i) => g.addColorStop(i / 6, v));
  c.strokeStyle = g;
  for (let k = 0; k < 100; k++) {
    let t = k / 99;
    c.beginPath();
    for (let j = 0; j <= 480; j++) {
      const a = (icon ? 0.22 : 0) + (j / 480) * (icon ? 1.56 : 2) * pi;
      const r = 182 + 65 * Math.cos(3 * a + t * 3.8) + 32 * t;
      const x = icon ? (165 + 62 * t) * Math.cos(a) : 1.42 * r * Math.cos(a);
      const y = icon
        ? (165 + 62 * t) * Math.sin(a)
        : 0.81 * r * Math.sin(a) - 0.21 * x;
      c.lineTo(x, y);
    }
    c.globalAlpha = icon ? 1 : 0.35 + 0.52 * Math.pow(Math.cos(t * pi), 4);
    c.lineWidth = icon ? 2 : 1.35;
    c.stroke();
  }
}
art($("ribbon"));
const initial = {
  x: 0,
  y: 0,
  angle: 0,
  scale: 100,
  horizontal: false,
  vertical: false,
};
const defaults = {
  ...initial,
  opacity: 50,
  grid: false,
  divisions: 6,
  awake: true,
  lock: false,
  sketch: false,
};
let s = { ...defaults },
  file = null,
  ghost = false,
  stream,
  wake,
  timer,
  db,
  dirty = false,
  revision = 0;
const frame = $("frame"),
  photo = $("photo"),
  edges = $("edges"),
  points = new Map();
function notify(message) {
  $("toast").textContent = message;
  $("toast").hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").hidden = true), 3800);
}
function render() {
  const live = !!stream;
  body.classList.toggle("live", live);
  body.classList.toggle("loaded", !!file);
  $("welcome").hidden = live || !!file;
  $("add").hidden = !live || !!file;
  $("camera").lastElementChild.textContent = live
    ? "Camera on"
    : file
      ? "Start camera"
      : "Camera off";
  $("swap").hidden = !live;
  for (const id of ["lock", "adjust", "ghost", "sketch", "opacity"])
    $(id).disabled = !file || (id === "adjust" && s.lock);
  for (const id of [
    "horizontal",
    "vertical",
    "sketch",
    "grid",
    "lock",
    "ghost",
    "focusMode",
  ])
    $(id).setAttribute(
      "aria-pressed",
      id === "ghost"
        ? ghost
        : id === "focusMode"
          ? body.classList.contains("compact")
          : s[id],
    );
  for (const id of ["opacity", "scale", "angle", "divisions"]) {
    $(id).value = Math.round(s[id]);
    $(id).nextElementSibling.value =
      $(id).value + (id === "angle" ? "°" : id === "divisions" ? "" : "%");
  }
  $("awake").checked = s.awake;
  layout();
}
function layout() {
  let w = main.clientWidth,
    h = main.clientHeight;
  if (stream && video.videoWidth) {
    const ratio = video.videoWidth / video.videoHeight;
    w = Math.min(w, h * ratio);
    h = w / ratio;
  }
  frame.style.width = w + "px";
  frame.style.height = h + "px";
  $("lines").hidden = !s.grid;
  $("lines").style.backgroundSize =
    Math.min(w, h) / s.divisions + "px " + Math.min(w, h) / s.divisions + "px";
  photo.hidden = !file || ghost || s.sketch;
  edges.hidden = !file || ghost || !s.sketch;
  if (!file) return;
  const el = s.sketch ? edges : photo;
  Object.assign(el.style, {
    width:
      (0.85 *
        Math.min(w, (h * photo.naturalWidth) / photo.naturalHeight) *
        s.scale) /
        100 +
      "px",
    left: 50 + s.x * 100 + "%",
    top: 50 + s.y * 100 + "%",
    opacity: s.opacity / 100,
    transform:
      "translate(-50%,-50%) rotate(" +
      s.angle +
      "deg) scale(" +
      (s.horizontal ? -1 : 1) +
      "," +
      (s.vertical ? -1 : 1) +
      ")",
  });
}
new ResizeObserver(() => {
  points.clear();
  layout();
}).observe(main);
video.onresize = layout;
function save() {
  if (!db) return;
  const store = db.transaction("sessions", "readwrite").objectStore("sessions");
  store.put(s, "state");
  if (dirty) {
    if (file) store.put(file, "image");
    else store.delete("image");
    dirty = false;
  }
}
function update() {
  revision++;
  render();
  save();
}
function outline() {
  const factor = Math.min(
    1,
    2400 / Math.max(photo.naturalWidth, photo.naturalHeight),
  );
  const w = (edges.width = Math.max(1, (photo.naturalWidth * factor) | 0)),
    h = (edges.height = Math.max(1, (photo.naturalHeight * factor) | 0));
  const c = edges.getContext("2d");
  c.fillStyle = "white";
  c.fillRect(0, 0, w, h);
  c.drawImage(photo, 0, 0, w, h);
  const im = c.getImageData(0, 0, w, h),
    a = im.data,
    l = new Uint8Array(w * h);
  for (let i = 0; i < l.length; i++)
    l[i] = (a[i * 4] + 2 * a[i * 4 + 1] + a[i * 4 + 2]) / 4;
  a.fill(0);
  for (let i = w + 1; i < l.length - w - 1; i++) {
    if (i % w === 0 || i % w === w - 1) continue;
    const dx = l[i + 1] - l[i - 1],
      dy = l[i + w] - l[i - w];
    a[4 * i + 3] = (Math.sqrt(dx * dx + dy * dy) - 10) * 5;
  }
  c.putImageData(im, 0, 0);
}
async function load(blob, state) {
  const url = URL.createObjectURL(blob),
    img = new Image(),
    token = ++revision;
  img.src = url;
  try {
    await img.decode();
    if (token !== revision) {
      URL.revokeObjectURL(url);
      return;
    }
    if (photo.src) URL.revokeObjectURL(photo.src);
    photo.src = url;
    file = blob;
    ghost = false;
    points.clear();
    s = state || { ...s, ...initial, lock: false, sketch: false };
    if (s.sketch) outline();
    dirty = !state;
    update();
  } catch {
    notify("Could not load this image. Try a JPEG or PNG.");
  }
}
async function recover() {
  try {
    const req = indexedDB.open("chroma-v1", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("sessions");
    db = await new Promise((ok, no) => {
      req.onsuccess = () => ok(req.result);
      req.onerror = no;
    });
    db.onerror = () => {
      dirty = true;
      notify("Session could not be saved. Check browser storage.");
    };
    if (revision) {
      save();
      return;
    }
    const store = db.transaction("sessions").objectStore("sessions");
    const state = store.get("state"),
      image = store.get("image");
    image.onsuccess = () => {
      if (revision) return;
      const data = { ...defaults, ...state.result };
      if (image.result) load(image.result, data);
      else {
        s = data;
        render();
      }
    };
  } catch {
    notify("Storage unavailable. This session is temporary.");
  }
}
for (const id of ["replace", "browse", "add"])
  $(id).onclick = () => $("file").click();
$("file").onchange = (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (f) load(f);
};
for (const id of ["grid", "lock", "horizontal", "vertical", "sketch"]) {
  $(id).onclick = () => {
    points.clear();
    if (id === "sketch" && !s.sketch) outline();
    s[id] = !s[id];
    update();
  };
}
$("ghost").onclick = () => {
  ghost = !ghost;
  render();
};
$("focusMode").onclick = () => {
  body.classList.toggle("compact");
  render();
};
$("reset").onclick = () => {
  Object.assign(s, initial);
  update();
};
for (const id of ["scale", "angle", "divisions", "opacity"])
  $(id).oninput = (e) => {
    s[id] = +e.target.value;
    update();
  };
function panel(settings) {
  $("heading").textContent = settings ? "Studio settings" : "Adjust image";
  $("prefs").hidden = !settings;
  $("transform").hidden = settings;
  dialog.showModal();
}
$("adjust").onclick = () => panel(false);
$("settings").onclick = () => panel(true);
$("close").onclick = () => dialog.close();
$("clear").onclick = () => {
  if (!confirm("Remove your saved reference and reset all settings?")) return;
  dialog.close();
  points.clear();
  file = null;
  dirty = true;
  ghost = false;
  s = { ...defaults };
  URL.revokeObjectURL(photo.src);
  photo.removeAttribute("src");
  edges.width = 0;
  update();
  power();
};
const clamp = (n) => Math.min(1000, Math.max(5, n));
function gesture() {
  const [a, b] = points.values();
  if (!b) return { ...a, d: 1, r: 0 };
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    d: Math.hypot(a.x - b.x, a.y - b.y) || 1,
    r: Math.atan2(b.y - a.y, b.x - a.x),
  };
}
function move(a, b) {
  const box = frame.getBoundingClientRect(),
    w = box.width,
    h = box.height;
  const x = box.left + w * (0.5 + s.x) - a.x,
    y = box.top + h * (0.5 + s.y) - a.y;
  const r = b.r - a.r,
    z = clamp((s.scale * b.d) / a.d) / s.scale;
  s.x += (b.x - a.x + z * (x * Math.cos(r) - y * Math.sin(r)) - x) / w;
  s.y += (b.y - a.y + z * (x * Math.sin(r) + y * Math.cos(r)) - y) / h;
  s.scale *= z;
  s.angle = ((s.angle + (r * 180) / Math.PI + 540) % 360) - 180;
  render();
}
frame.onpointerdown = (e) => {
  if (!file || s.lock || points.size >= 2) return;
  frame.setPointerCapture(e.pointerId);
  points.set(e.pointerId, { x: e.clientX, y: e.clientY });
};
frame.onpointermove = (e) => {
  if (!points.has(e.pointerId) || s.lock) return;
  const a = gesture();
  points.set(e.pointerId, { x: e.clientX, y: e.clientY });
  move(a, gesture());
};
frame.onlostpointercapture = (e) => {
  if (points.delete(e.pointerId)) save();
};
frame.onwheel = (e) => {
  if (!file || s.lock) return;
  e.preventDefault();
  const a = { x: e.clientX, y: e.clientY, d: 1, r: 0 };
  move(a, { ...a, d: Math.exp(-e.deltaY * 0.002) });
  save();
};
frame.onkeydown = (e) => {
  if (!file || s.lock) return;
  const n = e.shiftKey ? 10 : 1;
  switch (e.key) {
    case "ArrowUp":
      s.y -= n / frame.clientHeight;
      break;
    case "ArrowDown":
      s.y += n / frame.clientHeight;
      break;
    case "ArrowLeft":
      s.x -= n / frame.clientWidth;
      break;
    case "ArrowRight":
      s.x += n / frame.clientWidth;
      break;
    case "+":
    case "=":
      s.scale = clamp(s.scale + n);
      break;
    case "-":
      s.scale = clamp(s.scale - n);
      break;
    default:
      return;
  }
  e.preventDefault();
  update();
};
let wanted = false,
  busy = false,
  lens;
async function power() {
  const active = stream && s.awake && !document.hidden;
  const status = $("power");
  if (!navigator.wakeLock) {
    status.textContent = "Screen wake lock unavailable.";
    return;
  }
  if (!active) {
    wake?.release();
    wake = null;
    status.textContent = s.awake
      ? "Activates when the camera starts."
      : "Using device sleep settings.";
  } else if (!wake) {
    try {
      const handle = await navigator.wakeLock.request("screen");
      if (!stream || document.hidden || !s.awake) {
        handle.release();
        return;
      }
      wake = handle;
      status.textContent = "Screen wake lock active.";
      handle.onrelease = () => {
        if (wake === handle) {
          wake = null;
          status.textContent = "Screen wake lock released by device.";
        }
      };
    } catch {
      status.textContent = "Device declined screen wake lock.";
    }
  }
}
$("awake").onchange = (e) => {
  s.awake = e.target.checked;
  update();
  power();
};
function stop() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  video.srcObject = null;
  power();
  render();
}
async function start(id) {
  if (busy) return;
  if (!navigator.mediaDevices?.getUserMedia)
    return notify("Open Chroma over HTTPS in a camera-enabled browser.");
  busy = true;
  wanted = true;
  stop();
  try {
    const constraints = {
      width: { ideal: 3840 },
      height: { ideal: 2160 },
      ...(id
        ? { deviceId: { exact: id } }
        : { facingMode: { ideal: "environment" } }),
    };
    stream = await navigator.mediaDevices.getUserMedia({
      video: constraints,
      audio: false,
    });
    if (document.hidden) {
      stop();
      return;
    }
    const track = stream.getVideoTracks()[0];
    lens = track.getSettings().deviceId;
    track.onended = () => {
      if (stream?.getVideoTracks()[0] === track) {
        stop();
        notify("Camera interrupted. Tap to restart.");
      }
    };
    track.onmute = () => notify("Camera paused by device.");
    track.onunmute = () =>
      video.play().catch(() => notify("Restart the camera to resume."));
    video.srcObject = stream;
    await video.play();
    render();
    power();
  } catch (err) {
    stop();
    lens = null;
    if (!document.hidden) wanted = false;
    notify(
      {
        NotSupportedError:
          "Camera capture unsupported here. Try Safari or Chrome.",
        NotAllowedError:
          "Camera blocked. Allow camera access in site settings and retry.",
        NotFoundError: "No camera found. Connect one and try again.",
      }[err.name] || "Camera unavailable. Close other camera apps and retry.",
    );
  } finally {
    busy = false;
  }
}
$("camera").onclick = $("start").onclick = () => {
  if (stream) {
    wanted = false;
    stop();
  } else start(lens);
};
$("swap").onclick = async () => {
  try {
    const list = (await navigator.mediaDevices.enumerateDevices()).filter(
      (d) => d.kind === "videoinput",
    );
    if (list.length < 2) return notify("Only one camera available.");
    start(
      list[(list.findIndex((d) => d.deviceId === lens) + 1) % list.length]
        .deviceId,
    );
  } catch {
    notify("Cannot list cameras in this browser.");
  }
};
document.onvisibilitychange = () => {
  if (document.hidden) {
    if (points.size) save();
    stop();
  } else if (wanted && !stream) start(lens);
};
render();
recover();
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => notify("Offline mode unavailable."));
