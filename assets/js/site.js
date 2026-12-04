/* Årdal Dartklubb – nettside.
   Innhold leses fra innhold/*.json, resultater fra ADK-appen (Firebase), uten innlogging. */
(function () {
  "use strict";

  const RESULTS_URL =
    "https://firestore.googleapis.com/v1/projects/adk-dart/databases/(default)/documents/clubs/adk/public/summary" +
    "?key=AIzaSyAVYvZAfzwkzA6ZL6512idSybPeTZy7P-U";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /** Escaper tekst og markerer [plassholdere] med gul markering. */
  const t = (s) => esc(s).replace(/\[([^\]]+)\]/g, '<mark class="todo">$1</mark>');
  const hasTodo = (s) => /\[[^\]]+\]/.test(String(s ?? ""));
  const paras = (s) => String(s || "").split(/\n\s*\n/).map((p) => `<p>${t(p)}</p>`).join("");

  const MONTHS = ["januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "desember"];
  const MON = ["jan", "feb", "mar", "apr", "mai", "jun", "jul", "aug", "sep", "okt", "nov", "des"];
  const DAYS = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];
  const d = (iso) => new Date(iso + "T12:00:00");
  const fmtDate = (iso) => { const x = d(iso); return `${x.getDate()}. ${MONTHS[x.getMonth()]} ${x.getFullYear()}`; };
  const fmtShort = (iso) => { const x = d(iso); return `${String(x.getDate()).padStart(2, "0")}.${String(x.getMonth() + 1).padStart(2, "0")}.${x.getFullYear()}`; };
  const fmtRange = (a, b) => {
    if (!b || a === b) return `${DAYS[d(a).getDay()]} ${fmtDate(a)}`;
    const x = d(a), y = d(b);
    if (x.getMonth() === y.getMonth()) return `${x.getDate()}.–${y.getDate()}. ${MONTHS[y.getMonth()]} ${y.getFullYear()}`;
    return `${fmtDate(a)} – ${fmtDate(b)}`;
  };
  const todayIso = () => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`; };
  const num = (n, dec = 2) => (n ? n.toFixed(dec).replace(".", ",") : "–");

  const TYPE = {
    internturnering: { label: "Internturnering", cls: "red" },
    klubbkveld: { label: "Klubbkveld", cls: "green" },
    "ardal-open": { label: "Årdal Open", cls: "gold" },
    ekstern: { label: "Ekstern", cls: "ink" },
  };

  function toast(msg) {
    let el = $(".toast");
    if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = msg;
    requestAnimationFrame(() => el.classList.add("show"));
    clearTimeout(el._h); el._h = setTimeout(() => el.classList.remove("show"), 3200);
  }

  async function getJSON(path) {
    const r = await fetch(path, { cache: "no-cache" });
    if (!r.ok) throw new Error(path + ": " + r.status);
    return r.json();
  }

  /* ================================================================ */
  /* Felles                                                            */
  /* ================================================================ */

  function initHeader() {
    const btn = $(".nav-toggle"), nav = $(".main-nav");
    if (btn && nav) btn.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
    });
    $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
  }

  function calendarUrls() {
    const path = location.pathname.replace(/[^/]*$/, "") + "kalender.ics";
    const https = `${location.protocol}//${location.host}${path}`;
    const webcal = location.protocol === "https:" ? `webcal://${location.host}${path}` : https;
    return { https, webcal };
  }

  function initCalendarLinks() {
    const u = calendarUrls();
    $$("[data-webcal]").forEach((a) => (a.href = u.webcal));
    $$("[data-gcal]").forEach((a) => {
      a.href = "https://calendar.google.com/calendar/r?cid=" + encodeURIComponent(u.webcal);
      a.target = "_blank";
      a.rel = "noopener";
    });
    $$("[data-copy-ics]").forEach((b) => b.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(u.https); toast("Lenken er kopiert. Lim den inn som «kalender fra nettadresse»."); }
      catch { prompt("Kopier lenken:", u.https); }
    }));
  }

  /* ---------- Klubbdata ---------- */
  function renderClub(c) {
    const contact = [];
    if (c.kontakt.epost) contact.push(`<li>E-post: ${hasTodo(c.kontakt.epost) ? t(c.kontakt.epost) : `<a href="mailto:${esc(c.kontakt.epost)}">${esc(c.kontakt.epost)}</a>`}</li>`);
    if (c.kontakt.telefon) contact.push(`<li>Telefon: <a href="tel:${esc(c.kontakt.telefon.replace(/\s/g, ""))}">${t(c.kontakt.telefon)}</a></li>`);
    if (c.kontakt.facebook) contact.push(`<li><a href="${esc(c.kontakt.facebook)}">Facebook</a></li>`);
    if (c.kontakt.instagram) contact.push(`<li><a href="${esc(c.kontakt.instagram)}">Instagram</a></li>`);
    const lokale = `<strong>${t(c.lokale.navn)}</strong><br>${t(c.lokale.adresse)}${c.lokale.beskrivelse ? `<br><span class="muted">${t(c.lokale.beskrivelse)}</span>` : ""}${c.lokale.kartlenke ? `<br><a href="${esc(c.lokale.kartlenke)}">Vis i kart</a>` : ""}`;
    const R = {
      intro: () => t(c.intro),
      "intro-kort": () => t(c.slagord),
      spillekvelder: () => c.spillekvelder.map((s) => `<li><strong>${t(s.dag)}</strong><span class="time">${t(s.tid)}</span><span>${t(s.hva)}</span></li>`).join(""),
      "spillekvelder-liste": () => c.spillekvelder.map((s) => `<li>${t(s.dag)} ${t(s.tid)}</li>`).join(""),
      lokale: () => lokale,
      "lokale-kort": () => `<strong>Sted:</strong> ${t(c.lokale.navn)}, ${t(c.lokale.adresse)}`,
      "kontakt-liste": () => contact.join("") || "<li>Kontaktinformasjon kommer.</li>",
      kontingent: () => c.kontingent.map((k) => `<tr><th scope="row">${t(k.hva)}</th><td>${t(k.pris)}</td></tr>`).join(""),
      betaling: () => (c.betaling ? `<strong>Betaling:</strong> ${t(c.betaling)}` : ""),
      styre: () => c.styre.map((p) => `<li><span class="role">${t(p.rolle)}</span><strong>${t(p.navn)}</strong>${p.epost ? `<a href="mailto:${esc(p.epost)}">${esc(p.epost)}</a>` : ""}</li>`).join(""),
      lenker: () => (c.lenker || []).map((l) => `<li><a href="${esc(l.url)}">${t(l.tekst)}</a></li>`).join(""),
      "ardal-open-tekst": () => t(c.ardalOpen.tekst),
      faq: () => (c.faq || []).map((f) => `<details><summary>${t(f.sporsmal)}</summary><p>${t(f.svar)}</p></details>`).join(""),
    };
    $$("[data-club]").forEach((el) => {
      const f = R[el.dataset.club];
      if (f) el.innerHTML = f();
    });
  }

  /* ---------- Arrangementer ---------- */
  const upcoming = (events) => events.filter((e) => (e.sluttdato || e.dato) >= todayIso()).sort((a, b) => a.dato.localeCompare(b.dato));

  function eventRow(e, { compact = false } = {}) {
    const x = d(e.dato);
    const ty = TYPE[e.type] || TYPE.ekstern;
    const when = fmtRange(e.dato, e.sluttdato) + (e.tid ? ` kl. ${esc(e.tid)}` : "");
    const link = e.pamelding || e.lenke;
    return `<li id="${esc(e.id)}"><div class="event-row">
      <div class="date-block t-${ty.cls}" aria-hidden="true"><strong>${x.getDate()}</strong><span>${MON[x.getMonth()]}</span></div>
      <div>
        <h3>${t(e.navn)}</h3>
        <p><span class="tag tag-${ty.cls}">${ty.label}</span>${e.eksempel ? '<span class="tag tag-example">Eksempel</span>' : ""}${when}${e.sted ? `, ${t(e.sted)}` : ""}.</p>
        ${!compact && e.info ? `<p class="event-info">${t(e.info)}</p>` : ""}
      </div>
      ${compact ? "" : `<div class="event-actions">
        ${link ? `<a class="btn btn-small btn-primary" href="${esc(link)}">${e.pamelding ? "Påmelding" : "Mer info"}</a>` : ""}
        <button class="btn btn-small btn-secondary" type="button" data-ics="${esc(e.id)}">Legg i kalender<span class="visually-hidden">: ${esc(e.navn)}</span></button>
      </div>`}</div></li>`;
  }

  function downloadIcs(e) {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const clean = (s) => String(s || "").replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Årdal Dartklubb//NO", "BEGIN:VEVENT", `UID:${e.id}@ardal-dartklubb`, `DTSTAMP:${stamp}`];
    const ds = e.dato.replace(/-/g, "");
    if (e.tid && !e.sluttdato) {
      const [hh, mm] = e.tid.split(":");
      lines.push(`DTSTART;TZID=Europe/Oslo:${ds}T${hh}${mm}00`, `DTEND;TZID=Europe/Oslo:${ds}T${String(Math.min(23, +hh + 4)).padStart(2, "0")}${mm}00`);
    } else {
      const end = d(e.sluttdato || e.dato); end.setDate(end.getDate() + 1);
      const f = (x) => `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, "0")}${String(x.getDate()).padStart(2, "0")}`;
      lines.push(`DTSTART;VALUE=DATE:${ds}`, `DTEND;VALUE=DATE:${f(end)}`);
    }
    lines.push(`SUMMARY:${clean(e.navn)}`, `LOCATION:${clean(e.sted)}`, `DESCRIPTION:${clean(e.info)}`, "END:VEVENT", "END:VCALENDAR");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
    a.download = `${e.navn.replace(/[^\wæøåÆØÅ]+/g, "-")}.ics`;
    document.body.appendChild(a); a.click(); a.remove();
    toast(`${e.navn} er lagt i en kalenderfil. Åpne den for å legge den til.`);
  }

  function bindIcs(events) {
    document.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-ics]");
      if (!b) return;
      const e = events.find((x) => x.id === b.dataset.ics);
      if (e) downloadIcs(e);
    });
  }

  function initCountdown(events) {
    const el = $("[data-countdown]");
    if (!el) return;
    const up = upcoming(events);
    const next = up.find((e) => e.type !== "klubbkveld") || up[0];
    if (!next) {
      $("[data-next-name]").textContent = "Ingen arrangementer lagt inn";
      el.remove();
      return;
    }
    $("[data-next-name]").innerHTML = t(next.navn);
    $("[data-next-meta]").innerHTML = `${fmtRange(next.dato, next.sluttdato)}${next.tid ? ` kl. ${esc(next.tid)}` : ""}${next.sted ? `, ${t(next.sted)}` : ""}.${next.eksempel ? ' <span class="tag tag-example">Eksempel</span>' : ""}`;
    $("[data-next-link]").href = `terminliste.html#${next.id}`;
    const target = new Date(`${next.dato}T${next.tid || "10:00"}:00`);
    const tick = () => {
      let s = Math.max(0, Math.floor((target - new Date()) / 1000));
      const days = Math.floor(s / 86400); s %= 86400;
      const h = Math.floor(s / 3600); s %= 3600;
      const m = Math.floor(s / 60);
      el.innerHTML = `<div><strong>${days}</strong><span>dager</span></div><div><strong>${h}</strong><span>timer</span></div><div><strong>${m}</strong><span>min</span></div>`;
    };
    tick();
    setInterval(tick, 30000);
  }

  function initCalendarPage(events) {
    const list = $("#cal-list");
    if (!list) return;
    const form = $("#cal-filters");
    const render = () => {
      const types = $$('input[name="type"]:checked', form).map((i) => i.value);
      const q = $("#cal-q").value.trim().toLowerCase();
      const past = $("#cal-past").checked;
      const today = todayIso();
      const rows = events
        .filter((e) => types.includes(e.type))
        .filter((e) => past || (e.sluttdato || e.dato) >= today)
        .filter((e) => !q || `${e.navn} ${e.sted} ${e.info}`.toLowerCase().includes(q))
        .sort((a, b) => a.dato.localeCompare(b.dato));
      $("#cal-count").textContent = `${rows.length} arrangement${rows.length === 1 ? "" : "er"}`;
      if (!rows.length) {
        list.innerHTML = '<div class="empty-state"><p>Ingen arrangementer passer med filteret.</p></div>';
        return;
      }
      let html = "", cur = "";
      for (const e of rows) {
        const x = d(e.dato);
        const key = `${MONTHS[x.getMonth()]} ${x.getFullYear()}`;
        if (key !== cur) {
          if (cur) html += "</ul>";
          html += `<h2 class="month-heading">${key[0].toUpperCase() + key.slice(1)}</h2><ul class="event-list">`;
          cur = key;
        }
        html += eventRow(e);
      }
      list.innerHTML = html + "</ul>";
      if (location.hash) {
        const target = document.getElementById(location.hash.slice(1));
        if (target) { target.classList.add("flash"); target.scrollIntoView({ block: "center" }); }
      }
    };
    form.addEventListener("input", render);
    form.addEventListener("submit", (e) => e.preventDefault());
    render();
  }

  /* ---------- Nyheter ---------- */
  const newsItem = (n) => `<li><a class="news-item" href="artikkel.html?id=${encodeURIComponent(n.id)}">
      <time datetime="${esc(n.dato)}">${fmtShort(n.dato)}</time>
      <div><h3>${t(n.tittel)}</h3><p>${t(n.ingress)}</p></div></a></li>`;

  function initNews(news) {
    const sorted = [...news].sort((a, b) => b.dato.localeCompare(a.dato));
    const home = $("#home-news");
    if (home) home.innerHTML = sorted.slice(0, 3).map(newsItem).join("") || "<li><p>Ingen nyheter ennå.</p></li>";
    const all = $("#news-list");
    if (all) all.innerHTML = sorted.map(newsItem).join("") || "<li><p>Ingen nyheter ennå.</p></li>";
    const art = $("#article");
    if (art) {
      const id = new URLSearchParams(location.search).get("id");
      const n = news.find((x) => x.id === id);
      if (!n) { art.innerHTML = '<h1>Fant ikke saken</h1><p><a href="nyheter.html">Til alle nyheter</a></p>'; return; }
      document.title = `${n.tittel} – Årdal Dartklubb`;
      art.innerHTML = `<h1>${t(n.tittel)}</h1><p class="meta">Publisert ${fmtDate(n.dato)}</p>
        ${n.bilde ? `<img class="article-img" src="bilder/${esc(n.bilde)}" alt="">` : ""}
        <p class="lead">${t(n.ingress)}</p>${paras(n.tekst)}`;
    }
  }

  /* ---------- Årdal Open ---------- */
  function initOpen(club, events) {
    const box = $("#open-events");
    if (!box) return;
    const opens = events.filter((e) => e.type === "ardal-open").sort((a, b) => a.dato.localeCompare(b.dato));
    const next = upcoming(opens)[0];
    $("[data-open-date]").innerHTML = next
      ? `${fmtRange(next.dato, next.sluttdato)}${next.sted ? ` · ${t(next.sted)}` : ""}${next.eksempel ? ' <span class="tag tag-example">Eksempel</span>' : ""}`
      : t(club.ardalOpen.dato);
    const actions = [];
    if (next?.pamelding) actions.push(`<a class="btn btn-primary" href="${esc(next.pamelding)}">Meld deg på</a>`);
    if (next) actions.push(`<button class="btn btn-ghost-light" type="button" data-ics="${esc(next.id)}">Legg i kalender</button>`);
    if (club.ardalOpen.strommelenke) actions.push(`<a class="btn btn-ghost-light" href="${esc(club.ardalOpen.strommelenke)}">Se sendingen</a>`);
    $("[data-open-actions]").innerHTML = actions.join("");
    box.innerHTML = opens.length ? `<ul class="event-list">${opens.map((e) => eventRow(e)).join("")}</ul>` : "<p>Datoen for neste Årdal Open kommer.</p>";
    $("[data-stream]").innerHTML = club.ardalOpen.strommelenke
      ? `<p><a class="btn btn-secondary" href="${esc(club.ardalOpen.strommelenke)}">Åpne direktesendingen</a></p>`
      : '<p class="muted">Lenken til sendingen legges ut her før turneringen.</p>';
  }

  /* ================================================================ */
  /* Resultater fra ADK-appen                                          */
  /* ================================================================ */

  const POINTS = (place) => (place === 1 ? 25 : place === 2 ? 20 : place === 3 ? 16 : place === 4 ? 13 : place <= 8 ? 10 : place <= 16 ? 6 : 3);
  const avg = (p, dd) => (dd ? (p / dd) * 3 : 0);

  async function loadResults() {
    const r = await fetch(RESULTS_URL, { cache: "no-cache" });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error("HTTP " + r.status);
    const doc = await r.json();
    const raw = doc?.fields?.json?.stringValue;
    return raw ? JSON.parse(raw) : null;
  }

  function aggregate(tours) {
    const map = new Map();
    const get = (name) => map.get(name) || map.set(name, {
      name, tours: 0, rankPts: 0, best: null, played: 0, won: 0, legsWon: 0, legsLost: 0, points: 0, darts: 0,
      f9Points: 0, f9Darts: 0, t100: 0, t140: 0, t180: 0, bestLeg: null, highFinish: 0,
    }).get(name);
    for (const tr of tours) {
      for (const s of tr.stats) {
        const a = get(s.name);
        a.tours++;
        for (const k of ["played", "won", "legsWon", "legsLost", "points", "darts", "f9Points", "f9Darts", "t100", "t140", "t180"]) a[k] += s[k] || 0;
        if (s.bestLeg && (a.bestLeg == null || s.bestLeg < a.bestLeg)) a.bestLeg = s.bestLeg;
        a.highFinish = Math.max(a.highFinish, s.highFinish || 0);
      }
      if (tr.finished) tr.standings.forEach((name, i) => {
        const a = get(name);
        a.rankPts += POINTS(i + 1);
        if (a.best == null || i + 1 < a.best) a.best = i + 1;
      });
    }
    return [...map.values()].map((a) => ({ ...a, avg: avg(a.points, a.darts), f9: avg(a.f9Points, a.f9Darts) }));
  }

  function leaders(players) {
    const qual = players.filter((p) => p.played >= 3);
    const top = (arr, f, cmp = (x, y) => y - x) => arr.filter((p) => f(p)).sort((a, b) => cmp(f(a), f(b)))[0];
    const items = [
      ["Høyeste snitt", top(qual, (p) => p.avg), (p) => num(p.avg), "minst 3 kamper"],
      ["Høyeste første 9", top(qual, (p) => p.f9), (p) => num(p.f9), "minst 3 kamper"],
      ["Flest 180", top(players, (p) => p.t180), (p) => p.t180, ""],
      ["Høyeste utgang", top(players, (p) => p.highFinish), (p) => p.highFinish, ""],
      ["Beste leg", top(players, (p) => p.bestLeg, (x, y) => x - y), (p) => `${p.bestLeg} piler`, ""],
    ];
    return `<ul class="leaders">${items.filter(([, p]) => p).map(([label, p, v, note]) => `
      <li><span class="lbl">${label}</span><strong>${v(p)}</strong><span class="who">${esc(p.name)}</span>${note ? `<span class="lnote">${note}</span>` : ""}</li>`).join("")}</ul>`;
  }

  function podium(tr) {
    return `<ol class="podium">${tr.standings.slice(0, 3).map((n, i) => `<li><span>${i + 1}. plass</span><strong>${esc(n)}</strong></li>`).join("")}</ol>`;
  }

  function statTable(rows, { sortKey = "avg", id = "" } = {}) {
    const cols = [
      ["name", "Spiller", (r) => `<th scope="row">${esc(r.name)}</th>`, "l"],
      ["played", "K", (r) => r.played],
      ["won", "V", (r) => r.won],
      ["legs", "Legs", (r) => `${r.legsWon}–${r.legsLost}`, "hide-sm"],
      ["avg", "Snitt", (r) => num(r.avg)],
      ["f9", "F9", (r) => num(r.f9), "hide-sm"],
      ["t100", "100+", (r) => r.t100 || "–", "hide-sm"],
      ["t140", "140+", (r) => r.t140 || "–", "hide-sm"],
      ["t180", "180", (r) => r.t180 || "–"],
      ["bestLeg", "Beste leg", (r) => r.bestLeg ?? "–", "hide-sm"],
      ["highFinish", "H.utg.", (r) => r.highFinish || "–"],
    ];
    const val = (r, k) => (k === "legs" ? r.legsWon - r.legsLost : k === "bestLeg" ? -(r.bestLeg ?? 999) : k === "name" ? r.name : r[k]);
    const sorted = [...rows].sort((a, b) => {
      const x = val(a, sortKey), y = val(b, sortKey);
      return typeof x === "string" ? x.localeCompare(y, "nb") : y - x;
    });
    return `<div class="table-wrap"><table class="stat-table" ${id ? `id="${id}"` : ""}>
      <thead><tr>${cols.map(([k, l, , cls]) => `<th scope="col" class="${cls === "l" ? "" : "num"} ${cls === "hide-sm" ? "hide-sm" : ""}"><button type="button" data-sort="${k}" aria-pressed="${k === sortKey}">${l}</button></th>`).join("")}</tr></thead>
      <tbody>${sorted.map((r) => `<tr>${cols.map(([k, , f, cls]) => (k === "name" ? f(r) : `<td class="num ${cls === "hide-sm" ? "hide-sm" : ""}">${f(r)}</td>`)).join("")}</tr>`).join("")}</tbody>
    </table></div>`;
  }

  function emptyResults(msg) {
    return `<div class="empty-state card-empty"><p>${msg}</p><p class="muted">Resultatene kommer fra nettbrettene klubben scorer på. Når en internturnering er ferdig og klubben har slått på publisering, vises plasseringer og statistikk her.</p></div>`;
  }

  async function initResults() {
    const root = $("#results-root");
    const home = $("#home-results");
    if (!root && !home) return;
    let data = null;
    try {
      data = await loadResults();
    } catch (e) {
      const msg = "Resultatene kunne ikke hentes akkurat nå.";
      if (root) root.innerHTML = emptyResults(msg);
      if (home) home.innerHTML = emptyResults(msg);
      return;
    }
    const tours = (data?.tournaments || []).filter((tr) => tr.stats?.length).sort((a, b) => b.date.localeCompare(a.date));
    if (!tours.length) {
      const msg = "Ingen resultater er publisert ennå.";
      if (root) root.innerHTML = emptyResults(msg);
      if (home) home.innerHTML = emptyResults(msg);
      return;
    }
    const years = [...new Set(tours.map((tr) => tr.date.slice(0, 4)))].sort().reverse();

    if (home) {
      const latest = tours.find((tr) => tr.finished) || tours[0];
      const season = aggregate(tours.filter((tr) => tr.date.startsWith(years[0])));
      home.innerHTML = `<div class="split">
        <div><h3>${esc(latest.name)} <span class="muted">· ${fmtDate(latest.date)}</span></h3>
          ${latest.finished ? podium(latest) : '<p class="live-pill">Pågår nå</p>'}
          <p><a href="resultater.html#t-${esc(latest.id)}">Hele resultatet og statistikken</a></p></div>
        <div><h3>Sesongen ${years[0]}</h3>${leaders(season)}</div></div>`;
    }
    if (!root) return;

    let year = years[0];
    let sortKey = "avg";
    const draw = () => {
      const ts = tours.filter((tr) => tr.date.startsWith(year));
      const players = aggregate(ts);
      const ranking = players.filter((p) => p.rankPts).sort((a, b) => b.rankPts - a.rankPts || (a.best ?? 99) - (b.best ?? 99) || b.avg - a.avg);
      root.innerHTML = `
        <div class="results-head">
          <div class="field"><label for="season">Sesong</label><select id="season">${years.map((y) => `<option ${y === year ? "selected" : ""}>${y}</option>`).join("")}</select></div>
          <p class="muted">${ts.length} turnering${ts.length === 1 ? "" : "er"} · sist oppdatert ${data.updated ? new Date(data.updated).toLocaleString("nb-NO", { dateStyle: "medium", timeStyle: "short" }) : "–"}</p>
        </div>
        <section aria-labelledby="lead-h"><h2 id="lead-h">Rekorder ${year}</h2>${leaders(players)}</section>
        <section class="section-block" aria-labelledby="rank-h">
          <h2 id="rank-h">Klubbranking ${year}</h2>
          ${ranking.length ? `<div class="table-wrap"><table>
            <thead><tr><th scope="col">Plass</th><th scope="col">Spiller</th><th scope="col" class="num">Poeng</th><th scope="col" class="num">Turneringer</th><th scope="col" class="num hide-sm">Beste plass</th><th scope="col" class="num">Snitt</th></tr></thead>
            <tbody>${ranking.map((p, i) => `<tr><td class="pos">${i + 1}</td><th scope="row">${esc(p.name)}</th><td class="num"><strong>${p.rankPts}</strong></td><td class="num">${p.tours}</td><td class="num hide-sm">${p.best ?? "–"}</td><td class="num">${num(p.avg)}</td></tr>`).join("")}</tbody>
          </table></div>
          <p class="muted-note">Poeng per turnering: 1. plass 25, 2. plass 20, 3. plass 16, 4. plass 13, 5.–8. plass 10, 9.–16. plass 6, ellers 3.</p>` : "<p>Ingen ferdige turneringer denne sesongen ennå.</p>"}
        </section>
        <section class="section-block" aria-labelledby="ps-h">
          <h2 id="ps-h">Spillerstatistikk ${year}</h2>
          ${statTable(players, { sortKey, id: "season-stats" })}
          <p class="muted-note">K = kamper, V = vunnet, F9 = snitt på de tre første rundene i hvert leg, H.utg. = høyeste utgang. Trykk på en kolonne for å sortere.</p>
        </section>
        <section class="section-block" aria-labelledby="tour-h">
          <h2 id="tour-h">Turneringer</h2>
          <div class="tour-list">${ts.map((tr) => `
            <details class="tour" id="t-${esc(tr.id)}">
              <summary><span class="tour-date">${fmtShort(tr.date)}</span><span class="tour-name">${esc(tr.name)}</span>
                <span class="tour-win">${tr.finished ? `Vinner: <strong>${esc(tr.standings[0])}</strong>` : '<span class="live-pill">Pågår</span>'}</span></summary>
              <div class="tour-body">
                ${tr.finished ? podium(tr) : ""}
                ${statTable(tr.stats.map((s) => ({ ...s, avg: avg(s.points, s.darts), f9: avg(s.f9Points, s.f9Darts) })), { sortKey: "avg" })}
                ${tr.finished && tr.standings.length > 3 ? `<h3>Alle plasseringer</h3><ol class="placings">${tr.standings.map((n) => `<li>${esc(n)}</li>`).join("")}</ol>` : ""}
              </div>
            </details>`).join("")}</div>
        </section>`;
      $("#season").addEventListener("change", (e) => { year = e.target.value; draw(); });
      $("#season-stats").addEventListener("click", (e) => {
        const b = e.target.closest("[data-sort]");
        if (b) { sortKey = b.dataset.sort; draw(); $("#season-stats").scrollIntoView({ block: "nearest" }); }
      });
      if (location.hash.startsWith("#t-")) {
        const el = document.getElementById(location.hash.slice(1));
        if (el) { el.open = true; el.scrollIntoView(); }
      }
    };
    draw();
  }

  /* ================================================================ */
  /* Oppstart                                                          */
  /* ================================================================ */

  async function main() {
    initHeader();
    initCalendarLinks();
    initResults();
    let club, cal, news;
    try {
      [club, cal, news] = await Promise.all([getJSON("innhold/klubb.json"), getJSON("innhold/terminliste.json"), getJSON("innhold/nyheter.json")]);
    } catch (e) {
      console.error(e);
      toast("Noe gikk galt da innholdet skulle lastes.");
      return;
    }
    const events = cal.arrangementer || [];
    renderClub(club);
    bindIcs(events);
    initCountdown(events);
    const homeEvents = $("#home-events");
    if (homeEvents) homeEvents.innerHTML = upcoming(events).slice(0, 5).map((e) => eventRow(e, { compact: true })).join("") || "<li><p>Ingen kommende arrangementer.</p></li>";
    initCalendarPage(events);
    initNews(news.nyheter || []);
    initOpen(club, events);
    const todo = hasTodo(JSON.stringify(club)) || events.some((e) => e.eksempel);
    const bar = $("#notice-bar");
    if (bar) bar.hidden = !todo;
  }

  main();
})();
