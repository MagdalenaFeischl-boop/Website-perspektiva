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
  // Anfragen gehen an den Formular-Dienst, dessen Adresse hier steht
  // (z. B. "https://formspree.io/f/xxxxxxxx"). Solange das Feld leer ist,
  // öffnet sich stattdessen das E-Mail-Programm mit einer vorbereiteten Nachricht.
  var FORM_ENDPOINT = "https://api.web3forms.com/submit";
  var FORM_ACCESS_KEY = "52a34768-ba08-4728-87cb-fb35258c1ea1";
  var CONTACT_MAIL = "Magdalena@mitperspektiva.onmicrosoft.com";

  var form = document.getElementById("contactForm");
  var formStatus = document.getElementById("formStatus");
  var formStatusText = document.getElementById("formStatusText");

  function showStatus(text, isError) {
    formStatusText.textContent = text;
    formStatus.classList.toggle("is-error", !!isError);
    formStatus.classList.add("is-visible");
  }

  function fieldValue(id) {
    return document.getElementById(id).value.trim();
  }

  // Roboter-Check (hCaptcha): wird erst geladen, wenn das Häkchen zur
  // Datenschutzerklärung gesetzt ist. Vorher gibt es keine Verbindung zu hCaptcha.
  // Der Site Key ist der öffentliche Schlüssel von Web3Forms für kostenlose Konten.
  var HCAPTCHA_SITEKEY = "50b2fe65-b00b-4b9e-ad62-3ba471098be2";
  var captchaField = document.getElementById("captchaField");
  var consentBox = document.getElementById("fConsent");
  var captchaWidget = null;
  var captchaRequested = false;

  window.perspektivaCaptchaReady = function () {
    captchaWidget = window.hcaptcha.render("hcaptchaBox", {
      sitekey: HCAPTCHA_SITEKEY,
      theme: "light",
      callback: function () {
        captchaField.classList.remove("has-error");
      },
      "expired-callback": function () {
        captchaField.classList.add("has-error");
      },
    });
  };

  function loadCaptcha() {
    captchaField.hidden = false;
    if (captchaRequested || !FORM_ACCESS_KEY) return;
    captchaRequested = true;
    var s = document.createElement("script");
    s.src = "https://js.hcaptcha.com/1/api.js?render=explicit&hl=de&onload=perspektivaCaptchaReady";
    s.async = true;
    s.defer = true;
    s.onerror = function () {
      captchaRequested = false;
      showStatus("Der Spam-Schutz konnte nicht geladen werden. Bitte schreiben Sie mir direkt an " + CONTACT_MAIL + ".", true);
    };
    document.head.appendChild(s);
  }

  function resetCaptcha() {
    if (window.hcaptcha && captchaWidget !== null) window.hcaptcha.reset(captchaWidget);
  }

  consentBox.addEventListener("change", function () {
    if (consentBox.checked) loadCaptcha();
    else captchaField.hidden = true;
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var valid = true;

    var emailField = document.getElementById("fEmail");
    var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailField.value.trim());
    emailField.closest(".form-field").classList.toggle("has-error", !emailOk);
    if (!emailOk) valid = false;

    var msgField = document.getElementById("fNachricht");
    var msgOk = msgField.value.trim().length > 0;
    msgField.closest(".form-field").classList.toggle("has-error", !msgOk);
    if (!msgOk) valid = false;

    var consentField = document.getElementById("fConsent");
    consentField.closest(".form-field").classList.toggle("has-error", !consentField.checked);
    if (!consentField.checked) valid = false;

    // Roboter-Check: nur nötig, wenn das Formular an den Dienst gesendet wird.
    var captchaToken = "";
    if (FORM_ENDPOINT && FORM_ACCESS_KEY && consentField.checked) {
      captchaToken = window.hcaptcha && captchaWidget !== null ? window.hcaptcha.getResponse(captchaWidget) : "";
      captchaField.classList.toggle("has-error", !captchaToken);
      if (!captchaToken) valid = false;
    }

    if (!valid) {
      formStatus.classList.remove("is-visible");
      return;
    }

    // Spam-Falle: Dieses Feld sehen nur Bots.
    if (document.getElementById("fHoney").value) return;

    var data = {
      vorname: fieldValue("fVorname"),
      nachname: fieldValue("fNachname"),
      unternehmen: fieldValue("fUnternehmen"),
      position: fieldValue("fPosition"),
      email: fieldValue("fEmail"),
      nachricht: fieldValue("fNachricht"),
    };

    if (FORM_ACCESS_KEY) {
      data.access_key = FORM_ACCESS_KEY;
      data.subject = "Anfrage über die Website";
      data.from_name = "perspektiva Website";
      if (captchaToken) data["h-captcha-response"] = captchaToken;
    }

    function done() {
      form.reset();
      resetCaptcha();
      captchaField.hidden = true;
      servicePill.classList.remove("is-visible");
    }

    if (FORM_ENDPOINT) {
      var submitBtn = form.querySelector("button[type=submit]");
      submitBtn.disabled = true;
      fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data),
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (json) {
            if (!res.ok || json.success === false) {
              var err = new Error("HTTP " + res.status);
              err.apiMessage = json.message || "";
              throw err;
            }
            return json;
          });
        })
        .then(function () {
          showStatus("Danke für Ihre Nachricht! Ich melde mich schnellstmöglich bei Ihnen.", false);
          done();
        })
        .catch(function (err) {
          if (window.console) console.error("Formular:", err && err.message, err && err.apiMessage);
          if (err && /captcha/i.test(err.apiMessage || "")) {
            showStatus("Der Roboter-Check ist abgelaufen oder konnte nicht geprüft werden. Bitte lösen Sie ihn noch einmal und senden Sie das Formular erneut.", true);
          } else {
            showStatus("Das hat leider nicht geklappt. Bitte schreiben Sie mir direkt an " + CONTACT_MAIL + ".", true);
          }
          resetCaptcha();
        })
        .then(function () {
          submitBtn.disabled = false;
        });
      return;
    }

    var name = [data.vorname, data.nachname].filter(Boolean).join(" ");
    var body = data.nachricht + "\n\n" + [name, data.position, data.unternehmen, data.email].filter(Boolean).join("\n");
    window.location.href =
      "mailto:" + CONTACT_MAIL + "?subject=" + encodeURIComponent("Anfrage über die Website") + "&body=" + encodeURIComponent(body);
    showStatus("Ihr E-Mail-Programm öffnet sich mit einer vorbereiteten Nachricht. Bitte senden Sie sie dort ab.", false);
    done();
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
