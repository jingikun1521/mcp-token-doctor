import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  SAMPLE_PRESETS,
  parseMcpConfig,
  diagnoseMcp,
  convertMcpConfig,
  applyMcpCatalog,
  KNOWN_MCP_SERVERS
} from "../site/js/mcp-engine.js";
import {
  calculateCodingEconomics,
  applyPricingCatalog,
  MODEL_PRICING
} from "../site/js/pricing-engine.js";
import { filterActiveCatalog } from "../site/js/catalog-loader.js";
import { validateCatalog, pruneAndMergeCatalog } from "../scripts/sync-catalog.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CATALOG_PATH = path.resolve(__dirname, "../site/data/catalog.json");

test("parseMcpConfig parses Claude/Cursor bloated JSON preset accurately", () => {
  const res = parseMcpConfig(SAMPLE_PRESETS.bloated.content);
  assert.equal(res.ok, true);
  assert.equal(Object.keys(res.servers).length, 8);
  assert.equal(res.servers.github.env.GITHUB_PERSONAL_ACCESS_TOKEN, "ghp_YOUR_TOKEN");
});

test("parseMcpConfig parses Codex CLI TOML preset including env & remote URL", () => {
  const res = parseMcpConfig(SAMPLE_PRESETS.codexToml.content);
  assert.equal(res.ok, true);
  assert.equal(res.formatDetected, "Codex CLI (TOML)");
  assert.equal(Object.keys(res.servers).length, 5);
  assert.equal(res.servers.github.env.GITHUB_PERSONAL_ACCESS_TOKEN, "ghp_YOUR_TOKEN");
  assert.equal(res.servers.stripe.url, "https://mcp.stripe.com");
  assert.equal(res.servers.stripe.type, "http");
});

test("parseMcpConfig parses VS Code servers schema & JSONC trailing commas", () => {
  const vscodeJsonc = `{
    // VS Code MCP config
    "servers": {
      "context7": { "type": "stdio", "command": "npx", "args": ["-y", "@upstash/context7-mcp"], },
      "remoteOne": { "type": "http", "url": "https://example.com/mcp" }
    }
  }`;
  const res = parseMcpConfig(vscodeJsonc);
  assert.equal(res.ok, true);
  assert.equal(res.formatDetected, "VS Code (servers)");
  assert.equal(Object.keys(res.servers).length, 2);
  assert.equal(res.servers.remoteOne.url, "https://example.com/mcp");
});

test("parseMcpConfig rejects empty and malformed JSON cleanly", () => {
  assert.equal(parseMcpConfig("").ok, false);
  assert.equal(parseMcpConfig("{broken json").ok, false);
  assert.equal(parseMcpConfig("{}").ok, false);
});

test("diagnoseMcp classifies bloated vs lean setups with prescriptions", () => {
  const bloated = diagnoseMcp(parseMcpConfig(SAMPLE_PRESETS.bloated.content).servers);
  assert.equal(bloated.grade, "F");
  assert.equal(bloated.level, "critical");
  assert.ok(bloated.totalTokensPerTurn > 30000);
  assert.ok(bloated.prescriptions.length >= 3);

  const lean = diagnoseMcp(parseMcpConfig(SAMPLE_PRESETS.lean.content).servers);
  assert.equal(lean.grade, "A");
  assert.equal(lean.level, "lean");
  assert.ok(lean.totalTokensPerTurn < 3000);
});

test("convertMcpConfig round-trips across all 5 IDE targets cleanly", () => {
  const parsed = parseMcpConfig(SAMPLE_PRESETS.codexToml.content);
  assert.equal(parsed.ok, true);

  const claude = convertMcpConfig(parsed.servers, "claude");
  const claudeObj = JSON.parse(claude.content);
  assert.equal(claudeObj.mcpServers.stripe.type, "http");
  assert.equal(claudeObj.mcpServers.github.command, "npx");

  const cursor = convertMcpConfig(parsed.servers, "cursor");
  const cursorObj = JSON.parse(cursor.content);
  assert.equal(cursorObj.mcpServers.stripe.url, "https://mcp.stripe.com");

  const vscode = convertMcpConfig(parsed.servers, "vscode");
  const vscodeObj = JSON.parse(vscode.content);
  assert.equal(vscodeObj.servers.context7.type, "stdio");
  assert.equal(vscodeObj.servers.stripe.type, "http");

  const windsurf = convertMcpConfig(parsed.servers, "windsurf");
  const windsurfObj = JSON.parse(windsurf.content);
  assert.equal(windsurfObj.mcpServers.stripe.serverUrl, "https://mcp.stripe.com");

  const codex = convertMcpConfig(parsed.servers, "codex");
  assert.ok(codex.content.includes("[mcp_servers.github.env]"));
  assert.ok(codex.content.includes('url = "https://mcp.stripe.com"'));
  // Round-trip re-parse
  const reparsed = parseMcpConfig(codex.content);
  assert.equal(reparsed.ok, true);
  assert.equal(Object.keys(reparsed.servers).length, 5);
});

test("calculateCodingEconomics computes exact uncached/cached API costs and savings", () => {
  // 20 days * 2 sessions * 25 turns = 1000 turns
  // input/turn = 10,000 + 10,000 = 20,000 -> total input = 20M tokens
  // output/turn = 1,000 -> total output = 1M tokens
  // Claude Sonnet: input $3/1M, cached $0.30/1M, output $15/1M
  // Uncached: 20*3 + 1*15 = $75.00
  // Cached (80% hit): 16*0.30 + 4*3 + 15 = 4.8 + 12 + 15 = $31.80
  const econ = calculateCodingEconomics({
    modelKey: "claude-sonnet",
    daysPerMonth: 20,
    sessionsPerDay: 2,
    turnsPerSession: 25,
    avgPromptTokens: 10000,
    mcpOverheadTokens: 10000,
    avgOutputTokens: 1000,
    cacheHitRatePct: 80,
    currentSubUsd: 100
  });
  assert.equal(econ.monthlyTurns, 1000);
  assert.equal(econ.monthlyApiUncachedUsd, 75);
  assert.equal(econ.monthlyApiCachedUsd, 31.8);
  assert.equal(econ.cacheSavingsUsd, 43.2);
  // Suitable flat for 1000 turns is Claude Pro ($20/mo) < $31.80 -> subscription wins
  assert.equal(econ.winner, "subscription");
  assert.equal(econ.optimalCostUsd, 20);
  assert.equal(econ.savingsVsCurrentSubUsd, 80);
});

test("site/data/catalog.json passes schema, pricing, and freshness validation", () => {
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
  const res = validateCatalog(catalog, "2026-12-30");
  assert.equal(res.ok, true, `Validation errors: ${res.errors.join("; ")}`);
  assert.ok(Object.keys(catalog.models).length >= 4);
  assert.ok(catalog.subscriptions.length >= 6);
  assert.ok(Object.keys(catalog.mcpServers).length >= 20);
});

test("filterActiveCatalog and pruneAndMergeCatalog automatically remove deprecated/expired items", () => {
  const sample = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
  sample.models["old-model"] = {
    name: "Retired Model",
    inputPer1M: 5,
    cachedInputPer1M: 1,
    outputPer1M: 15,
    status: "deprecated",
    deprecatedAt: "2026-01-01"
  };
  sample.subscriptions.push({
    id: "old-sub",
    name: "Legacy Plan",
    monthlyUsd: 15,
    maxTurnsPerMonth: 500,
    status: "active",
    deprecatedAt: "2026-12-01"
  });
  sample.mcpServers["legacy-mcp"] = {
    label: "Legacy MCP",
    tools: 5,
    tokens: 1000,
    category: "legacy",
    status: "archived",
    tipEn: "Deprecated",
    tipKo: "단종"
  };

  const filtered = filterActiveCatalog(sample, "2026-12-30");
  assert.equal(filtered.models["old-model"], undefined);
  assert.equal(filtered.subscriptions.some((s) => s.id === "old-sub"), false);
  assert.equal(filtered.mcpServers["legacy-mcp"], undefined);

  const synced = pruneAndMergeCatalog(
    sample,
    {
      models: {
        "claude-sonnet": { inputPer1M: 2.8, cachedInputPer1M: 0.28 }
      }
    },
    "2026-12-31"
  );
  assert.equal(synced.changed, true);
  assert.deepEqual(synced.pruned.models, ["old-model"]);
  assert.deepEqual(synced.pruned.subscriptions, ["old-sub"]);
  assert.deepEqual(synced.pruned.mcpServers, ["legacy-mcp"]);
  assert.equal(synced.catalog.models["claude-sonnet"].inputPer1M, 2.8);
  assert.equal(synced.catalog.updatedAt, "2026-12-31");
  assert.equal(validateCatalog(synced.catalog, "2026-12-31").ok, true);
});

test("applyPricingCatalog and applyMcpCatalog update runtime engines cleanly", () => {
  const orig = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
  const patched = structuredClone(orig);
  patched.models["claude-sonnet"].inputPer1M = 4.0;
  patched.mcpServers["github"].tokens = 6000;

  assert.equal(applyPricingCatalog(patched), true);
  assert.equal(applyMcpCatalog(patched), true);
  assert.equal(MODEL_PRICING["claude-sonnet"].inputPer1M, 4.0);
  assert.equal(KNOWN_MCP_SERVERS.github.tokens, 6000);

  // Restore original catalog state
  applyPricingCatalog(orig);
  applyMcpCatalog(orig);
  assert.equal(MODEL_PRICING["claude-sonnet"].inputPer1M, 3.0);
  assert.equal(KNOWN_MCP_SERVERS.github.tokens, 5800);
});
