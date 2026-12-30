/**
 * Catalog Loader & Runtime Freshness Guard
 * Loads site/data/catalog.json and automatically filters out deprecated/expired entries.
 */

const INACTIVE_STATUSES = new Set(["deprecated", "archived", "removed", "discontinued"]);

export function getTodayIso(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function isEntryActive(entry, todayIso = getTodayIso()) {
  if (!entry || typeof entry !== "object") return false;
  const status = String(entry.status || "active").toLowerCase();
  if (INACTIVE_STATUSES.has(status)) return false;
  if (entry.deprecatedAt && String(entry.deprecatedAt) <= todayIso) return false;
  if (entry.expiresAt && String(entry.expiresAt) <= todayIso) return false;
  return true;
}

export function filterActiveCatalog(rawCatalog, todayIso = getTodayIso()) {
  if (!rawCatalog || typeof rawCatalog !== "object") {
    return null;
  }

  const models = {};
  for (const [key, val] of Object.entries(rawCatalog.models || {})) {
    if (isEntryActive(val, todayIso)) {
      models[key] = val;
    }
  }

  const subscriptions = (rawCatalog.subscriptions || []).filter((plan) =>
    isEntryActive(plan, todayIso)
  );

  const mcpServers = {};
  for (const [key, val] of Object.entries(rawCatalog.mcpServers || {})) {
    if (isEntryActive(val, todayIso)) {
      mcpServers[key] = val;
    }
  }

  return {
    schemaVersion: rawCatalog.schemaVersion || "1.0.0",
    updatedAt: rawCatalog.updatedAt || todayIso,
    maxStaleDays: Number(rawCatalog.maxStaleDays || 90),
    models,
    subscriptions,
    mcpServers
  };
}

export async function loadCatalog(url = "./data/catalog.json", todayIso = getTodayIso()) {
  try {
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) return null;
    const raw = await res.json();
    return filterActiveCatalog(raw, todayIso);
  } catch {
    return null;
  }
}
