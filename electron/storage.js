// Persistence: sessions live in sesiones.csv (opens in Excel / Numbers), everything else
// (settings, saved videos, groups and their to-do lists, the session in progress) in ajustes.json.
const fs = require("fs");
const path = require("path");

const HEADER = ["inicio", "fin", "segundos", "pomodoros", "nota", "grupo", "completadas"];
const BOM = "﻿";

const field = v => { const s = String(v ?? ""); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
function toCsv(sessions) {
  const rows = sessions.map(r =>
    [new Date(r.t0).toISOString(), new Date(r.t1).toISOString(), r.s, r.n, r.note || "", r.tag || "", (r.done || []).join("\n")].map(field).join(","));
  return BOM + [HEADER.join(","), ...rows].join("\n") + "\n";
}

function parseCsv(text) {
  const rows = [];
  let row = [], cur = "", q = false;
  text = text.replace(/^﻿/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cur); cur = "";
      if (row.some(x => x !== "")) rows.push(row);
      row = [];
    } else cur += c;
  }
  row.push(cur);
  if (row.some(x => x !== "")) rows.push(row);
  return rows;
}
function fromCsv(text) {
  return parseCsv(text).slice(1).map(r => ({
    t0: Date.parse(r[0]), t1: Date.parse(r[1]), s: +r[2] || 0, n: +r[3] || 0, note: r[4] || "",
    tag: r[5] || "", done: r[6] ? r[6].split("\n").filter(Boolean) : [],
  })).filter(r => !isNaN(r.t0) && !isNaN(r.t1));
}

const readJson = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };
// write to a temp file first so a crash mid-write can't corrupt the data
function writeAtomic(file, text) {
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);
}

function createStorage(dir) {
  const settingsFile = path.join(dir, "ajustes.json");
  const csvFile = path.join(dir, "sesiones.csv");
  const legacyFile = path.join(dir, "pomo-data.json");   // earlier single-file format
  let lastCsv = null;

  return {
    // -> one object (sessions under "pomo-sessions"), or null when nothing was ever saved
    load() {
      let d = readJson(settingsFile) || readJson(legacyFile);
      let csv = null;
      try { csv = fs.readFileSync(csvFile, "utf8"); } catch {}
      if (!d && csv == null) return null;
      d = d || {};
      if (csv != null) { d["pomo-sessions"] = fromCsv(csv); lastCsv = csv; }
      return d;
    },
    save(d) {
      fs.mkdirSync(dir, { recursive: true });
      const { "pomo-sessions": sessions, ...rest } = d;
      writeAtomic(settingsFile, JSON.stringify(rest));
      const csv = toCsv(sessions || []);
      if (csv !== lastCsv) { writeAtomic(csvFile, csv); lastCsv = csv; }
    },
  };
}

module.exports = { createStorage, toCsv, fromCsv };
