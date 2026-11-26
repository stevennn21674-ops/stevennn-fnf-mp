#!/usr/bin/env node
/**
 * Stevennn FNF Multiplayer — hosted HTTP API
 *
 * The V-Slice mod talks to this server with simple GET/POST:
 *   GET  /ping
 *   GET  /kv/<key>     → stored JSON, or 404
 *   POST /kv/<key>     → body is JSON (or the text "null" to delete)
 *
 * Those keys already hold accounts (hashed passwords), login tokens,
 * friends lists, rooms, votes, live scores and results. The mod
 * runs the match/vote timer itself; this server is the shared store
 * so everyone on wifi can see the same data.
 *
 * Persistence: in-memory + a JSON file (DATA_FILE, default ./data.json).
 * Render's free disk is ephemeral, so accounts may reset when the
 * service sleeps, restarts, or is redeployed. To keep data across
 * restarts, set STORE_URL to a free public JSON slot, for example:
 *   STORE_URL=https://abholer.link/kv/snfnfmpV2/stevennn-server-dump
 */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = parseInt(process.env.PORT || "3000", 10);
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, "data.json");
const STORE_URL = process.env.STORE_URL || "";

/** @type {Record<string, any>} */
let store = Object.create(null);
let saveTimer = null;

function log(...args) {
  console.log(new Date().toISOString(), ...args);
}

function loadFile() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") store = parsed;
      log("Loaded", Object.keys(store).length, "keys from", DATA_FILE);
    }
  } catch (e) {
    log("Could not read", DATA_FILE, e.message);
  }
}

function saveFile() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(store), "utf8");
  } catch (e) {
    log("Could not write", DATA_FILE, e.message);
  }
}

function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveFile();
    if (STORE_URL) saveRemote();
  }, 400);
}

function loadRemote() {
  if (!STORE_URL) return Promise.resolve();
  return fetch(STORE_URL, { method: "GET" })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (data && typeof data === "object" && !Array.isArray(data)) {
        store = data;
        saveFile();
        log("Loaded remote store from STORE_URL,", Object.keys(store).length, "keys");
      }
    })
    .catch((e) => log("STORE_URL load failed:", e.message));
}

function saveRemote() {
  if (!STORE_URL) return;
  const body = JSON.stringify(store);
  fetch(STORE_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain", "User-Agent": "stevennn-fnf-mp-server/1.0" },
    body,
  }).catch((e) => log("STORE_URL save failed:", e.message));
}

function send(res, status, body, type) {
  const data = typeof body === "string" ? body : JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": type || "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,User-Agent",
    "Cache-Control": "no-store",
  });
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > 1024 * 1024) {
        reject(new Error("body too large"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function safeKey(raw) {
  const k = String(raw || "").replace(/^\//, "");
  if (!k || k.length > 200) return "";
  if (!/^[A-Za-z0-9._-]+$/.test(k)) return "";
  return k;
}

async function handle(req, res) {
  const url = new URL(req.url || "/", "http://localhost");
  const method = (req.method || "GET").toUpperCase();
  const parts = url.pathname.split("/").filter(Boolean);

  if (method === "OPTIONS") {
    send(res, 204, "");
    return;
  }

  if ((parts.length === 1 && parts[0] === "ping") || url.pathname === "/") {
    send(res, 200, { ok: true, t: Date.now(), keys: Object.keys(store).length });
    return;
  }

  if (parts[0] === "kv" && parts[1]) {
    const key = safeKey(parts.slice(1).join("_"));
    if (!key) {
      send(res, 400, { error: "bad key" });
      return;
    }
    if (method === "GET") {
      if (!Object.prototype.hasOwnProperty.call(store, key)) {
        send(res, 404, { error: "not found" });
        return;
      }
      send(res, 200, store[key]);
      return;
    }
    if (method === "POST" || method === "PUT" || method === "PATCH") {
      const raw = await readBody(req);
      if (raw === "null" || raw === "") {
        delete store[key];
        scheduleSave();
        send(res, 200, { ok: true, deleted: true });
        return;
      }
      let value;
      try {
        value = JSON.parse(raw);
      } catch (e) {
        send(res, 400, { error: "invalid json" });
        return;
      }
      if (method === "PATCH" && store[key] && typeof store[key] === "object" && typeof value === "object" && value) {
        store[key] = Object.assign({}, store[key], value);
      } else {
        store[key] = value;
      }
      scheduleSave();
      send(res, 200, { ok: true });
      return;
    }
    if (method === "DELETE") {
      delete store[key];
      scheduleSave();
      send(res, 200, { ok: true, deleted: true });
      return;
    }
  }

  send(res, 404, { error: "not found" });
}

loadFile();
loadRemote().finally(() => {
  const server = http.createServer((req, res) => {
    handle(req, res).catch((e) => {
      log("error", e.message);
      if (!res.headersSent) send(res, 500, { error: "server error" });
    });
  });
  server.listen(PORT, "0.0.0.0", () => {
    log("Stevennn FNF Multiplayer server listening on port", PORT);
  });
});
