/* Slate home screen */
(function () {
  "use strict";

  // ---------- Helpers ----------
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function parse(s, d) { try { var v = JSON.parse(s); return v == null ? d : v; } catch (e) { return d; } }

  // ---------- Icons (original line/solid glyphs, 24x24) ----------
  var P = {
    airplane: '<path fill="currentColor" d="M21 15.6v-1.8l-7.6-4.9V4a1.4 1.4 0 0 0-2.8 0v4.9L3 13.8v1.8l7.6-2.4V18l-2 1.5v1.4l3.4-1 3.4 1v-1.4l-2-1.5v-4.8z"/>',
    wifi: '<path fill="none" stroke-width="2.2" stroke-linecap="round" d="M2.8 9.2a13.2 13.2 0 0 1 18.4 0M5.8 12.4a8.9 8.9 0 0 1 12.4 0M8.9 15.6a4.5 4.5 0 0 1 6.2 0"/><circle fill="currentColor" cx="12" cy="18.8" r="1.7"/>',
    bt: '<path fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M7 7.2l10 9.6-5 4.4V2.8l5 4.4-10 9.6"/>',
    moon: '<path fill="currentColor" d="M20.6 14.6A8.6 8.6 0 1 1 9.4 3.4a7.1 7.1 0 0 0 11.2 11.2z"/>',
    rotlock: '<rect fill="currentColor" x="8.6" y="11" width="6.8" height="5.6" rx="1.2"/><path fill="none" stroke-width="1.6" d="M10.1 11V9.6a1.9 1.9 0 0 1 3.8 0V11"/><path fill="none" stroke-width="1.9" stroke-linecap="round" d="M19.6 12.4a7.6 7.6 0 1 1-2.3-5.6"/><path fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M17.8 3.4v3.6h-3.6"/>',
    torch: '<path fill="currentColor" d="M7.5 2.5h9v3.2l-2.3 3.4v11.4c0 .8-.6 1.5-1.4 1.5h-1.6c-.8 0-1.4-.7-1.4-1.5V9.1L7.5 5.7z"/><circle cx="12" cy="13" r="1.2" fill="#000" fill-opacity=".35"/>',
    timer: '<circle fill="none" stroke-width="2" cx="12" cy="13.4" r="7.8"/><path fill="none" stroke-width="2" stroke-linecap="round" d="M12 13.4V9M9.6 2.6h4.8"/>',
    camera: '<path fill="none" stroke-width="1.9" stroke-linejoin="round" d="M3.5 8.6c0-.9.7-1.6 1.6-1.6h2.6l1.6-2.2h5.4l1.6 2.2h2.6c.9 0 1.6.7 1.6 1.6v9.2c0 .9-.7 1.6-1.6 1.6H5.1c-.9 0-1.6-.7-1.6-1.6z"/><circle fill="none" stroke-width="1.9" cx="12" cy="13" r="3.4"/>',
    calc: '<rect fill="none" stroke-width="1.8" x="5" y="2.6" width="14" height="18.8" rx="2.6"/><path fill="none" stroke-width="1.8" stroke-linecap="round" d="M8.2 6.6h7.6"/><g fill="currentColor"><circle cx="8.6" cy="11" r="1.1"/><circle cx="12" cy="11" r="1.1"/><circle cx="15.4" cy="11" r="1.1"/><circle cx="8.6" cy="14.4" r="1.1"/><circle cx="12" cy="14.4" r="1.1"/><circle cx="15.4" cy="14.4" r="1.1"/><circle cx="8.6" cy="17.8" r="1.1"/><circle cx="12" cy="17.8" r="1.1"/><circle cx="15.4" cy="17.8" r="1.1"/></g>',
    gear: '<circle fill="none" stroke-width="1.8" cx="12" cy="12" r="3"/><path fill="none" stroke-width="1.8" stroke-linejoin="round" d="M12 2.8l1.5 2.3 2.7-.6.6 2.7 2.3 1.5-1.2 2.5 1.2 2.5-2.3 1.5-.6 2.7-2.7-.6L12 21.2l-1.5-2.3-2.7.6-.6-2.7-2.3-1.5 1.2-2.5-1.2-2.5 2.3-1.5.6-2.7 2.7.6z"/>',
    sliders: '<path fill="none" stroke-width="1.9" stroke-linecap="round" d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle fill="none" stroke-width="1.9" cx="16" cy="7" r="2.2"/><circle fill="none" stroke-width="1.9" cx="8" cy="17" r="2.2"/>',
    apps: '<g fill="currentColor"><rect x="3.5" y="3.5" width="7" height="7" rx="2.2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2.2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2.2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2.2"/></g>',
    sun: '<circle fill="currentColor" cx="12" cy="12" r="4.2"/><path fill="none" stroke-width="2" stroke-linecap="round" d="M12 2.6v1.8M12 19.6v1.8M2.6 12h1.8M19.6 12h1.8M5.4 5.4l1.3 1.3M17.3 17.3l1.3 1.3M5.4 18.6l1.3-1.3M17.3 6.7l1.3-1.3"/>',
    speaker: '<path fill="currentColor" d="M3.8 9.4h3.4L12 5.4v13.2l-4.8-4H3.8z"/><path fill="none" stroke-width="1.9" stroke-linecap="round" d="M15.4 9.2a4 4 0 0 1 0 5.6M18 6.6a7.6 7.6 0 0 1 0 10.8"/>',
    play: '<path fill="currentColor" d="M7 4.6v14.8c0 .8.9 1.3 1.6.8l11-7.4c.6-.4.6-1.2 0-1.6l-11-7.4C7.9 3.3 7 3.8 7 4.6z"/>',
    pause: '<rect fill="currentColor" x="6" y="4.5" width="4.2" height="15" rx="1.2"/><rect fill="currentColor" x="13.8" y="4.5" width="4.2" height="15" rx="1.2"/>',
    next: '<path fill="currentColor" d="M2.5 6.8v10.4c0 .7.8 1.1 1.4.7l7.1-5.2c.5-.4.5-1 0-1.4L3.9 6.1c-.6-.4-1.4 0-1.4.7zM12 6.8v10.4c0 .7.8 1.1 1.4.7l7.1-5.2c.5-.4.5-1 0-1.4l-7.1-5.2c-.6-.4-1.4 0-1.4.7z"/>',
    prev: '<path fill="currentColor" d="M21.5 6.8v10.4c0 .7-.8 1.1-1.4.7L13 12.7c-.5-.4-.5-1 0-1.4l7.1-5.2c.6-.4 1.4 0 1.4.7zM12 6.8v10.4c0 .7-.8 1.1-1.4.7L3.5 12.7c-.5-.4-.5-1 0-1.4l7.1-5.2c.6-.4 1.4 0 1.4.7z"/>',
    search: '<circle fill="none" stroke-width="2.2" cx="10.8" cy="10.8" r="6.6"/><path fill="none" stroke-width="2.2" stroke-linecap="round" d="M15.8 15.8l4.6 4.6"/>',
    sparkle: '<path fill="currentColor" d="M11 3.5l1.7 4.9 4.9 1.7-4.9 1.7L11 16.7l-1.7-4.9-4.9-1.7 4.9-1.7z"/><path fill="currentColor" d="M18.2 14.6l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8z"/>',
    globe: '<circle fill="none" stroke-width="1.8" cx="12" cy="12" r="8.6"/><path fill="none" stroke-width="1.6" d="M3.4 12h17.2M12 3.4c2.4 2.4 3.6 5.3 3.6 8.6s-1.2 6.2-3.6 8.6c-2.4-2.4-3.6-5.3-3.6-8.6S9.6 5.8 12 3.4z"/>',
    plus: '<path fill="none" stroke-width="2.4" stroke-linecap="round" d="M12 5v14M5 12h14"/>',
    x: '<path fill="none" stroke-width="2.6" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/>',
    info: '<circle fill="none" stroke-width="1.8" cx="12" cy="12" r="8.6"/><path fill="none" stroke-width="2" stroke-linecap="round" d="M12 11v5.4"/><circle fill="currentColor" cx="12" cy="7.8" r="1.2"/>',
    minusc: '<circle fill="none" stroke-width="1.8" cx="12" cy="12" r="8.6"/><path fill="none" stroke-width="2" stroke-linecap="round" d="M8 12h8"/>',
    plusc: '<circle fill="none" stroke-width="1.8" cx="12" cy="12" r="8.6"/><path fill="none" stroke-width="2" stroke-linecap="round" d="M8 12h8M12 8v8"/>',
    trash: '<path fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4.5 6.5h15M9.5 6.5V4.6h5v1.9M6.5 6.5l.9 12.6c.1 1 .9 1.7 1.8 1.7h5.6c1 0 1.7-.7 1.8-1.7l.9-12.6"/>',
    chevron: '<path fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M9 5.5l6.5 6.5L9 18.5"/>',
    arrow: '<path fill="currentColor" d="M21 3L3 10.6l7.4 3 3 7.4z"/>',
    bolt: '<path fill="currentColor" d="M13.6 2.4L5 13.6h6.1l-1.5 8 8.6-11.2h-6.1z"/>',
    tablet: '<rect fill="none" stroke-width="1.8" x="4.5" y="2.8" width="15" height="18.4" rx="2.8"/><path fill="none" stroke-width="1.8" stroke-linecap="round" d="M10.4 18h3.2"/>',
    note: '<path fill="currentColor" d="M9 18.2V6.4l11-2.4v11.4"/><path fill="none" stroke="currentColor" stroke-width="1.8" d="M9 18.2V6.4l11-2.4v11.4"/><circle fill="currentColor" cx="6.6" cy="18.2" r="2.6"/><circle fill="currentColor" cx="17.6" cy="15.4" r="2.6"/>',
    bell: '<path fill="none" stroke-width="1.8" stroke-linejoin="round" d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5zM10 20.5a2 2 0 0 0 4 0"/>'
  };
  function I(name) { return '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="0">' + (P[name] || "") + "</svg>"; }

  // ---------- Native bridge (with a browser stand-in for previews) ----------
  var A = window.Android || makeMock();
  function call(fn) {
    try { return A[fn] ? A[fn].apply(A, Array.prototype.slice.call(arguments, 1)) : undefined; } catch (e) { return undefined; }
  }

  function makeMock() {
    // Preview-only placeholder artwork: generic symbols, not real app icons.
    var G = {
      globe: '<circle cx="54" cy="54" r="22" fill="none" stroke="#fff" stroke-width="5"/><ellipse cx="54" cy="54" rx="9" ry="22" fill="none" stroke="#fff" stroke-width="4"/><path d="M32 54h44" stroke="#fff" stroke-width="4"/>',
      play: '<path d="M46 38l24 16-24 16z" fill="#fff"/>',
      note: '<g transform="translate(-1.5 3)"><path d="M48 34l26-6v32a8 8 0 1 1-5-7.4V38l-16 4v24a8 8 0 1 1-5-7.4z" fill="#fff"/></g>',
      mail: '<rect x="31" y="39" width="46" height="32" rx="6" fill="#fff"/><path d="M33 42l21 15 21-15" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="4"/>',
      cal: '<rect x="33" y="35" width="42" height="40" rx="7" fill="#fff"/><rect x="33" y="35" width="42" height="10" rx="5" fill="#000" fill-opacity=".25"/>',
      photo: '<rect x="31" y="35" width="46" height="38" rx="7" fill="#fff" fill-opacity=".6"/><path d="M31 67l14-13 10 9 8-6 14 11v3H31z" fill="#fff"/><circle cx="65" cy="46" r="5" fill="#fff"/>',
      bag: '<path d="M35 45h38l-3 30H38z" fill="#fff"/><path d="M45 47v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#fff" stroke-width="4"/>',
      gear: '<circle cx="54" cy="54" r="15" fill="none" stroke="#fff" stroke-width="9" stroke-dasharray="7 4.7"/><circle cx="54" cy="54" r="10" fill="none" stroke="#fff" stroke-width="5"/>',
      cam: '<rect x="31" y="41" width="46" height="31" rx="7" fill="#fff"/><rect x="45" y="35" width="18" height="8" rx="3" fill="#fff"/><circle cx="54" cy="56" r="8" fill="#000" fill-opacity=".45"/>',
      chat: '<path d="M33 41a8 8 0 0 1 8-8h26a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8H50l-11 9v-9a8 8 0 0 1-6-8z" fill="#fff"/>',
      folder: '<path d="M31 41a5 5 0 0 1 5-5h11l5 5h20a5 5 0 0 1 5 5v23a5 5 0 0 1-5 5H36a5 5 0 0 1-5-5z" fill="#fff"/>',
      calc: '<rect x="37" y="31" width="34" height="46" rx="7" fill="#fff"/><rect x="42" y="36" width="24" height="9" rx="2" fill="#000" fill-opacity=".4"/>',
      clock: '<circle cx="54" cy="54" r="21" fill="none" stroke="#fff" stroke-width="5"/><path d="M54 43v12l8 6" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
      pin: '<path d="M54 77s-17-17-17-30a17 17 0 0 1 34 0c0 13-17 30-17 30z" fill="#fff"/><circle cx="54" cy="47" r="6" fill="#000" fill-opacity=".4"/>',
      phone: '<path d="M41 33l8 2 4 10-6 5a29 29 0 0 0 11 11l5-6 10 4 2 8-6 6c-17 0-34-17-34-34z" fill="#fff"/>',
      person: '<circle cx="54" cy="45" r="10" fill="#fff"/><path d="M35 76a19 17 0 0 1 38 0z" fill="#fff"/>',
      pen: '<path d="M39 69l4-13 21-21 9 9-21 21z" fill="#fff"/>',
      cloud: '<path d="M41 69h28a11 11 0 0 0 1-22 15 15 0 0 0-29 3 9.5 9.5 0 0 0 0 19z" fill="#fff"/>',
      video: '<rect x="31" y="41" width="32" height="26" rx="6" fill="#fff"/><path d="M65 50l11-7v22l-11-7z" fill="#fff"/>',
      star: '<path d="M54 31l7 14 15 2-11 11 3 15-14-7-14 7 3-15-11-11 15-2z" fill="#fff"/>',
      book: '<path d="M33 37h16a5 5 0 0 1 5 5v33a5 5 0 0 0-5-5H33zM75 37H59a5 5 0 0 0-5 5v33a5 5 0 0 1 5-5h16z" fill="#fff"/>',
      cart: '<path d="M31 37h8l6 24h24l5-17H43" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><circle cx="48" cy="70" r="4" fill="#fff"/><circle cx="66" cy="70" r="4" fill="#fff"/>'
    };
    var list = [
      ["Books", "book", "#ff9f0a"], ["Calculator", "calc", "#3a3a3c"], ["Calendar", "cal", "#ff453a"], ["Camera", "cam", "#636366"],
      ["ChatGPT", "chat", "#202024"], ["Chrome", "globe", "#30d158"], ["Clock", "clock", "#1c1c1e"], ["Contacts", "person", "#8e8e93"],
      ["Disney+", "star", "#0a3d91"], ["Files", "folder", "#0a84ff"], ["Gallery", "photo", "#ff375f"], ["Gmail", "mail", "#ff453a"],
      ["Google", "globe", "#0a84ff"], ["Maps", "pin", "#34c759"], ["Messages", "chat", "#30d158"], ["Netflix", "video", "#e50914"],
      ["Notes", "pen", "#ffd60a"], ["Phone", "phone", "#30d158"], ["Photos", "photo", "#ff9f0a"], ["Play Store", "play", "#00a37a"],
      ["Prime Video", "video", "#1a98ff"], ["Samsung Notes", "pen", "#ff9f0a"], ["Settings", "gear", "#8e8e93"], ["Shop", "cart", "#5e5ce6"],
      ["Spotify", "note", "#1db954"], ["Weather", "cloud", "#5ac8fa"], ["YouTube", "play", "#ff3b30"], ["YouTube Music", "note", "#ff2d55"],
      ["Zoom", "video", "#2d8cff"]
    ];
    var apps = [], icons = {};
    list.forEach(function (x) {
      var p = "mock." + x[0].toLowerCase().replace(/[^a-z]/g, ""), id = p + "/Main";
      apps.push({ id: id, pkg: p, label: x[0] });
      icons[p] = JSON.stringify({ kind: "full",
        icon: "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="18 18 72 72"><rect x="18" y="18" width="72" height="72" fill="' + x[2] + '"/>' + G[x[1]] + "</svg>") });
    });
    var now = Date.now();
    var notes = [
      { key: "1", pkg: "mock.messages", app: "Messages", title: "Jordan", text: "Running 10 minutes late, save me a seat!", time: now - 2 * 60e3 },
      { key: "2", pkg: "mock.messages", app: "Messages", title: "Jordan", text: "Also grabbing coffee, want one?", time: now - 6 * 60e3 },
      { key: "3", pkg: "mock.calendar", app: "Calendar", title: "Team sync", text: "Today at 8:30 PM · Living room", time: now - 24 * 60e3 },
      { key: "4", pkg: "mock.gmail", app: "Gmail", title: "Your order has shipped", text: "Arriving Tuesday. Track your package any time from your orders page.", time: now - 3 * 3600e3 },
      { key: "5", pkg: "mock.weather", app: "Weather", title: "Rain expected", text: "Light rain starting around 9 PM.", time: now - 5 * 3600e3 }
    ];
    var media = { title: "Midnight Drive", artist: "Neon Avenue", playing: true, app: "Spotify", pkg: "mock.spotify", art: "" };
    var ctl = { wifi: true, wifiLevel: 3, online: true, bt: true, airplane: false, dnd: false, dndAccess: true, rotationLocked: false,
      brightness: .62, volume: .45, torch: false, hasTorch: true, canWrite: true, notifAccess: true };
    function later(fn) { setTimeout(function () { if (window[fn]) window[fn](); }, 30); }
    return {
      getApps: function () { return JSON.stringify(apps); },
      getIcon: function (id) { return icons[id.split("/")[0]] || "{}"; },
      launch: function (id) { toast("Open " + id.split("/")[0].replace("mock.", "")); },
      appInfo: function (p) { toast("App info"); },
      selfPackage: function () { return "app.slate.home"; },
      isDefaultHome: function () { return false; },
      openUrl: function (u) { toast("Open " + u); },
      askChatGPT: function (q) { toast("ChatGPT: " + (q || "open")); },
      openSettings: function () { toast("Android settings"); },
      openHomeSettings: function () { toast("Default home app"); },
      load: function (k) { try { return localStorage.getItem("slate." + k); } catch (e) { return null; } },
      save: function (k, v) { try { localStorage.setItem("slate." + k, v); } catch (e) {} },
      haptic: function () {},
      getInsets: function () { return '{"top":0,"bottom":0}'; },
      setStatusBarHidden: function () {},
      getBattery: function () { return '{"level":84,"charging":false}'; },
      requestLocation: function () { window.onNativeLocation(47.61, -122.33, "Seattle"); },
      notifAccess: function () { return true; },
      getNotifications: function () { return JSON.stringify(notes); },
      openNotification: function () { toast("Open notification"); },
      dismissNotification: function (k) { notes = notes.filter(function (n) { return n.key !== k; }); later("onNotifications"); },
      clearNotifications: function () { notes = []; later("onNotifications"); },
      getMedia: function () { return JSON.stringify(media); },
      mediaAction: function (a) { if (a === "toggle") media.playing = !media.playing; later("onMedia"); },
      getControls: function () { return JSON.stringify(ctl); },
      control: function (n, v) {
        if (n === "brightness" || n === "volume") ctl[n] = v;
        else if (n === "dnd") ctl.dnd = !ctl.dnd;
        else if (n === "rotation") ctl.rotationLocked = !ctl.rotationLocked;
        else if (n === "torch") ctl.torch = !ctl.torch;
        else if (n === "wifi" || n === "bt" || n === "airplane") { ctl[n] = !ctl[n]; }
        else toast(n);
        later("onControls");
      }
    };
  }

  // ---------- Settings & storage ----------
  var store = {
    get: function (k, d) { var v = call("load", k); return v ? parse(v, d) : d; },
    set: function (k, v) { call("save", k, JSON.stringify(v)); }
  };
  var lang = navigator.language || "en-US";
  var settings = Object.assign({
    unit: /^en-(US|LR)|^my/i.test(lang) ? "F" : "C",
    clock: /^en-(US|CA|AU|NZ|PH|IN)/i.test(lang) ? "12" : "24",
    loc: null, ask: "gpt", wall: "aurora", slateSB: true
  }, store.get("settings", {}));
  function saveSettings() { store.set("settings", settings); }

  // ---------- Toast & haptics ----------
  var toastTimer;
  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2300);
  }
  window.toast = toast;
  function haptic() { call("haptic"); }

  // ---------- Wallpapers (original gradients) ----------
  var WALLS = {
    aurora: "radial-gradient(70% 45% at 18% 12%, #3d5afe 0%, rgba(61,90,254,0) 70%), radial-gradient(60% 40% at 88% 28%, #b03ad6 0%, rgba(176,58,214,0) 70%), radial-gradient(80% 50% at 22% 82%, #00a3a3 0%, rgba(0,163,163,0) 70%), radial-gradient(65% 45% at 92% 92%, #ff6a3d 0%, rgba(255,106,61,0) 70%), #0a0c1f",
    sunset: "radial-gradient(75% 45% at 20% 10%, #ff7a45 0%, rgba(255,122,69,0) 70%), radial-gradient(65% 45% at 90% 30%, #ff3d77 0%, rgba(255,61,119,0) 70%), radial-gradient(80% 55% at 15% 90%, #7b2ff7 0%, rgba(123,47,247,0) 70%), radial-gradient(60% 40% at 85% 85%, #ffb547 0%, rgba(255,181,71,0) 70%), #1a0b16",
    ocean: "radial-gradient(75% 45% at 15% 15%, #0057ff 0%, rgba(0,87,255,0) 70%), radial-gradient(65% 45% at 90% 35%, #00c2ff 0%, rgba(0,194,255,0) 70%), radial-gradient(80% 55% at 30% 90%, #003b8f 0%, rgba(0,59,143,0) 70%), radial-gradient(60% 40% at 90% 90%, #00e0b8 0%, rgba(0,224,184,0) 70%), #04101f",
    bloom: "radial-gradient(70% 45% at 20% 15%, #ff5fa2 0%, rgba(255,95,162,0) 70%), radial-gradient(65% 45% at 88% 30%, #ffb86b 0%, rgba(255,184,107,0) 70%), radial-gradient(85% 55% at 25% 88%, #8f5bff 0%, rgba(143,91,255,0) 70%), radial-gradient(55% 40% at 90% 92%, #ff6b6b 0%, rgba(255,107,107,0) 70%), #160b1c",
    graphite: "radial-gradient(80% 55% at 25% 15%, #3c3c44 0%, rgba(60,60,68,0) 70%), radial-gradient(70% 55% at 85% 85%, #2a2a32 0%, rgba(42,42,50,0) 70%), #0c0c0e"
  };
  function applyWall() { $("#wall").style.background = WALLS[settings.wall] || WALLS.aurora; }

  // ---------- Insets & status bar ----------
  var insets = { top: 0, bottom: 0 };
  window.setInsets = function (top, bottom) {
    insets.top = +top || 0; insets.bottom = +bottom || 0;
    var root = document.documentElement.style;
    root.setProperty("--sat", (settings.slateSB ? 0 : insets.top) + "px");
    root.setProperty("--sab", insets.bottom + "px");
    root.setProperty("--sbh", settings.slateSB ? "30px" : "0px");
    scheduleLayout();
  };
  function applyStatusBarSetting() {
    document.body.classList.toggle("no-sb", !settings.slateSB);
    call("setStatusBarHidden", !!settings.slateSB);
    window.setInsets(insets.top, insets.bottom);
  }

  var controls = {};
  function refreshControls() { controls = parse(call("getControls"), {}) || {}; renderStatusIcons(); if (ccOpen()) renderCC(); }
  function renderStatusIcons() {
    var w = $("#sbWifi");
    if (controls.wifi && controls.wifiLevel >= 0) {
      var lv = controls.wifiLevel;
      w.innerHTML = '<svg viewBox="0 0 24 18"><g fill="none" stroke-linecap="round" stroke-width="2.4">' +
        '<path d="M2.4 6.6a13.6 13.6 0 0 1 19.2 0" stroke="#fff" stroke-opacity="' + (lv >= 3 ? 1 : .35) + '"/>' +
        '<path d="M5.6 9.9a9.1 9.1 0 0 1 12.8 0" stroke="#fff" stroke-opacity="' + (lv >= 2 ? 1 : .35) + '"/>' +
        '<path d="M8.8 13.2a4.6 4.6 0 0 1 6.4 0" stroke="#fff" stroke-opacity="' + (lv >= 1 ? 1 : .35) + '"/></g>' +
        '<circle cx="12" cy="16.2" r="1.6" fill="#fff"/></svg>';
    } else if (controls.airplane) {
      w.innerHTML = '<span style="width:15px;height:15px;display:block">' + I("airplane") + "</span>";
    } else {
      w.innerHTML = "";
    }
  }

  // ---------- Time ----------
  var dayFmt = new Intl.DateTimeFormat(undefined, { weekday: "long" });
  var shortDate = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" });
  var longDate = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" });
  var mdDate = new Intl.DateTimeFormat(undefined, { month: "long", day: "numeric" });
  function hm(d) {
    var h = d.getHours(), m = d.getMinutes(), mm = (m < 10 ? "0" : "") + m;
    return settings.clock === "12" ? ((h % 12) || 12) + ":" + mm : (h < 10 ? "0" : "") + h + ":" + mm;
  }
  function updateTime() {
    var d = new Date(), t = hm(d);
    $("#sbTime").textContent = t;
    $("#sbDate").textContent = shortDate.format(d).replace(/,/g, "");
    $("#ncTime").textContent = t;
    $("#ncDate").textContent = longDate.format(d);
    $("#wClock").innerHTML = '<div class="wc-day">' + esc(dayFmt.format(d)) + '</div><div class="wc-time">' + t +
      '</div><div class="wc-date">' + esc(mdDate.format(d)) + "</div>";
  }
  function tick() { updateTime(); setTimeout(tick, 1000 - (Date.now() % 1000) + 5); }

  // ---------- Battery ----------
  var battery = { level: -1, charging: false };
  window.onBattery = function (b) {
    battery = typeof b === "string" ? parse(b, battery) : (b || battery);
    var ok = battery.level >= 0, lvl = ok ? clamp(battery.level, 0, 100) : 0, low = ok && !battery.charging && lvl <= 20;
    $("#sbPct").textContent = ok ? lvl + "%" : "";
    var bat = $("#sbBat");
    bat.querySelector("i").style.width = Math.max(8, lvl) + "%";
    bat.classList.toggle("charging", !!battery.charging);
    bat.classList.toggle("low", low);
    var C = 2 * Math.PI * 42;
    $("#wBattery").innerHTML = '<div class="ring"><svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="42" fill="none" stroke-width="9"/>' +
      '<circle class="bar" cx="50" cy="50" r="42" fill="none" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + C +
      '" stroke-dashoffset="' + C * (1 - lvl / 100) + '" style="stroke:' + (low ? "var(--red)" : "var(--green)") + '"/></svg>' +
      '<div class="mid">' + I(battery.charging ? "bolt" : "tablet") + '</div></div><div class="wb-pct">' + (ok ? lvl + "%" : "--") + "</div>";
  };

  // ---------- Weather ----------
  var Y = "#ffd60a", W = "#fff", BL = "#64d2ff";
  var CLOUD = "M7 17h9.5a3.5 3.5 0 0 0 .3-6.99A5 5 0 0 0 7.2 10.1 3.5 3.5 0 0 0 7 17z";
  var SUN = '<circle cx="12" cy="12" r="4.4" fill="' + Y + '"/><path d="M12 2.8v2.1M12 19.1v2.1M2.8 12h2.1M19.1 12h2.1M5.5 5.5L7 7M17 17l1.5 1.5M5.5 18.5L7 17M17 7l1.5-1.5" stroke="' + Y + '" stroke-width="1.8" stroke-linecap="round"/>';
  var MOON = '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill="#f2f2f7"/>';
  function wsvg(inner) { return '<svg viewBox="0 0 24 24">' + inner + "</svg>"; }
  function cloud(dy, fill) { return '<path d="' + CLOUD + '" fill="' + (fill || W) + '" transform="translate(0 ' + (dy || 0) + ')"/>'; }
  function wxIcon(code, day) {
    if (code === 0 || code === 1) return wsvg(day ? SUN : MOON);
    if (code === 2) return wsvg((day ? '<g transform="translate(-2.4 -2.8) scale(.72)">' + SUN + "</g>" : '<g transform="translate(-1.8 -2.4) scale(.62)">' + MOON + "</g>") + cloud(1.6));
    if (code === 3) return wsvg(cloud(0, "#e5e5ea"));
    if (code === 45 || code === 48) return wsvg(cloud(-3, "#d1d1d6") + '<path d="M5 17.5h14M7.5 20.5h9" stroke="#d1d1d6" stroke-width="1.8" stroke-linecap="round"/>');
    if (code >= 51 && code <= 67 || code >= 80 && code <= 82) return wsvg(cloud(-3) + '<path d="M8.6 16.6l-1 2.8M12.6 16.6l-1 2.8M16.6 16.6l-1 2.8" stroke="' + BL + '" stroke-width="1.8" stroke-linecap="round"/>');
    if (code >= 71 && code <= 77 || code === 85 || code === 86) return wsvg(cloud(-3) + '<g fill="#fff"><circle cx="8.5" cy="18" r="1"/><circle cx="12" cy="20" r="1"/><circle cx="15.5" cy="18" r="1"/></g>');
    if (code >= 95) return wsvg(cloud(-3) + '<path d="M12.6 14.4l-3 4.4h2.6l-1.2 3.6 3.9-5.1h-2.7l1.2-2.9z" fill="' + Y + '"/>');
    return wsvg(cloud(0));
  }
  function wxText(c) {
    if (c === 0) return "Clear"; if (c === 1) return "Mostly Clear"; if (c === 2) return "Partly Cloudy"; if (c === 3) return "Cloudy";
    if (c === 45 || c === 48) return "Foggy"; if (c >= 51 && c <= 57) return "Drizzle"; if (c >= 61 && c <= 67) return "Rain";
    if (c >= 71 && c <= 77) return "Snow"; if (c >= 80 && c <= 82) return "Showers"; if (c === 85 || c === 86) return "Snow Showers";
    if (c >= 95) return "Thunderstorms"; return "";
  }
  function wxBg(c, day) {
    if (!day) return "linear-gradient(180deg, #0e1a3a, #2a3a72)";
    if (c <= 1) return "linear-gradient(180deg, #2d76d6, #5fa3ec)";
    if (c === 2) return "linear-gradient(180deg, #3f74b5, #79a3d6)";
    if (c === 3 || c === 45 || c === 48) return "linear-gradient(180deg, #56657a, #8391a5)";
    if (c >= 71 && c <= 86 && !(c >= 80 && c <= 82)) return "linear-gradient(180deg, #6f8198, #a3b2c6)";
    if (c >= 95) return "linear-gradient(180deg, #273042, #4a5366)";
    return "linear-gradient(180deg, #3b4a5f, #5d6d83)";
  }
  function wxKey() { return settings.loc ? settings.loc.lat + "," + settings.loc.lon + "," + settings.unit : ""; }
  function renderWeatherEmpty(msg) {
    var w = $("#wWeather");
    w.style.background = "";
    w.innerHTML = '<div class="ww-empty"><b>Weather</b><span>' + esc(msg || "Add your location to see the forecast.") + '</span>' +
      '<div class="row"><button class="chip solid" id="wxLoc">Use My Location</button><button class="chip" id="wxCity">Search City</button></div></div>';
    tapOnly($("#wxLoc"), requestLocation);
    tapOnly($("#wxCity"), function () { openSheet("weather"); });
  }
  function renderWeather(d) {
    if (!d || !d.current || !d.daily || !d.hourly) return renderWeatherEmpty("Weather unavailable right now.");
    var c = d.current, deg = "°", w = $("#wWeather");
    w.style.background = wxBg(c.weather_code, c.is_day);
    var html = '<div class="ww-top"><div><div class="ww-loc">' + esc(settings.loc.name || "My Location") + I("arrow") + '</div>' +
      '<div class="ww-temp">' + Math.round(c.temperature_2m) + deg + '</div></div><div class="ww-right"><div class="ww-ic">' + wxIcon(c.weather_code, c.is_day) +
      '</div><div class="ww-cond">' + wxText(c.weather_code) + '</div><div class="ww-hl">H:' + Math.round(d.daily.temperature_2m_max[0]) + deg +
      " L:" + Math.round(d.daily.temperature_2m_min[0]) + deg + '</div></div></div><div class="ww-hours">';
    var h = d.hourly, start = h.time.indexOf(String(c.time).slice(0, 13) + ":00");
    if (start < 0) start = 0;
    for (var i = 0; i < 6 && start + i < h.time.length; i++) {
      var hr = +h.time[start + i].slice(11, 13);
      var label = i === 0 ? "Now" : settings.clock === "12" ? ((hr % 12) || 12) + (hr < 12 ? "AM" : "PM") : (hr < 10 ? "0" : "") + hr;
      html += '<div class="ww-h"><span class="t">' + label + '</span><span class="i">' + wxIcon(h.weather_code[start + i], h.is_day[start + i]) +
        "</span><span>" + Math.round(i === 0 ? c.temperature_2m : h.temperature_2m[start + i]) + deg + "</span></div>";
    }
    w.innerHTML = html + "</div>";
  }
  var wxLoading = false;
  function loadWeather(force) {
    if (!settings.loc) return renderWeatherEmpty();
    var cached = store.get("wx2", null), fresh = cached && cached.key === wxKey();
    if (fresh) renderWeather(cached.data);
    if (!force && fresh && Date.now() - cached.at < 20 * 60e3) return;
    if (wxLoading) return;
    wxLoading = true;
    var u = settings.unit === "F" ? "&temperature_unit=fahrenheit" : "";
    fetch("https://api.open-meteo.com/v1/forecast?latitude=" + settings.loc.lat + "&longitude=" + settings.loc.lon +
      "&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code,is_day" +
      "&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=2" + u)
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { store.set("wx2", { key: wxKey(), at: Date.now(), data: d }); renderWeather(d); })
      .catch(function () { if (!fresh) renderWeatherEmpty("Can't reach the weather service right now."); })
      .then(function () { wxLoading = false; });
  }
  function requestLocation() { toast("Finding your location…"); if (call("requestLocation") === undefined && !A.requestLocation) toast("Location unavailable"); }
  window.onNativeLocation = function (lat, lon, name) {
    settings.loc = { lat: Math.round(lat * 1000) / 1000, lon: Math.round(lon * 1000) / 1000, name: name || "My Location" };
    saveSettings(); loadWeather(true);
    if (sheetOpen()) renderSheet();
    toast("Location set" + (name ? ": " + name : ""));
  };
  window.onNativeLocationError = function (msg) { toast(msg || "Couldn't get your location"); };

  // ---------- Apps & home layout ----------
  var apps = [], appById = {}, appByPkg = {};
  function loadApps() {
    apps = parse(call("getApps"), []) || [];
    appById = {}; appByPkg = {};
    apps.forEach(function (a) { appById[a.id] = a; if (!appByPkg[a.pkg]) appByPkg[a.pkg] = a; });
  }
  function firstInstalled(pkgs) {
    for (var i = 0; i < pkgs.length; i++) if (appByPkg[pkgs[i]]) return appByPkg[pkgs[i]];
    return null;
  }
  var DOCK_PICKS = [
    ["com.openai.chatgpt", "mock.chatgpt"],
    ["com.sec.android.app.sbrowser", "com.android.chrome", "mock.chrome"],
    ["com.google.android.youtube", "mock.youtube"],
    ["com.sec.android.gallery3d", "com.google.android.apps.photos", "mock.gallery"],
    ["com.android.settings", "mock.settings"]
  ];
  var HOME_PICKS = [
    ["com.samsung.android.calendar", "com.google.android.calendar", "mock.calendar"],
    ["com.sec.android.app.clockpackage", "com.google.android.deskclock", "mock.clock"],
    ["com.google.android.gm", "mock.gmail"], ["com.google.android.apps.maps", "mock.maps"],
    ["com.netflix.mediaclient", "mock.netflix"], ["com.spotify.music", "mock.spotify"],
    ["com.samsung.android.app.notes", "com.google.android.keep", "mock.samsungnotes"],
    ["com.sec.android.app.camera", "mock.camera"], ["com.android.vending", "mock.playstore"],
    ["com.sec.android.app.myfiles", "com.google.android.apps.nbu.files", "mock.files"],
    ["com.samsung.android.messaging", "com.google.android.apps.messaging", "mock.messages"],
    ["com.sec.android.app.popupcalculator", "com.google.android.calculator", "mock.calculator"]
  ];
  var layout = store.get("layout2", null);
  function saveLayout() { store.set("layout2", layout); }
  function appItem(a) { return { t: "app", id: a.id }; }
  function onHomeOrDock(id) {
    return layout.home.concat(layout.dock).some(function (it) { return it.t === "app" && it.id === id; });
  }
  function buildDefaultLayout() {
    layout = { dock: [], home: [], known: [] };
    var old = store.get("pins", null);
    if (old && old.length) {
      old.forEach(function (p) {
        if (p.t === "app" && appById[p.id] && layout.dock.length < 5) layout.dock.push(appItem(appById[p.id]));
        else if (p.t === "web") layout.home.push(p);
      });
    }
    if (!layout.dock.length) DOCK_PICKS.forEach(function (g) { var a = firstInstalled(g); if (a) layout.dock.push(appItem(a)); });
    HOME_PICKS.forEach(function (g) { var a = firstInstalled(g); if (a && !onHomeOrDock(a.id)) layout.home.push(appItem(a)); });
  }
  function reconcile() {
    if (!apps.length) return;
    var valid = function (it) { return it.t !== "app" || !!appById[it.id]; };
    layout.dock = layout.dock.filter(valid);
    layout.home = layout.home.filter(valid);
    var known = {};
    (layout.known || []).forEach(function (id) { known[id] = 1; });
    apps.forEach(function (a) { if (!known[a.id] && !onHomeOrDock(a.id)) layout.home.push(appItem(a)); });
    layout.known = apps.map(function (a) { return a.id; });
    saveLayout();
  }
  function hostOf(url) { try { return new URL(url).hostname.replace(/^www\./, ""); } catch (e) { return url; } }
  function itemLabel(it) { return it.t === "app" ? (appById[it.id] || {}).label || "" : it.label || hostOf(it.url); }

  // ---------- Icons ----------
  var iconCache = {}, iconWait = {}, iconQueue = [], iconBusy = false;
  function applyIcon(tile, d) {
    if (!d || !d.icon) return;
    var img = tile.querySelector("img");
    if (d.kind === "legacy") tile.classList.add("legacy");
    img.onload = function () { tile.classList.add("has-img"); };
    img.src = d.icon;
  }
  function wantIcon(tile, id) {
    if (iconCache[id] !== undefined) return applyIcon(tile, iconCache[id]);
    (iconWait[id] = iconWait[id] || []).push(tile);
    if (iconWait[id].length === 1) iconQueue.push(id);
    pumpIcons();
  }
  function pumpIcons() {
    if (iconBusy || !iconQueue.length) return;
    iconBusy = true;
    setTimeout(function () {
      var id = iconQueue.shift(), d = parse(call("getIcon", id), null);
      iconCache[id] = d;
      (iconWait[id] || []).forEach(function (t) { applyIcon(t, d); });
      delete iconWait[id];
      iconBusy = false;
      pumpIcons();
    }, 0);
  }
  function makeTile(label, cls) {
    var t = el("div", "tile" + (cls ? " " + cls : ""), '<span class="ic"><img alt=""><span class="ph"></span></span><span class="lb"></span>');
    t.querySelector(".lb").textContent = label;
    t.querySelector(".ph").textContent = (label || "?").trim().charAt(0).toUpperCase();
    return t;
  }
  function itemTile(it, where) {
    var t;
    if (it.t === "app") {
      var a = appById[it.id];
      t = makeTile(a ? a.label : "?");
      if (a) wantIcon(t, a.id);
    } else {
      t = makeTile(it.label || hostOf(it.url), "web");
      applyIcon(t, { icon: "https://www.google.com/s2/favicons?sz=128&domain=" + encodeURIComponent(hostOf(it.url)) });
    }
    t._item = it;
    if (where === "home" || where === "dock") {
      var m = el("button", "minus");
      m.setAttribute("aria-label", "Remove");
      m.addEventListener("click", function (e) { e.stopPropagation(); removeItem(it); });
      t.appendChild(m);
    }
    bindTile(t, {
      tap: function () { openItem(it); },
      long: function () { showTileMenu(t, it, where); },
      draggable: where === "home" || where === "dock"
    });
    return t;
  }
  function openItem(it) {
    if (it.t === "app") launch(it.id); else call("openUrl", it.url);
  }
  var recents = store.get("recents", []);
  function launch(id) {
    call("launch", id);
    recents = [id].concat(recents.filter(function (r) { return r !== id; })).slice(0, 8);
    store.set("recents", recents);
  }

  // ---------- Home rendering ----------
  var geo = { cols: 5, perFirst: 20, perPage: 30 };
  var pageIndex = 0, layoutTimer;
  function scheduleLayout() { clearTimeout(layoutTimer); layoutTimer = setTimeout(renderHome, 60); }

  function computeGeo() {
    var Wd = innerWidth, Ht = innerHeight, portrait = Ht >= Wd;
    var cols = portrait ? (Wd >= 700 ? 5 : 4) : (Wd >= 1150 ? 7 : 6);
    var icon = portrait ? (Wd >= 700 ? 70 : 62) : (Ht >= 760 ? 66 : 60);
    var root = document.documentElement.style;
    root.setProperty("--cols", cols);
    root.setProperty("--icon", icon + "px");
    var wcol = Math.min(Wd - 56, 760), wg = 22, ws = Math.floor((wcol - 3 * wg) / 4);
    root.setProperty("--ws", ws + "px");
    root.setProperty("--wg", wg + "px");
    root.setProperty("--gridw", portrait ? "760px" : "1080px");
    geo.cols = cols; geo.icon = icon; geo.portrait = portrait;
  }

  function renderDock() {
    var dock = $("#dock");
    dock.innerHTML = "";
    layout.dock.forEach(function (it) { dock.appendChild(itemTile(it, "dock")); });
  }

  function renderHome() {
    computeGeo();
    renderDock();
    var pager = $("#pager"), page1 = $("#page1"), lib = $("#libPage");
    $$(".page.extra", pager).forEach(function (p) { p.remove(); });
    var avail = pager.clientHeight - 18 - 8;
    var minCell = geo.icon + 40;
    var top = $("#widgets").offsetHeight + 24 + ($("#banner").classList.contains("show") ? $("#banner").offsetHeight + 14 : 0);
    var rowsN = clamp(Math.floor(avail / minCell), 1, geo.portrait ? 7 : 5);
    var rows1 = clamp(Math.floor((avail - top) / minCell), 0, geo.portrait ? 5 : 3);
    var rowH1 = rows1 ? Math.min(150, (avail - top) / rows1) : minCell;
    var rowHN = Math.min(150, avail / rowsN);
    geo.perFirst = rows1 * geo.cols; geo.perPage = rowsN * geo.cols;

    var items = layout.home.slice(), pages = [items.splice(0, geo.perFirst)];
    while (items.length) pages.push(items.splice(0, geo.perPage));

    var g1 = $("#grid1");
    g1.innerHTML = "";
    g1.style.setProperty("--rowh", rowH1 + "px");
    pages[0].forEach(function (it) { g1.appendChild(itemTile(it, "home")); });
    for (var p = 1; p < pages.length; p++) {
      var sec = el("section", "page extra"), g = el("div", "grid home");
      g.style.setProperty("--rowh", rowHN + "px");
      pages[p].forEach(function (it) { g.appendChild(itemTile(it, "home")); });
      sec.appendChild(g);
      pager.insertBefore(sec, lib);
    }
    geo.pages = pages.length;
    var dots = $("#dots");
    dots.innerHTML = "";
    for (var i = 0; i < pages.length; i++) dots.appendChild(el("span", "dot"));
    pageIndex = Math.min(pageIndex, pages.length);
    pager.scrollLeft = pageIndex * pager.clientWidth;
    updateDots();
    if (libBuilt) renderLibrary();
  }

  function currentPage() { var p = $("#pager"); return Math.round(p.scrollLeft / Math.max(1, p.clientWidth)); }
  function onLibrary() { return currentPage() >= (geo.pages || 1); }
  function updateDots() {
    var i = currentPage();
    $$("#dots .dot").forEach(function (d, k) { d.classList.toggle("on", k === i); });
  }
  function goPage(i, smooth) {
    var p = $("#pager");
    p.scrollTo({ left: i * p.clientWidth, behavior: smooth === false ? "auto" : "smooth" });
  }

  // ---------- App Library ----------
  var libBuilt = false, pickMode = false;
  function renderLibrary() {
    libBuilt = true;
    var q = $("#libSearch").value.trim().toLowerCase(), g = $("#libGrid");
    g.innerHTML = "";
    apps.filter(function (a) { return !q || a.label.toLowerCase().indexOf(q) !== -1; }).forEach(function (a) {
      var t = makeTile(a.label);
      wantIcon(t, a.id);
      t._item = appItem(a);
      bindTile(t, {
        tap: function () {
          if (pickMode) {
            if (!onHomeOrDock(a.id)) { layout.home.push(appItem(a)); saveLayout(); renderHome(); toast(a.label + " added to Home Screen"); }
            else toast(a.label + " is already on your Home Screen");
            setPick(false);
          } else launch(a.id);
        },
        long: function () { showTileMenu(t, appItem(a), "library"); }
      });
      g.appendChild(t);
    });
    if (!g.children.length) g.appendChild(el("div", "lib-note", "No apps found"));
  }
  function setPick(on) {
    pickMode = on;
    var n = $("#libNote");
    n.textContent = on ? "Tap an app to add it to your Home Screen" : "";
    n.classList.toggle("pick", on);
  }
  function openLibrary(pick) {
    setPick(!!pick);
    $("#libSearch").value = "";
    renderLibrary();
    $("#libInner").scrollTop = 0;
    goPage(geo.pages || 1);
  }

  // ---------- Item actions ----------
  function removeItem(it) {
    layout.home = layout.home.filter(function (x) { return x !== it; });
    layout.dock = layout.dock.filter(function (x) { return x !== it; });
    saveLayout(); renderHome();
    if (it.t === "app") toast("Moved to App Library");
  }
  function showTileMenu(tile, it, where) {
    var items = [];
    if (where === "library") {
      if (!onHomeOrDock(it.id)) items.push({ label: "Add to Home Screen", icon: "plusc", fn: function () { layout.home.push(it); saveLayout(); renderHome(); toast("Added to Home Screen"); } });
      items.push({ label: "App Info", icon: "info", fn: function () { call("appInfo", appById[it.id].pkg); } });
    } else {
      items.push({ label: "Edit Home Screen", icon: "apps", fn: function () { setEditing(true); } });
      if (it.t === "app") items.push({ label: "App Info", icon: "info", fn: function () { call("appInfo", appById[it.id].pkg); } });
      items.push({ label: it.t === "app" ? "Remove from Home Screen" : "Delete Bookmark", icon: it.t === "app" ? "minusc" : "trash", danger: true, fn: function () { removeItem(it); } });
    }
    openCtx(tile, itemLabel(it), items, where !== "library");
  }

  // ---------- Context menu ----------
  var ctxDragTile = null;
  function openCtx(tile, title, items, canDrag) {
    haptic();
    var ctx = $("#ctx");
    ctx.innerHTML = "";
    var r = tile.querySelector(".ic").getBoundingClientRect();
    var icon = tile.querySelector(".ic").cloneNode(true);
    icon.classList.add("ctx-icon");
    icon.style.left = r.left + "px"; icon.style.top = r.top + "px";
    icon.style.width = r.width + "px"; icon.style.height = r.height + "px";
    ctx.appendChild(icon);
    var m = el("div", "ctx-menu");
    items.forEach(function (it) {
      var b = el("button", it.danger ? "danger" : "", "<span></span>" + I(it.icon));
      b.firstChild.textContent = it.label;
      b.addEventListener("click", function (e) { e.stopPropagation(); closeCtx(); it.fn(); });
      m.appendChild(b);
    });
    ctx.appendChild(m);
    ctx.classList.add("open");
    var mw = m.offsetWidth, mh = m.offsetHeight;
    var x = clamp(r.left + r.width / 2 - mw / 2, 12, innerWidth - mw - 12);
    var y = r.bottom + 14;
    if (y + mh > innerHeight - 12) { y = r.top - mh - 14; m.classList.add("up"); }
    m.style.left = x + "px"; m.style.top = Math.max(12, y) + "px";
    ctxDragTile = canDrag ? tile : null;
  }
  function closeCtx() { $("#ctx").classList.remove("open"); ctxDragTile = null; }
  function ctxOpen() { return $("#ctx").classList.contains("open"); }

  // ---------- Tap / long-press ----------
  function tapOnly(node, fn) {
    if (!node) return;
    node.addEventListener("click", function (e) { e.stopPropagation(); fn(e); });
  }
  function bindTile(tile, o) {
    var timer, sx = 0, sy = 0, active = false, fired = false;
    tile.addEventListener("pointerdown", function (e) {
      if (e.button > 0 || e.target.closest(".minus")) return;
      active = true; fired = false; sx = e.clientX; sy = e.clientY;
      if (editing && o.draggable) return;
      tile.classList.add("pressed");
      if (o.long) timer = setTimeout(function () {
        fired = true; tile.classList.remove("pressed"); o.long(tile, e);
        pendingDrag = ctxDragTile ? { tile: tile, x: sx, y: sy } : null;
      }, 480);
    });
    tile.addEventListener("pointermove", function (e) {
      if (!active) return;
      var d = Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy);
      if (editing && o.draggable && d > 8 && !drag) { active = false; startDrag(tile, e); return; }
      if (d > 12) { active = false; clearTimeout(timer); tile.classList.remove("pressed"); }
    });
    function end(e) {
      clearTimeout(timer); tile.classList.remove("pressed");
      if (active && !fired && e.type === "pointerup" && !editing && o.tap) o.tap(tile);
      active = false;
    }
    tile.addEventListener("pointerup", end);
    tile.addEventListener("pointercancel", end);
    tile.addEventListener("pointerleave", end);
    tile.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }

  // ---------- Edit mode & drag to rearrange ----------
  var editing = false, drag = null, pendingDrag = null;
  function setEditing(on) {
    editing = on;
    document.body.classList.toggle("editing", on);
    if (!on) { closeCtx(); }
  }
  function startDrag(tile, e) {
    closeCtx();
    if (!editing) setEditing(true);
    var icon = tile.querySelector(".ic"), r = icon.getBoundingClientRect();
    var g = icon.cloneNode(true);
    g.classList.add("ghost");
    g.style.width = r.width + "px"; g.style.height = r.height + "px";
    g.style.left = e.clientX + "px"; g.style.top = e.clientY + "px";
    document.body.appendChild(g);
    tile.classList.add("dragging");
    drag = { tile: tile, ghost: g, edgeAt: 0 };
    $("#pager").classList.add("locked");
    haptic();
  }
  function dragMove(x, y) {
    drag.ghost.style.left = x + "px"; drag.ghost.style.top = y + "px";
    var under = document.elementFromPoint(x, y), cont = under && under.closest("#dock, .grid.home");
    if (cont) {
      var t = under.closest(".tile"), tile = drag.tile;
      var full = cont.id === "dock" && tile.parentNode !== cont && $$(".tile", cont).length >= 6;
      if (!full) {
        if (t && t !== tile && t.parentNode === cont) {
          var tr = t.getBoundingClientRect(), before = x < tr.left + tr.width / 2;
          if (before ? tile.nextSibling !== t : t.nextSibling !== tile) cont.insertBefore(tile, before ? t : t.nextSibling);
        } else if (!t && tile.parentNode !== cont) cont.appendChild(tile);
      }
    }
    var edge = x < 26 ? -1 : x > innerWidth - 26 ? 1 : 0;
    if (!edge || y > innerHeight - 160) { drag.edgeAt = 0; return; }
    if (!drag.edgeAt) drag.edgeAt = Date.now();
    else if (Date.now() - drag.edgeAt > 600) {
      drag.edgeAt = 0;
      var next = clamp(currentPage() + edge, 0, (geo.pages || 1) - 1);
      $("#pager").scrollLeft = next * $("#pager").clientWidth;
      updateDots();
    }
  }
  function endDrag() {
    if (!drag) return;
    drag.ghost.remove();
    drag.tile.classList.remove("dragging");
    layout.dock = $$("#dock .tile").map(function (t) { return t._item; }).filter(Boolean);
    var home = [];
    $$(".grid.home").forEach(function (g) { $$(".tile", g).forEach(function (t) { if (t._item) home.push(t._item); }); });
    layout.home = home;
    drag = null;
    $("#pager").classList.remove("locked");
    pageIndex = currentPage();
    saveLayout();
    renderHome();
  }
  document.addEventListener("pointermove", function (e) {
    if (pendingDrag && !drag && Math.abs(e.clientX - pendingDrag.x) + Math.abs(e.clientY - pendingDrag.y) > 14) {
      var t = pendingDrag.tile; pendingDrag = null; startDrag(t, e);
    }
    if (drag) dragMove(e.clientX, e.clientY);
  });
  document.addEventListener("pointerup", function () { pendingDrag = null; endDrag(); });
  document.addEventListener("pointercancel", function () { pendingDrag = null; endDrag(); });
  document.addEventListener("touchmove", function (e) { if (drag || pendingDrag) e.preventDefault(); }, { passive: false });

  // ---------- Notification Center ----------
  var ncExpanded = {}, ncClearArmed = false;
  function ncOpen() { return $("#nc").classList.contains("open") && !$("#nc").classList.contains("drag"); }
  function relTime(t) {
    var s = (Date.now() - t) / 1000;
    if (s < 60) return "now";
    if (s < 3600) return Math.floor(s / 60) + "m ago";
    if (s < 6 * 3600) return Math.floor(s / 3600) + "h ago";
    var d = new Date(t), today = new Date();
    if (d.toDateString() === today.toDateString()) return hm(d);
    return new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(d);
  }
  function renderNC() {
    updateTime();
    renderMediaNC();
    var list = $("#ncList");
    list.innerHTML = "";
    $("#ncClear").innerHTML = I("x");
    $("#ncClear").classList.remove("confirm");
    ncClearArmed = false;
    if (!call("notifAccess")) {
      var self = call("selfPackage") || "";
      var c = el("div", "nc-perm", "<b>See your notifications here</b><p>Allow Slate to read notifications. If the switch is greyed out, open App Info, tap ⋮ and choose “Allow restricted settings”, then try again.</p>" +
        '<div class="row"><button class="chip solid" id="ncAllow">Allow Access</button><button class="chip" id="ncInfo">Open App Info</button></div>');
      list.appendChild(c);
      tapOnly($("#ncAllow"), function () { call("control", "notifAccess", 0); });
      tapOnly($("#ncInfo"), function () { call("appInfo", self); });
      $(".nc-head").style.display = "none";
      return;
    }
    $(".nc-head").style.display = "";
    var notes = parse(call("getNotifications"), []) || [];
    if (!notes.length) { list.appendChild(el("div", "nc-empty", "No Older Notifications")); return; }
    var groups = [], byPkg = {};
    notes.forEach(function (n) {
      if (!byPkg[n.pkg]) { byPkg[n.pkg] = { pkg: n.pkg, app: n.app, items: [] }; groups.push(byPkg[n.pkg]); }
      byPkg[n.pkg].items.push(n);
    });
    groups.forEach(function (g) {
      var wrap = el("div", "ngroup");
      if (g.items.length > 1 && ncExpanded[g.pkg]) {
        var head = el("div", "ngroup-head", "<span></span><button>Show Less</button>");
        head.firstChild.textContent = g.app;
        tapOnly(head.querySelector("button"), function () { ncExpanded[g.pkg] = false; renderNC(); });
        wrap.appendChild(head);
        g.items.forEach(function (n) { wrap.appendChild(noteCard(n, [n])); });
      } else if (g.items.length > 1) {
        var st = el("div", "nstack more" + (g.items.length > 2 ? " three" : ""));
        st.appendChild(noteCard(g.items[0], g.items, g.items.length - 1, function () { ncExpanded[g.pkg] = true; renderNC(); }));
        wrap.appendChild(st);
      } else {
        wrap.appendChild(noteCard(g.items[0], g.items));
      }
      list.appendChild(wrap);
    });
  }
  function noteCard(n, all, more, onTap) {
    var c = el("div", "ncard", '<span class="ic"><img alt=""><span class="ph"></span></span><div class="nbody"><div class="nt"><b></b><span></span></div><div class="nx"></div></div>');
    c.querySelector(".ph").textContent = (n.app || "?").charAt(0).toUpperCase();
    c.querySelector(".nt b").textContent = n.title || n.app;
    c.querySelector(".nt span").textContent = relTime(n.time);
    c.querySelector(".nx").textContent = n.text || "";
    if (more) c.querySelector(".nbody").appendChild(el("div", "nmore", more + " more notification" + (more > 1 ? "s" : "")));
    var app = appByPkg[n.pkg];
    wantIcon(c, app ? app.id : n.pkg);
    swipeToDismiss(c, function () { all.forEach(function (x) { call("dismissNotification", x.key); }); }, function () {
      if (onTap) return onTap();
      call("openNotification", n.key);
      closeNC();
    });
    return c;
  }
  function swipeToDismiss(card, onDismiss, onTap) {
    var sx = 0, sy = 0, dx = 0, mode = null;
    card.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; dx = 0; mode = "maybe"; card.style.transition = "none"; });
    card.addEventListener("pointermove", function (e) {
      if (!mode) return;
      var mx = e.clientX - sx, my = e.clientY - sy;
      if (mode === "maybe") {
        if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my)) mode = "swipe";
        else if (Math.abs(my) > 10) { mode = null; card.style.transition = ""; return; }
      }
      if (mode === "swipe") { dx = mx; card.style.transform = "translateX(" + dx + "px)"; card.style.opacity = 1 - Math.min(.6, Math.abs(dx) / 600); }
    });
    function end(e) {
      card.style.transition = "";
      if (mode === "swipe") {
        if (Math.abs(dx) > card.offsetWidth * .35) {
          card.style.transform = "translateX(" + (dx > 0 ? 1 : -1) * (card.offsetWidth + 60) + "px)";
          card.style.opacity = 0;
          setTimeout(onDismiss, 220);
        } else { card.style.transform = ""; card.style.opacity = ""; }
      } else if (mode === "maybe" && e.type === "pointerup") onTap();
      mode = null;
    }
    card.addEventListener("pointerup", end);
    card.addEventListener("pointercancel", end);
  }
  function mediaHTML(m, compact) {
    var art = m.art ? 'style="background-image:url(' + m.art + ')"' : "";
    if (compact) {
      return '<div class="mm-top"><div class="mm-art" ' + art + ">" + (m.art ? "" : I("note")) + '</div><div class="mm-txt"><b></b><span></span></div></div>' +
        '<div class="mm-ctl"><button data-a="prev">' + I("prev") + '</button><button class="pp" data-a="toggle">' + I(m.playing ? "pause" : "play") +
        '</button><button data-a="next">' + I("next") + "</button></div>";
    }
    return '<div class="m-art" ' + art + ">" + (m.art ? "" : I("note")) + '</div><div class="m-info"><b></b><span></span></div>' +
      '<div class="m-ctl"><button data-a="prev">' + I("prev") + '</button><button class="pp" data-a="toggle">' + I(m.playing ? "pause" : "play") +
      '</button><button data-a="next">' + I("next") + "</button></div>";
  }
  function wireMedia(box, m) {
    var t = box.querySelector("b"), s = box.querySelector(".mm-txt span, .m-info span");
    if (t) t.textContent = m.title || "Not Playing";
    if (s) s.textContent = m.artist || m.app || "";
    $$("button[data-a]", box).forEach(function (b) {
      b.addEventListener("click", function (e) { e.stopPropagation(); call("mediaAction", b.dataset.a); });
      b.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    });
  }
  function renderMediaNC() {
    var box = $("#ncMedia"), m = parse(call("getMedia"), {}) || {};
    box.innerHTML = "";
    if (!m.title) return;
    var card = el("div", "media", mediaHTML(m, false));
    wireMedia(card, m);
    card.querySelector(".m-art").addEventListener("click", function () { call("mediaAction", "open"); });
    box.appendChild(card);
  }
  window.onMedia = function () {
    if ($("#nc").classList.contains("open")) renderMediaNC();
    if ($("#cc").classList.contains("open")) renderCCMedia();
  };
  window.onNotifications = function () { if ($("#nc").classList.contains("open")) renderNC(); };
  function openNC() {
    var nc = $("#nc");
    if (!nc.classList.contains("open")) renderNC();
    nc.classList.remove("drag");
    nc.style.transform = "";
    nc.classList.add("open");
    $("#ncScroll").scrollTop = 0;
  }
  function closeNC() {
    var nc = $("#nc");
    nc.classList.remove("drag");
    nc.style.transform = "translateY(-100%)";
    setTimeout(function () { nc.classList.remove("open"); nc.style.transform = ""; }, 480);
  }

  // ---------- Control Center ----------
  function ccOpen() { return $("#cc").classList.contains("open"); }
  function buildCC() {
    var g = $("#ccGrid");
    g.innerHTML =
      '<div class="mod conn">' +
      '<button class="cbtn orange" data-c="airplane" aria-label="Airplane mode">' + I("airplane") + "</button>" +
      '<button class="cbtn blue" data-c="wifi" aria-label="Wi-Fi">' + I("wifi") + "</button>" +
      '<button class="cbtn blue" data-c="bt" aria-label="Bluetooth">' + I("bt") + "</button>" +
      '<button class="cbtn indigo" data-c="dnd" aria-label="Do Not Disturb">' + I("moon") + "</button></div>" +
      '<div class="mod media-mod" id="ccMedia"></div>' +
      '<button class="mod red" data-c="rotation" style="grid-area:rot" aria-label="Rotation lock">' + I("rotlock") + "</button>" +
      '<button class="mod" data-c="torch" style="grid-area:torch" aria-label="Flashlight">' + I("torch") + "</button>" +
      '<div class="mod slider" id="slBright" data-c="brightness" style="grid-area:bri"><div class="fill"></div>' + I("sun") + "</div>" +
      '<div class="mod slider" id="slVol" data-c="volume" style="grid-area:vol"><div class="fill"></div>' + I("speaker") + "</div>" +
      '<button class="mod" data-c="timer" style="grid-area:timer" aria-label="Timer">' + I("timer") + "</button>" +
      '<button class="mod" data-c="camera" style="grid-area:cam" aria-label="Camera">' + I("camera") + "</button>" +
      '<button class="mod" data-c="calculator" style="grid-area:calc" aria-label="Calculator">' + I("calc") + "</button>" +
      '<button class="mod" data-c="settings" style="grid-area:set" aria-label="Settings">' + I("gear") + "</button>" +
      '<button class="mod" data-c="edit" style="grid-area:edit" aria-label="Edit Home Screen">' + I("apps") + "</button>" +
      '<button class="mod" data-c="slate" style="grid-area:slate" aria-label="Slate settings">' + I("sliders") + "</button>";
    $$("[data-c]", g).forEach(function (b) {
      if (b.classList.contains("slider")) return bindSlider(b);
      b.addEventListener("click", function (e) { e.stopPropagation(); ccAction(b.dataset.c); });
    });
  }
  function ccAction(c) {
    if (c === "settings") { closeCC(); return call("openSettings"); }
    if (c === "edit") { closeCC(); goPage(0); return setEditing(true); }
    if (c === "slate") { closeCC(); return openSheet(); }
    if (c === "timer" || c === "camera" || c === "calculator") { closeCC(); return call("control", c, 0); }
    if (c === "dnd" && !controls.dndAccess) { toast("Allow Do Not Disturb access for Slate"); return call("control", "dndAccess", 0); }
    if (c === "rotation" && !controls.canWrite) { toast("Allow Slate to modify system settings"); return call("control", "writeSettings", 0); }
    if (c === "wifi" || c === "bt" || c === "airplane") closeCC();
    haptic();
    call("control", c, 0);
  }
  function setSlider(s, v) {
    s._v = clamp(v, 0, 1);
    s.querySelector(".fill").style.height = s._v * 100 + "%";
    s.classList.toggle("covered", s._v > .2);
  }
  function bindSlider(s) {
    var startY = 0, startV = 0, h = 1, last = 0, on = false;
    s.addEventListener("pointerdown", function (e) {
      e.stopPropagation();
      if (s.dataset.c === "brightness" && !controls.canWrite) { toast("Allow Slate to modify system settings"); call("control", "writeSettings", 0); return; }
      on = true; startY = e.clientY; startV = s._v || 0; h = s.offsetHeight;
      try { s.setPointerCapture(e.pointerId); } catch (err) {}
    });
    s.addEventListener("pointermove", function (e) {
      if (!on) return;
      setSlider(s, startV + (startY - e.clientY) / h);
      if (Date.now() - last > 60) { last = Date.now(); call("control", s.dataset.c, s._v); }
    });
    function end() { if (!on) return; on = false; call("control", s.dataset.c, s._v); }
    s.addEventListener("pointerup", end);
    s.addEventListener("pointercancel", end);
    s.addEventListener("click", function (e) { e.stopPropagation(); });
  }
  function renderCC() {
    var c = controls, g = $("#ccGrid");
    function set(name, on) { var b = $('[data-c="' + name + '"]', g); if (b) b.classList.toggle("on", !!on); }
    set("airplane", c.airplane); set("wifi", c.wifi); set("bt", c.bt); set("dnd", c.dnd);
    set("rotation", c.rotationLocked); set("torch", c.torch);
    var torch = $('[data-c="torch"]', g);
    if (torch) torch.classList.toggle("disabled", c.hasTorch === false);
    var br = $("#slBright"), vol = $("#slVol");
    if (!br._dragging) setSlider(br, c.brightness || 0);
    if (!vol._dragging) setSlider(vol, c.volume || 0);
    renderCCMedia();
  }
  function renderCCMedia() {
    var box = $("#ccMedia"), m = parse(call("getMedia"), {}) || {};
    if (!controls.notifAccess && window.Android) {
      box.innerHTML = '<div class="mm-none">Allow notification access to control music</div>';
      box.onclick = function () { closeCC(); openNC(); };
      return;
    }
    box.onclick = m.title ? function () { call("mediaAction", "open"); } : null;
    if (!m.title) { box.innerHTML = '<div class="mm-none">Not Playing</div>'; return; }
    box.innerHTML = mediaHTML(m, true);
    wireMedia(box, m);
  }
  window.onControls = function () { refreshControls(); };
  function openCC() {
    var cc = $("#cc");
    refreshControls();
    renderCC();
    cc.classList.remove("drag");
    cc.style.opacity = ""; $("#ccGrid").style.transform = "";
    cc.classList.add("open");
  }
  function closeCC() {
    var cc = $("#cc");
    cc.classList.remove("drag");
    cc.style.opacity = "0"; $("#ccGrid").style.transform = "";
    setTimeout(function () { cc.classList.remove("open"); cc.style.opacity = ""; }, 300);
  }

  // ---------- Spotlight (search, ChatGPT, web) ----------
  function spotOpen() { return $("#spot").classList.contains("open") && !$("#spot").classList.contains("drag"); }
  function openSpot(focus) {
    var sp = $("#spot");
    sp.classList.remove("drag"); sp.style.opacity = "";
    sp.classList.add("open");
    $("#spInput").value = "";
    renderSpot();
    if (focus !== false) setTimeout(function () { $("#spInput").focus(); }, 60);
  }
  function closeSpot() {
    var sp = $("#spot");
    $("#spInput").blur();
    sp.classList.remove("drag");
    sp.style.opacity = "0";
    setTimeout(function () { sp.classList.remove("open"); sp.style.opacity = ""; }, 260);
  }
  function renderSpot() {
    var q = $("#spInput").value.trim(), body = $("#spBody");
    body.innerHTML = "";
    if (!q) {
      var sug = recents.map(function (id) { return appById[id]; }).filter(Boolean).slice(0, 8);
      if (!sug.length) sug = layout.dock.concat(layout.home).filter(function (i) { return i.t === "app" && appById[i.id]; }).slice(0, 8).map(function (i) { return appById[i.id]; });
      body.appendChild(spSection("Suggestions", spApps(sug)));
      var rows = el("div", "sp-rows");
      rows.appendChild(spRow("sparkle", "#10a37f", "Ask ChatGPT anything", "", function () { call("askChatGPT", ""); closeSpot(); }));
      body.appendChild(spSection("", rows));
      return;
    }
    var rs = el("div", "sp-rows");
    var gptFirst = settings.ask !== "web";
    var gpt = spRow("sparkle", "#10a37f", "Ask ChatGPT", q, function () { call("askChatGPT", q); closeSpot(); });
    var webr = spRow("globe", "#0a84ff", "Search the web", q, function () { webSearch(q); closeSpot(); });
    rs.appendChild(gptFirst ? gpt : webr);
    rs.appendChild(gptFirst ? webr : gpt);
    var ql = q.toLowerCase();
    var hits = apps.filter(function (a) { return a.label.toLowerCase().indexOf(ql) !== -1; })
      .sort(function (a, b) { return (b.label.toLowerCase().indexOf(ql) === 0) - (a.label.toLowerCase().indexOf(ql) === 0); })
      .slice(0, 12);
    if (hits.length) body.appendChild(spSection("Applications", spApps(hits)));
    body.appendChild(spSection(hits.length ? "" : "Search", rs));
  }
  function spSection(title, content) {
    var s = el("div", "sp-sec");
    if (title) s.appendChild(el("h4", "", esc(title)));
    s.appendChild(content);
    return s;
  }
  function spApps(list) {
    var g = el("div", "sp-apps");
    list.forEach(function (a) {
      var t = makeTile(a.label);
      wantIcon(t, a.id);
      bindTile(t, { tap: function () { launch(a.id); closeSpot(); } });
      g.appendChild(t);
    });
    return g;
  }
  function spRow(icon, color, label, q, fn) {
    var b = el("button", "sp-row", '<span class="ri" style="background:' + color + '">' + I(icon) + '</span><span class="rt"></span>');
    b.querySelector(".rt").innerHTML = esc(label) + (q ? " <span>“" + esc(q) + "”</span>" : "");
    b.addEventListener("click", fn);
    return b;
  }
  function webSearch(q) {
    var isUrl = /^(https?:\/\/)?[^\s\/]+\.[a-z]{2,}(\/\S*)?$/i.test(q);
    call("openUrl", isUrl ? (/^https?:/i.test(q) ? q : "https://" + q) : "https://www.google.com/search?q=" + encodeURIComponent(q));
  }

  // ---------- Settings sheet ----------
  function sheetOpen() { return $("#sheetWrap").classList.contains("open"); }
  function openSheet(focus) {
    renderSheet();
    $("#sheetWrap").classList.add("open");
    if (focus === "weather") setTimeout(function () { var i = $("#sCity"); if (i) { i.scrollIntoView({ block: "center" }); i.focus(); } }, 300);
    if (focus === "web") setTimeout(function () { var i = $("#sWebName"); if (i) { i.scrollIntoView({ block: "center" }); i.focus(); } }, 300);
  }
  function closeSheet() { if (document.activeElement) document.activeElement.blur(); $("#sheetWrap").classList.remove("open"); }
  function srow(label, value, fn, cls) {
    var b = el(fn ? "button" : "div", "srow" + (cls ? " " + cls : ""), "<span></span>" + (value != null ? '<span class="val"><span></span>' + (fn ? I("chevron") : "") + "</span>" : ""));
    b.firstChild.textContent = label;
    if (value != null) b.querySelector(".val span").textContent = value;
    if (fn) b.addEventListener("click", fn);
    return b;
  }
  function swrow(label, on, fn) {
    var r = el("div", "srow", '<span></span><button class="sw' + (on ? " on" : "") + '"></button>');
    r.firstChild.textContent = label;
    r.querySelector(".sw").addEventListener("click", function () { var v = !this.classList.contains("on"); this.classList.toggle("on", v); fn(v); });
    return r;
  }
  function segrow(label, opts, val, fn) {
    var r = el("div", "srow", '<span></span><div class="seg"></div>');
    r.firstChild.textContent = label;
    opts.forEach(function (o) {
      var b = el("button", o[0] === val ? "on" : "", esc(o[1]));
      b.addEventListener("click", function () { $$("button", r).forEach(function (x) { x.classList.remove("on"); }); b.classList.add("on"); fn(o[0]); });
      r.querySelector(".seg").appendChild(b);
    });
    return r;
  }
  function group(title, rows, foot) {
    var f = document.createDocumentFragment();
    if (title) f.appendChild(el("div", "sh3", esc(title)));
    var g = el("div", "sgroup");
    rows.forEach(function (r) { if (r) g.appendChild(r); });
    f.appendChild(g);
    if (foot) f.appendChild(el("div", "foot", esc(foot)));
    return f;
  }
  function renderSheet() {
    var s = $("#sheet"), c = controls;
    refreshControls();
    s.innerHTML = '<div class="sh-bar">Settings<button id="shDone">Done</button></div>';
    tapOnly($("#shDone"), closeSheet);
    if (!call("isDefaultHome")) s.appendChild(group("", [srow("Make Slate Your Home Screen", "", function () { call("openHomeSettings"); }, "blue")],
      "Slate opens on every start once it's your default home app."));

    var walls = el("div", "walls");
    Object.keys(WALLS).forEach(function (k) {
      var w = el("button", "wsw" + (settings.wall === k ? " on" : ""));
      w.style.background = WALLS[k];
      w.setAttribute("aria-label", k);
      w.addEventListener("click", function () { settings.wall = k; saveSettings(); applyWall(); $$(".wsw").forEach(function (x) { x.classList.remove("on"); }); w.classList.add("on"); });
      walls.appendChild(w);
    });
    s.appendChild(group("Wallpaper", [walls]));

    var city = el("div", "srow", '<input id="sCity" placeholder="Search for a city" autocomplete="off" spellcheck="false">');
    var results = el("div", "sresults");
    var seq = 0, timer;
    city.querySelector("input").addEventListener("input", function () {
      var q = this.value.trim();
      clearTimeout(timer);
      timer = setTimeout(function () {
        var my = ++seq;
        if (q.length < 2) { results.innerHTML = ""; return; }
        fetch("https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&format=json&name=" + encodeURIComponent(q))
          .then(function (r) { return r.json(); })
          .then(function (d) {
            if (my !== seq) return;
            results.innerHTML = "";
            (d.results || []).forEach(function (cty) {
              var b = el("button", "", esc(cty.name) + " <span>" + esc([cty.admin1, cty.country].filter(Boolean).join(", ")) + "</span>");
              b.addEventListener("click", function () {
                settings.loc = { lat: cty.latitude, lon: cty.longitude, name: cty.name };
                saveSettings(); loadWeather(true); renderSheet(); toast("Location set: " + cty.name);
              });
              results.appendChild(b);
            });
          }).catch(function () { if (my === seq) results.innerHTML = '<button disabled>Can\'t search right now</button>'; });
      }, 300);
    });
    s.appendChild(group("Weather", [
      srow("Location", settings.loc ? settings.loc.name : "Not Set"),
      city, results,
      srow("Use My Location", null, requestLocation, "blue"),
      segrow("Temperature", [["F", "°F"], ["C", "°C"]], settings.unit, function (v) { settings.unit = v; saveSettings(); loadWeather(true); }),
      segrow("Clock", [["12", "12-Hour"], ["24", "24-Hour"]], settings.clock, function (v) { settings.clock = v; saveSettings(); updateTime(); })
    ]));

    s.appendChild(group("Search", [
      segrow("Pressing Go asks", [["gpt", "ChatGPT"], ["web", "Web"]], settings.ask, function (v) { settings.ask = v; saveSettings(); })
    ], "Pull down on the Home Screen or tap Search to ask ChatGPT, search the web or find an app."));

    s.appendChild(group("Notification Center & Control Center", [
      srow("Notification Access", c.notifAccess ? "On" : "Off", function () { call("control", "notifAccess", 0); }),
      srow("Modify System Settings", c.canWrite ? "On" : "Off", function () { call("control", "writeSettings", 0); }),
      srow("Do Not Disturb Access", c.dndAccess ? "On" : "Off", function () { call("control", "dndAccess", 0); }),
      srow("Open Slate App Info", null, function () { call("appInfo", call("selfPackage") || ""); }, "blue")
    ], "Pull down from the top left for Notification Center and from the top right for Control Center. They work on the Home Screen; inside other apps Samsung's own panel appears. If a switch is greyed out, open App Info, tap ⋮ and choose Allow restricted settings."));

    s.appendChild(group("Status Bar", [
      swrow("Use Slate Status Bar", settings.slateSB, function (v) { settings.slateSB = v; saveSettings(); applyStatusBarSetting(); })
    ], "Hides Samsung's status bar on the Home Screen and shows Slate's instead."));

    var name = el("div", "srow", '<input id="sWebName" placeholder="Name (e.g. News)" autocomplete="off">');
    var url = el("div", "srow", '<input id="sWebUrl" placeholder="Address (e.g. bbc.com)" autocomplete="off" spellcheck="false" inputmode="url">');
    s.appendChild(group("Home Screen", [
      srow("Edit Home Screen", null, function () { closeSheet(); goPage(0); setEditing(true); }, "blue"),
      name, url,
      srow("Add Website to Home Screen", null, function () {
        var n = $("#sWebName").value.trim(), u = $("#sWebUrl").value.trim();
        if (!u) return toast("Enter a web address");
        if (!/^https?:\/\//i.test(u)) u = "https://" + u;
        try { new URL(u); } catch (e) { return toast("That address doesn't look right"); }
        layout.home.push({ t: "web", url: u, label: n || hostOf(u) });
        saveLayout(); renderHome(); toast((n || hostOf(u)) + " added to Home Screen");
        $("#sWebName").value = ""; $("#sWebUrl").value = "";
      }, "blue"),
      srow("Reset Home Screen Layout", null, function () {
        buildDefaultLayout(); layout.known = []; reconcile(); renderHome(); toast("Home Screen reset");
      }, "red")
    ]));

    s.appendChild(group("System", [
      srow("Default Home App", "", function () { call("openHomeSettings"); }),
      srow("Android Settings", "", function () { call("openSettings"); })
    ]));
  }

  // ---------- Pull-down gestures ----------
  var g = null;
  function anyOverlay() { return $$(".overlay.open").length > 0; }
  function topZone() { return (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sat")) || 0) + 30 + 44; }
  document.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1 || anyOverlay() || drag || editing) { g = null; return; }
    if (e.target.closest("#libInner") && e.touches[0].clientY > topZone()) { g = null; return; }
    var t = e.touches[0];
    g = { x: t.clientX, y: t.clientY, t: Date.now(), mode: null, dy: 0 };
  }, { passive: true });
  document.addEventListener("touchmove", function (e) {
    if (!g) return;
    var t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.mode) {
      if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy)) { g = null; return; }
      if (dy > 14 && dy > Math.abs(dx) * 1.2) {
        if (g.y < topZone()) g.mode = g.x > innerWidth * .6 ? "cc" : "nc";
        else if (!onLibrary()) g.mode = "spot";
        else { g = null; return; }
        beginPull(g.mode);
      } else return;
    }
    g.dy = dy;
    pull(g.mode, dy);
  }, { passive: true });
  document.addEventListener("touchend", function () {
    if (!g || !g.mode) { g = null; return; }
    var v = g.dy / Math.max(1, Date.now() - g.t);
    endPull(g.mode, g.dy, v);
    g = null;
  });
  function beginPull(mode) {
    if (mode === "nc") { renderNC(); $("#nc").classList.add("open", "drag"); $("#nc").style.transform = "translateY(-100%)"; $("#ncScroll").scrollTop = 0; }
    if (mode === "cc") { refreshControls(); renderCC(); $("#cc").classList.add("open", "drag"); $("#cc").style.opacity = "0"; }
    if (mode === "spot") { $("#spot").classList.add("open", "drag"); $("#spInput").value = ""; renderSpot(); $("#spot").style.opacity = "0"; }
  }
  function pull(mode, dy) {
    if (mode === "nc") $("#nc").style.transform = "translateY(" + Math.min(0, -innerHeight + dy * 1.15) + "px)";
    if (mode === "cc") {
      var p = clamp(dy / 240, 0, 1);
      $("#cc").style.opacity = p;
      $("#ccGrid").style.transform = "scale(" + (.9 + .1 * p) + ") translateY(" + (-14 + 14 * p) + "px)";
    }
    if (mode === "spot") $("#spot").style.opacity = clamp(dy / 160, 0, 1);
  }
  function endPull(mode, dy, v) {
    if (mode === "nc") { if (dy > innerHeight * .22 || v > .6) openNC(); else closeNC(); }
    if (mode === "cc") { if (dy > 90 || v > .5) openCC(); else closeCC(); }
    if (mode === "spot") { if (dy > 70 || v > .5) openSpot(true); else closeSpot(); }
  }

  // Close gestures inside panels
  (function () {
    var s = null;
    $("#nc").addEventListener("touchstart", function (e) {
      var sc = $("#ncScroll"), t = e.touches[0];
      var atEnd = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4;
      s = { y: t.clientY, t: Date.now(), ok: atEnd || t.clientY > innerHeight - 110, dy: 0 };
    }, { passive: true });
    $("#nc").addEventListener("touchmove", function (e) {
      if (!s || !s.ok) return;
      s.dy = e.touches[0].clientY - s.y;
      if (s.dy < -10) { $("#nc").classList.add("drag"); $("#nc").style.transform = "translateY(" + s.dy + "px)"; }
    }, { passive: true });
    $("#nc").addEventListener("touchend", function () {
      if (!s) return;
      var v = -s.dy / Math.max(1, Date.now() - s.t);
      if (s.ok && (s.dy < -innerHeight * .2 || (s.dy < -40 && v > .5))) closeNC();
      else if (s.ok && s.dy < -10) openNC();
      s = null;
    });
  })();
  $("#cc").addEventListener("click", function (e) { if (!e.target.closest(".cc-grid")) closeCC(); });
  (function () {
    var y0 = null;
    $("#cc").addEventListener("touchstart", function (e) { y0 = e.target.closest(".slider") ? null : e.touches[0].clientY; }, { passive: true });
    $("#cc").addEventListener("touchend", function (e) { if (y0 != null && e.changedTouches[0].clientY - y0 < -70) closeCC(); y0 = null; });
  })();
  $("#spot").addEventListener("click", function (e) { if (e.target.id === "spot" || e.target.classList.contains("sp-col")) closeSpot(); });

  // ---------- Native hooks ----------
  window.onBack = function () {
    if (drag) return;
    if (ctxOpen()) return closeCtx();
    if (sheetOpen()) return closeSheet();
    if ($("#spot").classList.contains("open")) return closeSpot();
    if ($("#cc").classList.contains("open")) return closeCC();
    if ($("#nc").classList.contains("open")) return closeNC();
    if (editing) return setEditing(false);
    if (currentPage() > 0) return goPage(0);
  };
  window.onHome = function () {
    closeCtx();
    if (sheetOpen()) closeSheet();
    if ($("#spot").classList.contains("open")) closeSpot();
    if ($("#cc").classList.contains("open")) closeCC();
    if ($("#nc").classList.contains("open")) closeNC();
    if (editing) setEditing(false);
    goPage(0);
  };
  window.onResume = function () {
    updateTime(); loadWeather(false); refreshControls(); checkDefault();
    if ($("#nc").classList.contains("open")) renderNC();
  };
  window.onAppsChanged = function () {
    iconCache = {};
    loadApps(); reconcile(); renderHome();
  };
  function checkDefault() {
    var b = $("#banner"), show = !call("isDefaultHome");
    if (b.classList.contains("show") !== show) { b.classList.toggle("show", show); scheduleLayout(); }
  }

  // ---------- Start ----------
  function init() {
    applyWall();
    var ins = parse(call("getInsets"), { top: 0, bottom: 0 }) || {};
    insets = { top: ins.top || 0, bottom: ins.bottom || 0 };
    applyStatusBarSetting();
    $("#pillLbl").innerHTML = I("search") + "Search";
    $("#libIcon").innerHTML = I("search");
    $("#spIcon").innerHTML = I("search");
    $("#editAdd").innerHTML = I("plus");

    loadApps();
    if (!layout) buildDefaultLayout();
    reconcile();
    tick();
    window.onBattery(parse(call("getBattery"), battery));
    refreshControls();
    loadWeather(false);
    buildCC();
    checkDefault();
    renderHome();
    setInterval(function () { loadWeather(false); }, 10 * 60e3);
    setInterval(refreshControls, 20e3);

    var pager = $("#pager"), pill = $("#pill"), swipeT;
    pager.addEventListener("scroll", function () {
      updateDots();
      pageIndex = currentPage();
      pill.classList.add("swiping");
      clearTimeout(swipeT);
      swipeT = setTimeout(function () { pill.classList.remove("swiping"); }, 900);
      if (onLibrary() && !libBuilt) renderLibrary();
    }, { passive: true });
    pager.addEventListener("click", function (e) { if (editing && !e.target.closest(".tile")) setEditing(false); });
    tapOnly(pill, function () { openSpot(true); });
    tapOnly($("#sbLeft"), function () { if ($("#nc").classList.contains("open")) closeNC(); else openNC(); });
    tapOnly($("#sbRight"), function () { if ($("#cc").classList.contains("open")) closeCC(); else openCC(); });
    tapOnly($("#editDone"), function () { setEditing(false); });
    tapOnly($("#editAdd"), function () {
      openCtx($("#editAdd"), "Add to Home Screen", [
        { label: "Add App", icon: "apps", fn: function () { setEditing(false); openLibrary(true); } },
        { label: "Add Website", icon: "globe", fn: function () { setEditing(false); openSheet("web"); } }
      ], false);
    });
    tapOnly($("#btnMakeHome"), function () { call("openHomeSettings"); });
    tapOnly($("#ncClear"), function () {
      var b = $("#ncClear");
      if (!ncClearArmed) { ncClearArmed = true; b.classList.add("confirm"); b.textContent = "Clear"; return; }
      call("clearNotifications");
    });
    $("#ctx").addEventListener("click", function (e) { if (!e.target.closest(".ctx-menu")) closeCtx(); });
    $("#sheetWrap").addEventListener("click", function (e) { if (e.target.id === "sheetWrap") closeSheet(); });
    $("#spCancel").addEventListener("click", closeSpot);
    $("#spInput").addEventListener("input", renderSpot);
    $("#spInput").addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      var q = this.value.trim();
      if (settings.ask === "web") { if (q) webSearch(q); } else call("askChatGPT", q);
      closeSpot();
    });
    $("#libSearch").addEventListener("input", renderLibrary);
    window.addEventListener("resize", scheduleLayout);
  }
  init();
})();
