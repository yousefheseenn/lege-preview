/* Lege artist page — editor */
(function () {
  "use strict";

  var API = (window.LEGE_API || "").replace(/\/$/, "");
  var DEF = window.DEFAULT_CONTENT || {};
  var SECTION_LABELS = {
    hero: "الأول (الغلاف)",
    listen: "اسمع ليجي",
    album: "الألبوم",
    about: "مين ليجي",
    share: "شارك"
  };

  var pass = "";
  var model = null;

  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function msg(id, text, ok) {
    var m = $(id);
    if (!m) return;
    m.textContent = text || "";
    m.className = "msg" + (ok ? " ok" : "");
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
    if (pass) opts.headers["X-Pass"] = pass;
    return fetch(API + path, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) {
          var e = new Error(j.error || ("HTTP " + r.status));
          e.status = r.status;
          throw e;
        }
        return j;
      });
    });
  }

  /* ---------- boot ---------- */
  function boot() {
    if (!API) {
      $("loginSub").textContent = "السيرفر مش متظبط لسه.";
      $("loginBtn").disabled = true;
      return;
    }
    $("loginNote").textContent = "";
    api("/status").then(function (s) {
      if (s && s.claimed === false) {
        $("setupBox").classList.remove("hidden");
        $("pass2Box").classList.remove("hidden");
        $("loginTitle").textContent = "ظبط الباسورد";
        $("loginSub").textContent = "أول مرة بس: اكتب كود التجهيز و اختار باسورد لنفسك.";
        $("loginBtn").textContent = "ظبط و ادخل";
      }
    }).catch(function () {
      $("loginNote").textContent = "مش عارف أوصل للسيرفر دلوقتي. جرّب تاني بعد شوية.";
    });
  }

  function doLogin() {
    var p = $("pass").value;
    if (!p || p.length < 6) { msg("loginMsg", "الباسورد لازم ٦ حروف على الأقل"); return; }
    var claimed = $("setupBox").classList.contains("hidden");
    var req;
    if (!claimed) {
      var p2 = $("pass2").value;
      if (p !== p2) { msg("loginMsg", "الباسورد مش زي بعضه"); return; }
      var code = $("setupCode").value.trim();
      if (!code) { msg("loginMsg", "اكتب كود التجهيز"); return; }
      req = api("/claim", { method: "POST", body: JSON.stringify({ code: code, password: p }) });
    } else {
      req = api("/auth", { method: "POST", body: JSON.stringify({ password: p }) });
    }
    msg("loginMsg", "لحظة…");
    req.then(function () {
      pass = p;
      msg("loginMsg", "", true);
      return load();
    }).catch(function (e) {
      msg("loginMsg", e.status === 401 ? "الباسورد غلط" : (e.message || "حصلت مشكلة"));
    });
  }

  function load() {
    return api("/content").then(function (live) {
      model = Object.assign(clone(DEF), live && !live.error ? live : {});
      if (!Array.isArray(model.sections) || !model.sections.length) {
        model.sections = Object.keys(SECTION_LABELS).map(function (k) {
          return { key: k, visible: true };
        });
      }
      fillForm();
      $("loginCard").classList.add("hidden");
      $("editor").classList.remove("hidden");
    }).catch(function (e) {
      msg("loginMsg", "مش عارف أجيب المحتوى: " + e.message);
    });
  }

  function fillForm() {
    document.querySelectorAll("[data-k]").forEach(function (inp) {
      var k = inp.getAttribute("data-k");
      var v = model[k];
      if (k === "facts") v = (Array.isArray(v) ? v : []).join("\n");
      inp.value = v == null ? "" : v;
    });
    if (model.cover) {
      $("coverPrev").src = model.cover;
      $("coverPrev").classList.remove("hidden");
    }
    renderLinks();
    renderTracks();
    renderSections();
  }

  function readForm() {
    document.querySelectorAll("[data-k]").forEach(function (inp) {
      var k = inp.getAttribute("data-k");
      if (k === "facts") {
        model.facts = inp.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
      } else {
        model[k] = inp.value.trim();
      }
    });
  }

  /* ---------- links ---------- */
  function renderLinks() {
    var host = $("linksHost");
    host.innerHTML = "";
    (model.links || []).forEach(function (l, i) {
      var box = el("div", "item");
      box.innerHTML =
        '<div class="item-head"><span class="t">' + (l.label || "لينك") + '</span>' +
        '<span class="tools">' +
        '<button type="button" data-act="up">↑</button>' +
        '<button type="button" data-act="down">↓</button>' +
        '<button type="button" class="danger" data-act="del">حذف</button>' +
        "</span></div>" +
        '<div class="row two">' +
        '<div><label>الاسم</label><input data-f="label" value="' + attr(l.label) + '"></div>' +
        '<div><label>سطر صغير</label><input data-f="sub" value="' + attr(l.sub) + '"></div>' +
        "</div>" +
        '<label>اللينك</label><input data-f="url" dir="ltr" value="' + attr(l.url) + '" placeholder="https://...">' +
        '<label class="chk"><input type="checkbox" data-f="soon"' + (l.soon ? " checked" : "") + "> «قريب» (مش هيتفتح)</label>";
      box.querySelectorAll("[data-f]").forEach(function (inp) {
        inp.addEventListener("input", function () {
          var f = inp.getAttribute("data-f");
          model.links[i][f] = f === "soon" ? inp.checked : inp.value;
        });
      });
      box.querySelectorAll("[data-act]").forEach(function (b) {
        b.addEventListener("click", function () {
          var a = b.getAttribute("data-act");
          if (a === "del") model.links.splice(i, 1);
          if (a === "up" && i > 0) model.links.splice(i - 1, 0, model.links.splice(i, 1)[0]);
          if (a === "down" && i < model.links.length - 1) model.links.splice(i + 1, 0, model.links.splice(i, 1)[0]);
          renderLinks();
        });
      });
      host.appendChild(box);
    });
  }

  function attr(v) {
    return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  }

  /* ---------- tracks ---------- */
  function renderTracks() {
    var host = $("tracksHost");
    host.innerHTML = "";
    (model.tracks || []).forEach(function (t, i) {
      var box = el("div", "item");
      box.innerHTML =
        '<div class="item-head"><span class="t">تراك ' + (i + 1) + '</span>' +
        '<span class="tools"><button type="button" data-act="up">↑</button>' +
        '<button type="button" data-act="down">↓</button>' +
        '<button type="button" class="danger" data-act="del">حذف</button></span></div>' +
        '<div class="row three">' +
        '<div><label>بالعربي</label><input data-f="ar" value="' + attr(t.ar) + '"></div>' +
        '<div><label>بالإنجليزي</label><input data-f="en" value="' + attr(t.en) + '"></div>' +
        '<div><label>المدة</label><input data-f="len" value="' + attr(t.len) + '" placeholder="3:01"></div>' +
        "</div>" +
        '<label>لينك التراك</label><input data-f="url" dir="ltr" value="' + attr(t.url) + '">' +
        '<label>صورة التراك</label><input type="file" accept="image/*" data-file>' +
        '<img class="thumb-prev' + (t.cover ? "" : " hidden") + '" src="' + attr(t.cover) + '" alt="">';
      box.querySelectorAll("[data-f]").forEach(function (inp) {
        inp.addEventListener("input", function () {
          model.tracks[i][inp.getAttribute("data-f")] = inp.value;
        });
      });
      var file = box.querySelector("[data-file]");
      file.addEventListener("change", function () {
        var f = file.files && file.files[0];
        if (!f) return;
        msg("saveMsg", "بيرفع الصورة…");
        upload(f).then(function (url) {
          model.tracks[i].cover = url;
          box.querySelector(".thumb-prev").src = url;
          box.querySelector(".thumb-prev").classList.remove("hidden");
          msg("saveMsg", "الصورة اترفعت — دوس احفظ", true);
        }).catch(function (e) { msg("saveMsg", "الرفع فشل: " + e.message); });
      });
      box.querySelectorAll("[data-act]").forEach(function (b) {
        b.addEventListener("click", function () {
          var a = b.getAttribute("data-act");
          if (a === "del") model.tracks.splice(i, 1);
          if (a === "up" && i > 0) model.tracks.splice(i - 1, 0, model.tracks.splice(i, 1)[0]);
          if (a === "down" && i < model.tracks.length - 1) model.tracks.splice(i + 1, 0, model.tracks.splice(i, 1)[0]);
          renderTracks();
        });
      });
      host.appendChild(box);
    });
  }

  /* ---------- sections ---------- */
  function renderSections() {
    var host = $("sectionsHost");
    host.innerHTML = "";
    (model.sections || []).forEach(function (s, i) {
      var box = el("div", "item");
      box.innerHTML =
        '<div class="item-head"><span class="t">' + (SECTION_LABELS[s.key] || s.key) + "</span>" +
        '<span class="tools"><button type="button" data-act="up">↑</button>' +
        '<button type="button" data-act="down">↓</button></span></div>' +
        '<label class="chk"><input type="checkbox" data-f="visible"' + (s.visible !== false ? " checked" : "") + "> ظاهر على الصفحة</label>";
      box.querySelector("[data-f]").addEventListener("change", function (e) {
        model.sections[i].visible = e.target.checked;
      });
      box.querySelectorAll("[data-act]").forEach(function (b) {
        b.addEventListener("click", function () {
          var a = b.getAttribute("data-act");
          if (a === "up" && i > 0) model.sections.splice(i - 1, 0, model.sections.splice(i, 1)[0]);
          if (a === "down" && i < model.sections.length - 1) model.sections.splice(i + 1, 0, model.sections.splice(i, 1)[0]);
          renderSections();
        });
      });
      host.appendChild(box);
    });
  }

  /* ---------- upload ---------- */
  function shrink(file, max) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        var scale = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.86));
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("صورة مش مقروءة")); };
      img.src = url;
    });
  }

  function upload(file) {
    return shrink(file, 1400).then(function (dataUrl) {
      return api("/upload", { method: "POST", body: JSON.stringify({ data: dataUrl }) });
    }).then(function (r) {
      if (!r.url) throw new Error("مفيش لينك رجع");
      return r.url;
    });
  }

  /* ---------- save ---------- */
  function save(ev) {
    if (ev) ev.preventDefault();
    if (!model) return;
    readForm();
    msg("saveMsg", "بيحفظ…");
    api("/save", { method: "POST", body: JSON.stringify({ content: model }) })
      .then(function () { msg("saveMsg", "اتحفظ ✓", true); })
      .catch(function (e) { msg("saveMsg", "مش اتحفظ: " + e.message); });
  }

  /* ---------- wire ---------- */
  $("loginBtn").addEventListener("click", doLogin);
  $("pass").addEventListener("keydown", function (e) { if (e.key === "Enter") doLogin(); });
  $("editor").addEventListener("submit", save);
  $("previewBtn").addEventListener("click", function () { window.open("./", "_blank"); });
  $("addLink").addEventListener("click", function () {
    model.links = model.links || [];
    model.links.push({ id: "custom" + Date.now(), label: "لينك جديد", sub: "", url: "", soon: true });
    renderLinks();
  });
  $("addTrack").addEventListener("click", function () {
    model.tracks = model.tracks || [];
    model.tracks.push({ ar: "تراك جديد", en: "", len: "", url: "", cover: "img/setara-420.webp" });
    renderTracks();
  });
  $("coverFile").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    msg("saveMsg", "بيرفع الغلاف…");
    upload(f).then(function (url) {
      model.cover = url;
      $("coverPrev").src = url;
      $("coverPrev").classList.remove("hidden");
      msg("saveMsg", "الغلاف اترفع — دوس احفظ", true);
    }).catch(function (err) { msg("saveMsg", "الرفع فشل: " + err.message); });
  });

  boot();
})();
