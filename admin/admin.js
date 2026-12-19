/* Dashboard Morocco Riwa Tours — édite data/*.json et publie via l'API GitHub */
(function () {
  "use strict";

  const LANGS = ["fr", "en", "es"];
  const FILES = { site: "data/site.json", tours: "data/tours.json", admin: "data/admin.json" };
  const CATS = { desert: "Aventures dans le désert", quad: "Quad & dunes", sunset: "Couchers de soleil" };
  const DIFFS = { easy: "Facile", moderate: "Modérée", hard: "Sportive" };
  const IMAGE_LABELS = {
    hero: "Accueil — grande image", catDesert: "Catégorie désert", catQuad: "Catégorie quad", catSunset: "Catégorie coucher de soleil",
    sahara: "Bloc « Le Sahara »", heritage: "Bloc « Patrimoine »", towns: "Bloc « Villes et villages »",
    about: "Page À propos", contact: "Page Contact", cta: "Bandeau d'appel à l'action"
  };
  const CONTACT_LABELS = {
    phone: "Téléphone (format international, sans espaces)", phoneDisplay: "Téléphone affiché", whatsapp: "Numéro WhatsApp (chiffres seulement, ex. 212688694528)",
    email: "E-mail affiché", formEmail: "E-mail qui reçoit les formulaires", mapsUrl: "Lien Google Maps", instagram: "Lien Instagram (optionnel)", facebook: "Lien Facebook (optionnel)"
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const prev = (u) => (!u || /^(https?:|data:|\/)/.test(u) ? u : "../" + u);
  const slugify = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

  const state = {
    site: null, tours: null, admin: null,
    sha: {}, dirty: new Set(), tab: "tours", textLangFilter: "", source: "local"
  };

  /* ---------- outils ---------- */
  async function sha256(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  const b64encode = (str) => { let bin = ""; new TextEncoder().encode(str).forEach((b) => (bin += String.fromCharCode(b))); return btoa(bin); };
  const b64decode = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));

  let toastTimer;
  function toast(msg, err) {
    const el = $("#toast");
    el.textContent = msg; el.className = "toast show" + (err ? " err" : "");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => (el.className = "toast"), err ? 6000 : 3000);
  }
  function markDirty(file) { state.dirty.add(file); $("#dirty").hidden = false; }

  /* ---------- config GitHub (stockée dans ce navigateur) ---------- */
  function guessRepo() {
    const h = location.hostname;
    if (h.endsWith(".github.io")) {
      const owner = h.split(".")[0];
      const seg = location.pathname.split("/").filter(Boolean)[0];
      const repo = seg && seg !== "admin" ? seg : h;
      return { owner, repo };
    }
    return { owner: "", repo: "" };
  }
  function gh() {
    const saved = JSON.parse(localStorage.getItem("riwa-gh") || "{}");
    const g = guessRepo();
    return { owner: saved.owner || g.owner, repo: saved.repo || g.repo, branch: saved.branch || "main", token: saved.token || "" };
  }
  const ghReady = () => { const c = gh(); return c.owner && c.repo && c.token; };
  async function ghApi(path, opts = {}) {
    const c = gh();
    const res = await fetch(`https://api.github.com/repos/${c.owner}/${c.repo}/${path}`, {
      ...opts,
      headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + c.token, "X-GitHub-Api-Version": "2022-11-28", ...(opts.headers || {}) }
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((json.message || "Erreur GitHub") + " (" + res.status + ")");
    return json;
  }
  async function ghRead(file) {
    const c = gh();
    const j = await ghApi(`contents/${file}?ref=${encodeURIComponent(c.branch)}`);
    state.sha[file] = j.sha;
    return JSON.parse(b64decode(j.content));
  }
  async function ghWrite(file, data, message) {
    const c = gh();
    const body = { message, content: b64encode(JSON.stringify(data, null, 2) + "\n"), branch: c.branch };
    if (state.sha[file]) body.sha = state.sha[file];
    const j = await ghApi(`contents/${file}`, { method: "PUT", body: JSON.stringify(body) });
    state.sha[file] = j.content.sha;
  }

  /* ---------- chargement ---------- */
  async function loadAll() {
    if (ghReady()) {
      try {
        const [site, tours, admin] = await Promise.all([ghRead(FILES.site), ghRead(FILES.tours), ghRead(FILES.admin)]);
        Object.assign(state, { site, tours, admin, source: "github" });
        return;
      } catch (e) {
        toast("Lecture GitHub impossible, chargement des fichiers du site : " + e.message, true);
      }
    }
    const get = (f) => fetch("../" + f, { cache: "no-cache" }).then((r) => r.json());
    const [site, tours, admin] = await Promise.all([get(FILES.site), get(FILES.tours), get(FILES.admin)]);
    Object.assign(state, { site, tours, admin, source: "local" });
  }

  /* ---------- connexion ---------- */
  async function login(e) {
    e.preventDefault();
    const msg = $("#login-msg");
    try {
      const admin = await fetch("../" + FILES.admin, { cache: "no-cache" }).then((r) => r.json());
      const hash = await sha256($("#pw").value);
      if (hash !== admin.passwordHash) {
        msg.innerHTML = '<div class="alert alert--err">Mot de passe incorrect.</div>';
        return;
      }
      sessionStorage.setItem("riwa-auth", hash);
      await openApp();
    } catch (err) {
      msg.innerHTML = '<div class="alert alert--err">Impossible de vérifier le mot de passe : ' + esc(err.message) + "</div>";
    }
  }
  async function openApp() {
    await loadAll();
    if (sessionStorage.getItem("riwa-auth") !== state.admin.passwordHash) { sessionStorage.removeItem("riwa-auth"); return; }
    $("#login").hidden = true;
    $("#app").hidden = false;
    if (!ghReady()) state.tab = "github";
    renderTab();
  }

  /* ---------- onglets ---------- */
  function renderTab() {
    $$(".admin-tabs [data-tab]").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === state.tab));
    ({ tours: tabTours, texts: tabTexts, info: tabInfo, github: tabGithub, security: tabSecurity })[state.tab]();
  }

  /* Circuits */
  function tabTours() {
    const rows = state.tours.map((x, i) => `
      <div class="row-item">
        <img src="${esc(prev(x.cover))}" alt="">
        <div>
          <h3>${esc(x.i18n.fr.title || x.id)}</h3>
          <div class="meta">
            <span class="pill ${x.published !== false ? "pill--on" : "pill--off"}">${x.published !== false ? "Publié" : "Masqué"}</span>
            ${x.featured ? '<span class="pill">En vedette</span>' : ""}
            ${esc(CATS[x.category] || x.category)} · ${x.durationDays} j · ${x.price} ${esc(x.currency)}
          </div>
        </div>
        <div class="row-actions">
          <button class="btn btn--outline btn--sm" data-act="up" data-i="${i}" ${i === 0 ? "disabled" : ""} aria-label="Monter">↑</button>
          <button class="btn btn--outline btn--sm" data-act="down" data-i="${i}" ${i === state.tours.length - 1 ? "disabled" : ""} aria-label="Descendre">↓</button>
          <button class="btn btn--outline btn--sm" data-act="edit" data-i="${i}">Modifier</button>
          <button class="btn btn--outline btn--sm" data-act="dup" data-i="${i}">Dupliquer</button>
          <button class="btn btn--outline btn--sm" data-act="del" data-i="${i}">Supprimer</button>
        </div>
      </div>`).join("");
    $("#panel").innerHTML = `
      <div class="panel-head"><h2>Circuits (${state.tours.length})</h2><button class="btn btn--primary" data-act="new">+ Nouveau circuit</button></div>
      <div class="stack">${rows || '<div class="empty">Aucun circuit.</div>'}</div>`;
    $$("#panel [data-act]").forEach((b) => b.addEventListener("click", () => {
      const i = +b.dataset.i, a = b.dataset.act, list = state.tours;
      if (a === "new") return editTour(null);
      if (a === "edit") return editTour(i);
      if (a === "dup") { const c = clone(list[i]); c.id = c.id + "-copie"; c.published = false; list.splice(i + 1, 0, c); }
      if (a === "del") { if (!confirm("Supprimer « " + list[i].i18n.fr.title + " » ? (effectif après « Publier »)")) return; list.splice(i, 1); }
      if (a === "up") [list[i - 1], list[i]] = [list[i], list[i - 1]];
      if (a === "down") [list[i + 1], list[i]] = [list[i], list[i + 1]];
      markDirty(FILES.tours); tabTours();
    }));
  }

  function editTour(index) {
    const blank = { id: "", published: true, featured: false, category: "desert", durationDays: 1, departure: "Merzouga", maxGroup: 10, difficulty: "easy", price: 0, oldPrice: null, currency: "MAD", privateOption: true, cover: "", gallery: [], i18n: { fr: { title: "", short: "", description: "", highlights: [] }, en: { title: "", short: "", description: "", highlights: [] }, es: { title: "", short: "", description: "", highlights: [] } } };
    const tour = index === null ? blank : clone(state.tours[index]);
    LANGS.forEach((l) => { tour.i18n[l] = tour.i18n[l] || { title: "", short: "", description: "", highlights: [] }; });
    const opt = (obj, val) => Object.entries(obj).map(([k, v]) => `<option value="${k}" ${k === val ? "selected" : ""}>${esc(v)}</option>`).join("");
    const langBlock = (l) => `
      <fieldset class="fieldset" data-lang-block="${l}" ${l !== "fr" ? "hidden" : ""}>
        <legend>Texte ${l.toUpperCase()}</legend>
        <div class="stack">
          <div class="field"><label>Titre</label><input name="${l}.title" value="${esc(tour.i18n[l].title)}" ${l === "fr" ? "required" : ""}></div>
          <div class="field"><label>Résumé (carte)</label><textarea name="${l}.short" rows="2">${esc(tour.i18n[l].short)}</textarea></div>
          <div class="field"><label>Description complète</label><textarea name="${l}.description" rows="6">${esc(tour.i18n[l].description)}</textarea></div>
          <div class="field"><label>Points forts (un par ligne)</label><textarea name="${l}.highlights" rows="4">${esc((tour.i18n[l].highlights || []).join("\n"))}</textarea></div>
        </div>
      </fieldset>`;
    const dlg = document.createElement("dialog");
    dlg.className = "editor";
    dlg.innerHTML = `
      <form method="dialog" id="tour-form">
        <div class="editor-head"><h2>${index === null ? "Nouveau circuit" : "Modifier le circuit"}</h2><button class="btn btn--outline btn--sm" value="cancel" formnovalidate>Fermer</button></div>
        <div class="editor-body">
          <div class="grid-2">
            <div class="field"><label>Identifiant (URL)</label><input name="id" value="${esc(tour.id)}" placeholder="généré depuis le titre" pattern="[a-z0-9\\-]*"></div>
            <div class="field"><label>Catégorie</label><select name="category">${opt(CATS, tour.category)}</select></div>
            <div class="field"><label>Durée (jours)</label><input name="durationDays" type="number" min="1" value="${tour.durationDays}" required></div>
            <div class="field"><label>Lieu de départ</label><input name="departure" value="${esc(tour.departure)}"></div>
            <div class="field"><label>Groupe max.</label><input name="maxGroup" type="number" min="1" value="${tour.maxGroup}"></div>
            <div class="field"><label>Difficulté</label><select name="difficulty">${opt(DIFFS, tour.difficulty)}</select></div>
            <div class="field"><label>Prix / personne</label><input name="price" type="number" min="0" step="0.01" value="${tour.price}" required></div>
            <div class="field"><label>Ancien prix (barré, optionnel)</label><input name="oldPrice" type="number" min="0" step="0.01" value="${tour.oldPrice ?? ""}"></div>
            <div class="field"><label>Devise</label><input name="currency" value="${esc(tour.currency)}"></div>
          </div>
          <div class="grid-2">
            <label class="check"><input type="checkbox" name="published" ${tour.published !== false ? "checked" : ""}>Publié sur le site</label>
            <label class="check"><input type="checkbox" name="featured" ${tour.featured ? "checked" : ""}>En vedette sur l'accueil</label>
            <label class="check"><input type="checkbox" name="privateOption" ${tour.privateOption ? "checked" : ""}>Option privée disponible</label>
          </div>
          <div class="field"><label>Image principale (URL)</label>
            <div class="img-field"><img id="cover-prev" src="${esc(prev(tour.cover))}" alt=""><input name="cover" value="${esc(tour.cover)}" placeholder="https://images.unsplash.com/..."></div>
            <p class="help">Collez le lien d'une image (Unsplash, Pexels…) ou d'un fichier ajouté dans le dossier <code>assets/img/</code> du dépôt (ex. <code>assets/img/camp.jpg</code>).</p>
          </div>
          <div class="field"><label>Galerie (une URL par ligne)</label><textarea name="gallery" rows="3">${esc((tour.gallery || []).join("\n"))}</textarea></div>
          <div class="lang-tabs" role="group" aria-label="Langue du texte">${LANGS.map((l) => `<button type="button" class="chip" data-show="${l}" aria-pressed="${l === "fr"}">${l.toUpperCase()}</button>`).join("")}</div>
          ${LANGS.map(langBlock).join("")}
        </div>
        <div class="editor-foot">
          <button class="btn btn--outline" value="cancel" formnovalidate>Annuler</button>
          <button class="btn btn--primary" value="save">Enregistrer</button>
        </div>
      </form>`;
    document.body.appendChild(dlg);
    const f = $("#tour-form", dlg);
    f.cover.addEventListener("input", () => ($("#cover-prev", dlg).src = prev(f.cover.value)));
    $$("[data-show]", dlg).forEach((b) => b.addEventListener("click", () => {
      $$("[data-show]", dlg).forEach((x) => x.setAttribute("aria-pressed", x === b));
      $$("[data-lang-block]", dlg).forEach((x) => (x.hidden = x.dataset.langBlock !== b.dataset.show));
    }));
    f.addEventListener("submit", (e) => {
      if (e.submitter && e.submitter.value !== "save") return;
      const v = (n) => f.elements[n].value.trim();
      const out = {
        id: slugify(v("id") || v("fr.title")),
        published: f.elements.published.checked,
        featured: f.elements.featured.checked,
        category: v("category"),
        durationDays: +v("durationDays") || 1,
        departure: v("departure"),
        maxGroup: +v("maxGroup") || 1,
        difficulty: v("difficulty"),
        price: +v("price") || 0,
        oldPrice: v("oldPrice") ? +v("oldPrice") : null,
        currency: v("currency") || "MAD",
        privateOption: f.elements.privateOption.checked,
        cover: v("cover"),
        gallery: v("gallery").split("\n").map((s) => s.trim()).filter(Boolean),
        i18n: {}
      };
      LANGS.forEach((l) => {
        out.i18n[l] = { title: v(l + ".title"), short: v(l + ".short"), description: f.elements[l + ".description"].value.trim(), highlights: v(l + ".highlights").split("\n").map((s) => s.trim()).filter(Boolean) };
      });
      if (!out.id) { e.preventDefault(); return toast("Le titre FR est obligatoire.", true); }
      const clash = state.tours.findIndex((x) => x.id === out.id);
      if (clash !== -1 && clash !== index) { e.preventDefault(); return toast("Un autre circuit utilise déjà l'identifiant « " + out.id + " ».", true); }
      if (index === null) state.tours.push(out); else state.tours[index] = out;
      markDirty(FILES.tours);
      toast("Circuit enregistré. Cliquez sur « Publier » pour le mettre en ligne.");
      tabTours();
    });
    dlg.addEventListener("close", () => dlg.remove());
    dlg.showModal();
  }

  /* Textes */
  function tabTexts() {
    const keys = Object.keys(state.site.texts.fr);
    const q = state.textLangFilter.toLowerCase();
    const shown = keys.filter((k) => !q || k.toLowerCase().includes(q) || LANGS.some((l) => (state.site.texts[l][k] || "").toLowerCase().includes(q)));
    $("#panel").innerHTML = `
      <div class="panel-head"><h2>Textes du site</h2>
        <input class="input" id="text-search" type="search" placeholder="Rechercher un texte…" value="${esc(state.textLangFilter)}" style="max-width:320px">
      </div>
      <p class="help" style="margin-bottom:16px">Chaque ligne correspond à un emplacement du site. Le préfixe indique la page ou la section (hero = haut de l'accueil, book = formulaire de réservation…).</p>
      <table class="texts-table">
        <thead><tr><th>Clé</th>${LANGS.map((l) => `<th>${l.toUpperCase()}</th>`).join("")}</tr></thead>
        <tbody>${shown.map((k) => `<tr><td>${esc(k)}</td>${LANGS.map((l) => `<td data-l="${l.toUpperCase()}"><textarea data-k="${esc(k)}" data-lang="${l}" aria-label="${esc(k)} ${l}">${esc(state.site.texts[l][k] || "")}</textarea></td>`).join("")}</tr>`).join("")}</tbody>
      </table>`;
    const s = $("#text-search");
    s.addEventListener("input", () => { state.textLangFilter = s.value; tabTexts(); const n = $("#text-search"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); });
    $$("#panel textarea[data-k]").forEach((ta) => ta.addEventListener("input", () => {
      state.site.texts[ta.dataset.lang][ta.dataset.k] = ta.value;
      markDirty(FILES.site);
    }));
  }

  /* Infos & images */
  function tabInfo() {
    const c = state.site.contact;
    $("#panel").innerHTML = `
      <div class="panel-head"><h2>Infos & images</h2></div>
      <div class="stack">
        <fieldset class="fieldset"><legend>Coordonnées</legend>
          <div class="grid-2">
            <div class="field"><label for="i-name">Nom de l'agence</label><input id="i-name" data-root="name" value="${esc(state.site.name)}"></div>
            ${Object.entries(CONTACT_LABELS).map(([k, label]) => `<div class="field"><label for="c-${k}">${esc(label)}</label><input id="c-${k}" data-contact="${k}" value="${esc(c[k] || "")}"></div>`).join("")}
          </div>
          <p class="help" style="margin-top:12px">La première fois qu'un formulaire est envoyé par e-mail, FormSubmit envoie un e-mail d'activation à l'adresse « qui reçoit les formulaires » : il faut cliquer sur le lien de confirmation.</p>
        </fieldset>
        <fieldset class="fieldset"><legend>Images du site</legend>
          <div class="stack">
            ${Object.entries(IMAGE_LABELS).map(([k, label]) => `
              <div class="field"><label for="img-${k}">${esc(label)}</label>
                <div class="img-field"><img src="${esc(prev(state.site.images[k] || ""))}" alt="" id="prev-${k}"><input id="img-${k}" data-img="${k}" value="${esc(state.site.images[k] || "")}"></div>
              </div>`).join("")}
          </div>
        </fieldset>
      </div>`;
    $$("#panel [data-contact]").forEach((i) => i.addEventListener("input", () => { c[i.dataset.contact] = i.value.trim(); markDirty(FILES.site); }));
    $$("#panel [data-root]").forEach((i) => i.addEventListener("input", () => { state.site[i.dataset.root] = i.value.trim(); markDirty(FILES.site); }));
    $$("#panel [data-img]").forEach((i) => i.addEventListener("input", () => { state.site.images[i.dataset.img] = i.value.trim(); $("#prev-" + i.dataset.img).src = prev(i.value.trim()); markDirty(FILES.site); }));
  }

  /* Connexion GitHub */
  function tabGithub() {
    const c = gh();
    $("#panel").innerHTML = `
      <div class="panel-head"><h2>Connexion GitHub</h2></div>
      <div class="card stack" style="max-width:720px">
        <p>Le site est hébergé sur GitHub Pages : pour enregistrer vos modifications, le dashboard écrit directement les fichiers <code>data/*.json</code> du dépôt. Il a besoin d'un <strong>jeton d'accès GitHub</strong>, stocké uniquement dans ce navigateur.</p>
        <ol class="help" style="padding-left:18px">
          <li>Sur GitHub : <em>Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token</em>.</li>
          <li><em>Repository access</em> : sélectionnez uniquement le dépôt du site.</li>
          <li><em>Permissions → Repository permissions → Contents</em> : <strong>Read and write</strong>.</li>
          <li>Copiez le jeton et collez-le ci-dessous.</li>
        </ol>
        <form id="gh-form" class="stack">
          <div class="grid-2">
            <div class="field"><label for="g-owner">Propriétaire (compte GitHub)</label><input id="g-owner" name="owner" value="${esc(c.owner)}" required></div>
            <div class="field"><label for="g-repo">Dépôt</label><input id="g-repo" name="repo" value="${esc(c.repo)}" required></div>
            <div class="field"><label for="g-branch">Branche</label><input id="g-branch" name="branch" value="${esc(c.branch)}" required></div>
            <div class="field"><label for="g-token">Jeton d'accès</label><input id="g-token" name="token" type="password" value="${esc(c.token)}" autocomplete="off" required></div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn--primary" type="submit">Enregistrer et tester</button>
            <button class="btn btn--outline" type="button" id="gh-forget">Oublier le jeton sur cet appareil</button>
          </div>
          <p class="help">Données actuellement chargées depuis : <strong>${state.source === "github" ? "GitHub (version la plus récente)" : "les fichiers du site"}</strong>.</p>
        </form>
        <hr style="border:0;border-top:1px solid var(--line);width:100%">
        <p class="help">Sans connexion GitHub, vous pouvez quand même télécharger les fichiers modifiés et les déposer à la main dans le dossier <code>data/</code> du dépôt.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn--outline btn--sm" type="button" data-dl="site">Télécharger site.json</button>
          <button class="btn btn--outline btn--sm" type="button" data-dl="tours">Télécharger tours.json</button>
        </div>
      </div>`;
    $("#gh-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      const cfg = { owner: f.owner.value.trim(), repo: f.repo.value.trim(), branch: f.branch.value.trim() || "main", token: f.token.value.trim() };
      localStorage.setItem("riwa-gh", JSON.stringify(cfg));
      try {
        const repo = await ghApi("");
        if (!repo.permissions || !repo.permissions.push) throw new Error("Le jeton n'a pas le droit d'écriture sur ce dépôt.");
        if (state.dirty.size === 0) { await loadAll(); }
        else { await Promise.all(Object.values(FILES).map((file) => ghApi(`contents/${file}?ref=${encodeURIComponent(cfg.branch)}`).then((j) => (state.sha[file] = j.sha)))); }
        toast("Connexion GitHub OK ✓");
        tabGithub();
      } catch (err) { toast("Échec : " + err.message, true); }
    });
    $("#gh-forget").addEventListener("click", () => {
      const cfg = gh(); cfg.token = ""; localStorage.setItem("riwa-gh", JSON.stringify(cfg)); toast("Jeton supprimé de cet appareil."); tabGithub();
    });
    $$("[data-dl]").forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.dl;
      const blob = new Blob([JSON.stringify(state[k], null, 2) + "\n"], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = k + ".json"; a.click(); URL.revokeObjectURL(a.href);
    }));
  }

  /* Mot de passe */
  function tabSecurity() {
    $("#panel").innerHTML = `
      <div class="panel-head"><h2>Mot de passe du dashboard</h2></div>
      <form class="card stack" id="pw-form" style="max-width:520px">
        <div class="field"><label for="p-old">Mot de passe actuel</label><input id="p-old" type="password" autocomplete="current-password" required></div>
        <div class="field"><label for="p-new">Nouveau mot de passe (10 caractères min.)</label><input id="p-new" type="password" minlength="10" autocomplete="new-password" required></div>
        <div class="field"><label for="p-new2">Confirmer</label><input id="p-new2" type="password" minlength="10" autocomplete="new-password" required></div>
        <button class="btn btn--primary" type="submit">Changer le mot de passe</button>
        <p class="help">Le mot de passe est stocké sous forme d'empreinte (SHA-256) dans <code>data/admin.json</code>. Le changement est publié immédiatement sur GitHub.</p>
      </form>`;
    $("#pw-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      if ((await sha256($("#p-old").value)) !== state.admin.passwordHash) return toast("Mot de passe actuel incorrect.", true);
      if ($("#p-new").value !== $("#p-new2").value) return toast("Les deux mots de passe ne correspondent pas.", true);
      if (!ghReady()) return toast("Configurez d'abord la connexion GitHub.", true);
      try {
        const admin = { passwordHash: await sha256($("#p-new").value) };
        await ghWrite(FILES.admin, admin, "Dashboard : changement du mot de passe");
        state.admin = admin;
        sessionStorage.setItem("riwa-auth", admin.passwordHash);
        toast("Mot de passe changé ✓ (actif dans ~1 minute)");
        e.target.reset();
      } catch (err) { toast("Échec : " + err.message, true); }
    });
  }

  /* ---------- publication ---------- */
  async function publish() {
    if (state.dirty.size === 0) return toast("Aucune modification à publier.");
    if (!ghReady()) { state.tab = "github"; renderTab(); return toast("Configurez la connexion GitHub pour publier.", true); }
    const btn = $("#btn-publish");
    btn.disabled = true; btn.textContent = "Publication…";
    try {
      for (const file of [...state.dirty]) {
        if (!state.sha[file]) { try { await ghRead(file).then(() => {}); } catch (_) { /* nouveau fichier */ } }
        const data = file === FILES.site ? state.site : state.tours;
        await ghWrite(file, data, "Dashboard : mise à jour de " + file);
        state.dirty.delete(file);
      }
      $("#dirty").hidden = true;
      toast("Publié ✓ — le site sera à jour dans 1 à 2 minutes.");
    } catch (err) {
      toast("Échec de la publication : " + err.message + (/409|does not match/.test(err.message) ? " — rechargez la page (le fichier a changé entre-temps)." : ""), true);
    } finally {
      btn.disabled = false; btn.textContent = "Publier";
    }
  }

  /* ---------- démarrage ---------- */
  $("#login-form").addEventListener("submit", login);
  $$(".admin-tabs [data-tab]").forEach((b) => b.addEventListener("click", () => { state.tab = b.dataset.tab; renderTab(); }));
  $("#btn-publish").addEventListener("click", publish);
  $("#btn-logout").addEventListener("click", () => {
    if (state.dirty.size && !confirm("Des modifications ne sont pas publiées. Se déconnecter quand même ?")) return;
    sessionStorage.removeItem("riwa-auth"); location.reload();
  });
  window.addEventListener("beforeunload", (e) => { if (state.dirty.size) { e.preventDefault(); e.returnValue = ""; } });
  if (sessionStorage.getItem("riwa-auth")) openApp();
})();
