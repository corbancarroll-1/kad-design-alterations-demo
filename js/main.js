/* KAD Design Alterations — site behaviour. No dependencies, no inline handlers (CSP-safe). */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var TZ = "America/Chicago";
  // [open, close] in minutes after midnight, by weekday (0 = Sunday). KAD to confirm.
  var HOURS = { 0: null, 1: [600, 1110], 2: [600, 1110], 3: [600, 1110], 4: [600, 1110], 5: [600, 1110], 6: [600, 990] };

  document.addEventListener("DOMContentLoaded", function () {
    initHeader();
    initNav();
    initReveals();
    initCounters();
    initTabs();
    initOpenStatus();
    initEstimator();
    initPlanner();
    initForm();
    var y = document.querySelector("[data-year]");
    if (y) y.textContent = String(new Date().getFullYear());
  });

  function initHeader() {
    var header = document.querySelector("[data-header]");
    if (!header) return;
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 12); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function initNav() {
    var toggle = document.querySelector("[data-nav-toggle]");
    var nav = document.querySelector("[data-nav]");
    if (!toggle || !nav) return;
    var setOpen = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
    };
    toggle.addEventListener("click", function () { setOpen(toggle.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") { setOpen(false); toggle.focus(); }
    });
  }

  /* Scroll-triggered reveals, staggered within each parent */
  function initReveals() {
    var items = document.querySelectorAll(".reveal");
    var groups = new Map();
    items.forEach(function (el) {
      var p = el.parentElement;
      var n = groups.get(p) || 0;
      el.style.setProperty("--i", String(n));
      groups.set(p, n + 1);
    });
    if (reduceMotion.matches || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var watchers = new Map();
    items.forEach(function (el) {
      // Clipped items (headline lines, photo wipes) have no visible area, so watch their parent instead.
      var target = el.matches(".display .line, .ph") ? el.parentElement : el;
      if (!watchers.has(target)) watchers.set(target, []);
      watchers.get(target).push(el);
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        watchers.get(entry.target).forEach(function (el) { el.classList.add("is-in"); });
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    watchers.forEach(function (_, target) { io.observe(target); });
  }

  /* Count-up numbers: 0 -> data-count when scrolled into view */
  function initCounters() {
    var els = document.querySelectorAll("[data-count]");
    if (!els.length) return;
    var format = function (el, v) {
      var d = parseInt(el.dataset.decimals || "0", 10);
      return (el.dataset.prefix || "") +
        v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }) +
        (el.dataset.suffix || "");
    };
    if (reduceMotion.matches || !("IntersectionObserver" in window)) return;
    var run = function (el) {
      var target = parseFloat(el.dataset.count);
      var duration = 1800, start = null;
      var step = function (t) {
        if (start === null) start = t;
        var p = Math.min((t - start) / duration, 1);
        el.textContent = format(el, target * (1 - Math.pow(1 - p, 4)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { run(entry.target); io.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    els.forEach(function (el) {
      var sr = document.createElement("span");
      sr.className = "visually-hidden";
      sr.textContent = format(el, parseFloat(el.dataset.count));
      el.after(sr);
      el.setAttribute("aria-hidden", "true");
      el.textContent = format(el, 0);
      io.observe(el);
    });
  }

  /* Accessible tabs (WAI-ARIA pattern): arrows, Home/End */
  function initTabs() {
    var list = document.querySelector('[role="tablist"]');
    if (!list) return;
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    var select = function (tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute("aria-controls"));
        panel.hidden = !on;
        if (on && !reduceMotion.matches) {
          panel.classList.remove("is-entering"); void panel.offsetWidth; panel.classList.add("is-entering");
        }
        if (on) panel.classList.add("is-in");
      });
      if (focus) tab.focus();
    };
    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { select(tab, false); });
      tab.addEventListener("keydown", function (e) {
        var n = null;
        if (e.key === "ArrowRight") n = (i + 1) % tabs.length;
        if (e.key === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
        if (e.key === "Home") n = 0;
        if (e.key === "End") n = tabs.length - 1;
        if (n !== null) { e.preventDefault(); select(tabs[n], true); }
      });
    });
  }

  /* Current day and minutes in Georgetown, TX */
  function nowInTexas() {
    var parts = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date());
    var get = function (t) { return (parts.find(function (p) { return p.type === t; }) || {}).value; };
    var days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return { day: days.indexOf(get("weekday")), mins: parseInt(get("hour"), 10) * 60 + parseInt(get("minute"), 10) };
  }
  function fmtMins(m) {
    var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? "pm" : "am";
    h = h % 12 || 12;
    return h + (mm ? ":" + String(mm).padStart(2, "0") : "") + " " + ap;
  }

  function initOpenStatus() {
    var wrap = document.querySelector("[data-open-status]");
    var text = document.querySelector("[data-open-text]");
    var n = nowInTexas();
    var row = document.querySelector('[data-hours] [data-day="' + n.day + '"]');
    if (row) row.classList.add("is-today");
    if (!wrap || !text || n.day < 0) return;
    var h = HOURS[n.day];
    if (h && n.mins >= h[0] && n.mins < h[1]) {
      wrap.classList.add("is-open");
      text.textContent = "Open now, until " + fmtMins(h[1]) + " · 1619 Williams Dr";
    } else {
      wrap.classList.add("is-closed");
      var d = n.day, label = "today";
      if (!h || n.mins >= h[1]) {
        do { d = (d + 1) % 7; } while (!HOURS[d]);
        label = d === (n.day + 1) % 7 ? "tomorrow" : ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d];
      }
      text.textContent = "Closed now · opens " + label + " at " + fmtMins(HOURS[d][0]);
    }
  }

  /* Date helpers (local dates, no time-of-day) */
  function parseDate(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || "");
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return isNaN(d) ? null : d;
  }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function skipSunday(d) { return d.getDay() === 0 ? addDays(d, 1) : d; }
  function prevOpenDay(d) { return d.getDay() === 0 ? addDays(d, -1) : d; }
  function fmt(d) { return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }); }
  function isBusy(d) {
    var m = d.getMonth();
    return (m >= 3 && m <= 5) || (m === 10 && d.getDate() >= 15) || m === 11;
  }
  function today() { var t = new Date(); t.setHours(0, 0, 0, 0); return t; }

  /* Pickup estimator. Day ranges are estimates (KAD to confirm). */
  function initEstimator() {
    var form = document.querySelector("[data-estimator]");
    if (!form) return;
    var RANGES = { everyday: [7, 10], formal: [7, 14], home: [14, 21] };
    var out = form.querySelector("[data-est-result]");
    var err = document.getElementById("est-date-err");
    var input = form.elements.date;
    input.min = toISO(today());
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = parseDate(input.value);
      if (!d || d < today()) {
        input.setAttribute("aria-invalid", "true");
        err.textContent = "Pick a drop-off date from today onward.";
        out.textContent = ""; input.focus(); return;
      }
      if (d.getDay() === 0) {
        input.setAttribute("aria-invalid", "true");
        err.textContent = "We're closed Sundays. Try Monday instead.";
        out.textContent = ""; input.focus(); return;
      }
      input.setAttribute("aria-invalid", "false"); err.textContent = "";
      var r = RANGES[form.elements.type.value];
      var extra = isBusy(d) ? 7 : 0;
      var a = skipSunday(addDays(d, r[0] + extra)), b = skipSunday(addDays(d, r[1] + extra));
      out.innerHTML = "";
      out.append("Expect it ready between ");
      var s1 = document.createElement("strong"); s1.textContent = fmt(a);
      var s2 = document.createElement("strong"); s2.textContent = fmt(b);
      out.append(s1, " and ", s2, ".");
      if (extra) out.append(" That's busy season, so we added a week.");
    });
  }

  /* Wedding fitting planner */
  function initPlanner() {
    var form = document.querySelector("[data-planner]");
    if (!form) return;
    var list = form.querySelector("[data-plan-result]");
    var err = document.getElementById("plan-date-err");
    var input = form.elements.date;
    input.min = toISO(addDays(today(), 1));
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = parseDate(input.value);
      if (!d || d <= today()) {
        input.setAttribute("aria-invalid", "true");
        err.textContent = "Enter an event date in the future.";
        list.innerHTML = ""; input.focus(); return;
      }
      input.setAttribute("aria-invalid", "false"); err.textContent = "";
      var steps = [
        ["First fitting", addDays(d, -70), "Bring the gown, shoes and undergarments you'll wear."],
        ["Second fitting", addDays(d, -28), "Check the fit and bustle after the main changes."],
        ["Final try-on & pickup", addDays(d, -7), "One last look, then it goes home with you."]
      ];
      list.innerHTML = "";
      var late = steps[0][1] < today();
      if (late) {
        var w = document.createElement("li");
        w.className = "plan-warn";
        w.textContent = "That's less than 10 weeks away. Call us today so we can fit you in.";
        list.append(w);
      }
      steps.forEach(function (s) {
        var when = prevOpenDay(s[1]);
        if (when < today()) return;
        var li = document.createElement("li");
        var b = document.createElement("b"); b.textContent = fmt(when);
        var t = document.createElement("strong"); t.textContent = s[0];
        var p = document.createElement("span"); p.textContent = s[2];
        li.append(b, t, p);
        list.append(li);
      });
    });
  }

  function toISO(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  /* Quote request: client-side checks (UX only, validate again on the server) */
  function initForm() {
    var form = document.querySelector("[data-form]");
    if (!form) return;
    var status = form.querySelector("[data-form-status]");
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var phoneRe = /^[0-9()+.\-\s]{10,20}$/;
    var setErr = function (field, msg) {
      field.setAttribute("aria-invalid", msg ? "true" : "false");
      document.getElementById(field.name + "-err").textContent = msg;
      return !msg;
    };
    var checks = {
      name: function () { var f = form.elements.name; return setErr(f, f.value.trim().length >= 2 ? "" : "Please enter your name."); },
      contact: function () {
        var p = form.elements.phone, e = form.elements.email;
        var pv = p.value.trim(), ev = e.value.trim();
        if (!pv && !ev) { setErr(p, "Add a phone number or an email so we can reply."); setErr(e, ""); return false; }
        var okP = setErr(p, !pv || (phoneRe.test(pv) && pv.replace(/\D/g, "").length >= 10) ? "" : "Enter a 10-digit phone number, like 512-555-0123.");
        var okE = setErr(e, !ev || emailRe.test(ev) ? "" : "Enter a valid email, like name@example.com.");
        return okP && okE;
      },
      message: function () { var f = form.elements.message; return setErr(f, f.value.trim().length >= 10 ? "" : "Tell us a bit more (at least 10 characters)."); }
    };
    ["name", "phone", "email", "message"].forEach(function (n) {
      form.elements[n].addEventListener("blur", function () {
        if (!form.elements[n].value) return;
        (n === "phone" || n === "email") ? checks.contact() : checks[n]();
      });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.elements.website.value) return; // honeypot
      var ok = [checks.name(), checks.contact(), checks.message()];
      if (ok.indexOf(false) !== -1) {
        var bad = form.querySelector('[aria-invalid="true"]');
        if (bad) bad.focus();
        status.textContent = "";
        return;
      }
      // TODO: POST to a real form endpoint and validate on the server. Demo only:
      status.textContent = "Thanks! This is a demo, so nothing was sent yet.";
      form.reset();
    });
  }
})();
