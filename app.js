/* LEGE artist page — rendering, share (quiet motion) */
(function () {
  "use strict";

  var ICONS = {
    spotify: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.4 14.4a.78.78 0 0 1-1.07.26c-2.93-1.79-6.62-2.2-10.97-1.2a.78.78 0 1 1-.35-1.52c4.76-1.09 8.85-.62 12.13 1.39.37.22.49.7.26 1.07Zm1.18-2.62a.97.97 0 0 1-1.34.32c-3.35-2.06-8.46-2.66-12.42-1.45a.97.97 0 1 1-.57-1.86c4.53-1.38 10.17-.71 14.01 1.65.46.28.6.88.32 1.34Zm.1-2.73C13.8 8.68 7.3 8.45 3.5 9.6a1.17 1.17 0 1 1-.68-2.24C7.18 6.04 14.36 6.3 18.86 8.97a1.17 1.17 0 1 1-1.18 2.02Z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15.5v-7l6 3.5-6 3.5Z"/></svg>',
    anghami: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14.2c0-3.3 1.6-5.6 3.4-5.6 1.5 0 2.4 1.2 3.3 2.9.7 1.4 1.2 2.3 2 2.3 1 0 1.6-1.5 1.6-3.9 0-3.1-.8-4.6-2.1-5.6L14.9 2c2.5 1.6 3.6 4.2 3.6 8 0 4.1-1.5 6.7-4 6.7-1.9 0-2.9-1.4-3.9-3.2-.6-1.2-1-1.9-1.5-1.9-.7 0-1.2 1-1.2 2.6 0 1.6.4 2.9 1.2 4.1L6 19.6C4.7 18 4 16.3 4 14.2Z"/></svg>',
    apple: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.3 12.9c0-2.4 1.9-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.9-1.5-.1-2.8.8-3.5.8-.7 0-1.8-.8-3-.8-1.5 0-2.9.9-3.7 2.3-1.6 2.7-.4 6.8 1.1 9 .8 1.1 1.7 2.3 2.9 2.3 1.2 0 1.6-.7 3-.7 1.4 0 1.8.7 3 .7 1.2 0 2-1.1 2.8-2.2.9-1.3 1.3-2.6 1.3-2.7-.1 0-2.5-1-2.5-3.2ZM14.1 5.4c.6-.8 1.1-1.9 1-3-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.8-1 2.9 1 .1 2.1-.5 2.7-1.3Z"/></svg>'
  };

  var state = { content: null };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function safeUrl(u) {
    if (!u) return "";
    return /^https?:\/\//i.test(u) ? u : "";
  }

  function bindText(root, content) {
    root.querySelectorAll("[data-bind]").forEach(function (el) {
      var k = el.getAttribute("data-bind");
      if (content[k]) el.textContent = content[k];
    });
  }

  function renderPlatforms(content) {
    var host = document.getElementById("platforms");
    if (!host) return;
    var links = Array.isArray(content.links) ? content.links : [];
    host.innerHTML = links.map(function (l) {
      var icon = ICONS[l.id] || ICONS.anghami;
      var url = safeUrl(l.url);
      var soon = !!l.soon || !url;
      var inner =
        '<span class="ic">' + icon + "</span>" +
        '<span class="txt"><span class="nm">' + esc(l.label) + "</span>" +
        '<span class="sub">' + esc(l.sub || (soon ? "لسه مش نازل" : "")) + "</span></span>" +
        (soon ? '<span class="tag-soon">قريب</span>' : '<span class="go">↖</span>');
      if (soon) {
        return '<div class="plat soon" data-brand="' + esc(l.id) + '">' + inner + "</div>";
      }
      return (
        '<a class="plat" data-brand="' + esc(l.id) + '" href="' + esc(url) + '" target="_blank" rel="noopener">' +
        inner + "</a>"
      );
    }).join("");

    var soonCount = links.filter(function (l) { return l.soon || !safeUrl(l.url); }).length;
    var hint = document.getElementById("soonHint");
    if (hint) {
      hint.textContent = soonCount
        ? "اللي مكتوب عليه «قريب» لسه مش نازل على المنصة — أول ما ينزل هيتفتح من هنا."
        : "";
    }
  }

  function renderTracks(content) {
    var host = document.getElementById("tracks");
    if (!host) return;
    var tracks = Array.isArray(content.tracks) ? content.tracks : [];
    host.innerHTML = tracks.map(function (t, i) {
      var url = safeUrl(t.url);
      var tag = url ? "a" : "div";
      var href = url ? ' href="' + esc(url) + '" target="_blank" rel="noopener"' : "";
      return (
        "<li><" + tag + ' class="track"' + href + ">" +
        '<span class="num">' + (i + 1) + "</span>" +
        '<span class="thumb"><img src="' + esc(t.cover || "img/setara-420.webp") + '" alt="" loading="lazy"></span>' +
        '<span class="t-main"><span class="t-ar">' + esc(t.ar) + '</span><span class="t-en">' + esc(t.en || "") + "</span></span>" +
        '<span class="t-len">' + esc(t.len || "") + "</span>" +
        '<span class="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span>' +
        "</" + tag + "></li>"
      );
    }).join("");
  }

  function renderCovers(content) {
    var host = document.getElementById("coversStrip");
    if (!host) return;
    var tracks = Array.isArray(content.tracks) ? content.tracks : [];
    host.innerHTML = tracks.map(function (t) {
      return (
        "<figure><img src=\"" + esc(t.cover || "") + "\" alt=\"غلاف " + esc(t.ar) + "\" loading=\"lazy\">" +
        "<figcaption>" + esc(t.en || t.ar) + "</figcaption></figure>"
      );
    }).join("");
  }

  function renderFacts(content) {
    var host = document.getElementById("facts");
    if (!host) return;
    var facts = Array.isArray(content.facts) ? content.facts : [];
    host.innerHTML = facts.map(function (f) { return '<span class="fact">' + esc(f) + "</span>"; }).join("");
  }

  function setHeroCover(content) {
    var img = document.getElementById("heroCover");
    if (!img) return;
    var src = safeUrl(content.cover) || content.cover;
    if (src) img.src = src;
  }

  var SECTION_IDS = { hero: "hero", listen: "listen", album: "album", about: "about", share: "share" };

  function applySections(content) {
    var list = Array.isArray(content.sections) ? content.sections : [];
    if (!list.length) return;
    var main = document.querySelector("main");
    if (!main) return;
    list.forEach(function (s) {
      var node = document.getElementById(SECTION_IDS[s.key] || s.key);
      if (!node) return;
      node.style.display = s.visible === false ? "none" : "";
      main.appendChild(node);
    });
  }

  function render(content) {
    state.content = content;
    bindText(document, content);
    renderPlatforms(content);
    renderTracks(content);
    renderCovers(content);
    renderFacts(content);
    setHeroCover(content);
    applySections(content);
    var y = document.getElementById("year");
    if (y) y.textContent = String(new Date().getFullYear());
    var su = document.getElementById("shareUrlText");
    if (su) su.textContent = location.host + location.pathname;
  }

  /* ---------- share ---------- */
  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove("on"); }, 2200);
  }

  function share() {
    var c = state.content || window.DEFAULT_CONTENT || {};
    var data = {
      title: (c.name_ar || "ليجي") + " | " + (c.name_en || "LEGE"),
      text: "ليجي — " + (c.ep_note || "ستاره | SETARA"),
      url: location.href.split("#")[0]
    };
    if (navigator.share) {
      navigator.share(data).catch(function () {});
      return;
    }
    var url = data.url;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { toast("اتنسخ اللينك ✓"); },
        function () { toast(url); });
    } else {
      toast(url);
    }
  }

  /* ---------- reveal ---------- */
  function reveal() {
    var els = document.querySelectorAll(".section");
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.08 });
    els.forEach(function (el) { el.classList.add("reveal"); io.observe(el); });
  }

  /* ---------- boot ---------- */
  function boot() {
    var fallback = window.DEFAULT_CONTENT || {};
    render(fallback);
    var api = (window.LEGE_API || "").replace(/\/$/, "");
    if (!api) { afterRender(); return; }
    fetch(api + "/content", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("no content"); return r.json(); })
      .then(function (live) {
        if (live && typeof live === "object" && !live.error) render(Object.assign({}, fallback, live));
      })
      .catch(function () { /* keep defaults */ })
      .then(afterRender);
  }

  function afterRender() {
    reveal();
    ["shareBtn", "shareBtn2", "shareBtnTop"].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.addEventListener("click", share);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
