/* Morocco Riwa Tours — rendu du site public à partir de data/site.json et data/tours.json */
(function () {
  "use strict";

  const LANGS = ["fr", "en", "es"];
  const LANG_LABELS = { fr: "FR", en: "EN", es: "ES" };
  const LOCALES = { fr: "fr-FR", en: "en-GB", es: "es-ES" };
  const state = { site: null, tours: [], lang: "fr" };

  /* ---------- utilitaires ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const t = (key) => {
    const texts = state.site.texts;
    return (texts[state.lang] && texts[state.lang][key]) ?? (texts.fr && texts.fr[key]) ?? key;
  };
  const tl = (tour, field) => (tour.i18n[state.lang] && tour.i18n[state.lang][field]) || (tour.i18n.fr && tour.i18n.fr[field]) || "";
  const money = (n, cur) => new Intl.NumberFormat(LOCALES[state.lang], { maximumFractionDigits: 2 }).format(n) + " " + (cur || "MAD");
  const days = (n) => n + " " + (n > 1 ? t("tour.days") : t("tour.day"));
  const waLink = (text) => "https://wa.me/" + state.site.contact.whatsapp + "?text=" + encodeURIComponent(text);
  const img = (key) => state.site.images[key] || "";

  const ICON = {
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3 1 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2 .7 2.8.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3z"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2 .7 3.2 2.5 3.6 5.2"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    guide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="7" r="4"/><path d="M5 21c1-4 3.8-6 7-6s6 2 7 6"/></svg>',
    tent: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 20L12 4l9 16H3z"/><path d="M12 4v16M9 20l3-6 3 6"/></svg>',
    route: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h7"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15z"/><path d="M5 19l8-8"/></svg>'
  };

  /* ---------- langue ---------- */
  function pickLang() {
    const q = new URLSearchParams(location.search).get("lang");
    if (q && LANGS.includes(q)) { localStorage.setItem("riwa-lang", q); return q; }
    const saved = localStorage.getItem("riwa-lang");
    if (saved && LANGS.includes(saved)) return saved;
    const nav = (navigator.language || "").slice(0, 2);
    return LANGS.includes(nav) ? nav : state.site.defaultLang || "fr";
  }
  function setLang(l) {
    state.lang = l;
    localStorage.setItem("riwa-lang", l);
    render();
  }

  /* ---------- squelette commun ---------- */
  const PAGES = [
    { id: "home", href: "index.html", key: "nav.home" },
    { id: "tours", href: "circuits.html", key: "nav.tours" },
    { id: "about", href: "a-propos.html", key: "nav.about" },
    { id: "contact", href: "contact.html", key: "nav.contact" }
  ];

  function renderHeader(page) {
    const links = PAGES.map((p) => `<a href="${p.href}"${p.id === page || (page === "tour" && p.id === "tours") ? ' aria-current="page"' : ""}>${esc(t(p.key))}</a>`).join("");
    const langs = LANGS.map((l) => `<button type="button" data-lang="${l}" aria-pressed="${l === state.lang}" lang="${l}">${LANG_LABELS[l]}</button>`).join("");
    $("#site-header").innerHTML = `
      <div class="container">
        <a class="brand" href="index.html"><img class="brand-logo" src="assets/img/logo-mark.png" alt="" width="75" height="44">${esc(state.site.name)}</a>
        <nav class="nav" id="nav" aria-label="Menu">${links}<a class="btn btn--primary" href="contact.html">${esc(t("nav.book"))}</a></nav>
        <div class="header-actions">
          <div class="lang-switch" role="group" aria-label="Langue / Language">${langs}</div>
          <a class="btn btn--primary btn--sm header-book" href="contact.html">${esc(t("nav.book"))}</a>
          <button class="menu-toggle" type="button" aria-controls="nav" aria-expanded="false" aria-label="Menu">${ICON.menu}</button>
        </div>
      </div>`;
    $("#site-header").querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
    const toggle = $(".menu-toggle"), nav = $("#nav");
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open);
      toggle.innerHTML = open ? ICON.close : ICON.menu;
    });
  }

  function renderFooter() {
    const c = state.site.contact;
    const social = [c.instagram && `<li><a href="${esc(c.instagram)}" target="_blank" rel="noopener">Instagram</a></li>`, c.facebook && `<li><a href="${esc(c.facebook)}" target="_blank" rel="noopener">Facebook</a></li>`].filter(Boolean).join("");
    $("#site-footer").innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <a class="brand" href="index.html"><img class="brand-logo" src="assets/img/logo-mark.png" alt="" width="75" height="44">${esc(state.site.name)}</a>
            <p>${esc(t("footer.tagline"))}</p>
            <p>${esc(t("footer.designed"))}</p>
          </div>
          <div>
            <h4>Menu</h4>
            <ul>${PAGES.map((p) => `<li><a href="${p.href}">${esc(t(p.key))}</a></li>`).join("")}</ul>
          </div>
          <div>
            <h4>${esc(t("nav.contact"))}</h4>
            <ul>
              <li><a href="tel:${esc(c.phone)}">${esc(c.phoneDisplay)}</a></li>
              <li><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></li>
              <li><a href="${waLink(t("wa.greeting"))}" target="_blank" rel="noopener">WhatsApp</a></li>
              <li><a href="${esc(c.mapsUrl)}" target="_blank" rel="noopener">${esc(t("contact.addressValue"))}</a></li>
              ${social}
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© ${new Date().getFullYear()} ${esc(state.site.name)}. ${esc(t("footer.rights"))}</span>
          <span>${esc(t("footer.tagline"))}</span>
        </div>
      </div>`;
    let wa = $(".wa-float");
    if (!wa) { wa = document.createElement("a"); wa.className = "wa-float"; wa.target = "_blank"; wa.rel = "noopener"; wa.innerHTML = ICON.wa; document.body.appendChild(wa); }
    wa.href = waLink(t("wa.greeting"));
    wa.setAttribute("aria-label", t("contact.whatsapp"));
  }

  /* ---------- composants ---------- */
  function tourCard(tour) {
    const price = tour.oldPrice ? `<s>${money(tour.oldPrice, tour.currency)}</s>${money(tour.price, tour.currency)}` : money(tour.price, tour.currency);
    const href = "circuit.html?id=" + encodeURIComponent(tour.id);
    return `
      <article class="tour-card">
        <a class="tour-card-img" href="${href}" tabindex="-1" aria-hidden="true">
          <img src="${esc(tour.cover)}" alt="" loading="lazy">
          <span class="badge">${esc(t("cats." + tour.category))}</span>
        </a>
        <div class="tour-card-body">
          <h3><a href="${href}">${esc(tl(tour, "title"))}</a></h3>
          <div class="tour-meta">
            <span>${ICON.clock}${esc(days(tour.durationDays))}</span>
            <span>${ICON.pin}${esc(tour.departure)}</span>
            <span>${ICON.users}${esc(tour.maxGroup)} ${esc(t("tour.people"))}</span>
          </div>
          <p>${esc(tl(tour, "short"))}</p>
          <div class="tour-card-foot">
            <div class="price">${price}<small>${esc(t("tour.perPerson"))}</small></div>
            <a class="btn btn--outline btn--sm" href="${href}">${esc(t("tour.details"))}</a>
          </div>
        </div>
      </article>`;
  }
  const published = () => state.tours.filter((x) => x.published !== false);

  function ctaBand() {
    return `
      <section class="cta-band" style="background-image:url('${esc(img("cta"))}')">
        <div class="container">
          <h2>${esc(t("cta.title"))}</h2>
          <p>${esc(t("cta.text"))}</p>
          <div class="hero-actions">
            <a class="btn btn--primary" href="contact.html">${esc(t("cta.button"))}</a>
            <a class="btn btn--wa" href="${waLink(t("wa.greeting"))}" target="_blank" rel="noopener">${ICON.wa}${esc(t("hero.cta2"))}</a>
          </div>
        </div>
      </section>`;
  }

  function pageHero(title, lead, image, kicker) {
    return `
      <section class="hero page-hero" style="background-image:url('${esc(image)}')">
        <div class="container">
          ${kicker ? `<span class="kicker">${esc(kicker)}</span>` : ""}
          <h1>${esc(title)}</h1>
          ${lead ? `<p>${esc(lead)}</p>` : ""}
        </div>
      </section>`;
  }

  /* ---------- pages ---------- */
  function pageHome() {
    const featured = published().filter((x) => x.featured);
    const list = (featured.length ? featured : published()).slice(0, 6);
    const cats = ["desert", "quad", "sunset"].map((c) => `
      <a class="cat-card" href="circuits.html?cat=${c}" style="background-image:url('${esc(img("cat" + c[0].toUpperCase() + c.slice(1)))}')"><span>${esc(t("cats." + c))}</span></a>`).join("");
    const feature = (k, image) => `
      <div class="feature">
        <div class="feature-img"><img src="${esc(image)}" alt="${esc(t("discover." + k + ".title"))}" loading="lazy"></div>
        <div><h3>${esc(t("discover." + k + ".title"))}</h3><p>${esc(t("discover." + k + ".text"))}</p></div>
      </div>`;
    const why = (k, icon) => `<div class="why-card"><div class="why-icon">${ICON[icon]}</div><h3>${esc(t("why." + k + ".title"))}</h3><p>${esc(t("why." + k + ".text"))}</p></div>`;
    return `
      <section class="hero" style="background-image:url('${esc(img("hero"))}')">
        <div class="container">
          <span class="kicker">${esc(t("hero.kicker"))}</span>
          <h1>${esc(t("hero.title"))}</h1>
          <p>${esc(t("hero.subtitle"))}</p>
          <div class="hero-actions">
            <a class="btn btn--primary" href="circuits.html">${esc(t("hero.cta1"))}</a>
            <a class="btn btn--ghost" href="${waLink(t("wa.greeting"))}" target="_blank" rel="noopener">${ICON.wa}${esc(t("hero.cta2"))}</a>
          </div>
        </div>
      </section>
      <section class="stats" aria-label="Chiffres clés">
        <div class="container">
          ${[1, 2, 3].map((i) => `<div><div class="stat-value">${esc(t("stat" + i + ".value"))}</div><div class="stat-label">${esc(t("stat" + i + ".label"))}</div></div>`).join("")}
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="section-head"><h2>${esc(t("cats.title"))}</h2></div>
          <div class="grid grid-3">${cats}</div>
        </div>
      </section>
      <section class="section section--alt">
        <div class="container">
          <div class="section-head" style="display:flex;justify-content:space-between;align-items:end;gap:16px;flex-wrap:wrap;max-width:none">
            <h2 style="margin:0">${esc(t("popular.title"))}</h2>
            <a class="btn btn--outline btn--sm" href="circuits.html">${esc(t("popular.all"))}</a>
          </div>
          <div class="grid grid-3">${list.map(tourCard).join("") || `<div class="empty">${esc(t("tours.empty"))}</div>`}</div>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="section-head"><h2>${esc(t("discover.title"))}</h2></div>
          ${feature("sahara", img("sahara"))}
          ${feature("heritage", img("heritage"))}
          ${feature("towns", img("towns"))}
        </div>
      </section>
      <section class="section section--alt">
        <div class="container">
          <div class="section-head"><h2>${esc(t("why.title"))}</h2></div>
          <div class="grid grid-3">${why("guides", "guide")}${why("camps", "tent")}${why("flex", "route")}</div>
        </div>
      </section>
      ${ctaBand()}`;
  }

  function pageTours() {
    const params = new URLSearchParams(location.search);
    const f = { cat: params.get("cat") || "all", dur: params.get("dur") || "any" };
    const catChips = ["all", "desert", "quad", "sunset"].map((c) => `<button class="chip" type="button" data-cat="${c}" aria-pressed="${f.cat === c}">${esc(c === "all" ? t("filter.all") : t("cats." + c))}</button>`).join("");
    const durChips = [["any", "filter.any"], ["1", "filter.d1"], ["2-3", "filter.d23"], ["4", "filter.d4"]].map(([v, k]) => `<button class="chip" type="button" data-dur="${v}" aria-pressed="${f.dur === v}">${esc(t(k))}</button>`).join("");
    setTimeout(() => {
      const apply = () => {
        const list = published().filter((x) => (f.cat === "all" || x.category === f.cat) && (f.dur === "any" || (f.dur === "1" && x.durationDays <= 1) || (f.dur === "2-3" && x.durationDays >= 2 && x.durationDays <= 3) || (f.dur === "4" && x.durationDays >= 4)));
        $("#tour-list").innerHTML = list.map(tourCard).join("") || `<div class="empty">${esc(t("tours.empty"))}</div>`;
        document.querySelectorAll("[data-cat]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.cat === f.cat));
        document.querySelectorAll("[data-dur]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.dur === f.dur));
        const u = new URL(location.href);
        f.cat === "all" ? u.searchParams.delete("cat") : u.searchParams.set("cat", f.cat);
        f.dur === "any" ? u.searchParams.delete("dur") : u.searchParams.set("dur", f.dur);
        history.replaceState(null, "", u);
      };
      document.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => { f.cat = b.dataset.cat; apply(); }));
      document.querySelectorAll("[data-dur]").forEach((b) => b.addEventListener("click", () => { f.dur = b.dataset.dur; apply(); }));
      apply();
    });
    return `
      ${pageHero(t("tours.title"), t("tours.intro"), img("catDesert"), t("hero.kicker"))}
      <section class="section">
        <div class="container">
          <div class="filters">
            <div class="filter-group"><span>${esc(t("filter.category"))}</span><div class="chips">${catChips}</div></div>
            <div class="filter-group"><span>${esc(t("filter.duration"))}</span><div class="chips">${durChips}</div></div>
          </div>
          <div class="grid grid-3" id="tour-list" aria-live="polite"></div>
        </div>
      </section>
      ${ctaBand()}`;
  }

  function bookingForm(tour) {
    return `
      <aside class="card book-card" aria-labelledby="book-title">
        <div class="price" style="margin-bottom:12px">${tour.oldPrice ? `<s>${money(tour.oldPrice, tour.currency)}</s>` : ""}${money(tour.price, tour.currency)}
          <small>${esc(t("tour.perPerson"))}${tour.privateOption ? " · " + esc(t("tour.privateAvailable")) : ""}</small></div>
        <h3 id="book-title">${esc(t("book.title"))}</h3>
        <form class="form" id="book-form" novalidate>
          <div class="field"><label for="b-name">${esc(t("book.name"))} *</label><input id="b-name" name="name" autocomplete="name" required></div>
          <div class="form-row">
            <div class="field"><label for="b-email">${esc(t("book.email"))}</label><input id="b-email" name="email" type="email" autocomplete="email"></div>
            <div class="field"><label for="b-phone">${esc(t("book.phone"))}</label><input id="b-phone" name="phone" type="tel" autocomplete="tel"></div>
          </div>
          <div class="field"><label for="b-date">${esc(t("book.date"))}</label><input id="b-date" name="date" type="date" min="${new Date().toISOString().slice(0, 10)}"></div>
          <div class="form-row">
            ${["adults", "children"].map((k) => `
              <div class="field"><span id="l-${k}">${esc(t("book." + k))}</span>
                <div class="stepper" role="group" aria-labelledby="l-${k}">
                  <button type="button" data-step="${k}" data-d="-1" aria-label="−">−</button>
                  <input name="${k}" id="b-${k}" type="number" min="${k === "adults" ? 1 : 0}" max="50" value="${k === "adults" ? 2 : 0}" aria-labelledby="l-${k}">
                  <button type="button" data-step="${k}" data-d="1" aria-label="+">+</button>
                </div>
              </div>`).join("")}
          </div>
          ${tour.privateOption ? `<label class="check"><input type="checkbox" name="private" id="b-private">${esc(t("book.private"))}</label>` : ""}
          <div class="field"><label for="b-notes">${esc(t("book.notes"))}</label><textarea id="b-notes" name="notes"></textarea></div>
          <input class="hp" type="text" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">
          <div class="total"><span>${esc(t("book.total"))}</span><strong id="b-total">—</strong></div>
          <div id="b-msg" role="status"></div>
          <div class="form-actions">
            <button class="btn btn--wa btn--block" type="button" data-send="wa">${ICON.wa}${esc(t("book.whatsapp"))}</button>
            <button class="btn btn--dark btn--block" type="button" data-send="mail">${ICON.mail}${esc(t("book.sendEmail"))}</button>
          </div>
          <p class="note">${esc(t("book.noPayment"))}</p>
        </form>
      </aside>`;
  }

  function wireBooking(tour) {
    const form = $("#book-form");
    const total = () => {
      const a = +form.adults.value || 0, c = +form.children.value || 0;
      const priv = form.private && form.private.checked;
      $("#b-total").textContent = priv ? t("book.privateQuote") : money((a + c) * tour.price, tour.currency);
    };
    form.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => {
      const inp = form[b.dataset.step];
      inp.value = Math.min(+inp.max, Math.max(+inp.min, (+inp.value || 0) + +b.dataset.d));
      total();
    }));
    form.addEventListener("input", total);
    total();
    const data = () => ({
      [t("nav.tours")]: tl(tour, "title"),
      [t("book.name")]: form.name.value.trim(),
      [t("book.email")]: form.email.value.trim(),
      [t("book.phone")]: form.phone.value.trim(),
      [t("book.date")]: form.date.value,
      [t("book.adults")]: form.adults.value,
      [t("book.children")]: form.children.value,
      ...(form.private ? { [t("book.private")]: form.private.checked ? "✓" : "—" } : {}),
      [t("book.total")]: $("#b-total").textContent,
      [t("book.notes")]: form.notes.value.trim()
    });
    sendHandlers(form, data, () => form.name.value.trim() && (form.email.value.trim() || form.phone.value.trim()), "Réservation — " + tl(tour, "title"));
  }

  /* Envoi commun : WhatsApp (lien pré-rempli) ou e-mail (FormSubmit) */
  function sendHandlers(form, getData, isValid, subject) {
    const msg = $("#b-msg", form);
    const show = (text, ok) => { msg.innerHTML = text ? `<div class="alert alert--${ok ? "ok" : "err"}">${esc(text)}</div>` : ""; };
    form.querySelector('[data-send="wa"]').addEventListener("click", () => {
      if (!isValid()) return show(t("book.required"), false);
      show("");
      const d = getData();
      const text = subject + "\n\n" + Object.entries(d).filter(([, v]) => v).map(([k, v]) => `${k} : ${v}`).join("\n");
      window.open(waLink(text), "_blank", "noopener");
    });
    form.querySelector('[data-send="mail"]').addEventListener("click", async (e) => {
      if (!isValid()) return show(t("book.required"), false);
      if (form._honey.value) return;
      const btn = e.currentTarget, label = btn.innerHTML;
      btn.disabled = true; btn.textContent = t("book.sending");
      try {
        const res = await fetch("https://formsubmit.co/ajax/" + encodeURIComponent(state.site.contact.formEmail), {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ _subject: subject, _template: "table", _replyto: form.email.value.trim() || undefined, Langue: state.lang.toUpperCase(), ...getData() })
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json.success === "false" || json.success === false) throw new Error(json.message || res.status);
        show(t("book.sent"), true);
        form.reset();
        form.dispatchEvent(new Event("input"));
      } catch (err) {
        console.error(err);
        show(t("book.error"), false);
      } finally {
        btn.disabled = false; btn.innerHTML = label;
      }
    });
  }

  function pageTour() {
    const id = new URLSearchParams(location.search).get("id");
    const tour = state.tours.find((x) => x.id === id && x.published !== false);
    if (!tour) {
      return `<section class="section"><div class="container"><div class="empty"><p>${esc(t("tour.notFound"))}</p><a class="btn btn--primary" href="circuits.html">${esc(t("popular.all"))}</a></div></div></section>`;
    }
    document.title = tl(tour, "title") + " — " + state.site.name;
    setTimeout(() => wireBooking(tour));
    const facts = [
      ["tour.duration", days(tour.durationDays)],
      ["tour.departure", tour.departure],
      ["tour.group", tour.maxGroup + " " + t("tour.people")],
      ["tour.difficulty", t("diff." + tour.difficulty)]
    ].map(([k, v]) => `<div class="fact"><small>${esc(t(k))}</small><strong>${esc(v)}</strong></div>`).join("");
    const hl = (tl(tour, "highlights") || []).map((h) => `<li>${esc(h)}</li>`).join("");
    const gallery = (tour.gallery || []).filter(Boolean).map((g) => `<img src="${esc(g)}" alt="" loading="lazy">`).join("");
    const paragraphs = tl(tour, "description").split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join("");
    return `
      ${pageHero(tl(tour, "title"), tl(tour, "short"), tour.cover, t("cats." + tour.category))}
      <section class="section">
        <div class="container detail">
          <div>
            <div class="detail-facts">${facts}</div>
            ${paragraphs}
            ${hl ? `<h3>${esc(t("tour.highlights"))}</h3><ul class="highlights">${hl}</ul>` : ""}
            ${gallery ? `<h3>${esc(t("tour.gallery"))}</h3><div class="gallery">${gallery}</div>` : ""}
          </div>
          ${bookingForm(tour)}
        </div>
      </section>`;
  }

  function pageAbout() {
    const why = (k, icon) => `<div class="why-card"><div class="why-icon">${ICON[icon]}</div><h3>${esc(t("about." + k + ".title"))}</h3><p>${esc(t("about." + k + ".text"))}</p></div>`;
    return `
      ${pageHero(t("about.title"), t("about.lead"), img("about"), state.site.name)}
      <section class="section">
        <div class="container">
          <div class="feature">
            <div class="feature-img"><img src="${esc(img("sahara"))}" alt="" loading="lazy"></div>
            <div><span class="kicker">${esc(t("hero.kicker"))}</span><h2>${esc(t("about.lead"))}</h2><p>${esc(t("about.story"))}</p></div>
          </div>
        </div>
      </section>
      <section class="section section--alt">
        <div class="container"><div class="grid grid-3">${why("local", "guide")}${why("responsible", "leaf")}${why("tailor", "route")}</div></div>
      </section>
      <section class="cta-band" style="background-image:url('${esc(img("cta"))}')">
        <div class="container">
          <h2>${esc(t("about.cta.title"))}</h2>
          <p>${esc(t("about.cta.text"))}</p>
          <div class="hero-actions"><a class="btn btn--primary" href="contact.html">${esc(t("nav.contact"))}</a></div>
        </div>
      </section>`;
  }

  function pageContact() {
    const c = state.site.contact;
    const item = (icon, label, value, href, sub) => `
      <div class="contact-item"><div class="why-icon">${ICON[icon]}</div>
        <div><small>${esc(label)}</small><a href="${esc(href)}"${href.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${esc(value)}</a>${sub ? `<small>${esc(sub)}</small>` : ""}</div></div>`;
    const options = published().map((x) => `<option>${esc(tl(x, "title"))}</option>`).join("");
    setTimeout(() => {
      const form = $("#contact-form");
      const pre = new URLSearchParams(location.search).get("tour");
      if (pre) [...form.tour.options].forEach((o) => { if (o.value === pre) o.selected = true; });
      sendHandlers(form, () => ({
        [t("book.name")]: form.name.value.trim(),
        [t("book.email")]: form.email.value.trim(),
        [t("book.phone")]: form.phone.value.trim(),
        [t("contact.tour")]: form.tour.value,
        [t("contact.message")]: form.message.value.trim()
      }), () => form.name.value.trim() && (form.email.value.trim() || form.phone.value.trim()), "Contact — " + state.site.name);
    });
    return `
      ${pageHero(t("contact.title"), t("contact.intro"), img("contact"), t("contact.available"))}
      <section class="section">
        <div class="container contact-grid">
          <div class="contact-list">
            <a class="btn btn--wa" href="${waLink(t("wa.greeting"))}" target="_blank" rel="noopener">${ICON.wa}${esc(t("contact.whatsapp"))}</a>
            ${item("phone", t("contact.phone"), c.phoneDisplay, "tel:" + c.phone, t("contact.available"))}
            ${item("mail", t("contact.email"), c.email, "mailto:" + c.email)}
            ${item("pin", t("contact.address"), t("contact.addressValue"), c.mapsUrl, t("contact.map"))}
          </div>
          <div class="card">
            <h2>${esc(t("contact.formTitle"))}</h2>
            <form class="form" id="contact-form" novalidate>
              <div class="field"><label for="c-name">${esc(t("book.name"))} *</label><input id="c-name" name="name" autocomplete="name" required></div>
              <div class="form-row">
                <div class="field"><label for="c-email">${esc(t("book.email"))}</label><input id="c-email" name="email" type="email" autocomplete="email"></div>
                <div class="field"><label for="c-phone">${esc(t("book.phone"))}</label><input id="c-phone" name="phone" type="tel" autocomplete="tel"></div>
              </div>
              <div class="field"><label for="c-tour">${esc(t("contact.tour"))}</label>
                <select id="c-tour" name="tour"><option value="">${esc(t("contact.tourNone"))}</option>${options}</select></div>
              <div class="field"><label for="c-msg">${esc(t("contact.message"))}</label><textarea id="c-msg" name="message"></textarea></div>
              <input class="hp" type="text" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">
              <div id="b-msg" role="status"></div>
              <div class="form-row">
                <button class="btn btn--wa" type="button" data-send="wa">${ICON.wa}${esc(t("book.whatsapp"))}</button>
                <button class="btn btn--dark" type="button" data-send="mail">${ICON.mail}${esc(t("book.sendEmail"))}</button>
              </div>
            </form>
          </div>
        </div>
      </section>`;
  }

  const RENDER = { home: pageHome, tours: pageTours, tour: pageTour, about: pageAbout, contact: pageContact };

  function render() {
    const page = document.body.dataset.page;
    document.documentElement.lang = state.lang;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.content = t("meta.description");
    const titleKey = { home: null, tours: "tours.title", about: "about.title", contact: "contact.title" }[page];
    document.title = (titleKey ? t(titleKey) + " — " : "") + state.site.name;
    renderHeader(page);
    $("#main").innerHTML = RENDER[page]();
    renderFooter();
  }

  async function load() {
    try {
      const [site, tours] = await Promise.all([
        fetch("data/site.json", { cache: "no-cache" }).then((r) => r.json()),
        fetch("data/tours.json", { cache: "no-cache" }).then((r) => r.json())
      ]);
      state.site = site;
      state.tours = tours;
      state.lang = pickLang();
      render();
    } catch (e) {
      console.error(e);
      $("#main").innerHTML = '<div class="loading">Impossible de charger le contenu. / Content could not be loaded.</div>';
    }
  }
  load();
})();
