#!/usr/bin/env node
/**
 * MCP Token Doctor — Automated Catalog Validation, Deprecation Pruning & Sync Pipeline
 * Zero external dependencies. Safe for offline CI and weekly GitHub Actions updates.
 *
 * Usage:
 *   node scripts/sync-catalog.mjs --check
 *   node scripts/sync-catalog.mjs --prune
 *   node scripts/sync-catalog.mjs --prune --overrides scripts/catalog-overrides.json
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isEntryActive, getTodayIso } from "../site/js/catalog-loader.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DEFAULT_CATALOG_PATH = path.join(ROOT, "site", "data", "catalog.json");
const DEFAULT_SITEMAP_PATH = path.join(ROOT, "site", "sitemap.xml");

export function validateCatalog(catalog, todayIso = getTodayIso()) {
  const errors = [];
  const warnings = [];

  if (!catalog || typeof catalog !== "object") {
    return { ok: false, errors: ["Catalog must be a JSON object"], warnings };
  }

  if (!catalog.updatedAt || !/^\d{4}-\d{2}-\d{2}$/.test(catalog.updatedAt)) {
    errors.push("updatedAt must be YYYY-MM-DD");
  } else {
    const maxStaleDays = Number(catalog.maxStaleDays || 90);
    const diffDays = Math.floor(
      (Date.parse(todayIso) - Date.parse(catalog.updatedAt)) / (1000 * 60 * 60 * 24)
    );
    if (diffDays > maxStaleDays) {
      warnings.push(`Catalog updatedAt (${catalog.updatedAt}) is ${diffDays} days old (> ${maxStaleDays})`);
    }
  }

  const modelEntries = Object.entries(catalog.models || {});
  if (modelEntries.length === 0) {
    errors.push("Catalog must contain at least 1 active model");
  }
  for (const [key, m] of modelEntries) {
    if (!isEntryActive(m, todayIso)) {
      errors.push(`Deprecated/expired model still present: ${key}`);
    }
    if (!m.name || typeof m.inputPer1M !== "number" || typeof m.cachedInputPer1M !== "number" || typeof m.outputPer1M !== "number") {
      errors.push(`Model ${key} has missing/invalid numeric pricing fields`);
    } else {
      if (m.inputPer1M <= 0 || m.outputPer1M <= 0 || m.cachedInputPer1M < 0) {
        errors.push(`Model ${key} has non-positive pricing`);
      }
      if (m.cachedInputPer1M > m.inputPer1M) {
        errors.push(`Model ${key} cachedInputPer1M (${m.cachedInputPer1M}) > inputPer1M (${m.inputPer1M})`);
      }
    }
  }

  const subs = catalog.subscriptions || [];
  if (subs.length === 0) {
    errors.push("Catalog must contain at least 1 active subscription plan");
  }
  const seenSubIds = new Set();
  for (const s of subs) {
    if (!s.id || !s.name) errors.push("Subscription missing id or name");
    if (seenSubIds.has(s.id)) errors.push(`Duplicate subscription id: ${s.id}`);
    seenSubIds.add(s.id);
    if (!isEntryActive(s, todayIso)) {
      errors.push(`Deprecated/expired subscription still present: ${s.id}`);
    }
    if (typeof s.monthlyUsd !== "number" || s.monthlyUsd <= 0 || typeof s.maxTurnsPerMonth !== "number" || s.maxTurnsPerMonth <= 0) {
      errors.push(`Subscription ${s.id} has invalid monthlyUsd or maxTurnsPerMonth`);
    }
  }

  const mcpEntries = Object.entries(catalog.mcpServers || {});
  if (mcpEntries.length === 0) {
    errors.push("Catalog must contain at least 1 active MCP server");
  }
  for (const [key, srv] of mcpEntries) {
    if (!isEntryActive(srv, todayIso)) {
      errors.push(`Deprecated/expired MCP server still present: ${key}`);
    }
    if (!srv.label || typeof srv.tools !== "number" || srv.tools <= 0 || typeof srv.tokens !== "number" || srv.tokens <= 0) {
      errors.push(`MCP server ${key} has invalid label/tools/tokens`);
    }
    if (!srv.tipEn || !srv.tipKo) {
      errors.push(`MCP server ${key} missing tipEn or tipKo`);
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

export function pruneAndMergeCatalog(rawCatalog, overrides = null, todayIso = getTodayIso()) {
  const merged = structuredClone(rawCatalog);
  const pruned = { models: [], subscriptions: [], mcpServers: [] };
  const updated = { models: [], subscriptions: [], mcpServers: [] };

  if (overrides && typeof overrides === "object") {
    for (const [key, patch] of Object.entries(overrides.models || {})) {
      merged.models[key] = { ...(merged.models[key] || {}), ...patch, lastVerified: todayIso };
      updated.models.push(key);
    }
    for (const subPatch of overrides.subscriptions || []) {
      const idx = merged.subscriptions.findIndex((s) => s.id === subPatch.id);
      if (idx >= 0) {
        merged.subscriptions[idx] = { ...merged.subscriptions[idx], ...subPatch, lastVerified: todayIso };
      } else {
        merged.subscriptions.push({ status: "active", deprecatedAt: null, ...subPatch, lastVerified: todayIso });
      }
      updated.subscriptions.push(subPatch.id);
    }
    for (const [key, patch] of Object.entries(overrides.mcpServers || {})) {
      merged.mcpServers[key] = { ...(merged.mcpServers[key] || {}), ...patch, lastVerified: todayIso };
      updated.mcpServers.push(key);
    }
  }

  // Prune deprecated/expired models
  const nextModels = {};
  for (const [key, m] of Object.entries(merged.models || {})) {
    if (!isEntryActive(m, todayIso)) {
      pruned.models.push(key);
    } else {
      nextModels[key] = m;
    }
  }
  merged.models = nextModels;

  // Prune deprecated/expired subscriptions & sort by monthlyUsd asc
  const nextSubs = [];
  for (const s of merged.subscriptions || []) {
    if (!isEntryActive(s, todayIso)) {
      pruned.subscriptions.push(s.id);
    } else {
      nextSubs.push(s);
    }
  }
  nextSubs.sort((a, b) => a.monthlyUsd - b.monthlyUsd || a.maxTurnsPerMonth - b.maxTurnsPerMonth);
  merged.subscriptions = nextSubs;

  // Prune deprecated/expired MCP servers
  const nextServers = {};
  for (const [key, srv] of Object.entries(merged.mcpServers || {})) {
    if (!isEntryActive(srv, todayIso)) {
      pruned.mcpServers.push(key);
    } else {
      nextServers[key] = srv;
    }
  }
  merged.mcpServers = nextServers;

  const changed =
    pruned.models.length > 0 ||
    pruned.subscriptions.length > 0 ||
    pruned.mcpServers.length > 0 ||
    updated.models.length > 0 ||
    updated.subscriptions.length > 0 ||
    updated.mcpServers.length > 0;

  if (changed) {
    merged.updatedAt = todayIso;
  }

  return { catalog: merged, changed, pruned, updated };
}

function syncSitemapLastmod(sitemapPath, dateIso) {
  if (!fs.existsSync(sitemapPath)) return false;
  const orig = fs.readFileSync(sitemapPath, "utf8");
  const next = orig.replace(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g, `<lastmod>${dateIso}</lastmod>`);
  if (next !== orig) {
    fs.writeFileSync(sitemapPath, next, "utf8");
    return true;
  }
  return false;
}

function parseCliArgs(argv) {
  const opts = { check: false, prune: false, overrides: null, today: getTodayIso() };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--check") opts.check = true;
    else if (a === "--prune") opts.prune = true;
    else if (a === "--overrides" && argv[i + 1]) opts.overrides = argv[++i];
    else if (a === "--today" && argv[i + 1]) opts.today = argv[++i];
  }
  if (!opts.check && !opts.prune) opts.check = true;
  return opts;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opts = parseCliArgs(process.argv.slice(2));
  const raw = JSON.parse(fs.readFileSync(DEFAULT_CATALOG_PATH, "utf8"));
  let current = raw;
  let report = { mode: opts.prune ? "prune" : "check", today: opts.today };

  if (opts.prune) {
    let overrides = null;
    if (opts.overrides && fs.existsSync(opts.overrides)) {
      overrides = JSON.parse(fs.readFileSync(opts.overrides, "utf8"));
    }
    const res = pruneAndMergeCatalog(raw, overrides, opts.today);
    current = res.catalog;
    report.changed = res.changed;
    report.pruned = res.pruned;
    report.updated = res.updated;
    if (res.changed) {
      fs.writeFileSync(DEFAULT_CATALOG_PATH, JSON.stringify(current, null, 2) + "\n", "utf8");
      report.sitemapSynced = syncSitemapLastmod(DEFAULT_SITEMAP_PATH, current.updatedAt);
    }
  }

  const validation = validateCatalog(current, opts.today);
  report.validation = validation;
  console.log(JSON.stringify(report, null, 2));
  process.exit(validation.ok ? 0 : 1);
}
