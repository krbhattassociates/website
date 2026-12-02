/* ==========================================================================
   K R Bhatt & Associates — Client Scripts
   1. BCI disclaimer on first visit (must be accepted before using the site)
   2. Responsive navigation (mobile menu + Services dropdown)
   3. Accessible form validation + enquiry message (WhatsApp / Email)
   4. Services directory search filter
   5. Google Map loads only after the visitor clicks (privacy)

   No third-party scripts are loaded. Nothing is sent to any server:
   the enquiry form only builds a WhatsApp / email message on the visitor's
   own device, and the visitor decides whether to send it.
   ========================================================================== */

const ROOT = new URL("../../", import.meta.url); // site root (assets/js/ -> /)
const FIRM_PHONE_WA = "919023052301";
const FIRM_EMAIL = "adv.kinjalbhatt@gmail.com";

/* --------------------------------------------------------------------------
   Tiny storage helpers (storage can be blocked, so never let it throw)
   -------------------------------------------------------------------------- */
const store = {
  get(key) {
    try {
      return window.localStorage.getItem(key) ?? window.sessionStorage.getItem(key);
    } catch (_) {
      return null;
    }
  },
  set(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return;
    } catch (_) {}
    try {
      window.sessionStorage.setItem(key, value);
    } catch (_) {}
  }
};

/* --------------------------------------------------------------------------
   1. BCI Disclaimer (shown once, before the visitor uses the website)
   -------------------------------------------------------------------------- */
const DISCLAIMER_KEY = "krba_disclaimer_ack";
const DISCLAIMER_VERSION = "2026-12-02"; // change this date to show the notice again to everyone

(() => {
  if (document.body.hasAttribute("data-no-gate")) return; // disclaimer & privacy pages
  if (store.get(DISCLAIMER_KEY) === DISCLAIMER_VERSION) return;
  if (typeof HTMLDialogElement !== "function") return; // very old browsers: footer notice still applies

  const dialog = document.createElement("dialog");
  dialog.className = "gate-dialog";
  dialog.setAttribute("aria-labelledby", "gate-title");
  dialog.setAttribute("aria-describedby", "gate-body");
  dialog.innerHTML = `
    <h2 id="gate-title">Disclaimer</h2>
    <div id="gate-body">
      <p>
        The Bar Council of India does not permit advocates to advertise or solicit work in any form or manner.
        By clicking <strong>&ldquo;I Agree&rdquo;</strong>, you confirm that:
      </p>
      <ul>
        <li>you are visiting this website on your own, to get information about K R Bhatt &amp; Associates, and there has been no advertisement, solicitation, invitation or inducement of any kind from the firm or its members;</li>
        <li>the information on this website is for general information only. It is not legal advice and does not create an advocate&ndash;client relationship;</li>
        <li>K R Bhatt &amp; Associates is not responsible for any action you take based on the information on this website. Please take professional advice for your specific situation.</li>
      </ul>
      <p class="gate-links">
        Read the full <a href="${new URL("disclaimer.html", ROOT).href}">Disclaimer &amp; Terms of Use</a> and
        <a href="${new URL("privacy-policy.html", ROOT).href}">Privacy Policy</a>.
      </p>
    </div>
    <div class="dialog-actions">
      <a class="btn btn-outline" href="https://www.google.com/" rel="noopener">I Disagree</a>
      <button type="button" class="btn btn-primary" data-gate-agree autofocus>I Agree</button>
    </div>
  `;
  document.body.append(dialog);

  // The visitor must choose: Esc does not skip the notice.
  // (Browsers may still close a dialog on Esc, so re-open it if they did.)
  let agreed = false;
  dialog.addEventListener("cancel", (e) => e.preventDefault());
  dialog.addEventListener("close", () => {
    if (agreed) return;
    try {
      dialog.showModal();
    } catch (_) {
      dialog.setAttribute("open", "");
    }
  });
  dialog.querySelector("[data-gate-agree]").addEventListener("click", () => {
    agreed = true;
    store.set(DISCLAIMER_KEY, DISCLAIMER_VERSION);
    dialog.close();
    dialog.remove();
    document.documentElement.classList.remove("gate-open");
  });

  document.documentElement.classList.add("gate-open");
  try {
    dialog.showModal();
  } catch (_) {
    dialog.setAttribute("open", "");
  }
})();

/* --------------------------------------------------------------------------
   2. Responsive Navigation
   -------------------------------------------------------------------------- */
(() => {
  const header = document.querySelector(".site-header");
  if (!header) return;
  const menuBtn = header.querySelector(".menu-button");
  const menu = header.querySelector("#site-menu");
  const dropdown = header.querySelector(".nav-dropdown");
  const trigger = dropdown?.querySelector(".dropdown-trigger");
  const desktop = window.matchMedia("(min-width: 48rem)");

  const setMenu = (open) => {
    header.classList.toggle("menu-open", open);
    menuBtn?.setAttribute("aria-expanded", String(open));
    const label = menuBtn?.querySelector(".menu-label");
    if (label) label.textContent = open ? "Close" : "Menu";
  };

  const setDropdown = (open) => {
    if (!dropdown || !trigger) return;
    dropdown.classList.toggle("is-open", open);
    trigger.setAttribute("aria-expanded", String(open));
  };

  menuBtn?.addEventListener("click", () => {
    const open = !header.classList.contains("menu-open");
    setMenu(open);
    if (open) menu?.querySelector("a, button")?.focus();
  });

  trigger?.addEventListener("click", () => {
    setDropdown(!dropdown.classList.contains("is-open"));
  });

  // Close on Escape
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (dropdown?.classList.contains("is-open")) {
      setDropdown(false);
      trigger?.focus();
    } else if (header.classList.contains("menu-open")) {
      setMenu(false);
      menuBtn?.focus();
    }
  });

  // Close when clicking outside the header
  document.addEventListener("click", (e) => {
    if (header.contains(e.target)) return;
    setDropdown(false);
    setMenu(false);
  });

  // Close the desktop dropdown when keyboard focus leaves it
  dropdown?.addEventListener("focusout", (e) => {
    if (desktop.matches && e.relatedTarget && !dropdown.contains(e.relatedTarget)) setDropdown(false);
  });

  // Reset state when switching between phone and desktop layouts
  desktop.addEventListener("change", () => {
    setMenu(false);
    setDropdown(false);
  });
})();

/* --------------------------------------------------------------------------
   3. Accessible Form Validation & Enquiry Message
   -------------------------------------------------------------------------- */
(() => {
  const forms = document.querySelectorAll("form.validated-form");
  if (!forms.length) return;

  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
    else el.removeAttribute("aria-describedby");
  };

  const announcer = document.createElement("div");
  announcer.setAttribute("aria-live", "polite");
  announcer.classList.add("visually-hidden");
  document.body.append(announcer);

  const supportsUserInvalid = CSS.supports?.("selector(:user-invalid)") ?? false;
  const announced = new WeakSet();
  let announceTimer;

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    return copy.textContent.replace(/\s+/g, " ").trim();
  };

  const announceError = (el) => {
    const error = document.getElementById(el.dataset.error);
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : "";
    clearTimeout(announceTimer);
    announcer.textContent = "";
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(error);
    }, 400);
  };

  const markFallback = (el) => {
    if (supportsUserInvalid) return;
    el.classList.toggle("user-invalid-fallback", !el.validity.valid);
    el.classList.toggle("user-valid-fallback", el.validity.valid);
  };

  const syncAria = (el, { announce = false, force = false } = {}) => {
    if (!el.matches?.("input, select, textarea") || el.closest("[aria-hidden='true']")) return;
    if (force) markFallback(el);
    const invalid = supportsUserInvalid
      ? el.matches(":user-invalid") || (force && !el.validity.valid)
      : el.classList.contains("user-invalid-fallback");

    el.setAttribute("aria-invalid", String(invalid));
    linkError(el, invalid);
    if (invalid && announce && !announced.has(el)) {
      announced.add(el);
      announceError(el);
    }
    if (!invalid) announced.delete(el);
  };

  forms.forEach((form) => {
    form.querySelectorAll("input, select, textarea").forEach((el) => {
      if (!el.closest("[aria-hidden='true']")) el.setAttribute("aria-invalid", "false");
    });

    form.addEventListener("blur", (e) => syncAria(e.target, { announce: true, force: !supportsUserInvalid }), true);
    form.addEventListener("change", (e) => syncAria(e.target, { announce: true, force: !supportsUserInvalid }), true);
    form.addEventListener("input", (e) => {
      if (e.target.getAttribute?.("aria-invalid") === "true") syncAria(e.target, { force: !supportsUserInvalid });
    });
    form.addEventListener("invalid", (e) => syncAria(e.target, { force: true }), true);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const honeypot = form.querySelector('input[name="company_website"]');
      if (honeypot && honeypot.value.trim() !== "") return;

      if (!form.checkValidity()) {
        form.querySelectorAll("input, select, textarea").forEach((el) => syncAria(el, { force: true }));
        form.querySelector(":invalid")?.focus();
        return;
      }

      const data = new FormData(form);
      const val = (k) => (data.get(k) || "").toString().trim();
      const name = val("name");
      const service = val("service");
      const summary = [
        "Hello K R Bhatt & Associates,",
        `Name: ${name}`,
        `Phone: ${val("phone")}`,
        val("email") ? `Email: ${val("email")}` : null,
        `Practice area: ${service}`,
        val("message") ? `Query: ${val("message")}` : null
      ]
        .filter(Boolean)
        .join("\n");

      const statusBox = form.querySelector(".form-status");
      const waBtn = form.querySelector("[data-wa-dispatch]");
      const mailBtn = form.querySelector("[data-mail-dispatch]");
      if (waBtn) waBtn.href = `https://wa.me/${FIRM_PHONE_WA}?text=${encodeURIComponent(summary)}`;
      if (mailBtn) {
        const subject = `Enquiry: ${service} (${name})`;
        mailBtn.href = `mailto:${FIRM_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(summary)}`;
      }
      if (statusBox) {
        statusBox.hidden = false;
        statusBox.focus?.();
      }
    });
  });
})();

/* --------------------------------------------------------------------------
   4. Services Directory Filter (services/index.html)
   -------------------------------------------------------------------------- */
(() => {
  const serviceFilter = document.getElementById("service-search");
  const serviceSections = document.querySelectorAll("[data-service-category]");
  const filterStatus = document.getElementById("service-search-status");
  if (!serviceFilter || !serviceSections.length) return;

  const applyFilter = () => {
    const q = serviceFilter.value.trim().toLowerCase();
    let visibleCategories = 0;
    let visibleItems = 0;

    serviceSections.forEach((section) => {
      const title = section.querySelector("h2")?.textContent.toLowerCase() || "";
      let categoryMatches = 0;
      section.querySelectorAll("li").forEach((li) => {
        const match = !q || title.includes(q) || li.textContent.toLowerCase().includes(q);
        li.hidden = !match;
        if (match) {
          categoryMatches++;
          visibleItems++;
        }
      });
      section.hidden = categoryMatches === 0;
      if (categoryMatches > 0) visibleCategories++;
    });

    if (filterStatus) {
      filterStatus.textContent = q
        ? `Showing ${visibleItems} matching services across ${visibleCategories} practice areas.`
        : `Showing all ${visibleItems} services across ${visibleCategories} practice areas.`;
    }
  };

  serviceFilter.addEventListener("input", applyFilter);
  serviceFilter.closest("form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    applyFilter();
  });
  if (serviceFilter.value) applyFilter();
})();

/* --------------------------------------------------------------------------
   5. Click-to-load Google Map (no Google request until the visitor asks)
   -------------------------------------------------------------------------- */
(() => {
  document.querySelectorAll("[data-map-src]").forEach((box) => {
    const btn = box.querySelector("[data-map-load]");
    btn?.addEventListener("click", () => {
      const iframe = document.createElement("iframe");
      iframe.className = "map-frame";
      iframe.title = box.dataset.mapTitle || "Office location map";
      iframe.loading = "lazy";
      iframe.referrerPolicy = "no-referrer-when-downgrade";
      iframe.src = box.dataset.mapSrc;
      box.replaceWith(iframe);
    });
  });
})();
