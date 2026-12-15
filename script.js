(function () {
  "use strict";

  document.documentElement.classList.add("js-ready");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------- header -- */
  var header = document.getElementById("siteHeader");
  var onScrollHeader = function () {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  onScrollHeader();
  window.addEventListener("scroll", onScrollHeader, { passive: true });

  /* ------------------------------------------------------ mobile nav -- */
  var navToggle = document.getElementById("navToggle");
  var mainNav = document.getElementById("mainNav");

  function closeNav() {
    mainNav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  }

  navToggle.addEventListener("click", function () {
    var open = mainNav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(open));
  });

  mainNav.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", closeNav);
  });

  /* ------------------------------------------------------- scrollspy -- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll("a[data-nav]"));
  var sections = navLinks
    .map(function (a) {
      var id = a.getAttribute("href").slice(1);
      return document.getElementById(id);
    })
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var id = entry.target.id;
            navLinks.forEach(function (a) {
              a.classList.toggle("is-active", a.getAttribute("href") === "#" + id);
            });
          }
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    sections.forEach(function (s) {
      spy.observe(s);
    });
  }

  /* --------------------------------------------------- reveal on scroll -- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var revealer = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
    );
    revealEls.forEach(function (el) {
      revealer.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  /* ----------------------------------------------------------- FAQ -- */
  var faqTabs = document.getElementById("faqTabs");
  var faqList = document.getElementById("faqList");
  var faqItems = Array.prototype.slice.call(faqList.querySelectorAll(".faq-item"));
  var faqSearch = document.getElementById("faqSearch");
  var faqEmpty = document.getElementById("faqEmpty");
  var activeTab = "Allgemein";

  function applyFaqFilter() {
    var query = faqSearch.value.trim().toLowerCase();
    var searching = query.length > 0;
    var visibleCount = 0;

    faqItems.forEach(function (item) {
      var text = item.textContent.toLowerCase();
      var matchesSearch = !searching || text.indexOf(query) !== -1;
      var matchesTab = searching || item.dataset.cat === activeTab;
      var visible = matchesSearch && matchesTab;

      item.style.display = visible ? "" : "none";
      item.classList.toggle("show-cat", searching);
      if (visible) visibleCount++;
    });

    faqEmpty.classList.toggle("is-visible", visibleCount === 0);
    faqTabs.querySelectorAll(".faq-tab").forEach(function (t) {
      t.disabled = searching;
      t.style.opacity = searching ? 0.45 : 1;
    });
  }

  faqTabs.addEventListener("click", function (e) {
    var btn = e.target.closest(".faq-tab");
    if (!btn) return;
    activeTab = btn.dataset.tab;
    faqTabs.querySelectorAll(".faq-tab").forEach(function (t) {
      t.classList.toggle("is-active", t === btn);
    });
    applyFaqFilter();
  });

  faqSearch.addEventListener("input", applyFaqFilter);
  applyFaqFilter();

  /* -------------------------------------------- services -> contact -- */
  var servicePill = document.getElementById("servicePill");
  var servicePillText = document.getElementById("servicePillText");
  var servicePillClear = document.getElementById("servicePillClear");
  var nachrichtField = document.getElementById("fNachricht");

  document.querySelectorAll("[data-service]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var service = btn.dataset.service;
      servicePillText.textContent = "Interesse: " + service;
      servicePill.classList.add("is-visible");
      if (!nachrichtField.value) {
        nachrichtField.value = "Ich interessiere mich für: " + service + "\n\n";
      }
      document.getElementById("kontakt").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      window.setTimeout(function () {
        document.getElementById("fVorname").focus();
      }, reduceMotion ? 0 : 500);
    });
  });

  servicePillClear.addEventListener("click", function () {
    servicePill.classList.remove("is-visible");
    servicePillText.textContent = "";
  });

  /* ------------------------------------------------------ contact form -- */
  var form = document.getElementById("contactForm");
  var formStatus = document.getElementById("formStatus");

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var valid = true;

    var emailField = document.getElementById("fEmail");
    var emailWrap = emailField.closest(".form-field");
    var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailField.value.trim());
    emailWrap.classList.toggle("has-error", !emailOk);
    if (!emailOk) valid = false;

    var msgField = document.getElementById("fNachricht");
    var msgWrap = msgField.closest(".form-field");
    var msgOk = msgField.value.trim().length > 0;
    msgWrap.classList.toggle("has-error", !msgOk);
    if (!msgOk) valid = false;

    if (!valid) {
      formStatus.classList.remove("is-visible");
      return;
    }

    // NOTE: no backend is connected yet. Wire this up to a form service
    // (e.g. Formspree, Netlify Forms, EmailJS) before going live.
    formStatus.classList.add("is-visible");
    form.reset();
    servicePill.classList.remove("is-visible");
  });

  /* ------------------------------------------------- photo parallax -- */
  // Pointer position drives --mx / --my (-1..1) on the section; the photo
  // layers translate by different amounts so the cut-outs feel layered.
  var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!reduceMotion && canHover) {
    Array.prototype.forEach.call(document.querySelectorAll("[data-tilt]"), function (el) {
      var mx = 0;
      var my = 0;
      var frame = null;

      function paint() {
        frame = null;
        el.style.setProperty("--mx", mx.toFixed(3));
        el.style.setProperty("--my", my.toFixed(3));
      }

      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        my = ((e.clientY - r.top) / r.height - 0.5) * 2;
        if (!frame) frame = window.requestAnimationFrame(paint);
      });

      el.addEventListener("pointerleave", function () {
        mx = 0;
        my = 0;
        if (!frame) frame = window.requestAnimationFrame(paint);
      });
    });
  }

  var heroStage = document.getElementById("heroStage");
  if (heroStage && !reduceMotion) {
    var scrollFrame = null;
    var paintScroll = function () {
      scrollFrame = null;
      heroStage.style.setProperty("--sy", Math.min(window.scrollY, 700).toFixed(0));
    };
    window.addEventListener(
      "scroll",
      function () {
        if (!scrollFrame) scrollFrame = window.requestAnimationFrame(paintScroll);
      },
      { passive: true }
    );
  }

  /* --------------------------------------------------------- footer -- */
  var yearEl = document.getElementById("footerYear");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
