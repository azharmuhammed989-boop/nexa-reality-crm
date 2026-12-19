"use strict";
const $ = (selector) => document.querySelector(selector);
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
const paths = {
  Dashboard: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  Leads:
    "M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 4a4 4 0 0 1 0 7m1 4q4 1 4 6",
  Properties: "M2 21h20M4 21V4l11-2v19m0-13h5v13M8 7h3m-3 5h3m-3 5h3",
  "Follow-ups": "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5",
  Backup: "M3 6c0-5 18-5 18 0s-18 5-18 0v12c0 5 18 5 18 0V6M3 12c0 5 18 5 18 0",
  plus: "M12 5v14M5 12h14",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  x: "M6 6l12 12M6 18 18 6",
  next: "M9 6l6 6-6 6",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
  download: "M12 2v13m-5-5 5 5 5-5M3 16v5h18v-5",
};
const icon = (key) =>
  `<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
const pages = ["Dashboard", "Leads", "Properties", "Follow-ups", "Backup"];
const key = "nexa-reality.v1";
const empty = () => ({ version: 1, leads: [], properties: [] });
let demo = CRM.demo(),
  live = empty(),
  sample = true,
  blocked = false;
try {
  const raw = localStorage.getItem(key);
  if (raw !== null) {
    live = CRM.validate(JSON.parse(raw));
    sample = false;
  }
} catch {
  blocked = true;
}
const data = () => (sample ? demo : live);
let page = pages[0],
  query = "",
  deal = "",
  statusFilter = "",
  today = CRM.day(),
  timer;
const dialog = $("dialog");
function notify(text) {
  clearTimeout(timer);
  $("#toast").textContent = text;
  timer = setTimeout(() => ($("#toast").textContent = ""), 3400);
}
function commit(next) {
  try {
    CRM.validate(next);
    if (sample) demo = next;
    else {
      localStorage.setItem(key, JSON.stringify(next));
      live = next;
    }
  } catch (e) {
    alert(
      e.message.startsWith("Invalid Nexa")
        ? e.message
        : "Save failed. Check browser storage and available space.",
    );
    return false;
  }
  dialog.close();
  render();
  return true;
}
const money = (row) =>
  row.amount
    ? "₹" +
      Number(row.amount).toLocaleString("en-IN") +
      (row.deal === "Rental" ? "/mo" : "")
    : "—";
const pretty = (date) =>
  new Date(date + "T12:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(date.slice(0, 4) !== today.slice(0, 4) ? { year: "numeric" } : {}),
  });
const dateLabel = (due) =>
  due === today ? "Today" : due === CRM.day(1) ? "Tomorrow" : pretty(due);
function avatar(name) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => Array.from(w)[0])
    .join("");
  return `<span class="avatar a${name.charCodeAt(0) % 5}">${esc(initials.toUpperCase())}</span>`;
}
const options = (list, selected) =>
  list
    .map(
      (x) => `<option ${selected === x ? "selected" : ""}>${esc(x)}</option>`,
    )
    .join("");
const badge = (row) => {
  const s = row.stage || row.status;
  return `<span class="badge b${[...CRM.stages, ...CRM.availability].indexOf(s)}">${s}</span>`;
};
function navigate(next) {
  page = next;
  query = deal = statusFilter = "";
  render();
  window.scrollTo(0, 0);
}
function render() {
  today = CRM.day();
  const { leads, properties } = data();
  const pending = CRM.queue(leads);
  const urgent = pending.filter((l) => l.due <= today).length;
  $("#menu").innerHTML = pages
    .map(
      (p) =>
        `<button data-page="${p}" ${page === p ? 'aria-current="page"' : ""}>${icon(p)}${p}${p === pages[3] && urgent ? `<small>${urgent}</small>` : ""}</button>`,
    )
    .join("");
  $("#mode").innerHTML = sample
    ? "<b>Demo workspace</b>Fictional data · Temporary"
    : "<b>My workspace</b>Saved in this browser";
  const switchLabel = sample ? "Use my workspace" : "Explore demo";
  $("#switch").textContent = switchLabel;
  $("#mobileMode").innerHTML =
    `<span>${sample ? "Demo · Fictional data" : "Local workspace"}</span><button class="link" data-switch>${switchLabel}</button>`;
  $("#storage").textContent = blocked
    ? "Local storage unavailable or unreadable. Demo only. Existing data was not overwritten."
    : sample
      ? "Fictional demo · Changes reset on reload. Switch to your workspace to save records."
      : "Stored only in this browser · Export backups regularly.";
  $("#date").textContent = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  $("#title").textContent = page;
  $("#add").hidden = page === pages[4];
  $("#add").innerHTML =
    icon("plus") + (page === "Properties" ? "Add property" : "Add lead");
  if (page === "Dashboard") {
    const active = leads.filter(CRM.active);
    const sale = active.filter((l) => l.deal === "Sale").length;
    const available = properties.filter((p) => p.status === "Available");
    const late = pending.filter((l) => l.due < today).length;
    const metric = (target, label, count, caption, style) => `
      <button data-page="${target}" class="metric ${style}">
        <span>${icon(target)}${label}</span><strong>${count}</strong><span>${caption}</span>
      </button>`;
    $("#content").innerHTML = `<section class="stats">
      ${metric("Leads", "Active leads", active.length, sale + " sale &nbsp;·&nbsp; " + (active.length - sale) + " rental", "hero")}
      ${metric("Follow-ups", "Follow-ups due", urgent, urgent - late + " today &nbsp;·&nbsp; <em>" + late + " overdue</em>", "amber")}
      ${metric("Properties", "Available properties", available.length, properties.length + " total listings", "mint")}
    </section><section class="panels">
      <div class="card"><div class="top"><h2>Recent leads</h2>${view("Leads")}</div>${rows(leads.slice(0, 6), false, true)}</div>
      <div class="card"><div class="top"><h2>Follow-ups</h2>${view("Follow-ups")}</div>${tasks(pending.slice(0, 5))}</div>
    </section>`;
  } else if (page === "Backup") {
    $("#content").innerHTML =
      `<section class="card info"><h2>${sample ? "Demo" : "Workspace"} backup</h2>
      <p>${leads.length} leads and ${properties.length} properties. Export a private JSON copy to transfer or restore your records. This file includes contact details and notes in plain text. Keep it out of public repositories.</p>
      <button id="export">${icon("download")}Download backup</button><hr>
      <h2>Restore from a backup</h2><p>Restore replaces all records in this ${sample ? "temporary demo" : "workspace"}. Save a backup first.</p>
      <label>Choose a Nexa JSON file<input type="file" id="import" accept=".json,application/json"></label>
      <hr><h2>Where is my data?</h2><p>Your workspace uses this browser’s local storage. Clearing site data, using private browsing, or changing devices can leave you without your records. There is no cloud sync. Reminders appear inside the app only.</p></section>`;
    $("#export").onclick = download;
    $("#import").onchange = restore;
  } else {
    const prop = page === "Properties",
      follow = page === "Follow-ups";
    $("#content").innerHTML = `<section class="card"><div class="filters">
      <label class="search">${icon("search")}<input type="search" aria-label="Search" placeholder="Search by name, area, phone…" value="${esc(query)}"></label>
      <select aria-label="Transaction" id="deal"><option value="">Sale &amp; rental</option>${options(CRM.deals, deal)}</select>
      <select aria-label="Filter status" id="status"><option value="">${follow ? "All dates" : prop ? "All statuses" : "All stages"}</option>${options(follow ? ["Overdue", "Today", "Upcoming"] : prop ? CRM.availability : CRM.stages, statusFilter)}</select>
    </div><div id="results"></div></section>`;
    $(".search input").oninput = (e) => {
      query = e.target.value;
      filter();
    };
    $("#deal").onchange = (e) => {
      deal = e.target.value;
      filter();
    };
    $("#status").onchange = (e) => {
      statusFilter = e.target.value;
      filter();
    };
    filter();
  }
}
function view(target) {
  return `<button class="link" data-page="${target}">View all ${icon("arrow")}</button>`;
}
function filter() {
  const prop = page === "Properties",
    follow = page === "Follow-ups";
  const list = prop
    ? data().properties
    : follow
      ? CRM.queue(data().leads)
      : data().leads;
  const selected = list.filter((row) => {
    const field = follow
      ? row.due < today
        ? "Overdue"
        : row.due === today
          ? "Today"
          : "Upcoming"
      : row.stage || row.status;
    return (
      (!deal || row.deal === deal) &&
      (!statusFilter || field === statusFilter) &&
      [row.name, row.phone, row.location, row.type, row.notes, row.owner || ""]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    );
  });
  $("#results").innerHTML = follow
    ? tasks(selected, true)
    : rows(selected, prop);
}
function rows(list, prop, compact = false) {
  if (!list.length)
    return '<p class="empty">No matching records. Add one or change the filters.</p>';
  return `<div class="records ${compact ? "compact" : ""}">
    <div class="row headings"><span>${prop ? "Property" : "Client"}</span><span>Requirement</span><span>${prop ? "Price" : "Budget"}</span><span>${prop ? "Status" : "Stage"}</span>${compact ? "" : "<span>" + (prop ? "Owner" : "Follow-up") + "</span>"}<i></i></div>
    ${list
      .map(
        (r) => `<button class="row" data-edit="${r.id}">
      <span class="identity">${prop ? '<span class="avatar a3">' + icon("Properties") + "</span>" : avatar(r.name)}<span><b>${esc(r.name)}</b><small>${esc(r.location)}</small></span></span>
      <span class="kind">${r.type}<small>${r.deal}</small></span>
      <span class="amount">${money(r)}</span>${badge(r)}
      ${compact ? "" : prop ? `<span class="extra">${esc(r.owner || "—")}</span>` : `<span class="extra ${CRM.active(r) && r.due && r.due < today ? "late" : ""}">${CRM.active(r) && r.due ? dateLabel(r.due) : "—"}</span>`}
      ${icon("next")}</button>`,
      )
      .join("")}</div>`;
}
function tasks(list, full = false) {
  if (!list.length)
    return '<p class="empty">No follow-ups here. Set a date on an active lead to schedule one.</p>';
  return list
    .map(
      (
        l,
      ) => `<button class="task" data-edit="${l.id}"><span class="bubble">${icon("clock")}</span>
    <span class="taskname"><b>${esc(l.name)}</b><small>${esc(l.location)} · ${l.deal}</small></span>
    ${full ? `<span class="note">${esc(l.notes)}</span>` : ""}
    <span class="when ${l.due < today ? "late" : l.due === today ? "now" : ""}">${l.due < today ? "Overdue" : dateLabel(l.due)}${l.due < today ? "<small>" + pretty(l.due) + "</small>" : ""}</span>
  </button>`,
    )
    .join("");
}
function editor(id) {
  const prop = id
    ? data().properties.some((p) => p.id === id)
    : page === "Properties";
  const group = prop ? "properties" : "leads";
  const record = data()[group].find((r) => r.id === id) || {
    deal: deal || "Sale",
  };
  const input = (key, label, attrs = "") =>
    `<label>${label}<input name="${key}" maxlength="120" value="${esc(record[key] || "")}" ${attrs}></label>`;
  const select = (key, label, list) =>
    `<label>${label}<select name="${key}">${options(list, record[key])}</select></label>`;
  dialog.innerHTML = `<form autocomplete="off">
    <div class="top"><h2 id="dialogTitle">${id ? "Edit" : "Add"} ${prop ? "property" : "lead"}${sample ? " · Demo" : ""}</h2>
    <button type="button" class="link" aria-label="Close" id="close">${icon("x")}</button></div>
    <div class="fields">
      ${input("name", prop ? "Property name *" : "Client name *", "required")}
      ${input("location", "Location *", "required")}
      ${select("deal", "Transaction", CRM.deals)}
      ${select("type", "Property type", CRM.types)}
      ${input("amount", '<span id="currency"></span>', 'inputmode="numeric" pattern="[0-9]{1,12}" title="Use up to 12 digits without commas"')}
      ${prop ? select("status", "Availability", CRM.availability) : select("stage", "Stage", CRM.stages)}
      ${prop ? input("owner", "Owner name") : input("due", "Follow-up date", 'type="date" min="1000-01-01" max="9999-12-31"')}
      ${input("phone", prop ? "Owner phone" : "Client phone", 'type="tel"')}
      ${
        prop
          ? ""
          : `<label class="wide">Linked property<select name="property"><option value="">No property linked</option>
        ${data()
          .properties.map(
            (p) =>
              `<option value="${p.id}" ${record.property === p.id ? "selected" : ""}>${esc(p.name)} · ${esc(p.location)} · ${p.deal} · ${p.status}</option>`,
          )
          .join("")}</select></label>`
      }
      <label class="wide">Notes<textarea name="notes" rows="3" maxlength="2000">${esc(record.notes || "")}</textarea></label>
    </div><div class="actions">${id ? '<button type="button" id="remove">Delete</button>' : ""}
      ${id && !prop && record.due && CRM.active(record) ? '<button class="light" type="button" id="done">Complete follow-up</button>' : ""}
      <button>Save ${prop ? "property" : "lead"}</button>
    </div></form>`;
  const form = $("dialog form");
  const fields = form.elements;
  fields.deal.onchange = () => {
    $("#currency").textContent =
      (prop ? "Asking price" : "Budget") +
      (fields.deal.value === "Rental" ? " (₹/month)" : " (₹)");
  };
  fields.deal.onchange();
  $("#close").onclick = () => dialog.close();
  if ($("#done"))
    $("#done").onclick = () => {
      fields.due.value = "";
      form.requestSubmit();
    };
  if (id)
    $("#remove").onclick = () => {
      const linked = prop && data().leads.some((l) => l.property === id);
      if (
        !confirm(
          "Delete " +
            record.name +
            "?" +
            (linked ? " Linked leads will be kept without this property." : ""),
        )
      )
        return;
      const next = structuredClone(data());
      if (prop) CRM.unlink(next, id);
      else next.leads = next.leads.filter((l) => l.id !== id);
      if (commit(next)) notify("Record deleted");
    };
  form.onsubmit = (e) => {
    e.preventDefault();
    const row = Object.fromEntries(
      [...new FormData(form)].map(([k, v]) => [k, v.trim()]),
    );
    if (!row.name || !row.location)
      return alert("Name and location are required.");
    row.id =
      id ||
      Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) =>
        x.toString(16),
      ).join("-");
    const next = structuredClone(data());
    if (id) next[group][next[group].findIndex((r) => r.id === id)] = row;
    else next[group].unshift(row);
    if (commit(next))
      notify(sample ? "Updated in demo" : "Saved in this browser");
  };
  dialog.showModal();
}
function download() {
  const a = document.createElement("a");
  a.download =
    "nexa-" + (sample ? "demo" : "backup") + "-" + CRM.day() + ".json";
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data(), null, 2)], { type: "application/json" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function restore(e) {
  const file = e.target.files[0];
  if (!file) return;
  const target = data();
  e.target.value = "";
  try {
    if (file.size > 10000000) return alert("Choose a backup under 10 MB.");
    const next = CRM.validate(JSON.parse(await file.text()));
    if (target !== data()) return;
    if (
      confirm(
        "Replace all " +
          (sample ? "demo" : "workspace") +
          " records with " +
          next.leads.length +
          " leads and " +
          next.properties.length +
          " properties?",
      ) &&
      commit(next)
    )
      notify("Backup restored");
  } catch {
    alert("Invalid backup. Your records are unchanged.");
  }
}
function switchMode() {
  if (blocked)
    return alert("Local storage unavailable or unreadable. No changes made.");
  if (sample) {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) live = CRM.validate(JSON.parse(raw));
      else localStorage.setItem(key, JSON.stringify(live));
    } catch {
      return alert("Cannot access your workspace. No changes made.");
    }
  }
  sample = !sample;
  navigate("Dashboard");
}
$("#switch").onclick = switchMode;
$("#add").onclick = () => editor();
document.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  if (btn.dataset.page) navigate(btn.dataset.page);
  if (btn.dataset.edit) editor(btn.dataset.edit);
  if (btn.hasAttribute("data-switch")) switchMode();
});
window.addEventListener("storage", (e) => {
  if (e.key !== key && e.key !== null) return;
  if (dialog.open) dialog.close();
  try {
    const raw = localStorage.getItem(key);
    live = raw === null ? empty() : CRM.validate(JSON.parse(raw));
  } catch {
    sample = true;
    blocked = true;
  }
  render();
  notify("Workspace changed in another tab. Review before editing.");
});
setInterval(() => {
  if (today !== CRM.day() && !dialog.open) render();
}, 30000);
render();
