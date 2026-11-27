import { deals, SIGNALS, CHECKED, storeLink, pct, money } from "./deals.js";

const view = document.getElementById("view");
const state = { q: "", cat: "All", store: "All", minOff: 0, sort: "discount" };

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const checkedText = new Date(CHECKED).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";

function signalBox(d) {
  const s = SIGNALS[d.signal];
  return `<div class="signal ${d.signal}"><span class="sig-label">${esc(s.label)}.</span> ${esc(d.why)}</div>`;
}

function card(d) {
  return `<article class="card">
    <div class="card-top"><h2><a href="#/deal/${d.id}">${esc(d.name)}</a></h2><span class="pct-badge">-${pct(d)}%</span></div>
    <div class="meta"><span>Store <b>${esc(d.store)}</b></span><span>Category <b>${esc(d.cat)}</b></span></div>
    <div class="prices"><span class="now">${money(d.price)}</span><span class="was">${money(d.was)}</span><span class="save">Save ${money(d.was - d.price)}</span></div>
    ${signalBox(d)}
    <div class="card-foot">
      <span class="checked">Price checked ${checkedText}</span>
      <span><a class="detail-btn" href="#/deal/${d.id}">Details</a> &nbsp;<a class="store-btn" href="${storeLink(d)}" target="_blank" rel="noopener">See it at ${esc(d.store)}</a></span>
    </div>
  </article>`;
}

function filtered() {
  const q = state.q.trim().toLowerCase();
  let list = deals.filter((d) =>
    (state.cat === "All" || d.cat === state.cat) &&
    (state.store === "All" || d.store === state.store) &&
    pct(d) >= state.minOff &&
    (!q || (d.name + " " + d.store + " " + d.cat).toLowerCase().includes(q)));
  const by = {
    discount: (a, b) => pct(b) - pct(a),
    saving: (a, b) => (b.was - b.price) - (a.was - a.price),
    low: (a, b) => a.price - b.price,
    high: (a, b) => b.price - a.price,
    name: (a, b) => a.name.localeCompare(b.name),
  };
  return list.sort(by[state.sort] || by.discount);
}

function options(values, current) {
  return values.map((v) => `<option value="${esc(v)}"${v === current ? " selected" : ""}>${esc(v)}</option>`).join("");
}

function renderHome() {
  const cats = ["All", ...new Set(deals.map((d) => d.cat))].sort((a, b) => (a === "All" ? -1 : a.localeCompare(b)));
  const stores = ["All", ...new Set(deals.map((d) => d.store))].sort((a, b) => (a === "All" ? -1 : a.localeCompare(b)));
  const best = Math.max(...deals.map(pct));
  const totalSave = deals.reduce((s, d) => s + (d.was - d.price), 0);
  view.innerHTML = `
    <section class="hero">
      <h1>Real Black Friday deals, checked one by one</h1>
      <p>Black Friday is 27 November 2026 and Cyber Monday is 30 November. Every deal below was found and read by a person (with an AI agent doing the legwork) in a named source on 27 November 2026 — product, store, sale price, usual price and check time, plus an honest signal on whether the cut is real.</p>
      <div class="hero-stats"><span>${deals.length} checked deals</span><span>${stores.length - 1} stores</span><span>Up to ${best}% off</span><span>${money(Math.round(totalSave))} of listed savings</span><span>Checked ${checkedText}</span></div>
    </section>
    <form class="controls" id="controls">
      <label>Search deals<input id="f-q" type="search" placeholder="Try: Dyson, LEGO, TV, headphones" value="${esc(state.q)}"></label>
      <label>Category<select id="f-cat">${options(cats, state.cat)}</select></label>
      <label>Store<select id="f-store">${options(stores, state.store)}</select></label>
      <label>Minimum discount<select id="f-off">
        <option value="0"${state.minOff === 0 ? " selected" : ""}>Any discount</option>
        <option value="20"${state.minOff === 20 ? " selected" : ""}>20% or more</option>
        <option value="40"${state.minOff === 40 ? " selected" : ""}>40% or more</option>
        <option value="50"${state.minOff === 50 ? " selected" : ""}>50% or more</option>
      </select></label>
      <label>Sort by<select id="f-sort">
        <option value="discount"${state.sort === "discount" ? " selected" : ""}>Biggest discount</option>
        <option value="saving"${state.sort === "saving" ? " selected" : ""}>Biggest saving ($)</option>
        <option value="low"${state.sort === "low" ? " selected" : ""}>Price: low to high</option>
        <option value="high"${state.sort === "high" ? " selected" : ""}>Price: high to low</option>
        <option value="name"${state.sort === "name" ? " selected" : ""}>Name A-Z</option>
      </select></label>
    </form>
    <div id="results"></div>`;
  const draw = () => {
    const list = filtered();
    document.getElementById("results").innerHTML = `
      <div class="result-line"><strong>${list.length} of ${deals.length} deals</strong><span class="hint">Signal key: <a href="#/guide">how we judge a deal</a></span></div>
      ${list.length ? `<div class="grid">${list.map(card).join("")}</div>` : `<div class="empty"><h2>No deals match those filters</h2><p>Try a wider discount or clear the search.</p></div>`}`;
  };
  draw();
  document.getElementById("controls").addEventListener("input", (e) => {
    state.q = document.getElementById("f-q").value;
    state.cat = document.getElementById("f-cat").value;
    state.store = document.getElementById("f-store").value;
    state.minOff = Number(document.getElementById("f-off").value);
    state.sort = document.getElementById("f-sort").value;
    draw();
    e.preventDefault();
  });
  document.getElementById("controls").addEventListener("submit", (e) => e.preventDefault());
}

function renderDetail(id) {
  const d = deals.find((x) => x.id === id);
  if (!d) { view.innerHTML = `<div class="empty"><h1>Deal not found</h1><p><a href="#/">Back to all deals</a></p></div>`; return; }
  const s = SIGNALS[d.signal];
  view.innerHTML = `<a class="back" href="#/">&larr; All deals</a>
  <article class="detail">
    <div class="meta"><span>Store <b>${esc(d.store)}</b></span><span>Category <b>${esc(d.cat)}</b></span></div>
    <h1>${esc(d.name)}</h1>
    <div class="prices"><span class="now">${money(d.price)}</span><span class="was">${money(d.was)}</span><span class="pct-badge">-${pct(d)}%</span><span class="save">You save ${money(d.was - d.price)}</span></div>
    ${signalBox(d)}
    <p><b>Signal meaning:</b> ${esc(s.hint)}.</p>
    <p>${esc(d.note)}</p>
    <table>
      <tr><th>Sale price</th><td>${money(d.price)}</td></tr>
      <tr><th>Usual price</th><td>${money(d.was)}</td></tr>
      <tr><th>Discount</th><td>${pct(d)}% (${money(d.was - d.price)} off)</td></tr>
      <tr><th>Store</th><td>${esc(d.store)}</td></tr>
      <tr><th>Price checked</th><td>${checkedText}</td></tr>
      <tr><th>Where it was read</th><td>${esc(d.src)}</td></tr>
    </table>
    <p><a class="store-btn" href="${storeLink(d)}" target="_blank" rel="noopener">See it at ${esc(d.store)}</a></p>
    <p class="checked">Prices move during Black Friday week and stock runs out. Confirm the price on the store page before you buy.</p>
  </article>`;
  window.scrollTo(0, 0);
}

function renderGuide() {
  view.innerHTML = `<article class="guide">
    <h1>How we judge a deal</h1>
    <p>A big percentage is not the same as a good price. Every deal on Northlight carries one of five signals, with the evidence written next to it.</p>
    <div class="legend">
      ${Object.entries(SIGNALS).map(([k, v]) => `<div class="signal ${k}"><span class="sig-label">${esc(v.label)}.</span> ${esc(v.hint)}.</div>`).join("")}
    </div>
    <h2>Where prices come from</h2>
    <p>Each price was read on 27 November 2026 in a deals source that names the store — retailer Black Friday releases, store sale pages and dated roundups. The source is named on every deal page. Nothing here is guessed: if no source showed a product, store and price, it is not on the board.</p>
    <h2>Before you buy</h2>
    <p>Check the price at checkout, watch for delivery and installation fees on big items, and be wary of a &ldquo;was&rdquo; price the store may never have charged. When in doubt, the sale price itself — not the percentage — is the number to judge.</p>
    <p><a href="#/">&larr; Back to the deals</a></p>
  </article>`;
  window.scrollTo(0, 0);
}

function route() {
  const h = location.hash || "#/";
  if (h.startsWith("#/deal/")) renderDetail(decodeURIComponent(h.slice(7)));
  else if (h === "#/guide") renderGuide();
  else renderHome();
}
window.addEventListener("hashchange", route);
route();
