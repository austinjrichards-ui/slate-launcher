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
    contrast: '<circle fill="none" stroke-width="1.8" cx="12" cy="12" r="8.6"/><path fill="currentColor" d="M12 3.4a8.6 8.6 0 0 1 0 17.2z"/>',
    person: '<circle fill="currentColor" cx="12" cy="8" r="3.8"/><path fill="currentColor" d="M4.5 19.5a7.5 6.5 0 0 1 15 0z"/>',
    briefcase: '<rect fill="currentColor" x="3" y="7.5" width="18" height="12" rx="2.6"/><path fill="none" stroke-width="1.9" d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5"/>',
    bed: '<path fill="currentColor" d="M3 7.5v11h2V16h14v2.5h2V12a3 3 0 0 0-3-3h-7v5H5V7.5z"/><circle fill="currentColor" cx="7.5" cy="11.5" r="2"/>',
    stack: '<rect fill="none" stroke-width="1.8" x="7.5" y="3.5" width="13" height="13" rx="3"/><path fill="none" stroke-width="1.8" stroke-linecap="round" d="M16.5 20.5H6.5a3 3 0 0 1-3-3v-10"/>',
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
    bell: '<path fill="none" stroke-width="1.8" stroke-linejoin="round" d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5zM10 20.5a2 2 0 0 0 4 0"/>',
    lock: '<rect fill="currentColor" x="5" y="10.5" width="14" height="11" rx="2.6"/><path fill="none" stroke-width="2.2" d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9"/>',
    unlock: '<rect fill="currentColor" x="5" y="10.5" width="14" height="11" rx="2.6"/><path fill="none" stroke-width="2.2" stroke-linecap="round" d="M8 10.5V7.6a4 4 0 0 1 7.7-1.5"/>',
    pencil: '<path fill="none" stroke-width="1.8" stroke-linejoin="round" d="M4.5 19.5l1-4.2L15.8 5a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.7 18.5z"/>',
    widget: '<g fill="currentColor"><rect x="3.5" y="3.5" width="17" height="7.5" rx="2.4"/><rect x="3.5" y="13.5" width="7" height="7" rx="2.2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2.2"/></g>',
    cal: '<rect fill="none" stroke-width="1.8" x="3.8" y="5" width="16.4" height="15.5" rx="2.8"/><path fill="none" stroke-width="1.8" stroke-linecap="round" d="M3.8 9.8h16.4M8 3v4M16 3v4"/>',
    photo: '<rect fill="none" stroke-width="1.8" x="3.5" y="4.5" width="17" height="15" rx="2.8"/><path fill="currentColor" d="M4.5 17.5l4.6-4.6 3.4 3.4 2.4-2.4 4.6 4.6z"/><circle fill="currentColor" cx="15.5" cy="9" r="1.6"/>',
    clock: '<circle fill="none" stroke-width="1.8" cx="12" cy="12" r="8.6"/><path fill="none" stroke-width="1.9" stroke-linecap="round" d="M12 7.2V12l3.2 2"/>',
    cloud: '<path fill="currentColor" d="M7 18h9.5a4 4 0 0 0 .4-7.98A5.5 5.5 0 0 0 6.6 10 4 4 0 0 0 7 18z"/>',
    szs: '<rect fill="none" stroke-width="1.9" x="7" y="7" width="10" height="10" rx="2.6"/>',
    szm: '<rect fill="none" stroke-width="1.9" x="3" y="7" width="18" height="10" rx="2.6"/>',
    szl: '<rect fill="none" stroke-width="1.9" x="3.5" y="3.5" width="17" height="17" rx="3"/>'
  };
  function I(name) { return '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="0">' + (P[name] || "") + "</svg>"; }

  // ---------- Native bridge (with a browser stand-in for previews) ----------
  var A = window.Android || (window.SlateMock = makeMock()); // mock only in desktop previews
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
    var apps = [], icons = {}, glyphs = {};
    list.forEach(function (x) {
      var p = "mock." + x[0].toLowerCase().replace(/[^a-z]/g, ""), id = p + "/Main";
      var fresh = ["ChatGPT", "Netflix", "Disney+", "Zoom", "Spotify", "Shop"].indexOf(x[0]);
      apps.push({ id: id, pkg: p, label: x[0], cat: -1, installed: Date.now() - (fresh >= 0 ? (fresh + 1) * 2 * 864e5 : 400 * 864e5), sys: fresh < 0 });
      icons[p] = JSON.stringify({ kind: "full",
        icon: "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="18 18 72 72"><rect x="18" y="18" width="72" height="72" fill="' + x[2] + '"/>' + G[x[1]] + "</svg>") });
      var gsvg = function (col) { return "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="18 18 72 72" width="144" height="144">' + G[x[1]].replace(/#fff\b/g, col) + "</svg>"); };
      glyphs["mono|" + p] = JSON.stringify({ kind: "mono", icon: gsvg("#fff") });
      glyphs["fg|" + p] = JSON.stringify({ kind: "fg", icon: gsvg(x[2] === "#1c1c1e" || x[2] === "#202024" || x[2] === "#3a3a3c" ? "#fff" : x[2]) });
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
      getShortcuts: function (id) {
        var S = { chrome: ["New Tab", "New Incognito Tab"], gmail: ["Compose"], camera: ["Take Selfie", "Record Video"], maps: ["Home", "Work"],
          messages: ["New Message"], youtube: ["Search", "Subscriptions"], spotify: ["Search", "Your Library"], notes: ["New Note"] }[id.split("/")[0].replace("mock.", "")] || [];
        return JSON.stringify(S.map(function (l, i) { return { id: "s" + i, pkg: id.split("/")[0], label: l }; }));
      },
      startShortcut: function (pkg, sid) { toast("Shortcut " + sid); },
      setKeepAwake: function () {},
      getGlyph: function (id, mode) { return glyphs[mode + "|" + id.split("/")[0]] || "{}"; },
      searchContacts: function (q) {
        q = q.toLowerCase();
        var people = [["Jordan Lee", "(206) 555-0142"], ["Sam Carter", "(206) 555-0187"], ["Alex Rivera", "alex@example.com"], ["Jamie Chen", "(425) 555-0110"], ["Morgan Patel", "(206) 555-0199"]];
        return JSON.stringify(people.filter(function (x) { return x[0].toLowerCase().split(" ").some(function (w) { return w.indexOf(q) === 0; }); })
          .map(function (x) { return { name: x[0], sub: x[1], uri: "content://com.android.contacts/mock" }; }));
      },
      openContact: function () { toast("Open contact"); },
      copyText: function () {},
      openSettingsAction: function (a) { toast("Open " + a.replace("android.settings.", "")); },
      launch: function (id) { toast("Open " + id.split("/")[0].replace("mock.", "")); },
      launchFrom: function (id) { toast("Open " + id.split("/")[0].replace("mock.", "")); },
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
      systemDark: function () { return true; },
      setLightBars: function () {},
      lockInfo: function () { return '{"locked":false,"secure":false,"enabled":true}'; },
      unlock: function () { return "open"; },
      setLockScreen: function () {},
      hasPermission: function () { return true; },
      requestPermission: function (n) { setTimeout(function () { window.onPermission(n, true); }, 30); },
      getEvents: function () {
        var d0 = new Date(); d0.setHours(0, 0, 0, 0); d0 = d0.getTime();
        var H = 3600e3, D = 864e5;
        return JSON.stringify([
          { id: 1, title: "Team sync", begin: d0 + 20.5 * H, end: d0 + 21.5 * H, allDay: false, color: "#ff453a", location: "Living room" },
          { id: 2, title: "Dinner with Sam", begin: d0 + D + 18.5 * H, end: d0 + D + 20 * H, allDay: false, color: "#30d158", location: "" },
          { id: 3, title: "Dentist", begin: d0 + 2 * D + 9.5 * H, end: d0 + 2 * D + 10.5 * H, allDay: false, color: "#0a84ff", location: "" },
          { id: 4, title: "Holiday market", begin: d0 + 4 * D, end: d0 + 5 * D, allDay: true, color: "#ff9f0a", location: "" }
        ]);
      },
      openCalendar: function () { toast("Open calendar"); },
      loadPhoto: function (i) {
        var hues = [[24, 210], [330, 260], [190, 140], [40, 300]], h = hues[Math.floor(i / 7) % hues.length];
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(' + h[1] + ',60%,38%)"/><stop offset="1" stop-color="hsl(' + h[0] + ',85%,68%)"/></linearGradient></defs>' +
          '<rect width="400" height="400" fill="url(#s)"/><circle cx="280" cy="170" r="46" fill="hsl(' + h[0] + ',100%,86%)"/><path d="M0 280l90-80 70 50 90-100 150 130v120H0z" fill="hsl(' + h[1] + ',35%,22%)"/><path d="M0 330l120-60 110 50 80-40 90 40v80H0z" fill="hsl(' + h[1] + ',40%,14%)"/></svg>';
        setTimeout(function () { window.onPhoto({ count: 24, index: i % 24, uri: "mock", taken: Date.now() - 40 * 864e5, data: "data:image/svg+xml," + encodeURIComponent(svg) }); }, 30);
      },
      openPhoto: function () { toast("Open photo"); },
      usageAccess: function () { return true; },
      desktopMode: function () { return !!window.__dex; },
      dexOff: function () { return "settings"; },
      overlayAllowed: function () { return !!window.__overlay; }, setTaskbar: function (j) { window.__taskbar = j; },
      loadBlob: function (k) { try { return localStorage.getItem("blob." + k); } catch (e) { return null; } },
      saveBlob: function (k, v) { try { localStorage.setItem("blob." + k, v); } catch (e) {} },
      setBootImage: function () { }, setBootWallpaper: function () { }, ready: function () { },
      getRecents: function () {
        var t = Date.now(), ps = ["spotify", "chrome", "youtube", "notes", "messages", "gallery", "gmail", "maps"];
        return JSON.stringify(ps.map(function (q, i) { return { pkg: "mock." + q, time: t - [4, 9, 35, 80, 200, 420, 1500, 3000][i] * 60e3 }; }));
      },
      pickWallpaper: function () {
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1400" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2a55"/><stop offset=".55" stop-color="#d9778a"/><stop offset=".72" stop-color="#ffc58f"/></linearGradient><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9a08e"/><stop offset="1" stop-color="#1a2240"/></linearGradient></defs>' +
          '<rect width="1000" height="1400" fill="url(#k)"/><circle cx="640" cy="900" r="70" fill="#ffe3b8"/><path d="M0 860l170-190 120 110 180-260 170 210 110-90 250 230v130H0z" fill="#3a3550"/><path d="M0 960l220-140 160 90 200-160 180 140 240-110v180H0z" fill="#262540"/><rect y="1000" width="1000" height="400" fill="url(#w)"/><path d="M590 1040h100M560 1080h160M600 1120h80" stroke="#ffe3b8" stroke-opacity=".5" stroke-width="6"/></svg>';
        setTimeout(function () { window.onWallpaperPicked({ url: "data:image/svg+xml," + encodeURIComponent(svg), lum: .38 }); }, 30);
      },
      getControls: function () { return JSON.stringify(ctl); },
      control: function (n, v) {
        if (n === "brightness" || n === "volume") ctl[n] = v;
        else if (n === "dndOn" || n === "dndOff") ctl.dnd = n === "dndOn";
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
    loc: null, ask: "gpt", wall: "aurora", slateSB: false, lockScreen: true, lockPreviews: true, theme: "dark",
    customWall: null, iconSize: "m", colsDelta: 0, labels: true, dockRecents: true, dock: true, badges: true, standby: true, standbyNight: true, stbPage: 0, iconStyle: "default", tint: "auto"
  }, store.get("settings", {}));
  function saveSettings() { store.set("settings", settings); }
  if (!settings.sbV) { settings.slateSB = false; settings.sbV = 2; saveSettings(); } // the tablet's own status bar is now the default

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
  var WALLS_LIGHT = {
    aurora: "radial-gradient(70% 45% at 18% 12%, #9fb0ff 0%, rgba(159,176,255,0) 70%), radial-gradient(60% 40% at 88% 28%, #e7b3ff 0%, rgba(231,179,255,0) 70%), radial-gradient(80% 50% at 22% 82%, #8fe6dc 0%, rgba(143,230,220,0) 70%), radial-gradient(65% 45% at 92% 92%, #ffc4a8 0%, rgba(255,196,168,0) 70%), #eef0fb",
    sunset: "radial-gradient(75% 45% at 20% 10%, #ffbd99 0%, rgba(255,189,153,0) 70%), radial-gradient(65% 45% at 90% 30%, #ffa8c6 0%, rgba(255,168,198,0) 70%), radial-gradient(80% 55% at 15% 90%, #c9b0ff 0%, rgba(201,176,255,0) 70%), radial-gradient(60% 40% at 85% 85%, #ffdca3 0%, rgba(255,220,163,0) 70%), #fbf0ee",
    ocean: "radial-gradient(75% 45% at 15% 15%, #92b9ff 0%, rgba(146,185,255,0) 70%), radial-gradient(65% 45% at 90% 35%, #9de6ff 0%, rgba(157,230,255,0) 70%), radial-gradient(80% 55% at 30% 90%, #a9c3f0 0%, rgba(169,195,240,0) 70%), radial-gradient(60% 40% at 90% 90%, #a6f2df 0%, rgba(166,242,223,0) 70%), #edf4fb",
    bloom: "radial-gradient(70% 45% at 20% 15%, #ffb6d5 0%, rgba(255,182,213,0) 70%), radial-gradient(65% 45% at 88% 30%, #ffd9ae 0%, rgba(255,217,174,0) 70%), radial-gradient(85% 55% at 25% 88%, #d6c0ff 0%, rgba(214,192,255,0) 70%), radial-gradient(55% 40% at 90% 92%, #ffbcbc 0%, rgba(255,188,188,0) 70%), #fbf0f5",
    graphite: "radial-gradient(80% 55% at 25% 15%, #ffffff 0%, rgba(255,255,255,0) 70%), radial-gradient(70% 55% at 85% 85%, #d4d4da 0%, rgba(212,212,218,0) 70%), #e9e9ed"
  };
  var lightOn = false, lastAccent;
  function customWallCss() {
    var c = settings.customWall;
    if (!c || !c.url) return null;
    var veil = lightOn ? "rgba(255,255,255,.06)" : "rgba(0,0,0,.18)";
    return "linear-gradient(" + veil + "," + veil + "), url(\"" + String(c.url).replace(/["\\]/g, "") + "\") center / cover no-repeat #000";
  }
  function wallFor(k) {
    if (k === "custom") { var c = customWallCss(); if (c) return c; }
    var set = lightOn ? WALLS_LIGHT : WALLS; return set[k] || set.aurora;
  }
  var booted = false, bootT;
  function paintWall(css, W, H, veil) { // the CSS wallpaper drawn on a canvas, as base64 JPEG
    var cv = document.createElement("canvas"), x = cv.getContext("2d"), m, layers = [];
    var re = /radial-gradient\((\d+)% (\d+)% at (\d+)% (\d+)%, (#[0-9a-f]{6}) 0%, (rgba\([^)]*\)) 70%\)/gi;
    var base = /(#[0-9a-f]{6})\s*$/i.exec(css);
    cv.width = W; cv.height = H;
    x.fillStyle = base ? base[1] : "#000"; x.fillRect(0, 0, W, H);
    while ((m = re.exec(css))) layers.push(m);
    layers.reverse().forEach(function (m) {
      var rx = m[1] / 100 * W, ry = m[2] / 100 * H, cx = m[3] / 100 * W, cy = m[4] / 100 * H;
      x.save(); x.translate(cx, cy); x.scale(rx, ry);
      var g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, m[5]); g.addColorStop(0.7, m[6]);
      x.fillStyle = g; x.fillRect(-cx / rx, -cy / ry, W / rx, H / ry);
      x.restore();
    });
    x.fillStyle = veil; x.fillRect(0, 0, W, H);
    return cv.toDataURL("image/jpeg", 0.9).split(",")[1];
  }
  function bootImage() { // what Android shows the instant Slate starts, before the page has drawn
    var wk = effWall(), cw = wk === "custom" && settings.customWall && settings.customWall.url;
    var a = Math.min(innerWidth, innerHeight), b = Math.max(innerWidth, innerHeight);
    var key = [wk, lightOn ? 1 : 0, cw || "", a, b].join("|");
    if (!a || key === store.get("bootKey", "")) return;
    try {
      if (cw) call("setBootWallpaper", cw, lightOn);
      else {
        var css = wallFor(wk), veil = lightOn ? "rgba(255,255,255,.04)" : "rgba(0,0,0,.18)", s = 0.5;
        call("setBootImage", paintWall(css, Math.round(a * s), Math.round(b * s), veil), paintWall(css, Math.round(b * s), Math.round(a * s), veil));
      }
      store.set("bootKey", key);
    } catch (e) { }
  }
  function bootReady() { // fade the Home Screen in once the first page's icons are showing (at most 0.7 s)
    var t0 = Date.now(), done = false;
    function waiting(t) {
      var it = t._item, c = it && it.t === "app" ? iconCache[it.id] : null;
      return c === undefined || !!(c && c.icon && !t.classList.contains("has-img"));
    }
    (function check() {
      var pg = $$("#pager .page")[0];
      if (pg && $$(".tile", pg).some(waiting) && Date.now() - t0 < 700) return setTimeout(check, 16);
      if (done) return;
      done = true;
      requestAnimationFrame(function () {
        booted = true;
        document.documentElement.classList.remove("boot");
        call("ready");
        setTimeout(bootImage, 1500);
        setTimeout(revalidateIcons, 3000);
      });
    })();
  }
  function effWall() { var f = typeof curFocus === "function" && curFocus(); return f && f.wall && (f.wall !== "custom" || settings.customWall) ? f.wall : settings.wall; }
  function applyWall() {
    var wk = effWall(), photo = wk === "custom" && settings.customWall;
    $("#wall").style.background = wallFor(wk);
    if (booted) { clearTimeout(bootT); bootT = setTimeout(bootImage, 1500); }
    var lw = $("#lkWall");
    if (lw) lw.style.background = wallFor(wk);
    // Light theme on a dark photo: keep labels, status bar and lock screen text white
    var dark = !!photo && (settings.customWall.lum == null || settings.customWall.lum < .55);
    var acc = settings.iconStyle === "tinted" && settings.tint === "auto" ? wallAccent() : null;
    if (acc !== lastAccent) { var first = lastAccent === undefined; lastAccent = acc; if (!first && acc) refreshIcons(); }
    document.body.classList.toggle("photo-dark", dark);
    call("setLightBars", lightOn && !dark);
  }
  window.onWallpaperPicked = function (j) {
    if (!j || !j.url) return toast("Couldn't use that photo");
    settings.customWall = { url: j.url, lum: typeof j.lum === "number" ? j.lum : null, accent: /^#[0-9a-f]{6}$/i.test(j.accent || "") ? j.accent : null };
    settings.wall = "custom";
    saveSettings(); applyWall();
    if (sheetOpen() && sheetMode === "settings") renderSheet();
    toast("Wallpaper set");
  };
  function minutesOf(iso) { var m = /T(\d\d):(\d\d)/.exec(iso || ""); return m ? +m[1] * 60 + +m[2] : -1; }
  function wantLight() {
    if (settings.theme === "light") return true;
    if (settings.theme !== "auto") return false;
    var now = new Date(), mins = now.getHours() * 60 + now.getMinutes();
    var d = wxData && wxData.daily, i = d && d.time ? d.time.indexOf(now.getFullYear() + "-" + ("0" + (now.getMonth() + 1)).slice(-2) + "-" + ("0" + now.getDate()).slice(-2)) : -1;
    if (i >= 0 && d.sunrise && d.sunset) {
      var rise = minutesOf(d.sunrise[i]), set = minutesOf(d.sunset[i]);
      if (rise >= 0 && set >= 0) return mins >= rise && mins < set;
    }
    var sys = call("systemDark");
    if (sys === true || sys === false) return !sys;
    return mins >= 7 * 60 && mins < 19 * 60;
  }
  function applyTheme() {
    var l = wantLight();
    if (l === lightOn && document.body.classList.contains("light") === l) return;
    lightOn = l;
    document.body.classList.toggle("light", l);
    if (typeof syncTaskbar === "function") syncTaskbar();
    applyWall();
    renderClockW();
  }
  window.onSystemTheme = function () { applyTheme(); checkDesk(); };

  // ---------- Insets & status bar ----------
  var insets = { top: 0, bottom: 0 };
  window.setInsets = function (top, bottom) {
    if (booted && insets.top === (+top || 0) && insets.bottom === (+bottom || 0)) return;
    insets.top = +top || 0; insets.bottom = +bottom || 0;
    var root = document.documentElement.style;
    root.setProperty("--sat", (slateSB() ? 0 : insets.top) + "px");
    root.setProperty("--sab", insets.bottom + "px");
    root.setProperty("--sbh", slateSB() ? "30px" : "0px");
    scheduleLayout();
  };
  var desk = false; // Samsung DeX: it brings its own status bar and taskbar
  function slateSB() { return !!settings.slateSB && !desk; }
  function applyStatusBarSetting() {
    document.body.classList.toggle("no-sb", !slateSB());
    document.body.classList.toggle("nodock", desk || settings.dock === false);
    call("setStatusBarHidden", slateSB());
    window.setInsets(insets.top, insets.bottom);
  }
  function checkDesk() {
    var d = !!call("desktopMode");
    if (d === desk) return false;
    desk = d; applyStatusBarSetting(); checkDefault(); scheduleLayout();
    return true;
  }

  var controls = {};
  function refreshControls() {
    controls = parse(call("getControls"), {}) || {};
    renderStatusIcons();
    if (ccOpen()) renderCC();
    var lt = $("#lkTorch");
    if (lt) { lt.classList.toggle("on", !!controls.torch); lt.style.visibility = controls.hasTorch === false ? "hidden" : ""; }
  }
  function renderStatusIcons() {
    var w = $("#sbWifi");
    if (controls.wifi && controls.wifiLevel >= 0) {
      var lv = controls.wifiLevel;
      w.innerHTML = '<svg viewBox="0 0 24 18"><g fill="none" stroke-linecap="round" stroke-width="2.4">' +
        '<path d="M2.4 6.6a13.6 13.6 0 0 1 19.2 0" stroke="currentColor" stroke-opacity="' + (lv >= 3 ? 1 : .35) + '"/>' +
        '<path d="M5.6 9.9a9.1 9.1 0 0 1 12.8 0" stroke="currentColor" stroke-opacity="' + (lv >= 2 ? 1 : .35) + '"/>' +
        '<path d="M8.8 13.2a4.6 4.6 0 0 1 6.4 0" stroke="currentColor" stroke-opacity="' + (lv >= 1 ? 1 : .35) + '"/></g>' +
        '<circle cx="12" cy="16.2" r="1.6" fill="currentColor"/></svg>';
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
  var lastDay = new Date().getDate();
  function updateTime() {
    var d = new Date(), t = hm(d);
    $("#sbTime").textContent = t;
    $("#sbDate").textContent = shortDate.format(d).replace(/,/g, "");
    $("#ncTime").textContent = t;
    $("#ncDate").textContent = longDate.format(d);
    $("#lkTime").textContent = t;
    $("#lkDate").innerHTML = "<span>" + esc(longDate.format(d)) + "</span>" + lockWeather();
    renderClockW(d);
    if (d.getDate() !== lastDay) { lastDay = d.getDate(); loadEvents(); renderCalendarW(); }
  }
  var lastMin = -1;
  function tick() {
    updateTime();
    if (stb.open) renderStandbyTime();
    var m = new Date().getMinutes();
    if (m !== lastMin) { lastMin = m; applyTheme(); smartCheck(); focusCheck(); }
    setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
  }

  // ---------- Battery ----------
  var battery = { level: -1, charging: false };
  window.onBattery = function (b) {
    battery = typeof b === "string" ? parse(b, battery) : (b || battery);
    if (typeof standbyCheck === "function") standbyCheck();
    var ok = battery.level >= 0, lvl = ok ? clamp(battery.level, 0, 100) : 0, low = ok && !battery.charging && lvl <= 20;
    $("#sbPct").textContent = ok ? lvl + "%" : "";
    var bat = $("#sbBat");
    bat.querySelector("i").style.width = Math.max(8, lvl) + "%";
    bat.classList.toggle("charging", !!battery.charging);
    bat.classList.toggle("low", low);
    renderBatteryW();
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
  var wxData = null, wxMsg = "";
  var wkShort = new Intl.DateTimeFormat(undefined, { weekday: "short" });
  function renderWeatherEmpty(msg) { wxData = null; wxMsg = msg || ""; renderWeatherW(); }
  function renderWeather(d) {
    if (!d || !d.current || !d.daily || !d.hourly) return renderWeatherEmpty("Weather unavailable right now.");
    wxData = d; wxMsg = "";
    applyTheme();
    renderWeatherW();
    updateTime();
  }
  function lockWeather() {
    if (!wxData || !wxData.current) return "";
    var c = wxData.current;
    return '<span class="wx">' + wxIcon(c.weather_code, c.is_day) + Math.round(c.temperature_2m) + "°</span>";
  }
  function hoursHTML(d) {
    var c = d.current, h = d.hourly, html = '<div class="ww-hours">', start = h.time.indexOf(String(c.time).slice(0, 13) + ":00");
    if (start < 0) start = 0;
    for (var i = 0; i < 6 && start + i < h.time.length; i++) {
      var hr = +h.time[start + i].slice(11, 13);
      var label = i === 0 ? "Now" : settings.clock === "12" ? ((hr % 12) || 12) + (hr < 12 ? "AM" : "PM") : (hr < 10 ? "0" : "") + hr;
      html += '<div class="ww-h"><span class="t">' + label + '</span><span class="i">' + wxIcon(h.weather_code[start + i], h.is_day[start + i]) +
        "</span><span>" + Math.round(i === 0 ? c.temperature_2m : h.temperature_2m[start + i]) + "°</span></div>";
    }
    return html + "</div>";
  }
  function daysHTML(d) {
    var dl = d.daily;
    if (!dl.time || !dl.weather_code) return "";
    var n = Math.min(6, dl.time.length);
    var lo = Math.min.apply(null, dl.temperature_2m_min.slice(0, n)), hi = Math.max.apply(null, dl.temperature_2m_max.slice(0, n)), span = Math.max(1, hi - lo);
    var html = '<div class="ww-days">';
    for (var i = 0; i < n; i++) {
      var mn = dl.temperature_2m_min[i], mx = dl.temperature_2m_max[i];
      html += '<div class="ww-d"><span class="dn">' + (i === 0 ? "Today" : wkShort.format(new Date(dl.time[i] + "T12:00"))) + '</span><span class="i">' + wxIcon(dl.weather_code[i], 1) +
        '</span><span class="lo">' + Math.round(mn) + '°</span><span class="bar"><i style="left:' + ((mn - lo) / span * 100).toFixed(1) + "%;right:" + ((hi - mx) / span * 100).toFixed(1) +
        '%"></i></span><span>' + Math.round(mx) + "°</span></div>";
    }
    return html + "</div>";
  }
  function renderWeatherW() {
    wEls("weather").forEach(function (w) {
      var size = w._w.size;
      if (!wxData) {
        w.style.background = "";
        w.classList.remove("wx");
        w.innerHTML = '<div class="ww-empty"><b>Weather</b><span>' + esc(wxMsg || (size === "s" ? "Add your location." : "Add your location to see the forecast.")) + '</span><div class="row">' +
          '<button class="chip solid" data-act="loc">' + (size === "s" ? "Locate" : "Use My Location") + "</button>" +
          (size === "s" ? "" : '<button class="chip" data-act="city">Search City</button>') + "</div></div>";
        bindActs(w, { loc: requestLocation, city: function () { openSheet("weather"); } });
        return;
      }
      var d = wxData, c = d.current, deg = "°";
      w.style.background = wxBg(c.weather_code, c.is_day);
      w.classList.add("wx");
      var loc = '<div class="ww-loc">' + esc(settings.loc ? settings.loc.name : "My Location") + I("arrow") + "</div>";
      var temp = '<div class="ww-temp">' + Math.round(c.temperature_2m) + deg + "</div>";
      var hl = '<div class="ww-hl">H:' + Math.round(d.daily.temperature_2m_max[0]) + deg + " L:" + Math.round(d.daily.temperature_2m_min[0]) + deg + "</div>";
      var cond = '<div class="ww-ic">' + wxIcon(c.weather_code, c.is_day) + '</div><div class="ww-cond">' + wxText(c.weather_code) + "</div>";
      if (size === "s") { w.innerHTML = "<div>" + loc + temp + '</div><div class="ww-bot">' + cond + hl + "</div>"; return; }
      w.innerHTML = '<div class="ww-top"><div>' + loc + temp + '</div><div class="ww-right">' + cond + hl + "</div></div>" + hoursHTML(d) + (size === "l" ? daysHTML(d) : "");
    });
  }
  var wxLoading = false;
  function loadWeather(force) {
    if (!settings.loc) return renderWeatherEmpty();
    var cached = store.get("wx3", null), fresh = cached && cached.key === wxKey();
    if (fresh) renderWeather(cached.data);
    if (!force && fresh && Date.now() - cached.at < 20 * 60e3) return;
    if (wxLoading) return;
    wxLoading = true;
    var u = settings.unit === "F" ? "&temperature_unit=fahrenheit" : "";
    fetch("https://api.open-meteo.com/v1/forecast?latitude=" + settings.loc.lat + "&longitude=" + settings.loc.lon +
      "&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code,is_day" +
      "&daily=temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset&timezone=auto&forecast_days=6" + u)
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { store.set("wx3", { key: wxKey(), at: Date.now(), data: d }); renderWeather(d); })
      .catch(function () { if (!fresh) renderWeatherEmpty("Can't reach the weather service right now."); })
      .then(function () { wxLoading = false; });
  }
  function requestLocation() { toast("Finding your location…"); if (call("requestLocation") === undefined && !A.requestLocation) toast("Location unavailable"); }
  window.onNativeLocation = function (lat, lon, name) {
    settings.loc = { lat: Math.round(lat * 1000) / 1000, lon: Math.round(lon * 1000) / 1000, name: name || "My Location" };
    saveSettings(); loadWeather(true);
    if (sheetOpen() && sheetMode === "settings") renderSheet();
    toast("Location set" + (name ? ": " + name : ""));
  };
  window.onNativeLocationError = function (msg) { toast(msg || "Couldn't get your location"); };

  // ---------- Widgets ----------
  var WTYPES = {
    stack: { name: "Smart Stack", icon: "stack", sizes: ["s", "m", "l"], desc: "Swipe between widgets in one spot" },
    clock: { name: "Clock", icon: "clock", sizes: ["s", "m"], desc: "Time and date" },
    weather: { name: "Weather", icon: "cloud", sizes: ["s", "m", "l"], desc: "Conditions and forecast" },
    calendar: { name: "Calendar", icon: "cal", sizes: ["s", "m", "l"], desc: "Today and upcoming events" },
    music: { name: "Music", icon: "note", sizes: ["s", "m"], desc: "What's playing, with controls" },
    photos: { name: "Photos", icon: "photo", sizes: ["s", "m", "l"], desc: "Photos from your gallery" },
    battery: { name: "Battery", icon: "bolt", sizes: ["s", "m"], desc: "Battery level" }
  };
  var WCOLORS = { stack: "#5e5ce6", clock: "#3a3a3c", weather: "#2d76d6", calendar: "#ff453a", music: "#ff2d55", photos: "#ff9f0a", battery: "#30d158" };
  var SIZE_NAMES = { s: "Small", m: "Medium", l: "Large" }, CELLS = { s: 1, m: 2, l: 4 }, MAX_CELLS = 8;
  function defaultWidgets() { return [{ type: "clock", size: "s" }, { type: "weather", size: "m" }, { type: "battery", size: "s" }]; }
  function widgetCells() { return layout.widgets.reduce(function (n, w) { return n + CELLS[w.size]; }, 0); }
  function hasWidget(type) { return !!layout && layout.widgets.some(function (w) { return w.type === type || (w.type === "stack" && stackItems(w).indexOf(type) >= 0); }); }
  var STACK_DEFAULT = ["weather", "calendar", "music", "photos", "battery", "clock"];
  function stackItems(w) {
    var list = (w.items || STACK_DEFAULT).filter(function (t) { return t !== "stack" && WTYPES[t] && WTYPES[t].sizes.indexOf(w.size) >= 0; });
    return list.length ? list : ["weather"];
  }
  function stackCur(w) { var it = stackItems(w); return it[clamp(w.idx || 0, 0, it.length - 1)]; }
  var saveT;
  function saveLayoutSoon() { clearTimeout(saveT); saveT = setTimeout(saveLayout, 800); }
  function bindStack(slot, st, w, items) {
    var t;
    st._idx = clamp(w.idx || 0, 0, items.length - 1);
    st.addEventListener("scroll", function () {
      var i = clamp(Math.round(st.scrollTop / Math.max(1, st.clientHeight)), 0, items.length - 1);
      slot.classList.add("scrolling");
      clearTimeout(t);
      t = setTimeout(function () { slot.classList.remove("scrolling"); }, 1100);
      if (i === st._idx) return;
      st._idx = i; w.idx = i; saveLayoutSoon();
      $$(".spage", st).forEach(function (p, k) { p.classList.toggle("cur", k === i); });
      $$(".sdots i", slot).forEach(function (d, k) { d.classList.toggle("on", k === i); });
    }, { passive: true });
  }
  // Smart Rotate: flip stacks to what matters now
  function stackShow(type) {
    if (editing) return;
    $$("#widgets .wslot").forEach(function (slot) {
      var w = slot._w, st = slot.querySelector(".stack");
      if (!w || w.type !== "stack" || w.smart === false || !st) return;
      var i = stackItems(w).indexOf(type);
      if (i >= 0 && st._idx !== i) st.scrollTo({ top: i * st.clientHeight, behavior: "smooth" });
    });
  }
  var wasPlaying = null, shownEv = {};
  function smartCheck() {
    var now = Date.now();
    (typeof events !== "undefined" && events || []).forEach(function (e) {
      if (!e.allDay && e.begin > now && e.begin - now < 15 * 60e3 && !shownEv[e.id + ":" + e.begin]) { shownEv[e.id + ":" + e.begin] = 1; stackShow("calendar"); }
    });
  }
  function openStackEditor(w) {
    if (lock.shown) return;
    closeCtx();
    sheetMode = "stack";
    var s = $("#sheet");
    s.innerHTML = '<div class="sh-bar">Smart Stack<button id="shDone">Done</button></div>';
    tapOnly($("#shDone"), closeSheet);
    var cur = w.items || STACK_DEFAULT;
    var rows = STACK_DEFAULT.filter(function (t) { return WTYPES[t].sizes.indexOf(w.size) >= 0; }).map(function (t) {
      var r = swrow(WTYPES[t].name, cur.indexOf(t) >= 0, function (v) {
        var base = (w.items || STACK_DEFAULT).filter(function (x) { return x !== t; });
        if (v) base.push(t);
        base = STACK_DEFAULT.filter(function (x) { return base.indexOf(x) >= 0; });
        var fits = base.filter(function (x) { return WTYPES[x].sizes.indexOf(w.size) >= 0; });
        if (!fits.length) { toast("A stack needs at least one widget"); openStackEditor(w); return; }
        w.items = base; w.idx = 0;
        saveLayout(); renderHome();
        if (t === "calendar") loadEvents();
        if (t === "photos") loadPhoto(false);
      });
      r.insertBefore(el("span", "gw-ic", I(WTYPES[t].icon)), r.firstChild).style.background = WCOLORS[t];
      r.classList.add("gw");
      return r;
    });
    s.appendChild(group("Widgets", rows, "Swipe up or down on the stack to flip between these. Only widgets that come in " + SIZE_NAMES[w.size].toLowerCase() + " size can join this stack."));
    s.appendChild(group("", [swrow("Smart Rotate", w.smart !== false, function (v) { w.smart = v; saveLayout(); })],
      "Shows Music when something starts playing and Calendar shortly before an event."));
    $("#sheetWrap").classList.add("open");
  }
  function wEls(type) { return $$("#widgets .w-" + type + ", #standby .w-" + type); }
  function bindActs(root, map) {
    $$("[data-act]", root).forEach(function (b) {
      b.addEventListener("click", function (e) { e.stopPropagation(); if (!editing && map[b.dataset.act]) map[b.dataset.act](); });
    });
  }
  function safeImg(v) { return typeof v === "string" && /^data:image\/(jpeg|png|webp|svg\+xml)[;,][^"\\\s]*$/.test(v); }
  function setArt(node, art) { if (safeImg(art)) node.style.backgroundImage = 'url("' + art + '")'; else node.innerHTML = I("note"); }

  function renderWidgets() {
    var box = $("#widgets");
    box.innerHTML = "";
    layout.widgets.forEach(function (w) {
      var slot = el("div", "wslot ws-" + w.size), wd;
      slot._w = w;
      if (w.type === "stack") {
        var items = stackItems(w), idx = clamp(w.idx || 0, 0, items.length - 1);
        wd = el("div", "stack");
        items.forEach(function (t, i) {
          var pg = el("div", "spage" + (i === idx ? " cur" : "")), inner = el("div", "widget w-" + t + " sz-" + w.size);
          inner._w = { type: t, size: w.size };
          pg.appendChild(inner); wd.appendChild(pg);
        });
        slot.appendChild(wd);
        if (items.length > 1) slot.appendChild(el("div", "sdots", items.map(function (t, i) { return "<i" + (i === idx ? ' class="on"' : "") + "></i>"; }).join("")));
        bindStack(slot, wd, w, items);
      } else {
        wd = el("div", "widget w-" + w.type + " sz-" + w.size);
        wd._w = w;
        slot.appendChild(wd);
      }
      var m = el("button", "wminus");
      m.setAttribute("aria-label", "Remove widget");
      m.addEventListener("click", function (e) { e.stopPropagation(); removeWidget(w); });
      slot.appendChild(m);
      bindWidget(slot, w);
      box.appendChild(slot);
    });
    renderClockW(); renderWeatherW(); renderBatteryW(); renderCalendarW(); renderMusicW(); renderPhotosW();
    $$(".stack", box).forEach(function (st) { st.scrollTop = st._idx * st.clientHeight; });
  }
  function bindWidget(slot, w) {
    var timer, sx = 0, sy = 0, active = false, fired = false, onBtn = false;
    slot.addEventListener("pointerdown", function (e) {
      if (e.button > 0 || e.target.closest(".wminus")) return;
      onBtn = !!e.target.closest("button"); // long-press still opens the menu over a widget's buttons
      active = true; fired = false; sx = e.clientX; sy = e.clientY;
      if (editing) return;
      timer = setTimeout(function () {
        fired = true;
        showWidgetMenu(slot, w);
        pendingDrag = ctxDragTile ? { tile: slot, x: sx, y: sy, widget: true } : null;
      }, 480);
    });
    slot.addEventListener("pointermove", function (e) {
      if (!active) return;
      var d = Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy);
      if (editing && d > 8 && !wdrag) { active = false; startWDrag(slot, e); return; }
      if (d > 12) { active = false; clearTimeout(timer); }
    });
    function end(e) {
      clearTimeout(timer);
      if (active && !fired && e.type === "pointerup" && !editing && !onBtn) widgetTap(w);
      active = false;
    }
    slot.addEventListener("click", function (e) { if (fired) { e.stopPropagation(); e.preventDefault(); fired = false; } }, true);
    slot.addEventListener("pointerup", end);
    slot.addEventListener("pointercancel", end);
    slot.addEventListener("pointerleave", end);
    slot.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }
  function widgetTap(w) {
    if (w.type === "stack") return widgetTap({ type: stackCur(w), size: w.size });
    if (w.type === "clock") { var a = firstInstalled(HOME_PICKS[1]); if (a) launch(a.id); else call("control", "timer", 0); }
    else if (w.type === "weather") {
      if (!settings.loc) return openSheet("weather");
      var wa = firstInstalled(["com.sec.android.daemonapp", "com.google.android.apps.weather"]);
      if (wa) launch(wa.id); else { loadWeather(true); toast("Weather updated"); }
    }
    else if (w.type === "calendar") { if (calOK) call("openCalendar", 0, 0); }
    else if (w.type === "music") call("mediaAction", "open");
    else if (w.type === "photos") { if (photo && photo.uri) call("openPhoto", photo.uri); }
  }
  function showWidgetMenu(slot, w) {
    var t = WTYPES[w.type], items = [], ct = w.type === "stack" ? stackCur(w) : w.type;
    if (w.type === "stack") items.push({ label: "Edit Stack", icon: "stack", fn: function () { openStackEditor(w); } });
    if (ct === "photos" && photoOK) items.push({ label: "Show Next Photo", icon: "photo", fn: function () { loadPhoto(true); } });
    if (ct === "weather") items.push({ label: "Change Location", icon: "arrow", fn: function () { openSheet("weather"); } });
    t.sizes.forEach(function (sz) {
      if (sz !== w.size) items.push({ label: SIZE_NAMES[sz], icon: "sz" + sz, fn: function () { resizeWidget(w, sz); } });
    });
    items.push({ label: "Edit Home Screen", icon: "apps", fn: function () { setEditing(true); } });
    items.push({ label: w.type === "stack" ? "Remove Stack" : "Remove Widget", icon: "minusc", danger: true, fn: function () { removeWidget(w); } });
    openCtx(slot, t.name, items, true);
  }
  function resizeWidget(w, sz) {
    if (widgetCells() - CELLS[w.size] + CELLS[sz] > MAX_CELLS) return toast("Not enough room. Remove or shrink a widget first");
    w.size = sz;
    saveLayout(); renderHome();
    if (hasWidget("photos")) loadPhoto(false);
  }
  function removeWidget(w) {
    layout.widgets = layout.widgets.filter(function (x) { return x !== w; });
    saveLayout(); renderHome();
  }
  function addWidget(type, size) {
    if (widgetCells() + CELLS[size] > MAX_CELLS) return toast("No room. Remove or shrink a widget first");
    layout.widgets.push({ type: type, size: size });
    saveLayout(); closeSheet(); goPage(0); renderHome();
    if (type === "calendar" || type === "stack") loadEvents();
    if (type === "photos" || type === "stack") loadPhoto(false);
    toast(WTYPES[type].name + (type === "stack" ? " added" : " widget added"));
  }

  // Clock
  function analog(d) {
    var h = d.getHours() % 12 + d.getMinutes() / 60, m = d.getMinutes() + d.getSeconds() / 60, sec = d.getSeconds(), ticks = "";
    for (var i = 0; i < 12; i++) {
      ticks += '<line x1="50" y1="7" x2="50" y2="' + (i % 3 ? 12 : 15) + '" transform="rotate(' + i * 30 + ' 50 50)" stroke="currentColor" stroke-opacity="' + (i % 3 ? .45 : 1) +
        '" stroke-width="' + (i % 3 ? 1.6 : 2.6) + '" stroke-linecap="round"/>';
    }
    return '<svg class="wc-face" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="currentColor" fill-opacity=".07"/>' + ticks +
      '<line x1="50" y1="50" x2="50" y2="28" stroke="currentColor" stroke-width="4.6" stroke-linecap="round" transform="rotate(' + h * 30 + ' 50 50)"/>' +
      '<line x1="50" y1="50" x2="50" y2="15" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" transform="rotate(' + m * 6 + ' 50 50)"/>' +
      '<line x1="50" y1="59" x2="50" y2="12" stroke="#ff9f0a" stroke-width="1.4" stroke-linecap="round" transform="rotate(' + sec * 6 + ' 50 50)"/>' +
      '<circle cx="50" cy="50" r="2.8" fill="#ff9f0a"/></svg>';
  }
  function renderClockW(d) {
    d = d || new Date();
    var t = hm(d), side = '<div class="wc-day">' + esc(dayFmt.format(d)) + '</div><div class="wc-time">' + t + '</div><div class="wc-date">' + esc(mdDate.format(d)) + "</div>";
    wEls("clock").forEach(function (e) {
      e.innerHTML = e._w.size === "m" ? analog(d) + '<div class="wc-side">' + side + "</div>" : side;
    });
  }

  // Battery
  function renderBatteryW() {
    var ok = battery.level >= 0, lvl = ok ? clamp(battery.level, 0, 100) : 0, low = ok && !battery.charging && lvl <= 20;
    var color = low ? "var(--red)" : "var(--green)", C = 2 * Math.PI * 42, pct = ok ? lvl + "%" : "--";
    var ring = '<div class="ring"><svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="42" fill="none" stroke-width="9"/>' +
      '<circle class="bar" cx="50" cy="50" r="42" fill="none" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + C +
      '" stroke-dashoffset="' + C * (1 - lvl / 100) + '" style="stroke:' + color + '"/></svg><div class="mid">' + I(battery.charging ? "bolt" : "tablet") + "</div></div>";
    wEls("battery").forEach(function (e) {
      if (e._w.size === "m") {
        e.innerHTML = ring + '<div class="wb-info"><div class="wb-pct">' + pct + '</div><div class="wb-st">' + (battery.charging ? "Charging" : low ? "Low Battery" : "Tablet") +
          '</div><div class="wb-bar"><i style="width:' + lvl + "%;background:" + color + '"></i></div></div>';
      } else e.innerHTML = ring + '<div class="wb-pct">' + pct + "</div>";
    });
  }

  // Calendar
  var events = [], calOK = false;
  var monthFmt = new Intl.DateTimeFormat(undefined, { month: "long" });
  function loadEvents() {
    if (!hasWidget("calendar") && !stb.open) return;
    calOK = !!call("hasPermission", "calendar");
    events = calOK ? (parse(call("getEvents", 31), []) || []) : [];
    renderCalendarW();
  }
  function dayDiff(t) { var a = new Date(), b = new Date(t); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return Math.round((b - a) / 864e5); }
  function evTime(e, withDay) {
    var dd = dayDiff(e.begin), day = dd <= 0 ? "" : dd === 1 ? "Tomorrow" : wkShort.format(new Date(e.begin));
    var t = e.allDay ? "All day" : hm(new Date(e.begin)) + " – " + hm(new Date(e.end));
    return withDay && day ? day + " · " + t : t;
  }
  function evHTML(e, withDay) {
    var c = /^#[0-9a-f]{6}$/i.test(e.color) ? e.color : "var(--blue)";
    return '<button class="wev" data-ev="' + (+e.id || 0) + '" data-begin="' + (+e.begin || 0) + '" style="--c:' + c + '"><b>' + esc(e.title || "Event") + "</b><span>" + esc(evTime(e, withDay)) + "</span></button>";
  }
  function monthHTML(d) {
    var y = d.getFullYear(), m = d.getMonth(), lead = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), has = {};
    events.forEach(function (e) { var x = new Date(e.begin); if (x.getMonth() === m && x.getFullYear() === y) has[x.getDate()] = 1; });
    var html = '<div class="wcal-month"><div class="wcal-mh">' + esc(monthFmt.format(d)) + '</div><div class="wcal-grid">';
    ["S", "M", "T", "W", "T", "F", "S"].forEach(function (x) { html += '<span class="dw">' + x + "</span>"; });
    for (var i = 0; i < lead; i++) html += "<span></span>";
    for (var n = 1; n <= days; n++) html += '<span class="' + (n === d.getDate() ? "today" : "") + (has[n] ? " has" : "") + '"><i>' + n + "</i></span>";
    return html + "</div></div>";
  }
  function renderCalendarW() {
    var els = wEls("calendar");
    if (!els.length) return;
    var d = new Date(), head = '<div class="wcal-day">' + esc(dayFmt.format(d)) + '</div><div class="wcal-num">' + d.getDate() + "</div>";
    var today = events.filter(function (e) { return dayDiff(e.begin) <= 0; });
    var none = function (msg) { return '<div class="wcal-none">' + msg + "</div>"; };
    els.forEach(function (w) {
      var size = w._w.size;
      if (!calOK) {
        w.innerHTML = '<div class="wperm">' + head + '<button class="chip solid" data-act="allow">' + (size === "s" ? "Show Events" : "Show My Events") + "</button></div>";
        bindActs(w, { allow: function () { call("requestPermission", "calendar"); } });
        return;
      }
      if (size === "s") {
        var l1 = (today.length ? today : events).slice(0, 2);
        w.innerHTML = head + '<div class="wcal-evs">' + (l1.length ? l1.map(function (e) { return evHTML(e, !today.length); }).join("") : none("No events today")) + "</div>";
      } else if (size === "m") {
        var l2 = events.slice(0, 3);
        w.innerHTML = '<div class="wcal-left">' + head + '</div><div class="wcal-evs">' + (l2.length ? l2.map(function (e) { return evHTML(e, true); }).join("") : none("No upcoming events")) + "</div>";
      } else {
        var l3 = events.slice(0, 3);
        w.innerHTML = '<div class="wcal-ltop"><div class="wcal-left">' + head + "</div>" + monthHTML(d) + '</div><div class="wcal-evs">' +
          (l3.length ? l3.map(function (e) { return evHTML(e, true); }).join("") : none("No upcoming events")) + "</div>";
      }
      $$(".wev", w).forEach(function (b) {
        b.addEventListener("click", function (e) { e.stopPropagation(); if (!editing) call("openCalendar", +b.dataset.begin, +b.dataset.ev); });
      });
    });
  }

  // Music
  function renderMusicW() {
    var els = wEls("music");
    if (!els.length) return;
    var m = parse(call("getMedia"), {}) || {}, access = !window.Android || !!call("notifAccess");
    els.forEach(function (w) {
      var sig = [access, m.title, m.artist, m.app, m.playing, (m.art || "").length, w._w.size].join("|");
      if (w._sig === sig) return;
      w._sig = sig;
      if (!access) {
        w.innerHTML = '<div class="wperm"><div class="wmu-art sm">' + I("note") + '</div><span>See what\'s playing</span><button class="chip solid" data-act="allow">Allow Access</button></div>';
        bindActs(w, { allow: function () { call("control", "notifAccess", 0); } });
        return;
      }
      var pp = m.title ? '<button class="wmu-pp" data-a="toggle">' + I(m.playing ? "pause" : "play") + "</button>" : "";
      var info = '<div class="wmu-info"><b></b><span></span></div>';
      if (w._w.size === "s") w.innerHTML = '<div class="wmu-top"><div class="wmu-art"></div>' + pp + "</div>" + info;
      else w.innerHTML = '<div class="wmu-art"></div><div class="wmu-right">' + info + (m.title ? ctlHTML(m, "wmu-ctl") : "") + "</div>";
      setArt(w.querySelector(".wmu-art"), m.art);
      w.querySelector(".wmu-info b").textContent = m.title || "Not Playing";
      w.querySelector(".wmu-info span").textContent = m.title ? (m.artist || m.app || "") : "Play something to see it here";
      wireCtl(w);
    });
  }

  // Photos
  var photo = null, photoIdx = store.get("photoIdx", 0), photoOK = false, photoBusy = false, photoAt = 0;
  var capFmt = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });
  function loadPhoto(next) {
    if (!hasWidget("photos") && !stb.open) return;
    photoOK = !!call("hasPermission", "photos");
    if (!photoOK) return renderPhotosW();
    if (next) { photoIdx = (photoIdx + 1) % 100000; store.set("photoIdx", photoIdx); }
    if (photoBusy) return;
    photoBusy = true;
    setTimeout(function () { photoBusy = false; }, 8000);
    var ws = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ws")) || 170;
    var big = layout.widgets.some(function (w) { return (w.type === "photos" || (w.type === "stack" && stackItems(w).indexOf("photos") >= 0)) && w.size !== "s"; });
    var px = stb.open ? Math.max(innerWidth, innerHeight) * Math.min(2, window.devicePixelRatio || 1) : ws * (big ? 2.1 : 1.05) * (window.devicePixelRatio || 1);
    call("loadPhoto", photoIdx * 7, Math.round(Math.min(stb.open ? 2400 : 1400, px)));
  }
  window.onPhoto = function (p) {
    photoBusy = false;
    setTimeout(renderStandbyPhoto, 0);
    p = typeof p === "string" ? parse(p, {}) : (p || {});
    if (safeImg(p.data)) { photo = p; if (p.data.length < 1500000) call("saveBlob", "photo", JSON.stringify(p)); }
    else if (p.count === 0) photo = { empty: true };
    photoAt = Date.now();
    renderPhotosW();
  };
  function renderPhotosW() {
    wEls("photos").forEach(function (w) {
      var sig = [photoOK, photo && (photo.data || "").length, photo && photo.taken, photo && photo.empty, w._w.size].join("|");
      if (w._sig === sig) return;
      w._sig = sig;
      w.style.backgroundImage = "";
      if (!photoOK) {
        w.innerHTML = '<div class="wperm"><div class="wph-ic">' + I("photo") + '</div><span>Show photos from your gallery</span><button class="chip solid" data-act="allow">Allow Access</button></div>';
        bindActs(w, { allow: function () { call("requestPermission", "photos"); } });
        return;
      }
      if (!photo) { w.innerHTML = '<div class="wph-load"></div>'; return; }
      if (photo.empty) { w.innerHTML = '<div class="wperm"><div class="wph-ic">' + I("photo") + "</div><span>No photos yet</span></div>"; return; }
      w.style.backgroundImage = 'url("' + photo.data + '")';
      w.innerHTML = w._w.size === "s" || !photo.taken ? "" : '<div class="wph-cap">' + esc(capFmt.format(new Date(photo.taken))) + "</div>";
    });
  }

  // Widget gallery
  var sheetMode = "settings";
  function openGallery() {
    if (lock.shown) return;
    closeCtx();
    sheetMode = "gallery";
    var s = $("#sheet"), used = widgetCells();
    s.innerHTML = '<div class="sh-bar">Add Widget<button id="shDone">Done</button></div>';
    tapOnly($("#shDone"), closeSheet);
    var rows = Object.keys(WTYPES).map(function (k) {
      var t = WTYPES[k], r = el("div", "srow gw", '<span class="gw-ic" style="background:' + WCOLORS[k] + '">' + I(t.icon) + '</span><span class="gw-t"><b></b><span></span></span><div class="seg"></div>');
      r.querySelector("b").textContent = t.name;
      r.querySelector(".gw-t span").textContent = t.desc;
      t.sizes.forEach(function (sz) {
        var b = el("button", "", SIZE_NAMES[sz]);
        b.disabled = used + CELLS[sz] > MAX_CELLS;
        b.addEventListener("click", function () { addWidget(k, sz); });
        r.querySelector(".seg").appendChild(b);
      });
      return r;
    });
    s.appendChild(group("", rows, "Widgets sit at the top of your first Home Screen page. Small takes 1 space, Medium 2 and Large 4: " +
      (MAX_CELLS - used) + " of " + MAX_CELLS + " spaces are free. Long-press a widget to resize or remove it."));
    $("#sheetWrap").classList.add("open");
  }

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
  function saveLayout() { store.set("layout2", layout); syncTaskbar(); }
  var tbT, tbLast = "";
  function syncTaskbar() {
    clearTimeout(tbT);
    tbT = setTimeout(function () {
      var on = !!settings.taskbar && !!call("overlayAllowed");
      var cfg = on ? {
        on: true, auto: settings.tbAuto !== false, light: lightOn,
        recents: !!settings.dockRecents && !!sysRecents,
        apps: (layout ? layout.dock : []).filter(function (it) { return it.t === "app" && appById[it.id]; }).map(function (it) { return it.id; })
      } : { on: false };
      var j = JSON.stringify(cfg);
      if (j !== tbLast) { tbLast = j; call("setTaskbar", j); }
    }, 300);
  }
  function appItem(a) { return { t: "app", id: a.id }; }
  function allTop() { return layout.home.concat(layout.dock); }
  function allItems() {
    var out = [];
    allTop().forEach(function (it) { if (it.t === "folder") out = out.concat(it.items); else out.push(it); });
    return out;
  }
  function onHomeOrDock(id) { return allItems().some(function (it) { return it.t === "app" && it.id === id; }); }
  function buildDefaultLayout() {
    layout = { dock: [], home: [], known: [], widgets: defaultWidgets() };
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
    if (!layout.widgets) layout.widgets = defaultWidgets();
    if (settings.dockV !== 3) { // v10.1 moved the Dock's apps to the front of page one: put them back
      settings.dockV = 3; settings.dock = true; saveSettings();
      if (!layout.dock.length && apps.length) {
        var picks = {};
        DOCK_PICKS.forEach(function (g) { g.forEach(function (p) { picks[p] = 1; }); });
        while (layout.dock.length < 6 && layout.home.length && layout.home[0].t === "app" && appById[layout.home[0].id] && picks[appById[layout.home[0].id].pkg]) layout.dock.push(layout.home.shift());
        if (!layout.dock.length) DOCK_PICKS.forEach(function (g) { var a = firstInstalled(g); if (a && layout.dock.length < 5) { layout.home = layout.home.filter(function (x) { return !(x.t === "app" && x.id === a.id); }); layout.dock.push(appItem(a)); } });
        saveLayout();
      }
    }
    if (!apps.length) return;
    var valid = function (it) { return it.t !== "app" || !!appById[it.id]; };
    layout.dock = layout.dock.filter(valid);
    layout.home = layout.home.filter(valid);
    allTop().forEach(function (f) { if (f.t === "folder") f.items = f.items.filter(valid); });
    normalizeFolders();
    var known = {};
    (layout.known || []).forEach(function (id) { known[id] = 1; });
    apps.forEach(function (a) { if (!known[a.id] && !onHomeOrDock(a.id)) layout.home.push(appItem(a)); });
    layout.known = apps.map(function (a) { return a.id; });
    saveLayout();
  }
  function hostOf(url) { try { return new URL(url).hostname.replace(/^www\./, ""); } catch (e) { return url; } }
  function itemLabel(it) { return it.t === "folder" ? it.name || "Folder" : it.t === "app" ? (appById[it.id] || {}).label || "" : it.label || hostOf(it.url); }
  function favicon(url) { return "https://www.google.com/s2/favicons?sz=128&domain=" + encodeURIComponent(hostOf(url)); }

  // ---------- Icons ----------
  var iconCache = {}, iconWait = {}, iconQueue = [], iconBusy = false, iconGen = 0;
  // Dark and Tinted icon styles: the icon's artwork is redrawn on a dark (or tinted) background
  var TINTS = { auto: null, blue: "#7ab8ff", purple: "#c49bff", pink: "#ff9ccf", orange: "#ffbd6e", yellow: "#ffe27a", green: "#8be39a", teal: "#7fe3e3", gray: "#e5e5ea" };
  var WALL_ACCENT = { aurora: "#9fb3ff", sunset: "#ffb38a", ocean: "#7fd0ff", bloom: "#ffa3cf", graphite: "#d8d8de" };
  function hexRgb(h) { var n = parseInt(String(h).slice(1), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgbHex(r, g, b) { return "#" + [r, g, b].map(function (v) { return ("0" + Math.round(clamp(v, 0, 255)).toString(16)).slice(-2); }).join(""); }
  function pastel(h) { // keep the hue, make it a soft, bright tint
    var c = hexRgb(h), r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, hue = 0;
    if (d < .06) return "#e5e5ea";
    hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hue = (hue * 60 + 360) % 360;
    var S = .78, L = .76, C = (1 - Math.abs(2 * L - 1)) * S, X = C * (1 - Math.abs((hue / 60) % 2 - 1)), m = L - C / 2, rgb;
    rgb = hue < 60 ? [C, X, 0] : hue < 120 ? [X, C, 0] : hue < 180 ? [0, C, X] : hue < 240 ? [0, X, C] : hue < 300 ? [X, 0, C] : [C, 0, X];
    return rgbHex((rgb[0] + m) * 255, (rgb[1] + m) * 255, (rgb[2] + m) * 255);
  }
  function wallAccent() {
    if (settings.wall === "custom" && settings.customWall) return settings.customWall.accent ? pastel(settings.customWall.accent) : "#7ab8ff";
    return WALL_ACCENT[settings.wall] || WALL_ACCENT.aurora;
  }
  function tintColor() { return TINTS[settings.tint] || wallAccent(); }
  function mixHex(a, b, t) { var x = hexRgb(a), y = hexRgb(b); return rgbHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); }
  function styleIcon(gl, style, color, cb) {
    var S = 144, img = new Image();
    img.onload = function () {
      var c = document.createElement("canvas"), x = c.getContext("2d"), t = document.createElement("canvas"), tx = t.getContext("2d");
      c.width = c.height = t.width = t.height = S;
      var pad = gl.kind === "legacy" ? S * .15 : 0;
      tx.drawImage(img, pad, pad, S - 2 * pad, S - 2 * pad);
      if (style === "tinted") {
        var d = tx.getImageData(0, 0, S, S), px = d.data, rgb = hexRgb(color), mono = gl.kind === "mono";
        for (var i = 0; i < px.length; i += 4) {
          var l = (.2126 * px[i] + .7152 * px[i + 1] + .0722 * px[i + 2]) / 255;
          px[i + 3] = px[i + 3] * (mono ? 1 : .35 + .65 * l);
          px[i] = rgb[0]; px[i + 1] = rgb[1]; px[i + 2] = rgb[2];
        }
        tx.putImageData(d, 0, 0);
      }
      var grd = x.createLinearGradient(0, 0, 0, S);
      if (style === "tinted") { grd.addColorStop(0, mixHex(color, "#000000", .74)); grd.addColorStop(1, mixHex(color, "#000000", .9)); }
      else { grd.addColorStop(0, "#38383c"); grd.addColorStop(1, "#151517"); }
      x.fillStyle = grd; x.fillRect(0, 0, S, S);
      x.drawImage(t, 0, 0);
      var out = null;
      try { out = { kind: "full", icon: c.toDataURL("image/png") }; } catch (e) {}
      cb(out);
    };
    img.onerror = function () { cb(null); };
    img.src = gl.icon;
  }
  function refreshIcons() {
    iconGen++; iconCache = {}; iconWait = {}; iconQueue = [];
    renderHome();
    if (openFolderItem) renderFolderGrid();
    if (spotOpen()) renderSpot();
  }
  function applyIcon(tile, d) {
    if (!d || !d.icon) return;
    var img = tile.querySelector("img");
    if (d.kind === "legacy") tile.classList.add("legacy");
    img.onload = function () { tile.classList.add("has-img"); };
    img.src = d.icon;
    if (img.complete && img.naturalWidth) tile.classList.add("has-img"); // already decoded: no placeholder frame
  }
  var iconDisk = parse(call("loadBlob", "icons") || "null", null) || {}, iconDiskT, fromDisk = {};
  function iconKey(id) {
    var a = appById[id], st = settings.iconStyle || "default";
    return st + (st === "tinted" ? tintColor() : "") + "|" + id + "|" + ((a && a.upd) || 0);
  }
  function saveIconDisk() {
    clearTimeout(iconDiskT);
    iconDiskT = setTimeout(function () {
      var keep = {};
      Object.keys(iconDisk).forEach(function (k) { var id = k.split("|")[1]; if (appById[id] && iconKey(id) === k) keep[k] = iconDisk[k]; });
      iconDisk = keep;
      call("saveBlob", "icons", JSON.stringify(keep));
    }, 2500);
  }
  function revalidateIcons() { // icons from last time may be out of date (a new icon theme): check them quietly
    var ids = Object.keys(fromDisk).filter(function (id) { return (settings.iconStyle || "default") === "default"; }), changed = false;
    fromDisk = {};
    (function next() {
      var id = ids.shift();
      if (!id) { if (changed) { saveIconDisk(); refreshIcons(); } return; }
      var d = parse(call("getIcon", id), null);
      if (d && d.icon && iconCache[id] && d.icon !== iconCache[id].icon) { iconDisk[iconKey(id)] = d; changed = true; }
      setTimeout(next, 40);
    })();
  }
  function wantIcon(tile, id) {
    if (iconCache[id] === undefined) { var dk = iconDisk[iconKey(id)]; if (dk && dk.icon) { iconCache[id] = dk; fromDisk[id] = 1; } }
    if (iconCache[id] !== undefined) return applyIcon(tile, iconCache[id]);
    (iconWait[id] = iconWait[id] || []).push(tile);
    if (iconWait[id].length === 1) iconQueue.push(id);
    pumpIcons();
  }
  function pumpIcons() {
    if (iconBusy || !iconQueue.length) return;
    iconBusy = true;
    setTimeout(function () {
      var id = iconQueue.shift(), style = settings.iconStyle || "default", gen = iconGen;
      function done(d) {
        if (gen === iconGen) {
          iconCache[id] = d;
          if (d && d.icon) { iconDisk[iconKey(id)] = d; saveIconDisk(); }
          (iconWait[id] || []).forEach(function (t) { applyIcon(t, d); });
          delete iconWait[id];
        }
        iconBusy = false;
        pumpIcons();
      }
      if (style === "default") return done(parse(call("getIcon", id), null));
      var gl = parse(call("getGlyph", id, style === "tinted" ? "mono" : "fg"), null);
      if (!gl || !gl.icon) return done(parse(call("getIcon", id), null));
      styleIcon(gl, style, tintColor(), done);
    }, 0);
  }
  // Notification badges: red counts on app icons and folders
  var badgeMap = {};
  function loadBadges() {
    badgeMap = {};
    if (settings.badges === false) return;
    (parse(call("getNotifications"), []) || []).forEach(function (n) { if (n.pkg) badgeMap[n.pkg] = (badgeMap[n.pkg] || 0) + (n.number > 0 ? n.number : 1); });
  }
  function itemBadge(it) {
    if (!it) return 0;
    if (it.t === "app") { var a = appById[it.id]; return a ? badgeMap[a.pkg] || 0 : 0; }
    if (it.t === "folder") return it.items.reduce(function (n, x) { return n + itemBadge(x); }, 0);
    return 0;
  }
  function applyBadges() {
    $$(".grid.home .tile, #dock .tile, #dockRec .tile, #fdGrid .tile, #libGrid .tile, #cvGrid .tile").forEach(function (t) {
      var n = itemBadge(t._item), b = t.querySelector(":scope > .badge");
      if (!n) { if (b) t.removeChild(b); return; }
      if (!b) { b = el("span", "badge"); t.appendChild(b); }
      b.textContent = n > 999 ? "999+" : String(n);
    });
  }
  function makeTile(label, cls) {
    var t = el("div", "tile" + (cls ? " " + cls : ""), '<span class="ic"><img alt=""><span class="ph"></span></span><span class="lb"></span>');
    t.querySelector(".lb").textContent = label;
    t.querySelector(".ph").textContent = (label || "?").trim().charAt(0).toUpperCase();
    return t;
  }
  function itemTile(it, where) {
    if (it.t === "folder") return folderTile(it, where);
    var t;
    if (it.t === "app") {
      var a = appById[it.id];
      t = makeTile(a ? a.label : "?");
      if (a) wantIcon(t, a.id);
    } else {
      t = makeTile(it.label || hostOf(it.url), "web");
      applyIcon(t, { icon: favicon(it.url) });
    }
    t._item = it;
    if (where === "home" || where === "dock" || where === "folder") {
      var m = el("button", "minus");
      m.setAttribute("aria-label", "Remove");
      m.addEventListener("click", function (e) { e.stopPropagation(); removeItem(it); });
      t.appendChild(m);
    }
    bindTile(t, {
      tap: function () { openItem(it, t); },
      long: function () { showTileMenu(t, it, where); },
      draggable: where === "home" || where === "dock" || where === "folder"
    });
    return t;
  }
  function openItem(it, tile) {
    if (it.t === "app") launch(it.id, tile); else call("openUrl", it.url);
  }
  var recents = store.get("recents", []);
  function launch(id, tile) { // with a tile, the app zooms out of its icon
    var ic = tile && tile.querySelector(".ic"), r = ic && ic.getBoundingClientRect();
    if (r && r.width) call("launchFrom", id, r.left, r.top, r.width, r.height); else call("launch", id);
    recents = [id].concat(recents.filter(function (r) { return r !== id; })).slice(0, 8);
    store.set("recents", recents);
  }

  // ---------- Home rendering ----------
  var geo = { cols: 5, perFirst: 20, perPage: 30 };
  var pageIndex = 0, layoutTimer;
  function scheduleLayout() { clearTimeout(layoutTimer); layoutTimer = setTimeout(renderHome, 60); }

  var ICON_SCALE = { s: .84, m: 1, l: 1.16 };
  function colsFor(portrait, Wd) {
    var base = portrait ? (Wd >= 700 ? 5 : 4) : (Wd >= 1150 ? 7 : 6);
    return clamp(base + (+settings.colsDelta || 0), 3, 9);
  }
  function computeGeo() {
    var Wd = innerWidth, Ht = innerHeight, portrait = Ht >= Wd;
    document.body.classList.toggle("land", !portrait);
    document.body.classList.toggle("nolabels", settings.labels === false);
    var cols = colsFor(portrait, Wd);
    var icon = (portrait ? (Wd >= 700 ? 70 : 62) : (Ht >= 760 ? 66 : 60)) * (ICON_SCALE[settings.iconSize] || 1);
    // never let icons crowd each other when there are more columns
    icon = Math.round(Math.min(icon, (Math.min(Wd - 56, portrait ? 760 : 1080) / cols) - 20));
    var root = document.documentElement.style;
    root.setProperty("--cols", cols);
    root.setProperty("--icon", icon + "px");
    var wg = portrait ? 22 : 20, ws;
    if (portrait) ws = Math.floor((Math.min(Wd - 56, 760) - 3 * wg) / 4);
    else { // three rows of widgets beside the icons
      var bh = $("#banner").classList.contains("show") ? $("#banner").offsetHeight + 14 : 0;
      ws = clamp(Math.floor(($("#pager").clientHeight - 18 - bh - 24 - 2 * wg) / 3), 120, 172);
    }
    geo.ws = ws; geo.wg = wg;
    root.setProperty("--ws", ws + "px");
    root.setProperty("--wg", wg + "px");
    root.setProperty("--gridw", portrait ? "760px" : "1080px");
    geo.cols = cols; geo.icon = icon; geo.portrait = portrait;
  }

  function renderDock() {
    var dock = $("#dock");
    dock.innerHTML = "";
    layout.dock.filter(focusVisible).forEach(function (it) { dock.appendChild(itemTile(it, "dock")); });
    renderDockRecents();
  }

  // ---------- Recent apps (needs Usage Access) ----------
  var sysRecents = null; // null = no access
  function loadRecents() {
    if (!call("usageAccess")) { sysRecents = null; return; }
    sysRecents = (parse(call("getRecents"), []) || []).map(function (r) {
      var a = appByPkg[r.pkg];
      return a ? { app: a, time: r.time } : null;
    }).filter(Boolean);
  }
  function recentTile(r, cls) {
    var a = r.app, t = makeTile(a.label, cls);
    wantIcon(t, a.id);
    t._item = appItem(a);
    bindTile(t, {
      tap: function () { closeSwitcher(); launch(a.id); },
      long: function () {
        var items = [];
        if (!onHomeOrDock(a.id)) items.push({ label: "Add to Home Screen", icon: "plusc", fn: function () { layout.home.push(appItem(a)); saveLayout(); renderHome(); toast(a.label + " added to Home Screen"); } });
        items.push({ label: "App Info", icon: "info", fn: function () { call("appInfo", a.pkg); } });
        openCtx(t, a.label, withShortcuts(a.id, items), false);
      }
    });
    return t;
  }
  function renderDockRecents() {
    var box = $("#dockRec");
    box.innerHTML = "";
    if (!settings.dockRecents || !sysRecents || !sysRecents.length) return;
    var inDock = {};
    layout.dock.forEach(function (it) { if (it.t === "app" && appById[it.id]) inDock[appById[it.id].pkg] = 1; });
    var list = sysRecents.filter(function (r) { return !inDock[r.app.pkg]; });
    var room = Math.floor((innerWidth - 48 - $("#dock").offsetWidth - 32 - 23) / (geo.icon + 22));
    list = list.slice(0, clamp(room, 0, 3));
    if (!list.length) return;
    box.appendChild(el("span", "dsep"));
    list.forEach(function (r) { box.appendChild(recentTile(r, "rec")); });
    applyBadges();
  }

  // ---------- Motion: things glide to their new places instead of jumping ----------
  var SPRING = "cubic-bezier(.32,.72,0,1)";
  function flipSnap(els) { return els.map(function (e) { return [e, e.getBoundingClientRect()]; }); }
  function flipPlay(pairs, skip) {
    pairs.forEach(function (p) {
      var e = p[0], a = p[1];
      if (e === skip || !e.isConnected) return;
      if (e._flip) e._flip.cancel();
      var b = e.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
      if ((Math.abs(dx) < 1 && Math.abs(dy) < 1) || Math.abs(dx) > innerWidth * 0.6 || !e.animate) return;
      e._flip = e.animate([{ translate: dx + "px " + dy + "px" }, { translate: "0px 0px" }], { duration: 380, easing: SPRING });
    });
  }
  function flipping(e) { return !!(e && e._flip && e._flip.playState === "running"); }
  function homeEls() { return $$("#pager .tile, #widgets .wslot"); }
  function renderHome() { // same as before, but tiles and widgets that move glide there, and new ones grow in
    var w0 = innerWidth, before = {}, keys = [];
    homeEls().forEach(function (e) { var k = e._item || e._w; if (k) { keys.push(k); before[keys.length - 1] = e.getBoundingClientRect(); } });
    renderHomeNow();
    if (!booted || innerWidth !== w0 || !keys.length) return;
    homeEls().forEach(function (e) {
      var i = keys.indexOf(e._item || e._w);
      if (i >= 0) return flipPlay([[e, before[i]]]);
      var r = e.getBoundingClientRect();
      if (e.animate && r.right > 0 && r.left < innerWidth) e.animate([{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }], { duration: 300, easing: SPRING });
    });
  }
  function renderHomeNow() {
    computeGeo();
    renderDock();
    renderWidgets();
    var pager = $("#pager"), page1 = $("#page1"), lib = $("#libPage");
    $$(".page.extra", pager).forEach(function (p) { p.remove(); });
    var avail = pager.clientHeight - 18 - 8;
    var minCell = geo.icon + (settings.labels === false ? 22 : 40);
    var bannerH = $("#banner").classList.contains("show") ? $("#banner").offsetHeight + 14 : 0;
    var hasW = layout.widgets.length > 0, cols1 = geo.cols, top;
    if (geo.portrait) top = (hasW ? $("#widgets").offsetHeight + 24 : 0) + bannerH;
    else {
      // Landscape: widgets form a column on the left of page 1, apps fill the rest
      top = bannerH;
      if (hasW) cols1 = clamp(Math.floor((pager.clientWidth - 56 - (2 * geo.ws + geo.wg) - 30) / (geo.icon + (settings.labels === false ? 40 : 54))), 3, geo.cols);
    }
    var rowsN = clamp(Math.floor(avail / minCell), 1, geo.portrait ? 7 : 5);
    var rows1 = clamp(Math.floor((avail - top) / minCell), geo.portrait ? 0 : 1, 5);
    var rowH1 = rows1 ? Math.min(150, (avail - top) / rows1) : minCell;
    var rowHN = Math.min(150, avail / rowsN);
    geo.perFirst = rows1 * cols1; geo.perPage = rowsN * geo.cols;

    var items = layout.home.filter(focusVisible), pages = [items.splice(0, geo.perFirst)];
    while (items.length) pages.push(items.splice(0, geo.perPage));

    var g1 = $("#grid1");
    g1.innerHTML = "";
    g1.style.setProperty("--rowh", rowH1 + "px");
    g1.style.setProperty("--cols", cols1);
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
    applyBadges();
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
  // iOS-style App Library: apps sorted into automatic categories
  var LIB_CATS = [
    ["Games", 0, /\bgames?\b|chess|puzzle|minecraft|roblox|candy|clash|sudoku|solitaire|wordle|crossword/i],
    ["Productivity & Finance", 7, /docs|sheets|slides|office|\bword\b|excel|powerpoint|drive|calendar|mail|outlook|notes|\bkeep\b|onenote|notion|to ?do|tasks|evernote|zoom|teams|slack|\bmeet\b|bank|\bpay\b|wallet|finance|money|venmo|paypal|\bcash|invest|chatgpt|gemini|copilot|claude|authenticator|scanner|pdf|dropbox|onedrive/i],
    ["Social", 4, /messag|\bchat|whatsapp|telegram|signal|discord|facebook|instagram|snapchat|tiktok|twitter|threads|reddit|linkedin|pinterest|\bphone\b|dialer|contacts|skype|\bline\b|wechat|viber|bluesky|mastodon/i],
    ["Entertainment", 2, /netflix|youtube|disney|prime ?video|hulu|twitch|plex|crunchyroll|paramount|peacock|tubi|vimeo|\btv\b|spotify|music|soundcloud|pandora|tidal|deezer|shazam|podcast|radio|audible|\bmax\b|movies/i],
    ["Creativity", 3, /camera|gallery|photo|picsart|canva|lightroom|snapseed|vsco|\bdraw|sketch|paint|procreate|\bart\b|design|editor|capcut|inshot|studio|penup/i],
    ["Information & Reading", 5, /news|kindle|books|reader|weather|wiki|medium|flipboard|feedly|magazine|comic|webtoon|libby/i],
    ["Travel", 6, /maps|waze|uber(?! ?eats)|lyft|airbnb|booking|expedia|hotel|flight|airline|transit|\btrip|travel|citymapper/i],
    ["Shopping & Food", -1, /shop|amazon|ebay|walmart|target|etsy|temu|shein|aliexpress|doordash|uber ?eats|grubhub|instacart|\bfood|starbucks|mcdonald|pizza|recipe|grocer/i],
    ["Health & Fitness", -1, /health|\bfit|strava|workout|sleep|calm|headspace|meditat|\brun|yoga|peloton|wearable/i],
    ["Education", -1, /duolingo|learn|class|school|\bedu|khan|quizlet|course|study|coursera|udemy/i],
    ["Utilities", -1, /settings|calculator|clock|files|store|chrome|browser|internet|firefox|\bedge\b|opera|brave|vpn|security|remote|smartthings|\bfind|backup|keyboard|translate|recorder|voice|members|\btips\b|device care|smart switch|accessibility|google$/i]
  ];
  var CAT_ORDER = ["Social", "Productivity & Finance", "Entertainment", "Creativity", "Information & Reading", "Utilities", "Shopping & Food", "Travel", "Health & Fitness", "Games", "Education", "Other"];
  function appCategory(a) {
    if (a.game || a.cat === 0) return "Games";
    var i, c;
    for (i = 0; i < LIB_CATS.length; i++) if (LIB_CATS[i][2].test(a.label)) return LIB_CATS[i][0];
    for (i = 0; i < LIB_CATS.length; i++) if (LIB_CATS[i][2].test(a.pkg.replace(/^(com|org|net)\.|android|google|samsung|\.sec\./g, " "))) return LIB_CATS[i][0];
    for (i = 0; i < LIB_CATS.length; i++) { c = LIB_CATS[i][1]; if (c >= 0 && (a.cat === c || (c === 2 && a.cat === 1))) return LIB_CATS[i][0]; }
    return a.sys ? "Utilities" : "Other";
  }
  function useRank(a) {
    var i = sysRecents ? sysRecents.map(function (r) { return r.app.id; }).indexOf(a.id) : -1;
    if (i >= 0) return i;
    i = recents.indexOf(a.id);
    return i >= 0 ? 100 + i : 1000;
  }
  function libTap(a, tile) {
    if (pickMode) {
      if (!onHomeOrDock(a.id)) { layout.home.push(appItem(a)); saveLayout(); renderHome(); toast(a.label + " added to Home Screen"); }
      else toast(a.label + " is already on your Home Screen");
      setPick(false); closeCatView();
    } else { launch(a.id, tile); setTimeout(closeCatView, 400); }
  }
  function libTile(a, cls) {
    var t = makeTile(a.label, cls);
    wantIcon(t, a.id);
    t._item = appItem(a);
    bindTile(t, { tap: function () { libTap(a, t); }, long: function () { showTileMenu(t, appItem(a), "library"); } });
    return t;
  }
  function libGroups() {
    var groups = {}, out = [];
    apps.forEach(function (a) { var c = appCategory(a); (groups[c] = groups[c] || []).push(a); });
    var sug = sysRecents && sysRecents.length ? sysRecents.map(function (r) { return r.app; })
      : recents.map(function (id) { return appById[id]; }).filter(Boolean);
    if (!sug.length) sug = layout.dock.filter(function (i) { return i.t === "app" && appById[i.id]; }).map(function (i) { return appById[i.id]; });
    if (sug.length) out.push({ name: "Suggestions", apps: sug.slice(0, 4), all: sug.slice(0, 12) });
    var month = Date.now() - 30 * 864e5;
    var added = apps.filter(function (a) { return !a.sys && a.installed > month; }).sort(function (a, b) { return b.installed - a.installed; });
    if (added.length) out.push({ name: "Recently Added", apps: added, all: added });
    CAT_ORDER.forEach(function (n) {
      var list = groups[n];
      if (!list) return;
      list = list.slice().sort(function (a, b) { return useRank(a) - useRank(b) || a.label.localeCompare(b.label); });
      out.push({ name: n, apps: list, all: list });
    });
    return out;
  }
  function renderLibrary() {
    libBuilt = true;
    var q = $("#libSearch").value.trim().toLowerCase(), g = $("#libGrid");
    g.innerHTML = "";
    if (q) { // search: an alphabetical list, like iOS
      g.className = "lib-list";
      apps.filter(function (a) { return a.label.toLowerCase().indexOf(q) !== -1; }).forEach(function (a) {
        var r = el("div", "ll-row", '<span class="ic"><img alt=""><span class="ph"></span></span><span class="ll-n"></span>');
        r.querySelector(".ll-n").textContent = a.label;
        r.querySelector(".ph").textContent = a.label.charAt(0).toUpperCase();
        wantIcon(r, a.id);
        r._item = appItem(a);
        bindTile(r, { tap: function () { libTap(a, r); }, long: function () { showTileMenu(r, appItem(a), "library"); } });
        g.appendChild(r);
      });
      if (!g.children.length) g.appendChild(el("div", "lib-note", "No apps found"));
      applyBadges();
      return;
    }
    g.className = "lib-cats";
    var W = Math.min(innerWidth - 56, 1080), gap = 26, cols = clamp(Math.floor((W + gap) / (196 + gap)), 2, 6);
    var cw = Math.floor((W - (cols - 1) * gap) / cols);
    g.style.setProperty("--lcols", cols);
    g.style.setProperty("--cw", cw + "px");
    libGroups().forEach(function (grp) {
      var box = el("div", "lc"), card = el("div", "lc-card"), name = el("button", "lc-name", esc(grp.name));
      var big = grp.apps.length <= 4 ? grp.apps.slice(0, 4) : grp.apps.slice(0, 3);
      big.forEach(function (a) { card.appendChild(libTile(a, "lc-app")); });
      if (grp.apps.length > 4) {
        var mini = el("button", "lc-mini");
        mini.setAttribute("aria-label", "Show all " + grp.name);
        grp.apps.slice(3, 7).forEach(function (a) {
          var m = el("span", "mini", '<span class="ic"><img alt=""><span class="ph"></span></span>');
          wantIcon(m, a.id);
          mini.appendChild(m);
        });
        mini.addEventListener("click", function () { openCatView(grp, card); });
        card.appendChild(mini);
      }
      name.addEventListener("click", function () { openCatView(grp, card); });
      box.appendChild(card); box.appendChild(name);
      g.appendChild(box);
    });
    applyBadges();
  }
  var catOpen = null;
  var catSrc = null;
  function openCatView(grp, src) {
    if (lock.shown) return;
    catOpen = grp;
    var v = $("#catView"), gr = $("#cvGrid");
    $("#cvName").textContent = grp.name;
    gr.innerHTML = "";
    var cols = innerWidth < 640 ? 3 : 4;
    v.style.setProperty("--fcols", cols);
    gr.style.setProperty("--cols", cols);
    grp.all.forEach(function (a) { gr.appendChild(libTile(a)); });
    applyBadges();
    catSrc = src || null;
    zoomFrom(v, catSrc);
    v.classList.add("open");
  }
  function closeCatView() {
    var v = $("#catView");
    if (!v || !v.classList.contains("open")) { catOpen = null; return; }
    catOpen = null;
    zoomFrom(v, catSrc && catSrc.isConnected ? catSrc : null);
    v.classList.remove("open");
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
  function removeEverywhere(it) {
    layout.home = layout.home.filter(function (x) { return x !== it; });
    layout.dock = layout.dock.filter(function (x) { return x !== it; });
    allTop().forEach(function (f) { if (f.t === "folder") f.items = f.items.filter(function (y) { return y !== it; }); });
  }
  function afterChange() {
    normalizeFolders(); saveLayout(); renderHome();
    if (openFolderItem) { if (allTop().indexOf(openFolderItem) === -1) closeFolder(true); else renderFolderGrid(); }
  }
  function removeItem(it, now) {
    var t = !now && $$("#pager .tile").filter(function (x) { return x._item === it; })[0];
    if (t && t.animate) {
      t.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.4 }], { duration: 180, easing: "ease-in", fill: "forwards" });
      return setTimeout(function () { removeItem(it, true); }, 170);
    }
    removeEverywhere(it);
    afterChange();
    if (it.t === "app") toast("Moved to App Library");
  }
  function folderOf(it) {
    var top = allTop();
    for (var i = 0; i < top.length; i++) if (top[i].t === "folder" && top[i].items.indexOf(it) !== -1) return top[i];
    return null;
  }
  function takeOutOfFolder(it) {
    var f = folderOf(it);
    if (!f) return;
    f.items = f.items.filter(function (y) { return y !== it; });
    var i = layout.home.indexOf(f);
    if (i === -1) layout.home.push(it); else layout.home.splice(i + 1, 0, it);
    afterChange();
    toast("Moved to Home Screen");
  }
  function removeFolder(f) {
    var items = f.items.slice(), i = layout.home.indexOf(f);
    if (i !== -1) layout.home.splice.apply(layout.home, [i, 1].concat(items));
    else { layout.dock = layout.dock.filter(function (x) { return x !== f; }); layout.home = layout.home.concat(items); }
    if (openFolderItem === f) closeFolder(true);
    afterChange();
    toast("Apps moved to Home Screen");
  }
  // The app's own shortcuts (New Tab, Compose…), shown first when you long-press its icon
  function shortcutItems(id) {
    return (parse(call("getShortcuts", id), []) || []).map(function (sc) {
      return { label: sc.label, img: sc.icon, icon: "arrow", fn: function () { call("startShortcut", sc.pkg, sc.id); } };
    });
  }
  function withShortcuts(id, items) {
    var sc = shortcutItems(id);
    if (sc.length && items.length) items[0].sep = true;
    return sc.concat(items);
  }
  function showTileMenu(tile, it, where) {
    var items = [];
    if (where === "library") {
      if (!onHomeOrDock(it.id)) items.push({ label: "Add to Home Screen", icon: "plusc", fn: function () { layout.home.push(it); saveLayout(); renderHome(); toast("Added to Home Screen"); } });
      items.push({ label: "App Info", icon: "info", fn: function () { call("appInfo", appById[it.id].pkg); } });
    } else if (it.t === "folder") {
      items.push({ label: "Rename", icon: "pencil", fn: function () { openFolder(it, true); } });
      items.push({ label: "Edit Home Screen", icon: "apps", fn: function () { setEditing(true); } });
      items.push({ label: "Remove Folder", icon: "trash", danger: true, fn: function () { removeFolder(it); } });
    } else {
      items.push({ label: "Edit Home Screen", icon: "apps", fn: function () { setEditing(true); } });
      if (it.t === "app") items.push({ label: "App Info", icon: "info", fn: function () { call("appInfo", appById[it.id].pkg); } });
      if (where === "folder") items.push({ label: "Remove from Folder", icon: "minusc", fn: function () { takeOutOfFolder(it); } });
      items.push({ label: it.t === "app" ? "Remove from Home Screen" : "Delete Bookmark", icon: it.t === "app" ? "minusc" : "trash", danger: true, fn: function () { removeItem(it); } });
    }
    if (it.t === "app" && !editing) items = withShortcuts(it.id, items);
    openCtx(tile, itemLabel(it), items, where !== "library");
  }

  // ---------- Folders ----------
  var openFolderItem = null;
  var CATS = [
    ["Music", /spotify|music|soundcloud|pandora|tidal|deezer|shazam|audible|podcast|radio/i],
    ["Entertainment", /netflix|youtube|disney|prime ?video|hulu|twitch|plex|crunchyroll|paramount|peacock|tubi|vimeo|video|\btv\b/i],
    ["Social", /facebook|instagram|whatsapp|messenger|twitter|reddit|discord|snapchat|telegram|tiktok|threads|signal|linkedin|pinterest|bluesky/i],
    ["Productivity", /docs|sheets|slides|office|word|excel|powerpoint|notion|notes|keep|calendar|drive|gmail|mail|outlook|onenote|teams|zoom|slack|todo|tasks|dropbox|chatgpt|gemini|claude/i],
    ["Photo & Video", /photo|gallery|camera|lightroom|snapseed|editor|capcut/i],
    ["Shopping", /amazon|shop|ebay|etsy|store|walmart|target|temu/i],
    ["Games", /game|roblox|minecraft|chess|puzzle/i],
    ["Reading", /books|kindle|news|reader|comics/i],
    ["Finance", /bank|wallet|venmo|cash|paypal|finance|stocks/i],
    ["Utilities", /calculator|clock|files|settings|contacts|phone|weather|maps|recorder|browser|chrome|internet|firefox|edge|opera|vpn/i]
  ];
  function guessFolderName(items) {
    var score = {}, best = "Folder", top = 0;
    items.forEach(function (it) {
      var str = itemLabel(it) + " " + (it.t === "app" ? (appById[it.id] || {}).pkg || "" : it.url || "");
      for (var i = 0; i < CATS.length; i++) if (CATS[i][1].test(str)) { score[CATS[i][0]] = (score[CATS[i][0]] || 0) + 1; break; }
    });
    Object.keys(score).forEach(function (k) { if (score[k] > top) { top = score[k]; best = k; } });
    return best;
  }
  function normalizeFolders() {
    ["home", "dock"].forEach(function (k) {
      var out = [];
      layout[k].forEach(function (x) {
        if (x.t !== "folder") return out.push(x);
        x.items = (x.items || []).filter(function (y) { return y && y.t !== "folder"; });
        if (x.items.length > 1) out.push(x);
        else if (x.items.length === 1) out.push(x.items[0]);
      });
      layout[k] = out;
    });
  }
  function folderTile(f, where) {
    var t = el("div", "tile folder-tile", '<span class="ic folder"><span class="fbg"></span><span class="fmini"></span></span><span class="lb"></span>');
    t.querySelector(".lb").textContent = f.name || "Folder";
    var mini = t.querySelector(".fmini");
    f.items.slice(0, 9).forEach(function (it) {
      var m = el("span", "mini", '<span class="ic"><img alt=""><span class="ph"></span></span>');
      if (it.t === "app") { if (appById[it.id]) wantIcon(m, it.id); }
      else applyIcon(m, { icon: favicon(it.url) });
      mini.appendChild(m);
    });
    t._item = f;
    var minus = el("button", "minus");
    minus.setAttribute("aria-label", "Remove folder");
    minus.addEventListener("click", function (e) { e.stopPropagation(); removeFolder(f); });
    t.appendChild(minus);
    bindTile(t, { tap: function () { openFolder(f); }, long: function () { showTileMenu(t, f, where); }, draggable: true });
    return t;
  }
  function renderFolderGrid() {
    var f = openFolderItem, g = $("#fdGrid");
    if (!f) return;
    g.innerHTML = "";
    var cols = innerWidth < 640 ? 3 : 4;
    $("#folder").style.setProperty("--fcols", cols);
    g.style.setProperty("--cols", cols);
    f.items.forEach(function (it) { g.appendChild(itemTile(it, "folder")); });
    applyBadges();
  }
  function zoomFrom(ov, src) {
    var pn = $(".fd-panel", ov), ic = src && (src.querySelector(".ic") || src), r = ic && ic.getBoundingClientRect();
    if (!pn) return;
    if (!r || !r.width || !pn.offsetWidth) return pn.style.removeProperty("--from");
    var cx = pn.offsetLeft + pn.offsetWidth / 2, cy = pn.offsetTop + pn.offsetHeight / 2;
    pn.style.setProperty("--from", "translate(" + Math.round(r.left + r.width / 2 - cx) + "px," + Math.round(r.top + r.height / 2 - cy) + "px) scale(" +
      Math.max(0.08, r.width / pn.offsetWidth).toFixed(3) + ")");
  }
  function tileOf(it) { return $$("#pager .tile").filter(function (x) { return x._item === it; })[0]; }
  function openFolder(f, rename) {
    if (lock.shown) return;
    closeCtx();
    openFolderItem = f;
    renderFolderGrid();
    var n = $("#fdName");
    n.value = f.name || "Folder";
    n.readOnly = !(editing || rename);
    zoomFrom($("#folder"), tileOf(f));
    $("#folder").classList.add("open");
    if (rename) setTimeout(function () { n.focus(); n.select(); }, 300);
  }
  function closeFolder(skipRender) {
    var f = openFolderItem, n = $("#fdName");
    n.blur();
    if (f) zoomFrom($("#folder"), tileOf(f));
    $("#folder").classList.remove("open");
    openFolderItem = null;
    if (!f) return;
    f.name = n.value.trim().slice(0, 40) || f.name || "Folder";
    if (!skipRender) { normalizeFolders(); saveLayout(); renderHome(); }
  }

  // ---------- Context menu ----------
  var ctxDragTile = null, ctxHeld = false, pointersDown = 0;
  // A long-press opens the menu while the finger is still down: ignore the click that lifting it makes
  document.addEventListener("pointerdown", function () { pointersDown++; }, true);
  function pointerLifted() {
    pointersDown = Math.max(0, pointersDown - 1);
    if (ctxHeld && !pointersDown) setTimeout(function () { ctxHeld = false; }, 80);
  }
  document.addEventListener("pointerup", pointerLifted, true);
  document.addEventListener("pointercancel", pointerLifted, true);
  function openCtx(tile, title, items, canDrag) {
    haptic();
    ctxHeld = pointersDown > 0;
    var ctx = $("#ctx");
    ctx.innerHTML = "";
    var src = tile.querySelector(".ic") || tile.querySelector(".spage.cur .widget") || tile.querySelector(".widget") || tile;
    var r = src.getBoundingClientRect();
    var icon = src.cloneNode(true);
    icon.classList.add("ctx-icon");
    ["has-img", "legacy", "web"].forEach(function (c) { if (tile.classList.contains(c)) icon.classList.add("c-" + c); }); // keep the real icon showing in the copy
    icon.style.left = r.left + "px"; icon.style.top = r.top + "px";
    icon.style.width = r.width + "px"; icon.style.height = r.height + "px";
    ctx.appendChild(icon);
    var m = el("div", "ctx-menu");
    items.forEach(function (it) {
      var b = el("button", (it.danger ? "danger" : "") + (it.sep ? " sep" : ""), "<span></span>" + (safeImg(it.img) ? '<img class="ctx-img" alt="" src="' + it.img + '">' : I(it.icon)));
      b.firstChild.textContent = it.label;
      b.addEventListener("click", function (e) { e.stopPropagation(); if (ctxHeld) return; closeCtx(); it.fn(); });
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
  // A tap acts on pointerup; the browser's click for that same tap comes after and would land on
  // whatever just opened (a folder's backdrop closed it again at once). Swallow that one click.
  var ghostUntil = 0;
  document.addEventListener("click", function (e) {
    if (Date.now() < ghostUntil) { ghostUntil = 0; e.stopPropagation(); e.preventDefault(); }
  }, true);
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
      if (active && !fired && e.type === "pointerup" && !editing && o.tap) { ghostUntil = Date.now() + 450; o.tap(tile); }
      active = false;
    }
    tile.addEventListener("pointerup", end);
    tile.addEventListener("pointercancel", end);
    tile.addEventListener("pointerleave", end);
    tile.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }

  // ---------- Edit mode & drag to rearrange ----------
  var editing = false, drag = null, pendingDrag = null, wdrag = null;
  function setEditing(on) {
    if (on && lock.shown) return;
    editing = on;
    document.body.classList.toggle("editing", on);
    $("#fdName").readOnly = !on;
    if (!on) closeCtx();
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
  function clearMerge() {
    if (!drag) return;
    clearTimeout(drag.mergeT);
    if (drag.merge) drag.merge.classList.remove("merge-target");
    drag.merge = drag.mergeCand = null;
  }
  function currentGrid() {
    var grids = $$(".grid.home");
    return grids[clamp(currentPage(), 0, grids.length - 1)];
  }
  function leaveFolderWithDrag() {
    if (!drag || !openFolderItem) return;
    var tile = drag.tile;
    openFolderItem.items = $$("#fdGrid .tile").filter(function (t) { return t !== tile; }).map(function (t) { return t._item; });
    closeFolder(true);
    currentGrid().appendChild(tile);
    haptic();
  }
  function dragMove(x, y) {
    drag.ghost.style.left = x + "px"; drag.ghost.style.top = y + "px";
    var tile = drag.tile;
    if (openFolderItem) {
      var pr = $("#fdPanel").getBoundingClientRect();
      var inside = x >= pr.left - 10 && x <= pr.right + 10 && y >= pr.top - 10 && y <= pr.bottom + 10;
      if (!inside) {
        if (!drag.outT) drag.outT = setTimeout(leaveFolderWithDrag, 380);
        return;
      }
      clearTimeout(drag.outT); drag.outT = 0;
      var u = document.elementFromPoint(x, y), ft = u && u.closest("#fdGrid .tile");
      if (ft && ft !== tile && !flipping(ft)) {
        var fr = ft.getBoundingClientRect(), fb = x < fr.left + fr.width / 2;
        if (fb ? tile.nextSibling !== ft : ft.nextSibling !== tile) {
          var fs = flipSnap($$(".tile", ft.parentNode));
          ft.parentNode.insertBefore(tile, fb ? ft : ft.nextSibling);
          flipPlay(fs, tile);
        }
      }
      return;
    }
    var under = document.elementFromPoint(x, y), cont = under && under.closest("#dock, .grid.home");
    if (cont) {
      var t = under.closest(".tile");
      if (flipping(t)) return;
      var full = cont.id === "dock" && tile.parentNode !== cont && $$(".tile", cont).length >= 6;
      if (t && t !== tile && t.parentNode === cont) {
        var ic = t.querySelector(".ic").getBoundingClientRect();
        var near = Math.abs(x - (ic.left + ic.width / 2)) < ic.width * .34 && Math.abs(y - (ic.top + ic.height / 2)) < ic.height * .34;
        if (near && tile._item && tile._item.t !== "folder") {
          if (drag.mergeCand !== t) {
            clearMerge();
            drag.mergeCand = t;
            drag.mergeT = setTimeout(function () {
              if (drag && drag.mergeCand === t) { drag.merge = t; t.classList.add("merge-target"); haptic(); }
            }, 320);
          }
        } else {
          clearMerge();
          if (!full) {
            var tr = t.getBoundingClientRect(), before = x < tr.left + tr.width / 2;
            if (before ? tile.nextSibling !== t : t.nextSibling !== tile) {
              var hs = flipSnap($$(".tile", cont));
              cont.insertBefore(tile, before ? t : t.nextSibling);
              flipPlay(hs, tile);
            }
          }
        }
      } else {
        clearMerge();
        if (!t && !full && tile.parentNode !== cont) cont.appendChild(tile);
      }
    } else clearMerge();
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
    var d = drag;
    drag = null;
    clearTimeout(d.mergeT); clearTimeout(d.outT);
    d.ghost.remove();
    d.tile.classList.remove("dragging");
    $("#pager").classList.remove("locked");
    pageIndex = currentPage();
    if (openFolderItem) {
      openFolderItem.items = $$("#fdGrid .tile").map(function (t) { return t._item; });
      saveLayout(); renderHome(); renderFolderGrid();
      return;
    }
    var merge = d.merge && d.merge.classList.contains("merge-target") ? d.merge : null, it = d.tile._item, made = null;
    if (merge) { merge.classList.remove("merge-target"); d.tile.remove(); }
    var oldDock = layout.dock, oldHome = layout.home;
    layout.dock = mergeHidden(oldDock, $$("#dock .tile").map(function (t) { return t._item; }).filter(Boolean));
    var home = [];
    $$(".grid.home").forEach(function (g) { $$(".tile", g).forEach(function (t) { if (t._item) home.push(t._item); }); });
    layout.home = mergeHidden(oldHome, home);
    if (merge) {
      var target = merge._item;
      if (target.t === "folder") target.items.push(it);
      else {
        made = { t: "folder", name: guessFolderName([target, it]), items: [target, it] };
        var arr = layout.home.indexOf(target) !== -1 ? layout.home : layout.dock, k = arr.indexOf(target);
        if (k !== -1) arr[k] = made;
      }
    }
    normalizeFolders();
    saveLayout();
    renderHome();
    if (made) setTimeout(function () { openFolder(made); }, 150);
  }

  // Widgets: drag to reorder in edit mode
  function startWDrag(slot, e) {
    closeCtx();
    if (!editing) setEditing(true);
    var r = slot.getBoundingClientRect(), g = slot.querySelector(".widget").cloneNode(true);
    g.classList.add("wghost");
    g.style.width = r.width + "px"; g.style.height = r.height + "px";
    g.style.backgroundImage = slot.querySelector(".widget").style.backgroundImage;
    document.body.appendChild(g);
    wdrag = { slot: slot, ghost: g, ox: e.clientX - r.left, oy: e.clientY - r.top };
    wdragMove(e.clientX, e.clientY);
    slot.classList.add("wdrag");
    $("#pager").classList.add("locked");
    haptic();
  }
  function wdragMove(x, y) {
    wdrag.ghost.style.left = x - wdrag.ox + "px"; wdrag.ghost.style.top = y - wdrag.oy + "px";
    var u = document.elementFromPoint(x, y), s = u && u.closest(".wslot");
    if (s && s !== wdrag.slot && !flipping(s)) {
      var r = s.getBoundingClientRect(), before = x < r.left + r.width / 2;
      if (before ? wdrag.slot.nextSibling !== s : s.nextSibling !== wdrag.slot) {
        var ws = flipSnap($$(".wslot", s.parentNode));
        s.parentNode.insertBefore(wdrag.slot, before ? s : s.nextSibling);
        flipPlay(ws, wdrag.slot);
      }
    }
  }
  function endWDrag() {
    if (!wdrag) return;
    var d = wdrag;
    wdrag = null;
    d.ghost.remove();
    d.slot.classList.remove("wdrag");
    $("#pager").classList.remove("locked");
    layout.widgets = $$("#widgets .wslot").map(function (s) { return s._w; });
    saveLayout();
    renderHome();
  }
  document.addEventListener("pointermove", function (e) {
    if (pendingDrag && !drag && !wdrag && Math.abs(e.clientX - pendingDrag.x) + Math.abs(e.clientY - pendingDrag.y) > 14) {
      var pd = pendingDrag;
      pendingDrag = null;
      if (pd.widget) startWDrag(pd.tile, e); else startDrag(pd.tile, e);
    }
    if (drag) dragMove(e.clientX, e.clientY);
    if (wdrag) wdragMove(e.clientX, e.clientY);
  });
  document.addEventListener("pointerup", function () { pendingDrag = null; endDrag(); endWDrag(); });
  document.addEventListener("pointercancel", function () { pendingDrag = null; endDrag(); endWDrag(); });
  document.addEventListener("touchmove", function (e) { if (drag || wdrag || pendingDrag) e.preventDefault(); }, { passive: false });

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
    renderMediaInto($("#ncMedia"));
    $("#ncClear").innerHTML = I("x");
    $("#ncClear").classList.remove("confirm");
    ncClearArmed = false;
    $(".nc-head").style.display = renderNotesInto($("#ncList"), false) ? "" : "none";
  }
  function renderNotesInto(list, lockMode) {
    list.innerHTML = "";
    var rerender = lockMode ? function () { renderNotesInto(list, true); } : renderNC;
    if (!call("notifAccess")) {
      if (!lockMode) {
        var self = call("selfPackage") || "";
        list.appendChild(el("div", "nc-perm", "<b>See your notifications here</b><p>Allow Slate to read notifications. If the switch is greyed out, open App Info, tap ⋮ and choose “Allow restricted settings”, then try again.</p>" +
          '<div class="row"><button class="chip solid" data-act="allow">Allow Access</button><button class="chip" data-act="info">Open App Info</button></div>'));
        $$("[data-act]", list).forEach(function (b) {
          b.addEventListener("click", function (e) { e.stopPropagation(); if (b.dataset.act === "allow") call("control", "notifAccess", 0); else call("appInfo", self); });
        });
      }
      return false;
    }
    var notes = parse(call("getNotifications"), []) || [];
    if (!notes.length) { if (!lockMode) list.appendChild(el("div", "nc-empty", "No Older Notifications")); return true; }
    var hide = lockMode && !settings.lockPreviews && !lock.open;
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
        tapOnly(head.querySelector("button"), function () { ncExpanded[g.pkg] = false; rerender(); });
        wrap.appendChild(head);
        g.items.forEach(function (n) { wrap.appendChild(noteCard(n, [n], 0, null, lockMode, hide)); });
      } else if (g.items.length > 1) {
        var st = el("div", "nstack more" + (g.items.length > 2 ? " three" : ""));
        st.appendChild(noteCard(g.items[0], g.items, g.items.length - 1, function () { ncExpanded[g.pkg] = true; rerender(); }, lockMode, hide));
        wrap.appendChild(st);
      } else wrap.appendChild(noteCard(g.items[0], g.items, 0, null, lockMode, hide));
      list.appendChild(wrap);
    });
    return true;
  }
  function noteCard(n, all, more, onExpand, lockMode, hide) {
    var c = el("div", "ncard", '<span class="ic"><img alt=""><span class="ph"></span></span><div class="nbody"><div class="nt"><b></b><span></span></div><div class="nx"></div></div>');
    c.querySelector(".ph").textContent = (n.app || "?").charAt(0).toUpperCase();
    c.querySelector(".nt b").textContent = hide ? n.app : (n.title || n.app);
    c.querySelector(".nt span").textContent = relTime(n.time);
    c.querySelector(".nx").textContent = hide ? "Notification" : (n.text || "");
    if (more) c.querySelector(".nbody").appendChild(el("div", "nmore", more + " more notification" + (more > 1 ? "s" : "")));
    var app = appByPkg[n.pkg];
    wantIcon(c, app ? app.id : n.pkg);
    swipeToDismiss(c, function () { all.forEach(function (x) { call("dismissNotification", x.key); }); }, function () {
      if (onExpand) return onExpand();
      call("openNotification", n.key);
      if (lockMode) lock.waiting = true; else closeNC();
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
  function ctlHTML(m, cls) {
    return '<div class="' + cls + '"><button data-a="prev">' + I("prev") + '</button><button class="pp" data-a="toggle">' + I(m.playing ? "pause" : "play") +
      '</button><button data-a="next">' + I("next") + "</button></div>";
  }
  function wireCtl(box) {
    $$("button[data-a]", box).forEach(function (b) {
      b.addEventListener("click", function (e) { e.stopPropagation(); if (!editing) call("mediaAction", b.dataset.a); });
      b.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    });
  }
  function renderMediaInto(box) {
    var m = parse(call("getMedia"), {}) || {};
    box.innerHTML = "";
    if (!m.title) return;
    var card = el("div", "media", '<div class="m-art"></div><div class="m-info"><b></b><span></span></div>' + ctlHTML(m, "m-ctl"));
    setArt(card.querySelector(".m-art"), m.art);
    card.querySelector(".m-info b").textContent = m.title;
    card.querySelector(".m-info span").textContent = m.artist || m.app || "";
    wireCtl(card);
    card.querySelector(".m-art").addEventListener("click", function () { call("mediaAction", "open"); });
    box.appendChild(card);
  }
  window.onMedia = function () {
    if ($("#nc").classList.contains("open")) renderMediaInto($("#ncMedia"));
    if ($("#cc").classList.contains("open")) renderCCMedia();
    if (lock.shown) renderMediaInto($("#lkMedia"));
    renderMusicW();
    var pl = !!(parse(call("getMedia"), {}) || {}).playing;
    if (pl && wasPlaying === false) stackShow("music");
    wasPlaying = pl;
  };
  window.onNotifications = function () {
    loadBadges(); applyBadges();
    if ($("#nc").classList.contains("open")) renderNC();
    if (lock.shown) renderNotesInto($("#lkList"), true);
  };
  function openNC() {
    if (lock.shown) return;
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
      '<button class="mod" data-c="darkmode" style="grid-area:torch" aria-label="Dark Mode" hidden>' + I("contrast") + "</button>" +
      '<div class="mod slider" id="slBright" data-c="brightness" style="grid-area:bri"><div class="fill"></div>' + I("sun") + "</div>" +
      '<div class="mod slider" id="slVol" data-c="volume" style="grid-area:vol"><div class="fill"></div>' + I("speaker") + "</div>" +
      '<button class="mod" data-c="timer" style="grid-area:timer" aria-label="Timer">' + I("timer") + "</button>" +
      '<button class="mod" data-c="camera" style="grid-area:cam" aria-label="Camera">' + I("camera") + "</button>" +
      '<button class="mod" data-c="calculator" style="grid-area:calc" aria-label="Calculator">' + I("calc") + "</button>" +
      '<button class="mod" data-c="settings" style="grid-area:set" aria-label="Settings">' + I("gear") + "</button>" +
      '<button class="mod" data-c="edit" style="grid-area:edit" aria-label="Edit Home Screen">' + I("apps") + "</button>" +
      '<button class="mod" data-c="slate" style="grid-area:slate" aria-label="Slate settings">' + I("sliders") + "</button>" +
      '<button class="mod rec-mod" data-c="recents" style="grid-area:rec" id="ccRec"></button>' +
      '<button class="mod focus-mod" data-c="focus" style="grid-area:focus" id="ccFocus"></button>';
    $$("[data-c]", g).forEach(function (b) {
      if (b.classList.contains("slider")) return bindSlider(b);
      b.addEventListener("click", function (e) { e.stopPropagation(); ccAction(b.dataset.c); });
    });
  }
  function ccAction(c) {
    if (c === "settings") { closeCC(); return call("openSettings"); }
    if (c === "edit") { closeCC(); goPage(0); return setEditing(true); }
    if (c === "slate") { closeCC(); return openSheet(); }
    if (c === "recents") { closeCC(); return openSwitcher(); }
    if (c === "focus") return openFocusPop();
    if (c === "darkmode") {
      haptic();
      settings.theme = lightOn ? "dark" : "light"; saveSettings(); applyTheme(); renderCC();
      return toast(lightOn ? "Light Mode" : "Dark Mode");
    }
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
    var noTorch = c.hasTorch === false;
    $('[data-c="torch"]', g).hidden = noTorch;
    $('[data-c="darkmode"]', g).hidden = !noTorch;
    set("darkmode", !lightOn);
    var br = $("#slBright"), vol = $("#slVol");
    if (!br._dragging) setSlider(br, c.brightness || 0);
    if (!vol._dragging) setSlider(vol, c.volume || 0);
    renderCCMedia();
    renderCCRecents();
    var f = curFocus(), fb = $("#ccFocus");
    fb.classList.toggle("on", !!f);
    fb.innerHTML = '<span class="fm-ic">' + I(f ? f.icon : "moon") + '</span><span class="fm-t"><b></b><small></small></span>';
    fb.querySelector("b").textContent = f ? f.name : "Focus";
    fb.querySelector("small").textContent = f ? focusSub(f) : "";
    fb.querySelector(".fm-ic").style.color = f ? f.color : "";
  }
  function renderCCRecents() {
    var b = $("#ccRec");
    if (!b) return;
    var list = (sysRecents || []).slice(0, 2);
    b.innerHTML = '<span class="rm-ic">' + I("stack") + '</span><span class="rm-t"><b>Recent Apps</b><span></span></span><span class="rm-apps"></span>';
    b.querySelector(".rm-t span").textContent = sysRecents ? (list.length ? "Tap to see all" : "Nothing yet") : "Tap to allow access";
    b.classList.toggle("has-apps", list.length > 0);
    list.forEach(function (r) {
      var t = makeTile(r.app.label, "rm-tile");
      wantIcon(t, r.app.id);
      t.addEventListener("click", function (e) { e.stopPropagation(); launch(r.app.id, t); setTimeout(closeCC, 400); });
      b.querySelector(".rm-apps").appendChild(t);
    });
  }

  // ---------- Recent apps view (opened from Control Center) ----------
  function swOpen() { return $("#appsw").classList.contains("open"); }
  function agoText(t) {
    var m = Math.round((Date.now() - t) / 60e3);
    if (m < 1) return "Just now";
    if (m < 60) return m + " min ago";
    if (m < 24 * 60) return Math.round(m / 60) + " hr ago";
    return m < 48 * 60 ? "Yesterday" : new Date(t).toLocaleDateString(lang, { weekday: "long" });
  }
  function renderSwitcher() {
    var row = $("#swRow"), empty = $("#swEmpty");
    row.innerHTML = ""; empty.innerHTML = "";
    $("#appsw").style.setProperty("--ar", (innerHeight / innerWidth).toFixed(3));
    if (!sysRecents) {
      empty.innerHTML = '<div class="as-big">' + I("stack") + '</div><b>See Your Recent Apps</b><span>Android only shares which apps you used recently with apps that have Usage Access. Slate keeps this on the tablet.</span><button class="as-btn">Allow Usage Access</button>';
      empty.querySelector("button").addEventListener("click", function (e) { e.stopPropagation(); call("control", "usageAccess", 0); });
      return;
    }
    if (!sysRecents.length) { empty.innerHTML = '<div class="as-big">' + I("stack") + '</div><b>No Recent Apps</b><span>Apps you open will show up here.</span>'; return; }
    sysRecents.slice(0, 16).forEach(function (r) {
      var card = el("div", "as-card", '<div class="as-top"></div><div class="as-body"><img class="as-bg" alt=""></div><div class="as-time"></div>');
      var head = makeTile(r.app.label, "as-head"), big = makeTile(r.app.label, "as-icon");
      wantIcon(head, r.app.id); wantIcon(big, r.app.id);
      card._r = r;
      card.querySelector(".as-top").appendChild(head);
      card.querySelector(".as-body").appendChild(big);
      card.querySelector(".as-time").textContent = agoText(r.time);
      var bg = card.querySelector(".as-bg"), im = big.querySelector("img");
      im.addEventListener("load", function () { bg.src = im.src; card.classList.add("lit"); });
      row.appendChild(card);
    });
  }
  function openSwitcher() {
    if (lock.shown) return;
    closeCtx();
    loadRecents();
    renderSwitcher();
    $("#swRow").scrollLeft = 0;
    $("#appsw").classList.add("open");
  }
  function closeSwitcher() { var a = $("#appsw"); if (a) a.classList.remove("open"); }
  function renderCCMedia() {
    var box = $("#ccMedia"), m = parse(call("getMedia"), {}) || {};
    if (!controls.notifAccess && window.Android) {
      box.innerHTML = '<div class="mm-none">Allow notification access to control music</div>';
      box.onclick = function () { closeCC(); openNC(); };
      return;
    }
    box.onclick = m.title ? function () { call("mediaAction", "open"); } : null;
    if (!m.title) { box.innerHTML = '<div class="mm-none">Not Playing</div>'; return; }
    box.innerHTML = '<div class="mm-top"><div class="mm-art"></div><div class="mm-txt"><b></b><span></span></div></div>' + ctlHTML(m, "mm-ctl");
    setArt(box.querySelector(".mm-art"), m.art);
    box.querySelector(".mm-txt b").textContent = m.title;
    box.querySelector(".mm-txt span").textContent = m.artist || m.app || "";
    wireCtl(box);
  }
  window.onControls = function () { refreshControls(); };
  function openCC() {
    if (lock.shown) return;
    var cc = $("#cc");
    loadRecents();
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
    if (lock.shown) return;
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
      if (!call("hasPermission", "contacts") && !settings.noContactsAsk) {
        var ca = spRow2('<span class="ri" style="background:#8e8e93">' + I("search") + "</span>", "Find contacts in Search", "Tap to allow access to your contacts", function () { call("requestPermission", "contacts"); });
        var nx = el("span", "sp-x", I("x"));
        nx.addEventListener("click", function (e) { e.stopPropagation(); settings.noContactsAsk = true; saveSettings(); renderSpot(); });
        ca.appendChild(nx);
        rows.appendChild(ca);
      }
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
    var cv = calcValue(q);
    if (cv !== null) {
      var res = fmtNum(cv), cb = el("button", "sp-calc", '<span class="ri" style="background:#ff9f0a">' + I("calc") + '</span><span class="rt"><b></b><small></small></span>');
      cb.querySelector("b").textContent = "= " + res;
      cb.querySelector("small").textContent = q + " · Tap to copy";
      cb.addEventListener("click", function () { call("copyText", String(Number(cv.toPrecision(12)))); toast("Copied " + res); });
      body.appendChild(spSection("Calculator", cb));
    }
    if (hits.length) body.appendChild(spSection("Applications", spApps(hits)));
    if (q.length >= 2 && call("hasPermission", "contacts")) {
      var people = parse(call("searchContacts", q), []) || [];
      if (people.length) {
        var cr = el("div", "sp-rows");
        people.forEach(function (c) {
          var av = '<span class="av"' + (safeImg(c.photo) ? ' style="background-image:url(&quot;' + c.photo + '&quot;)">' : ">" + esc(initials(c.name))) + "</span>";
          cr.appendChild(spRow2(av, c.name, c.sub, function () { call("openContact", c.uri); closeSpot(); }));
        });
        body.appendChild(spSection("Contacts", cr));
      }
    }
    var sets = setMatches(q);
    if (sets.length) {
      var sr = el("div", "sp-rows");
      sets.forEach(function (it) {
        var slate = it[2].indexOf("slate:") === 0;
        sr.appendChild(spRow2('<span class="ri" style="background:' + (slate ? "#5e5ce6" : "#8e8e93") + '">' + I(slate ? "sliders" : "gear") + "</span>", it[0], slate ? "Slate" : "Settings", function () { openSetting(it); }));
      });
      body.appendChild(spSection("Settings", sr));
    }
    body.appendChild(spSection(hits.length || sets.length || cv !== null ? "" : "Search", rs));
  }
  // Calculator: + - × ÷ ^ % and brackets, plus "15% of 80"
  function calcValue(q) {
    var s = q.replace(/,/g, "").replace(/[×xX]/g, "*").replace(/÷/g, "/").replace(/\s+/g, "");
    var pm = /^(\d*\.?\d+)%of(\d*\.?\d+)$/i.exec(s);
    if (pm) return +pm[1] / 100 * +pm[2];
    if (!/^[\d.+\-*\/^%()]+$/.test(s) || !/\d/.test(s) || !/[+\-*\/^%]/.test(s.replace(/^[-+]/, ""))) return null;
    var i = 0;
    function peek() { return s.charAt(i); }
    function num() { var m = /^\d*\.?\d+/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return parseFloat(m[0]); }
    function prim() { if (peek() === "(") { i++; var v = expr(); if (peek() === ")") i++; return v; } return num(); }
    function post() { var v = prim(); while (peek() === "%") { i++; v /= 100; } return v; }
    function unary() { if (peek() === "-") { i++; return -unary(); } if (peek() === "+") { i++; return unary(); } return post(); }
    function pow() { var b = unary(); if (peek() === "^") { i++; return Math.pow(b, pow()); } return b; }
    function term() { var v = pow(); while (peek() === "*" || peek() === "/") { var o = s.charAt(i++), r = pow(); v = o === "*" ? v * r : v / r; } return v; }
    function expr() { var v = term(); while (peek() === "+" || peek() === "-") { var o = s.charAt(i++), r = term(); v = o === "+" ? v + r : v - r; } return v; }
    try { var v = expr(); return i === s.length && isFinite(v) ? v : null; } catch (e) { return null; }
  }
  function fmtNum(v) {
    if (v !== 0 && (Math.abs(v) >= 1e15 || Math.abs(v) < 1e-6)) return v.toPrecision(8).replace(/\.?0+e/, "e");
    return Number(v.toPrecision(12)).toLocaleString(lang, { maximumFractionDigits: 10 });
  }
  // Settings you can jump to from search
  var SET_ITEMS = [
    ["Wi-Fi", "wifi wireless internet network", "android.settings.WIFI_SETTINGS"],
    ["Bluetooth", "headphones pair pairing devices", "android.settings.BLUETOOTH_SETTINGS"],
    ["Connections", "hotspot tethering mobile network sim", "android.settings.WIRELESS_SETTINGS"],
    ["Airplane Mode", "flight offline", "android.settings.AIRPLANE_MODE_SETTINGS"],
    ["Display", "brightness screen dark mode font size timeout", "android.settings.DISPLAY_SETTINGS"],
    ["Eye Comfort", "night light blue light shield", "android.settings.NIGHT_DISPLAY_SETTINGS"],
    ["Sounds and Vibration", "sound volume ringtone vibration", "android.settings.SOUND_SETTINGS"],
    ["Notifications", "alerts badges", "android.settings.NOTIFICATION_SETTINGS"],
    ["Do Not Disturb", "dnd focus quiet silence", "android.settings.ZEN_MODE_SETTINGS"],
    ["Battery", "power saving charging usage", "android.intent.action.POWER_USAGE_SUMMARY"],
    ["Apps", "applications uninstall permissions", "android.settings.APPLICATION_SETTINGS"],
    ["Default Apps", "browser home launcher", "android.settings.MANAGE_DEFAULT_APPS_SETTINGS"],
    ["Storage", "space files memory", "android.settings.INTERNAL_STORAGE_SETTINGS"],
    ["Security", "lock screen pin password fingerprint face biometrics", "android.settings.SECURITY_SETTINGS"],
    ["Privacy", "permissions tracking", "android.settings.PRIVACY_SETTINGS"],
    ["Location", "gps", "android.settings.LOCATION_SOURCE_SETTINGS"],
    ["Accounts", "google sync backup", "android.settings.SYNC_SETTINGS"],
    ["Accessibility", "talkback magnify vision hearing", "android.settings.ACCESSIBILITY_SETTINGS"],
    ["Date and Time", "clock timezone", "android.settings.DATE_SETTINGS"],
    ["Language", "region locale", "android.settings.LOCALE_SETTINGS"],
    ["Keyboard", "input typing", "android.settings.INPUT_METHOD_SETTINGS"],
    ["Data Usage", "mobile data", "android.settings.DATA_USAGE_SETTINGS"],
    ["VPN", "private network", "android.settings.VPN_SETTINGS"],
    ["Smart View", "cast mirror screen", "android.settings.CAST_SETTINGS"],
    ["Users", "profiles guest", "android.settings.USER_SETTINGS"],
    ["About Tablet", "software version model update", "android.settings.DEVICE_INFO_SETTINGS"],
    ["Developer Options", "usb debugging", "android.settings.APPLICATION_DEVELOPMENT_SETTINGS"],
    ["Wallpaper", "background photo picture slate", "slate:Appearance"],
    ["Theme", "dark light mode auto slate", "slate:Appearance"],
    ["Icons & Grid", "icon size columns labels names tint tinted style slate", "slate:Icons & Grid"],
    ["Lock Screen", "slate notification previews", "slate:Lock Screen"],
    ["Weather Location", "city temperature celsius fahrenheit slate", "slate:Weather"],
    ["Add Widget", "widgets smart stack slate", "slate:gallery"],
    ["StandBy", "charging bedside night clock slate", "slate:StandBy"],
    ["Taskbar", "dock bar bottom apps overlay slate", "slate:Taskbar"],
    ["Focus", "do not disturb work sleep personal schedule slate", "slate:Focus"],
    ["Slate Settings", "home screen launcher slate", "slate:"]
  ];
  function setMatches(q) {
    var words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return SET_ITEMS.map(function (it) {
      var lab = it[0].toLowerCase(), hay = (lab + " " + it[1]).split(/[\s&-]+/), score = 0;
      var ok = words.every(function (w) { return hay.some(function (h) { return h.indexOf(w) === 0; }); });
      if (!ok) return null;
      score = lab.indexOf(q.toLowerCase()) === 0 ? 3 : lab.split(/\s+/).some(function (h) { return h.indexOf(words[0]) === 0; }) ? 2 : 1;
      return { it: it, score: score };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score; }).slice(0, 4).map(function (x) { return x.it; });
  }
  function openSetting(it) {
    closeSpot();
    var a = it[2];
    if (a.indexOf("slate:") !== 0) return call("openSettingsAction", a);
    if (a === "slate:gallery") return setTimeout(openGallery, 200);
    setTimeout(function () { openSheet(a.slice(6) || null); }, 200);
  }
  function spRow2(iconHTML, label, sub, fn) {
    var b = el("button", "sp-row", iconHTML + '<span class="rt"><b></b><small></small></span>');
    b.querySelector("b").textContent = label;
    b.querySelector("small").textContent = sub || "";
    b.addEventListener("click", fn);
    return b;
  }
  function initials(n) { return n.split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join(""); }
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
      bindTile(t, { tap: function () { launch(a.id, t); setTimeout(closeSpot, 400); } });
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
    if (lock.shown) return;
    renderSheet();
    $("#sheetWrap").classList.add("open");
    if (focus === "weather") setTimeout(function () { var i = $("#sCity"); if (i) { i.scrollIntoView({ block: "center" }); i.focus(); } }, 300);
    if (focus === "web") setTimeout(function () { var i = $("#sWebName"); if (i) { i.scrollIntoView({ block: "center" }); i.focus(); } }, 300);
    else if (focus && focus !== "weather") setTimeout(function () {
      var h = $$("#sheet .sh3").filter(function (x) { return x.textContent.toLowerCase() === String(focus).toLowerCase(); })[0], sc = $("#sheet");
      if (h) sc.scrollTo({ top: h.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 64, behavior: "smooth" });
    }, 320);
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
    sheetMode = "settings";
    refreshControls();
    loadRecents();
    var s = $("#sheet"), c = controls;
    s.innerHTML = '<div class="sh-bar">Settings<button id="shDone">Done</button></div>';
    tapOnly($("#shDone"), closeSheet);
    if (!call("isDefaultHome")) s.appendChild(group("", [srow("Make Slate Your Home Screen", "", function () { call("openHomeSettings"); }, "blue")],
      "Slate opens on every start once it's your default home app."));

    var walls = el("div", "walls");
    var pick = el("button", "wsw add", I("photo") + "<span>Photo</span>");
    pick.setAttribute("aria-label", "Choose a photo");
    pick.addEventListener("click", function () { call("pickWallpaper"); });
    walls.appendChild(pick);
    (settings.customWall ? ["custom"] : []).concat(Object.keys(WALLS)).forEach(function (k) {
      var w = el("button", "wsw" + (settings.wall === k ? " on" : ""));
      w.style.background = wallFor(k);
      w.setAttribute("aria-label", k === "custom" ? "Your photo" : k);
      w.addEventListener("click", function () { settings.wall = k; saveSettings(); applyWall(); $$(".wsw").forEach(function (x) { x.classList.remove("on"); }); w.classList.add("on"); });
      walls.appendChild(w);
    });
    s.appendChild(group("Appearance", [
      segrow("Theme", [["dark", "Dark"], ["light", "Light"], ["auto", "Auto"]], settings.theme, function (v) { settings.theme = v; saveSettings(); applyTheme(); renderSheet(); }),
      walls
    ], (settings.theme === "auto" ? "Auto uses Light from sunrise to sunset" + (settings.loc ? " in " + settings.loc.name : " (add a weather location for exact times)") + ", and Dark at night. " : "") +
      "Tap Photo to use any picture from your gallery as your Home and Lock Screen wallpaper."));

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

    s.appendChild(group("Lock Screen", [
      swrow("Use Slate Lock Screen", settings.lockScreen, function (v) { settings.lockScreen = v; saveSettings(); call("setLockScreen", v); }),
      swrow("Show Notification Previews", settings.lockPreviews, function (v) { settings.lockPreviews = v; saveSettings(); })
    ], "Appears when you wake the tablet from the Home Screen. Your PIN, fingerprint or face unlock still protects the tablet; inside other apps Samsung's lock screen appears."));

    s.appendChild(group("Focus", focus.modes.map(function (m) {
      var r = srow(m.name, focus.active === m.id ? "On" : m.sched.on ? "Scheduled" : "", function () { openFocusEditor(m.id); });
      var ic = el("span", "gw-ic", I(m.icon));
      ic.style.background = m.color;
      r.insertBefore(ic, r.firstChild);
      r.classList.add("gw");
      return r;
    }), "Turn a Focus on from Control Center. Each one can silence notifications, hide apps, change the wallpaper and turn on by itself on a schedule."));

    var tbOK = !!call("overlayAllowed");
    s.appendChild(group("Taskbar", [
      swrow("Taskbar in Apps", !!settings.taskbar && tbOK, function (v) {
        settings.taskbar = v; saveSettings();
        if (v && !call("overlayAllowed")) { toast("Allow Slate to display over other apps"); call("control", "overlay", 0); }
        syncTaskbar(); renderSheet();
      }),
      settings.taskbar && tbOK ? swrow("Hide Until Needed", settings.tbAuto !== false, function (v) { settings.tbAuto = v; saveSettings(); syncTaskbar(); }) : null
    ], "Samsung's taskbar only works with One UI Home, so Slate brings its own: your Dock apps" + (settings.dockRecents ? " and recent apps" : "") +
      " above Back and Home in every app. " + (settings.tbAuto !== false ? "Tap or swipe up the small bar to show it. " : "It stays on screen and covers the bottom of apps. ") +
      "Needs Display over other apps."));

    s.appendChild(group("StandBy", [
      swrow("StandBy", settings.standby !== false, function (v) { settings.standby = v; saveSettings(); }),
      swrow("Night Mode", settings.standbyNight !== false, function (v) { settings.standbyNight = v; saveSettings(); })
    ], "While charging in landscape, StandBy shows a big clock, widgets or photos: after 30 seconds on the Home Screen, or straight away on the Lock Screen. The screen stays on while it shows. Swipe sideways to change views; tap, then Done to leave. Night Mode turns it red from 10 PM to 6 AM."));

    s.appendChild(group("Permissions", [
      srow("Notification Access", c.notifAccess ? "On" : "Off", function () { call("control", "notifAccess", 0); }),
      srow("Modify System Settings", c.canWrite ? "On" : "Off", function () { call("control", "writeSettings", 0); }),
      srow("Do Not Disturb Access", c.dndAccess ? "On" : "Off", function () { call("control", "dndAccess", 0); }),
      srow("Calendar Access", call("hasPermission", "calendar") ? "On" : "Off", function () { call("requestPermission", "calendar"); }),
      srow("Photos Access", call("hasPermission", "photos") ? "On" : "Off", function () { call("requestPermission", "photos"); }),
      srow("Usage Access", sysRecents ? "On" : "Off", function () { call("control", "usageAccess", 0); }),
      srow("Contacts Access", call("hasPermission", "contacts") ? "On" : "Off", function () { call("requestPermission", "contacts"); }),
      srow("Open Slate App Info", null, function () { call("appInfo", call("selfPackage") || ""); }, "blue")
    ], "Pull down from the top left for Notification Center and from the top right for Control Center. They work on the Home Screen; inside other apps Samsung's own panel appears. If a switch is greyed out, open App Info, tap ⋮ and choose Allow restricted settings."));

    s.appendChild(group("Status Bar", [
      swrow("Use Slate Status Bar", settings.slateSB, function (v) { settings.slateSB = v; saveSettings(); applyStatusBarSetting(); })
    ], desk ? "Samsung DeX is on, so Slate uses Samsung's status bar and taskbar. Turn DeX off in the quick panel to get Slate's back."
      : "Hides Samsung's status bar on the Home Screen and shows Slate's instead."));

    var name = el("div", "srow", '<input id="sWebName" placeholder="Name (e.g. News)" autocomplete="off">');
    var url = el("div", "srow", '<input id="sWebUrl" placeholder="Address (e.g. bbc.com)" autocomplete="off" spellcheck="false" inputmode="url">');
    var sw = Math.min(innerWidth, innerHeight), lw = Math.max(innerWidth, innerHeight);
    function relayout() { saveSettings(); renderHome(); renderSheet(); }
    var tints = null;
    if (settings.iconStyle === "tinted") {
      tints = el("div", "tints");
      Object.keys(TINTS).forEach(function (k) {
        var b = el("button", "tsw" + (settings.tint === k ? " on" : ""), k === "auto" ? "<span>Auto</span>" : "");
        b.style.background = k === "auto" ? "conic-gradient(from 200deg, #7ab8ff, #c49bff, #ff9ccf, #ffbd6e, #8be39a, #7fe3e3, #7ab8ff)" : TINTS[k];
        b.setAttribute("aria-label", k === "auto" ? "Match wallpaper" : k);
        b.addEventListener("click", function () { settings.tint = k; saveSettings(); refreshIcons(); renderSheet(); });
        tints.appendChild(b);
      });
    }
    s.appendChild(group("Icons & Grid", [
      segrow("Icon Style", [["default", "Default"], ["dark", "Dark"], ["tinted", "Tinted"]], settings.iconStyle || "default", function (v) { settings.iconStyle = v; saveSettings(); refreshIcons(); renderSheet(); }),
      tints,
      segrow("Icon Size", [["s", "Small"], ["m", "Default"], ["l", "Large"]], settings.iconSize, function (v) { settings.iconSize = v; relayout(); }),
      segrow("Icons per Row", [["-1", "Fewer"], ["0", "Default"], ["1", "More"]], String(settings.colsDelta || 0), function (v) { settings.colsDelta = +v; relayout(); }),
      swrow("Show App Names", settings.labels !== false, function (v) { settings.labels = v; saveSettings(); renderHome(); }),
      swrow("Notification Badges", settings.badges !== false, function (v) { settings.badges = v; saveSettings(); loadBadges(); applyBadges(); }),
      swrow("Show Dock", settings.dock !== false, function (v) { settings.dock = v; saveSettings(); applyStatusBarSetting(); renderHome(); }),
      swrow("Recent Apps in Dock", settings.dockRecents && !!sysRecents, function (v) {
        settings.dockRecents = v; saveSettings(); syncTaskbar();
        if (v && !sysRecents) { toast("Allow Usage Access for Slate"); call("control", "usageAccess", 0); }
        renderDock();
      })
    ], (settings.iconStyle === "tinted" ? "Tinted colours every icon to match; Auto follows your wallpaper. " : settings.iconStyle === "dark" ? "Dark puts every icon on a dark background. " : "") +
      colsFor(true, sw) + " icons per row in portrait, " + colsFor(false, lw) + " in landscape. Drag apps in or out of the Dock while editing the Home Screen."));

    s.appendChild(group("Home Screen", [
      srow("Edit Home Screen", null, function () { closeSheet(); goPage(0); setEditing(true); }, "blue"),
      srow("Add Widget", null, openGallery, "blue"),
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
    if (e.target.closest("#libInner, .stack") && e.touches[0].clientY > topZone()) { g = null; return; }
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
    if (mode === "cc") { loadRecents(); refreshControls(); renderCC(); $("#cc").classList.add("open", "drag"); $("#cc").style.opacity = "0"; }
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

  // ---------- Lock screen ----------
  var lock = { shown: false, open: false, waiting: false, secure: false };
  function lockInfo() { return parse(call("lockInfo"), {}) || {}; }
  window.onLockState = function (locked) {
    if (locked) {
      if (!settings.lockScreen) return;
      var info = lockInfo();
      lock.secure = !!(info.locked && info.secure);
      lock.open = false;
      lock.waiting = false;
      showLock();
    } else {
      lock.open = true;
      if (!lock.shown) return;
      if (lock.waiting) hideLock(); else renderLockState();
    }
  };
  function showLock() {
    closeCtx();
    if (sheetOpen()) closeSheet();
    if (openFolderItem) closeFolder();
    closeSwitcher(); closeCatView(); closeStandby(); closeFocusPop();
    ["#spot", "#cc", "#nc"].forEach(function (q) { var o = $(q); o.classList.remove("open", "drag"); o.style.transform = ""; o.style.opacity = ""; });
    $("#spInput").blur();
    endDrag(); endWDrag(); pendingDrag = null;
    setEditing(false);
    var first = !lock.shown;
    lock.shown = true;
    document.body.classList.add("locked");
    var L = $("#lock");
    if (first) { L.classList.remove("drag"); L.style.transform = ""; }
    $("#lkWall").style.background = wallFor(effWall());
    L.classList.add("open");
    goPage(0, false);
    renderLock();
  }
  function hideLock() {
    var L = $("#lock");
    lock.shown = false;
    lock.waiting = false;
    document.body.classList.remove("locked");
    L.classList.remove("drag");
    L.style.transform = "translateY(-100%)";
    setTimeout(function () { if (!lock.shown) { L.classList.remove("open"); L.style.transform = ""; } }, 520);
  }
  function renderLock() {
    updateTime();
    renderLockState();
    renderMediaInto($("#lkMedia"));
    renderNotesInto($("#lkList"), true);
    $("#lkTorch").classList.toggle("on", !!controls.torch);
  }
  function renderLockState() {
    $("#lkPad").innerHTML = I(lock.open ? "unlock" : "lock");
    $("#lkHint").textContent = lock.open || !lock.secure ? "Swipe up to open" : "Swipe up to unlock";
  }
  function tryUnlock() {
    var info = lockInfo();
    if (lock.open || !info.locked) return hideLock();
    var r = call("unlock") || "open";
    if (r !== "secure") return hideLock();
    lock.waiting = true; // Android now asks for the PIN, fingerprint or face
    $("#lock").style.transform = "";
  }
  (function () {
    var L = $("#lock"), inner = $("#lkInner"), s = null;
    L.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1 || e.target.closest(".lk-btn")) { s = null; return; }
      var info = lockInfo();
      lock.secure = !!(info.locked && info.secure);
      var t = e.touches[0];
      s = { x: t.clientX, y: t.clientY, t: Date.now(), dy: 0, mode: null, inList: !!e.target.closest("#lkScroll"), reveal: lock.open || !lock.secure };
    }, { passive: true });
    L.addEventListener("touchmove", function (e) {
      if (!s) return;
      var t = e.touches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
      if (!s.mode) {
        if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) { s = null; return; }
        if (dy > 12) { s = null; return; }
        if (dy > -12) return;
        var sc = $("#lkScroll");
        if (s.inList && sc.scrollTop + sc.clientHeight < sc.scrollHeight - 2) { s = null; return; }
        s.mode = "up";
        L.classList.add("drag");
      }
      s.dy = Math.min(0, dy);
      if (s.reveal) L.style.transform = "translateY(" + s.dy + "px)";
      else { inner.style.transform = "translateY(" + s.dy * .35 + "px)"; inner.style.opacity = Math.max(.3, 1 + s.dy / 600); }
    }, { passive: true });
    L.addEventListener("touchend", function () {
      if (!s || !s.mode) { s = null; return; }
      var v = -s.dy / Math.max(1, Date.now() - s.t), go = s.dy < -innerHeight * .16 || (s.dy < -50 && v > .5);
      L.classList.remove("drag");
      inner.style.transform = ""; inner.style.opacity = "";
      s = null;
      if (go) tryUnlock(); else L.style.transform = "";
    });
  })();

  // ---------- Focus modes ----------
  function defaultFocus() {
    function m(id, name, icon, color, dnd, from, to, days, wall) {
      return { id: id, name: name, icon: icon, color: color, dnd: dnd, hide: [], wall: wall || null, sched: { on: false, from: from, to: to, days: days } };
    }
    return { active: null, by: null, dndBySlate: false, offUntil: 0, modes: [
      m("dnd", "Do Not Disturb", "moon", "#5e5ce6", true, "22:00", "07:00", "all"),
      m("personal", "Personal", "person", "#bf5af2", false, "18:00", "22:00", "all"),
      m("work", "Work", "briefcase", "#30b0c7", false, "09:00", "17:00", "weekdays"),
      m("sleep", "Sleep", "bed", "#34c759", true, "22:30", "07:00", "all", "graphite")
    ] };
  }
  var focus = store.get("focus", null) || defaultFocus();
  function saveFocus() { store.set("focus", focus); }
  function focusById(id) { return focus.modes.filter(function (m) { return m.id === id; })[0] || null; }
  function curFocus() { return focus.active ? focusById(focus.active) : null; }
  function isHidden(it) { var f = curFocus(); return !!(f && it && it.t === "app" && f.hide.indexOf(it.id) >= 0); }
  function focusVisible(it) { return !isHidden(it); }
  function mergeHidden(orig, vis) { // keep apps a Focus hides in their places when the Home Screen is rearranged
    if (!curFocus()) return vis;
    var q = vis.slice(), out = [];
    orig.forEach(function (x) { if (isHidden(x) && vis.indexOf(x) < 0) out.push(x); else if (q.length) out.push(q.shift()); });
    return out.concat(q);
  }
  function hmToMin(t) { var m = /^(\d\d?):(\d\d)/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : 0; }
  function inWindow(f, d) {
    var sc = f.sched, m = d.getHours() * 60 + d.getMinutes(), a = hmToMin(sc.from), b = hmToMin(sc.to), day = d.getDay();
    var inside = a <= b ? m >= a && m < b : m >= a || m < b;
    if (!inside) return false;
    if (sc.days === "weekdays") { if (a > b && m < b) day = (day + 6) % 7; return day >= 1 && day <= 5; }
    return true;
  }
  function windowEnd(f, d) { var e = new Date(d), b = hmToMin(f.sched.to); e.setHours(Math.floor(b / 60), b % 60, 0, 0); if (e <= d) e.setDate(e.getDate() + 1); return e.getTime(); }
  function fmtHM(t) { var b = hmToMin(t), d = new Date(); d.setHours(Math.floor(b / 60), b % 60, 0, 0); return hm(d); }
  function setFocus(id, by) {
    var prev = curFocus(), next = id ? focusById(id) : null;
    if (prev && next && prev.id === next.id) return;
    if (prev && !next && by === "manual" && focus.by === "schedule" && prev.sched.on) focus.offUntil = windowEnd(prev, new Date());
    if (focus.dndBySlate && !(next && next.dnd)) { call("control", "dndOff", 0); focus.dndBySlate = false; }
    focus.active = next ? next.id : null;
    focus.by = next ? by : null;
    if (next && next.dnd) {
      refreshControls();
      if (controls.dndAccess === false) toast("Allow Do Not Disturb access to silence notifications");
      else { call("control", "dndOn", 0); focus.dndBySlate = true; }
    }
    saveFocus();
    applyFocus();
    if (by !== "schedule" || next) toast(next ? next.name + " On" : (prev ? prev.name : "Focus") + " Off");
  }
  function applyFocus() {
    var f = curFocus();
    document.body.classList.toggle("focus-on", !!f);
    $("#sbFocus").innerHTML = f ? I(f.icon) : "";
    $("#sbFocus").style.color = f ? f.color : "";
    var lf = $("#lkFocus");
    lf.innerHTML = f ? I(f.icon) + "<span></span>" : "";
    if (f) { lf.querySelector("span").textContent = f.name; lf.style.color = f.color; }
    applyWall();
    renderHome();
    if (ccOpen()) renderCC();
    if ($("#focusPop").classList.contains("open")) renderFocusPop();
    setTimeout(refreshControls, 300);
  }
  function focusCheck() {
    var d = new Date(), f = curFocus();
    if (f && focus.by === "schedule" && !inWindow(f, d)) { setFocus(null, "schedule"); f = null; }
    if (f || Date.now() < (focus.offUntil || 0)) return;
    var due = focus.modes.filter(function (m) { return m.sched.on && inWindow(m, d); })[0];
    if (due) setFocus(due.id, "schedule");
  }
  function focusSub(m) {
    if (focus.active === m.id) return focus.by === "schedule" ? "Until " + fmtHM(m.sched.to) : "On";
    return m.sched.on ? fmtHM(m.sched.from) + " – " + fmtHM(m.sched.to) + (m.sched.days === "weekdays" ? ", weekdays" : "") : "";
  }
  function renderFocusPop() {
    var box = $("#foList");
    box.innerHTML = "";
    focus.modes.forEach(function (m) {
      var on = focus.active === m.id;
      var b = el("button", "fo-pill" + (on ? " on" : ""), '<span class="fo-ic">' + I(m.icon) + '</span><span class="fo-t"><b></b><small></small></span><span class="fo-more" aria-label="Options">' + I("sliders") + "</span>");
      b.querySelector("b").textContent = m.name;
      b.querySelector("small").textContent = focusSub(m);
      b.querySelector(".fo-ic").style.background = on ? "#fff" : m.color;
      b.querySelector(".fo-ic").style.color = on ? m.color : "#fff";
      if (on) b.style.background = m.color;
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        if (e.target.closest(".fo-more")) { closeFocusPop(); closeCC(); openFocusEditor(m.id); return; }
        haptic();
        setFocus(on ? null : m.id, "manual");
      });
      box.appendChild(b);
    });
  }
  function openFocusPop() { if (lock.shown) return; renderFocusPop(); $("#focusPop").classList.add("open"); }
  function closeFocusPop() { $("#focusPop").classList.remove("open"); }
  function openFocusEditor(id) {
    var m = focusById(id);
    if (!m || lock.shown) return;
    closeCtx();
    sheetMode = "focus";
    var s = $("#sheet");
    s.innerHTML = '<div class="sh-bar">' + esc(m.name) + '<button id="shDone">Done</button></div>';
    tapOnly($("#shDone"), closeSheet);
    var on = focus.active === m.id;
    s.appendChild(group("", [srow(on ? "Turn Off " + m.name : "Turn On " + m.name, null, function () { setFocus(on ? null : m.id, "manual"); openFocusEditor(id); }, on ? "red" : "blue")]));
    s.appendChild(group("Notifications", [swrow("Turn On Do Not Disturb", m.dnd, function (v) { m.dnd = v; saveFocus(); if (focus.active === m.id) { call("control", v ? "dndOn" : "dndOff", 0); focus.dndBySlate = v; saveFocus(); } })],
      "Silences calls and notifications while " + m.name + " is on. Needs Do Not Disturb access (Settings → Permissions)."));
    s.appendChild(group("Home Screen", [srow("Hide Apps", m.hide.length ? m.hide.length + (m.hide.length === 1 ? " app" : " apps") : "None", function () { openFocusApps(id); })],
      "Hidden apps leave your Home Screen and Dock while " + m.name + " is on. They stay in the App Library."));
    var walls = el("div", "walls");
    [null].concat(settings.customWall ? ["custom"] : [], Object.keys(WALLS)).forEach(function (k) {
      var w = el("button", "wsw" + (m.wall === k ? " on" : "") + (k ? "" : " add"), k ? "" : I("x") + "<span>Same</span>");
      if (k) w.style.background = wallFor(k);
      w.setAttribute("aria-label", k || "Keep my wallpaper");
      w.addEventListener("click", function () { m.wall = k; saveFocus(); if (focus.active === m.id) applyWall(); openFocusEditor(id); });
      walls.appendChild(w);
    });
    s.appendChild(group("Wallpaper", [walls], "Use a different wallpaper while " + m.name + " is on."));
    var from = el("div", "srow", '<span>From</span><input type="time" class="tm">'), to = el("div", "srow", '<span>To</span><input type="time" class="tm">');
    from.querySelector("input").value = m.sched.from; to.querySelector("input").value = m.sched.to;
    from.querySelector("input").addEventListener("change", function () { if (this.value) { m.sched.from = this.value; saveFocus(); focusCheck(); } });
    to.querySelector("input").addEventListener("change", function () { if (this.value) { m.sched.to = this.value; saveFocus(); focusCheck(); } });
    s.appendChild(group("Schedule", [
      swrow("Turn On Automatically", m.sched.on, function (v) { m.sched.on = v; focus.offUntil = 0; saveFocus(); focusCheck(); openFocusEditor(id); }),
      m.sched.on ? from : null, m.sched.on ? to : null,
      m.sched.on ? segrow("Days", [["all", "Every Day"], ["weekdays", "Weekdays"]], m.sched.days, function (v) { m.sched.days = v; saveFocus(); focusCheck(); }) : null
    ]));
    $("#sheetWrap").classList.add("open");
  }
  function openFocusApps(id) {
    var m = focusById(id), s = $("#sheet");
    sheetMode = "focus";
    s.innerHTML = '<div class="sh-bar"><button id="shBack" class="sh-back">' + I("chevron") + esc(m.name) + '</button>Hide Apps<button id="shDone">Done</button></div>';
    tapOnly($("#shDone"), function () { openFocusEditor(id); });
    tapOnly($("#shBack"), function () { openFocusEditor(id); });
    var rows = apps.map(function (a) {
      var r = swrow(a.label, m.hide.indexOf(a.id) >= 0, function (v) {
        m.hide = m.hide.filter(function (x) { return x !== a.id; });
        if (v) m.hide.push(a.id);
        saveFocus();
        if (focus.active === m.id) renderHome();
      });
      var ic = el("span", "ic fa-ic", '<img alt=""><span class="ph"></span>');
      ic.querySelector(".ph").textContent = a.label.charAt(0);
      r.insertBefore(ic, r.firstChild);
      r.classList.add("fa-row");
      wantIcon(r, a.id);
      return r;
    });
    s.appendChild(group("", rows, "Switch on the apps to hide while " + m.name + " is on."));
    s.scrollTop = 0;
  }

  // ---------- StandBy: a bedside view while charging in landscape ----------
  var stb = { open: false }, lastTouch = Date.now(), appFg = true, stbDoneT;
  document.addEventListener("pointerdown", function () { lastTouch = Date.now(); }, true);
  function standbyEligible() { return settings.standby !== false && !!battery.charging && innerWidth > innerHeight && appFg; }
  function standbyCheck() {
    if (stb.open) { if (!standbyEligible()) closeStandby(); return; }
    if (!standbyEligible() || drag || wdrag || editing) return;
    var idle = Date.now() - lastTouch;
    if (lock.shown) { if (idle > 3000 && !$("#lock").classList.contains("drag")) openStandby(); }
    else if (idle > 30000 && !anyOverlay()) openStandby();
  }
  function stbScale(box, sz) {
    var B = 2 * (geo.ws || 160) + (geo.wg || 20), bw = B, bh = sz === "m" ? geo.ws || 160 : B;
    box.style.width = bw + "px"; box.style.height = bh + "px";
    var pw = box.parentNode.clientWidth - 24, ph = box.parentNode.clientHeight - 24;
    box.style.transform = "translate(-50%, -50%) scale(" + Math.min(pw / bw, ph / bh).toFixed(3) + ")";
  }
  function buildStandby() {
    var st = $("#stStack");
    st.innerHTML = "";
    var media = parse(call("getMedia"), {}) || {}, items = [["weather", "l"], ["calendar", "l"]];
    if (media.title) items.unshift(["music", "m"]);
    items.forEach(function (x) {
      var pg = el("div", "spage"), box = el("div", "stb-w"), w = el("div", "widget w-" + x[0] + " sz-" + x[1]);
      w._w = { type: x[0], size: x[1] };
      box.appendChild(w); pg.appendChild(box); st.appendChild(pg);
      box._sz = x[1];
    });
    renderWeatherW(); renderCalendarW(); renderMusicW();
    loadEvents();
    requestAnimationFrame(function () { $$(".stb-w", st).forEach(function (b) { stbScale(b, b._sz); }); });
    loadPhoto(false);
    renderStandbyPhoto();
    renderStandbyTime(true);
  }
  function renderStandbyPhoto() {
    if (!stb.open) return;
    var v = $("#stPhoto"), ok = !!call("hasPermission", "photos");
    v.classList.toggle("empty", !ok || !photo || !!photo.empty);
    if (!ok) {
      v.style.backgroundImage = "";
      $("#stPMsg").innerHTML = '<b>Photos</b><span>Show your photos while charging.</span><button class="as-btn">Allow Photos</button>';
      $("#stPMsg button").addEventListener("click", function (e) { e.stopPropagation(); call("requestPermission", "photos"); });
      return;
    }
    $("#stPMsg").innerHTML = photo && photo.empty ? "<b>No Photos Yet</b>" : "";
    if (photo && safeImg(photo.data)) v.style.backgroundImage = 'url("' + photo.data + '")';
  }
  function renderStandbyTime(force) {
    if (!stb.open) return;
    var d = new Date(), h = d.getHours();
    $("#stAnalog").innerHTML = analog(d);
    var t = hm(d).replace(/\s?[AP]M$/i, "");
    $("#stBig").textContent = t;
    $("#stPTime").textContent = t;
    var date = dayFmt.format(d) + ", " + mdDate.format(d);
    $("#stDate").textContent = date;
    $("#stPDate").textContent = date;
    var wx = wxData && wxData.current ? wxIcon(wxData.current.weather_code, wxData.current.is_day) + Math.round(wxData.current.temperature_2m) + "°" : "";
    $("#stWx").innerHTML = wx;
    if (force || d.getSeconds() === 0) {
      $("#standby").classList.toggle("night", settings.standbyNight !== false && (h >= 22 || h < 6));
      $("#stPages").style.setProperty("--shx", (Math.round(Math.random() * 12) - 6) + "px"); // gentle pixel shift
      $("#stPages").style.setProperty("--shy", (Math.round(Math.random() * 12) - 6) + "px");
      $("#standby").style.setProperty("--acc", wallAccent());
      if (!force && d.getMinutes() % 2 === 0 && settings.stbPage === 1 && call("hasPermission", "photos")) loadPhoto(true);
    }
  }
  function openStandby() {
    if (stb.open) return;
    stb.open = true;
    closeCtx(); if (sheetOpen()) closeSheet();
    var v = $("#standby");
    v.classList.add("open");
    buildStandby();
    var pages = $("#stPages");
    pages.scrollLeft = clamp(settings.stbPage || 0, 0, 2) * pages.clientWidth;
    stbDots();
    call("setKeepAwake", true);
  }
  function closeStandby() {
    if (!stb.open) return;
    stb.open = false;
    lastTouch = Date.now();
    $("#standby").classList.remove("open", "chrome");
    call("setKeepAwake", false);
  }
  function stbDots() {
    var i = Math.round($("#stPages").scrollLeft / Math.max(1, innerWidth));
    $$("#stDots i").forEach(function (d, k) { d.classList.toggle("on", k === i); });
    return i;
  }
  setInterval(standbyCheck, 5000);
  var resumeT;
  window.onPauseApp = function () { appFg = false; closeStandby(); };

  // ---------- Native hooks ----------
  window.onBack = function () {
    if (stb.open) return closeStandby();
    if (drag || wdrag || lock.shown) return;
    if (ctxOpen()) return closeCtx();
    if (sheetOpen()) return closeSheet();
    if ($("#focusPop").classList.contains("open")) return closeFocusPop();
    if (swOpen()) return closeSwitcher();
    if (catOpen) return closeCatView();
    if (openFolderItem) return closeFolder();
    if ($("#spot").classList.contains("open")) return closeSpot();
    if ($("#cc").classList.contains("open")) return closeCC();
    if ($("#nc").classList.contains("open")) return closeNC();
    if (editing) return setEditing(false);
    if (currentPage() > 0) return goPage(0);
  };
  window.onHome = function () {
    if (stb.open) { closeStandby(); return; }
    if (lock.shown) { if (lock.open) hideLock(); return; }
    closeCtx();
    if (sheetOpen()) closeSheet();
    closeSwitcher(); closeCatView(); closeFocusPop();
    if (openFolderItem) closeFolder();
    if ($("#spot").classList.contains("open")) closeSpot();
    if ($("#cc").classList.contains("open")) closeCC();
    if ($("#nc").classList.contains("open")) closeNC();
    if (editing) setEditing(false);
    goPage(0);
  };
  window.onResume = function () {
    appFg = true; lastTouch = Date.now(); focusCheck();
    checkDesk(); updateTime(); checkDefault(); syncTaskbar();
    clearTimeout(resumeT);
    resumeT = setTimeout(function () { // after the first frames back on the Home Screen
      loadBadges(); applyBadges(); loadWeather(false); refreshControls(); loadEvents(); renderMusicW();
      if (hasWidget("photos") && (!photo || Date.now() - photoAt > 30 * 60e3)) loadPhoto(!!photo);
    }, 350);
    if ($("#nc").classList.contains("open")) renderNC();
    if (lock.shown) renderLock();
    loadRecents(); renderDockRecents();
    if (swOpen()) renderSwitcher();
    if (sheetOpen() && sheetMode === "settings") renderSheet();
  };
  window.onPermission = function (name, ok) {
    if (name === "calendar") loadEvents();
    if (name === "photos") loadPhoto(false);
    if (name === "contacts" && spotOpen()) renderSpot();
    if (!ok) toast("Permission not granted");
    if (sheetOpen() && sheetMode === "settings") renderSheet();
  };
  window.onAppsChanged = function () {
    iconCache = {};
    loadApps(); reconcile(); renderHome();
  };
  function checkDefault() {
    var b = $("#banner"), show = desk || !call("isDefaultHome");
    $("#bannerTxt").textContent = desk ? "DeX is on, so apps open in windows" : "Make Slate your home screen";
    $("#btnMakeHome").textContent = desk ? "Turn Off" : "Set";
    if (b.classList.contains("show") !== show) { b.classList.toggle("show", show); scheduleLayout(); }
  }

  // ---------- Start ----------
  function init() {
    applyTheme();
    applyWall();
    var ins = parse(call("getInsets"), { top: 0, bottom: 0 }) || {};
    insets = { top: ins.top || 0, bottom: ins.bottom || 0 };
    desk = !!call("desktopMode");
    applyStatusBarSetting();
    $("#pillLbl").innerHTML = I("search") + "Search";
    $("#libIcon").innerHTML = I("search");
    $("#spIcon").innerHTML = I("search");
    $("#editAdd").innerHTML = I("plus");

    loadApps();
    loadRecents();
    loadBadges();
    if (!layout) buildDefaultLayout();
    if (!layout.widgets) layout.widgets = defaultWidgets();
    reconcile();
    tick();
    window.onBattery(parse(call("getBattery"), battery));
    refreshControls();
    loadWeather(false);
    buildCC();
    checkDefault();
    loadEvents();
    if (hasWidget("photos")) {
      photoOK = !!call("hasPermission", "photos");
      var lastPhoto = photoOK ? parse(call("loadBlob", "photo") || "null", null) : null;
      if (lastPhoto && safeImg(lastPhoto.data)) photo = lastPhoto;
    }
    renderHome();
    loadPhoto(false);
    if (settings.lockScreen && lockInfo().locked) window.onLockState(true);
    call("setLockScreen", !!settings.lockScreen);
    setInterval(function () { loadWeather(false); }, 10 * 60e3);
    setInterval(loadEvents, 5 * 60e3);
    setInterval(function () { if (photo && Date.now() - photoAt > 30 * 60e3) loadPhoto(true); }, 60e3);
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
    tapOnly($("#sbLeft"), function () { if (lock.shown) return; if ($("#nc").classList.contains("open")) closeNC(); else openNC(); });
    tapOnly($("#sbRight"), function () { if (lock.shown) return; if ($("#cc").classList.contains("open")) closeCC(); else openCC(); });
    tapOnly($("#lkTorch"), function () { haptic(); call("control", "torch", 0); });
    $("#focusPop").addEventListener("click", function (e) { if (!e.target.closest(".fo-pill")) closeFocusPop(); });
    applyFocus(); focusCheck();
    $$(".overlay:not(#lock)").forEach(function (o) { // the lock screen runs its own slide away
      var was = o.classList.contains("open"), t;
      new MutationObserver(function () {
        var now = o.classList.contains("open");
        if (now === was) return;
        was = now; clearTimeout(t);
        if (now) o.classList.remove("closing");
        else { o.classList.add("closing"); t = setTimeout(function () { o.classList.remove("closing"); }, 520); }
      }).observe(o, { attributes: true, attributeFilter: ["class"] });
    });
    bootReady();
    tapOnly($("#lkCam"), function () { call("control", "camera", 0); });
    $("#lkTorch").innerHTML = I("torch");
    $("#lkCam").innerHTML = I("camera");
    $("#folder").addEventListener("click", function (e) { if (!e.target.closest(".fd-panel, .fd-name")) closeFolder(); });
    $("#fdName").addEventListener("keydown", function (e) { if (e.key === "Enter") this.blur(); });
    $("#fdName").addEventListener("change", function () { if (openFolderItem) { openFolderItem.name = this.value.trim().slice(0, 40) || "Folder"; saveLayout(); } });
    tapOnly($("#editDone"), function () { setEditing(false); });
    tapOnly($("#editAdd"), function () {
      openCtx($("#editAdd"), "Add to Home Screen", [
        { label: "Add Widget", icon: "widget", fn: openGallery },
        { label: "Add App", icon: "apps", fn: function () { setEditing(false); openLibrary(true); } },
        { label: "Add Website", icon: "globe", fn: function () { setEditing(false); openSheet("web"); } }
      ], false);
    });
    tapOnly($("#btnMakeHome"), function () {
      if (!desk) return call("openHomeSettings");
      var r = call("dexOff");
      toast(r === "toggle" ? "Turning off DeX…" : r === "dex" ? "Turn off Samsung DeX here" : r === "panel" ? "Tap DeX in the quick panel to turn it off"
        : "Open Connected devices → Samsung DeX and turn it off, or swipe down twice and tap DeX");
    });
    tapOnly($("#ncClear"), function () {
      var b = $("#ncClear");
      if (!ncClearArmed) { ncClearArmed = true; b.classList.add("confirm"); b.textContent = "Clear"; return; }
      call("clearNotifications");
    });
    $("#ctx").addEventListener("click", function (e) { if (!ctxHeld && !e.target.closest(".ctx-menu")) closeCtx(); });
    $("#stPages").addEventListener("scroll", function () { var i = stbDots(); if (settings.stbPage !== i) { settings.stbPage = i; saveSettings(); if (i === 1) renderStandbyPhoto(); } }, { passive: true });
    $("#standby").addEventListener("click", function (e) {
      if (e.target.closest("#stDone")) { e.stopPropagation(); closeStandby(); return; }
      if (e.target.closest("button")) return;
      var v = $("#standby");
      v.classList.add("chrome");
      clearTimeout(stbDoneT);
      stbDoneT = setTimeout(function () { v.classList.remove("chrome"); }, 4000);
    });
    window.addEventListener("resize", function () { if (stb.open) { standbyCheck(); $$("#stStack .stb-w").forEach(function (b) { stbScale(b, b._sz); }); } });
    $("#catView").addEventListener("click", function (e) { if (!e.target.closest(".fd-panel")) closeCatView(); });
    $("#appsw").addEventListener("click", function (e) {
      if (e.target.closest(".as-btn")) return;
      var c = e.target.closest(".as-card");
      closeSwitcher();
      if (c && c._r && e.target.closest(".as-body")) launch(c._r.app.id);
    });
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
    var lastW = innerWidth;
    window.addEventListener("resize", function () {
      if (innerWidth !== lastW) { lastW = innerWidth; clearTimeout(layoutTimer); renderHome(); } // rotated: before the next frame
      else scheduleLayout();
    });
  }
  init();
})();
