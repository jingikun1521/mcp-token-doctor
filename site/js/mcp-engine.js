/**
 * MCP Token Doctor — Core Parser, Token Estimator, Bloat Diagnostics & Multi-IDE Converter
 * 100% browser-local pure ES module (zero network calls, zero dependencies).
 */

export const KNOWN_MCP_SERVERS = {
  github: {
    label: "GitHub MCP",
    tools: 26,
    tokens: 5800,
    category: "vcs",
    tipEn: "Scope to specific toolsets (e.g. repos, pull_requests) or use `gh` CLI to save ~5,800 tokens/turn.",
    tipKo: "필요한 toolset만 제한하거나 `gh` CLI로 대체하면 턴당 약 5,800 토큰을 절약합니다."
  },
  playwright: {
    label: "Playwright MCP",
    tools: 22,
    tokens: 5200,
    category: "browser",
    tipEn: "Heavy browser schema. Disable when doing pure backend/refactoring work.",
    tipKo: "브라우저 스키마가 큽니다. UI 테스트가 없는 작업 시 비활성화하세요."
  },
  puppeteer: {
    label: "Puppeteer MCP",
    tools: 14,
    tokens: 3400,
    category: "browser",
    tipEn: "Avoid running alongside Playwright MCP to eliminate duplicate browser tool schemas.",
    tipKo: "Playwright MCP와 동시 활성화 시 중복 스키마가 발생합니다. 하나만 유지하세요."
  },
  filesystem: {
    label: "Filesystem MCP",
    tools: 11,
    tokens: 2400,
    category: "local",
    tipEn: "Claude Code, Cursor, and Codex already have native file tools. Disable Filesystem MCP in IDEs.",
    tipKo: "Claude Code·Cursor·Codex는 내장 파일 도구가 있어 중복됩니다. IDE에서는 끄는 것을 권장합니다."
  },
  postgres: {
    label: "PostgreSQL MCP",
    tools: 8,
    tokens: 1900,
    category: "database",
    tipEn: "Keep read-only and enable only during schema/query debugging.",
    tipKo: "DB 스키마·쿼리 디버깅 시에만 켜고 읽기 전용으로 제한하세요."
  },
  supabase: {
    label: "Supabase MCP",
    tools: 20,
    tokens: 4900,
    category: "database",
    tipEn: "Large management API surface. Toggle off when not modifying DB/Edge Functions.",
    tipKo: "관리 API 도구가 많습니다. DB·Edge Function 작업 외에는 꺼두세요."
  },
  notion: {
    label: "Notion MCP",
    tools: 19,
    tokens: 4600,
    category: "docs",
    tipEn: "High schema overhead per turn. Enable per-session only when syncing docs.",
    tipKo: "턴당 스키마 부담이 큽니다. 문서 동기화 세션에서만 활성화하세요."
  },
  slack: {
    label: "Slack MCP",
    tools: 12,
    tokens: 2900,
    category: "comms",
    tipEn: "Turn off during deep coding sprints; use webhook scripts for automated alerts.",
    tipKo: "집중 코딩 시 비활성화하고, 단순 알림은 웹훅 스크립트로 대체하세요."
  },
  linear: {
    label: "Linear MCP",
    tools: 15,
    tokens: 3600,
    category: "pm",
    tipEn: "Disable when not triaging tickets to reclaim ~3.6K tokens/turn.",
    tipKo: "이슈 트리아지 작업 외에는 비활성화해 턴당 약 3.6K 토큰을 확보하세요."
  },
  figma: {
    label: "Figma MCP",
    tools: 10,
    tokens: 2700,
    category: "design",
    tipEn: "Enable only during UI layout extraction, then disable.",
    tipKo: "UI 시안 추출 시에만 켠 뒤 바로 끄는 것이 효율적입니다."
  },
  sentry: {
    label: "Sentry MCP",
    tools: 14,
    tokens: 3500,
    category: "monitoring",
    tipEn: "Enable only during incident triage.",
    tipKo: "장애 분석 시에만 활성화하세요."
  },
  stripe: {
    label: "Stripe MCP",
    tools: 18,
    tokens: 4400,
    category: "payments",
    tipEn: "Heavy billing schema. Keep disabled outside payment integration tasks.",
    tipKo: "결제 스키마가 큽니다. 결제 연동 작업 외에는 비활성화하세요."
  },
  "brave-search": {
    label: "Brave Search MCP",
    tools: 2,
    tokens: 650,
    category: "search",
    tipEn: "Lightweight server (~650 tokens). Safe to keep enabled.",
    tipKo: "경량 서버(~650 토큰)로 상시 활성화 부담이 적습니다."
  },
  "sequential-thinking": {
    label: "Sequential Thinking MCP",
    tools: 1,
    tokens: 950,
    category: "reasoning",
    tipEn: "Modern reasoning models (Opus/Sonnet/o3) think natively; often redundant.",
    tipKo: "최신 추론 모델은 자체 사고 기능이 있어 중복될 수 있습니다."
  },
  context7: {
    label: "Context7 Docs MCP",
    tools: 2,
    tokens: 720,
    category: "docs",
    tipEn: "High ROI, lightweight (~720 tokens). Great default server.",
    tipKo: "가볍고(~720 토큰) 최신 문서 참조 효율이 높아 기본 유지 추천."
  },
  memory: {
    label: "Memory Graph MCP",
    tools: 9,
    tokens: 2100,
    category: "memory",
    tipEn: "Replace with concise CLAUDE.md / AGENTS.md files if graph ops aren't needed.",
    tipKo: "그래프 메모리가 꼭 필요 없다면 짧은 CLAUDE.md / AGENTS.md로 대체하세요."
  },
  fetch: {
    label: "Fetch MCP",
    tools: 1,
    tokens: 420,
    category: "web",
    tipEn: "Ultra-lightweight (~420 tokens).",
    tipKo: "초경량(~420 토큰) 서버입니다."
  },
  docker: {
    label: "Docker MCP",
    tools: 13,
    tokens: 3100,
    category: "devops",
    tipEn: "Shell `docker` commands use 0 upfront schema tokens compared to Docker MCP.",
    tipKo: "터미널 `docker` 명령은 선소모 토큰이 0입니다. CLI 사용을 권장합니다."
  },
  jira: {
    label: "Jira / Atlassian MCP",
    tools: 24,
    tokens: 5900,
    category: "pm",
    tipEn: "Very heavy schema (~5.9K tokens). Use project-scoped config instead of global.",
    tipKo: "초대형 스키마(~5.9K 토큰)입니다. 전역 설정 대신 필요 프로젝트에만 넣으세요."
  },
  google: {
    label: "Google Workspace / Drive MCP",
    tools: 16,
    tokens: 3900,
    category: "docs",
    tipEn: "Keep isolated in a dedicated workspace profile.",
    tipKo: "문서 전용 프로필로 분리해 코딩 세션 부담을 줄이세요."
  }
};

export function applyMcpCatalog(catalog) {
  if (!catalog || !catalog.mcpServers || Object.keys(catalog.mcpServers).length === 0) {
    return false;
  }
  for (const k of Object.keys(KNOWN_MCP_SERVERS)) {
    delete KNOWN_MCP_SERVERS[k];
  }
  for (const [k, v] of Object.entries(catalog.mcpServers)) {
    KNOWN_MCP_SERVERS[k] = {
      label: v.label,
      tools: Number(v.tools),
      tokens: Number(v.tokens),
      category: v.category || "custom",
      tipEn: v.tipEn,
      tipKo: v.tipKo
    };
  }
  return true;
}

export const SAMPLE_PRESETS = {
  bloated: {
    nameEn: "Heavy Full-Stack Bloat (8 Servers)",
    nameKo: "풀스택 비만 설정 (서버 8개)",
    format: "json",
    content: JSON.stringify(
      {
        mcpServers: {
          github: {
            command: "npx",
            args: ["-y", "@modelcontextprotocol/server-github"],
            env: { GITHUB_PERSONAL_ACCESS_TOKEN: "ghp_YOUR_TOKEN" }
          },
          playwright: {
            command: "npx",
            args: ["-y", "@playwright/mcp@latest"]
          },
          puppeteer: {
            command: "npx",
            args: ["-y", "@modelcontextprotocol/server-puppeteer"]
          },
          filesystem: {
            command: "npx",
            args: ["-y", "@modelcontextprotocol/server-filesystem", "/workspace"]
          },
          supabase: {
            command: "npx",
            args: ["-y", "@supabase/mcp-server-supabase@latest", "--access-token", "sbp_YOUR_TOKEN"]
          },
          notion: {
            command: "npx",
            args: ["-y", "@notionhq/notion-mcp-server"],
            env: { OPENAPI_MCP_HEADERS: "{\"Authorization\":\"Bearer ntn_YOUR_TOKEN\"}" }
          },
          linear: {
            command: "npx",
            args: ["-y", "mcp-remote", "https://mcp.linear.app/sse"]
          },
          jira: {
            command: "npx",
            args: ["-y", "@atlassian/mcp-server-jira"]
          }
        }
      },
      null,
      2
    )
  },
  lean: {
    nameEn: "Lean Vibe Coder Setup (3 Servers)",
    nameKo: "슬림 바이브코더 추천 (서버 3개)",
    format: "json",
    content: JSON.stringify(
      {
        mcpServers: {
          context7: {
            command: "npx",
            args: ["-y", "@upstash/context7-mcp@latest"]
          },
          "brave-search": {
            command: "npx",
            args: ["-y", "@modelcontextprotocol/server-brave-search"],
            env: { BRAVE_API_KEY: "BSA_YOUR_KEY" }
          },
          fetch: {
            command: "uvx",
            args: ["mcp-server-fetch"]
          }
        }
      },
      null,
      2
    )
  },
  codexToml: {
    nameEn: "Codex CLI config.toml Sample (5 Servers)",
    nameKo: "Codex CLI config.toml 샘플 (서버 5개)",
    format: "toml",
    content: `[mcp_servers.context7]
command = "npx"
args = ["-y", "@upstash/context7-mcp@latest"]

[mcp_servers.github]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-github"]

[mcp_servers.github.env]
GITHUB_PERSONAL_ACCESS_TOKEN = "ghp_YOUR_TOKEN"

[mcp_servers.playwright]
command = "npx"
args = ["-y", "@playwright/mcp@latest"]

[mcp_servers.postgres]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-postgres", "postgresql://localhost/mydb"]

[mcp_servers.stripe]
url = "https://mcp.stripe.com"
`
  }
};

/**
 * Match a server name + args/command/url to a known MCP profile.
 */
export function matchKnownServer(name, cfg = {}) {
  const haystack = [
    name,
    cfg.command || "",
    ...(Array.isArray(cfg.args) ? cfg.args : []),
    cfg.url || cfg.serverUrl || ""
  ]
    .join(" ")
    .toLowerCase();

  for (const [key, profile] of Object.entries(KNOWN_MCP_SERVERS)) {
    if (haystack.includes(key)) {
      return { key, ...profile, matched: true };
    }
  }
  if (haystack.includes("atlassian")) return { key: "jira", ...KNOWN_MCP_SERVERS.jira, matched: true };
  if (haystack.includes("gdrive") || haystack.includes("workspace")) {
    return { key: "google", ...KNOWN_MCP_SERVERS.google, matched: true };
  }
  if (haystack.includes("brave")) return { key: "brave-search", ...KNOWN_MCP_SERVERS["brave-search"], matched: true };

  // Heuristic for unknown custom MCP server
  const isRemote = Boolean(cfg.url || cfg.serverUrl || haystack.includes("mcp-remote"));
  const estTools = isRemote ? 10 : 7;
  const estTokens = isRemote ? 2300 : 1650;
  return {
    key: "custom",
    label: `${name} (Custom MCP)`,
    tools: estTools,
    tokens: estTokens,
    category: "custom",
    matched: false,
    tipEn: "Custom MCP server estimated at ~1.6K-2.3K tokens. Verify actual tool count and trim unused tools.",
    tipKo: "커스텀 MCP 서버(약 1.6K~2.3K 토큰 추정). 실제 등록 도구 수를 확인하고 미사용 도구를 줄이세요."
  };
}

/**
 * Parse simple TOML [mcp_servers.<name>] blocks (Codex CLI format).
 */
export function parseCodexToml(text) {
  const servers = {};
  let currentServer = null;
  let inEnv = false;

  const lines = text.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const sectionMatch = line.match(/^\[mcp_servers\.([^\].]+)(\.env)?\]$/);
    if (sectionMatch) {
      const serverName = sectionMatch[1].replace(/^["']|["']$/g, "");
      inEnv = Boolean(sectionMatch[2]);
      if (!servers[serverName]) {
        servers[serverName] = {};
      }
      currentServer = servers[serverName];
      continue;
    }

    if (line.startsWith("[")) {
      currentServer = null;
      inEnv = false;
      continue;
    }

    if (!currentServer) continue;

    const kvMatch = line.match(/^([A-Za-z0-9_.-]+)\s*=\s*(.+)$/);
    if (!kvMatch) continue;
    const key = kvMatch[1];
    const rawVal = kvMatch[2].trim();

    let parsedVal = rawVal;
    if (rawVal.startsWith("[") && rawVal.endsWith("]")) {
      try {
        parsedVal = JSON.parse(rawVal.replace(/'/g, "\""));
      } catch {
        parsedVal = rawVal
          .slice(1, -1)
          .split(",")
          .map((s) => s.trim().replace(/^["']|["']$/g, ""))
          .filter(Boolean);
      }
    } else if (
      (rawVal.startsWith("\"") && rawVal.endsWith("\"")) ||
      (rawVal.startsWith("'") && rawVal.endsWith("'"))
    ) {
      parsedVal = rawVal.slice(1, -1);
    } else if (rawVal === "true" || rawVal === "false") {
      parsedVal = rawVal === "true";
    } else if (!Number.isNaN(Number(rawVal))) {
      parsedVal = Number(rawVal);
    }

    if (inEnv) {
      if (!currentServer.env) currentServer.env = {};
      currentServer.env[key] = String(parsedVal);
    } else {
      currentServer[key] = parsedVal;
    }
  }

  return servers;
}

/**
 * Normalize any supported MCP config (Claude, Cursor, VS Code, Windsurf, Codex TOML)
 * into a canonical { formatDetected, servers: { [name]: { type, command, args, url, env } } }.
 */
export function parseMcpConfig(inputText) {
  const trimmed = (inputText || "").trim();
  if (!trimmed) {
    return { ok: false, error: "EMPTY_INPUT", message: "Paste your mcp.json or Codex config.toml first." };
  }

  // Detect TOML
  if (trimmed.includes("[mcp_servers.")) {
    const rawServers = parseCodexToml(trimmed);
    const names = Object.keys(rawServers);
    if (names.length === 0) {
      return { ok: false, error: "NO_SERVERS", message: "No [mcp_servers.*] entries found in TOML." };
    }
    return {
      ok: true,
      formatDetected: "Codex CLI (TOML)",
      servers: normalizeServersMap(rawServers)
    };
  }

  // Strip JSONC comments safely (only // comments outside strings or trailing commas)
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    try {
      const cleaned = trimmed
        .replace(/^\s*\/\/.*$/gm, "")
        .replace(/,\s*([}\]])/g, "$1");
      parsed = JSON.parse(cleaned);
    } catch (err) {
      return {
        ok: false,
        error: "INVALID_JSON",
        message: `Invalid JSON/TOML syntax: ${err.message}`
      };
    }
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "INVALID_ROOT", message: "Root config must be a JSON object." };
  }

  let formatDetected = "Claude / Cursor (mcpServers)";
  let rawServers = null;

  if (parsed.mcpServers && typeof parsed.mcpServers === "object") {
    rawServers = parsed.mcpServers;
    const hasServerUrl = Object.values(rawServers).some((s) => s && s.serverUrl);
    formatDetected = hasServerUrl ? "Windsurf (mcpServers)" : "Claude / Cursor (mcpServers)";
  } else if (parsed.servers && typeof parsed.servers === "object") {
    rawServers = parsed.servers;
    formatDetected = "VS Code (servers)";
  } else {
    // Allow pasting just the inner server map directly
    const looksLikeServerMap = Object.values(parsed).some(
      (v) => v && typeof v === "object" && (v.command || v.url || v.serverUrl)
    );
    if (looksLikeServerMap) {
      rawServers = parsed;
      formatDetected = "Raw Server Map";
    }
  }

  if (!rawServers || Object.keys(rawServers).length === 0) {
    return {
      ok: false,
      error: "NO_SERVERS",
      message: "No MCP servers found under `mcpServers` or `servers`."
    };
  }

  return {
    ok: true,
    formatDetected,
    servers: normalizeServersMap(rawServers)
  };
}

function normalizeServersMap(rawServers) {
  const normalized = {};
  for (const [name, cfg] of Object.entries(rawServers)) {
    if (!cfg || typeof cfg !== "object") continue;
    const url = cfg.url || cfg.serverUrl || "";
    const isRemote = Boolean(url) && !cfg.command;
    normalized[name] = {
      type: cfg.type || (isRemote ? "http" : "stdio"),
      command: cfg.command || "",
      args: Array.isArray(cfg.args) ? cfg.args.map(String) : [],
      url,
      env: cfg.env && typeof cfg.env === "object" ? { ...cfg.env } : {},
      disabled: Boolean(cfg.disabled)
    };
  }
  return normalized;
}

/**
 * Diagnose MCP context bloat, 5-hour quota drain, grade, and actionable diet prescriptions.
 */
export function diagnoseMcp(servers, options = {}) {
  const contextWindow = options.contextWindow || 200000; // 200K standard
  const turnsPerSession = options.turnsPerSession || 20;
  // Approximate 5-hour effective token budget for Claude Pro (~1.2M total input+output tokens across turns)
  const fiveHourBudgetTokens = options.fiveHourBudgetTokens || 1200000;

  const items = [];
  let totalTokensPerTurn = 0;
  let totalTools = 0;
  let activeCount = 0;
  const categories = {};

  for (const [name, cfg] of Object.entries(servers)) {
    const profile = matchKnownServer(name, cfg);
    const active = !cfg.disabled;
    const tokens = active ? profile.tokens : 0;
    const tools = active ? profile.tools : 0;
    if (active) {
      totalTokensPerTurn += tokens;
      totalTools += tools;
      activeCount += 1;
      categories[profile.category] = (categories[profile.category] || 0) + 1;
    }
    items.push({
      name,
      label: profile.label,
      category: profile.category,
      tools,
      tokens,
      disabled: cfg.disabled,
      matched: profile.matched,
      tipEn: profile.tipEn,
      tipKo: profile.tipKo
    });
  }

  items.sort((a, b) => b.tokens - a.tokens);

  const contextPct = Number(((totalTokensPerTurn / contextWindow) * 100).toFixed(1));
  const sessionOverheadTokens = totalTokensPerTurn * turnsPerSession;
  // Without caching, 20 turns x 3 sessions in 5h = 60 turns of schema overhead
  const fiveHourOverheadTokens = totalTokensPerTurn * (turnsPerSession * 3);
  const fiveHourDrainPct = Number(
    Math.min(100, (fiveHourOverheadTokens / fiveHourBudgetTokens) * 100).toFixed(1)
  );

  // Bloat Grade & Score (0-100 health score; higher is leaner/healthier)
  let grade = "A";
  let level = "lean";
  let labelEn = "Lean & Fast";
  let labelKo = "슬림 · 쾌적";

  if (totalTokensPerTurn > 24000) {
    grade = "F";
    level = "critical";
    labelEn = "Critical Context Obesity";
    labelKo = "심각한 토큰 비만";
  } else if (totalTokensPerTurn > 14000) {
    grade = "D";
    level = "bloated";
    labelEn = "Heavy Bloat";
    labelKo = "과체중 · 한도 주의";
  } else if (totalTokensPerTurn > 7000) {
    grade = "B";
    level = "moderate";
    labelEn = "Moderate Load";
    labelKo = "보통 · 최적화 여지";
  }

  const healthScore = Math.max(5, Math.min(100, Math.round(100 - (totalTokensPerTurn / 32000) * 95)));

  // Actionable prescriptions
  const prescriptions = [];
  if (categories.browser >= 2) {
    prescriptions.push({
      severity: "high",
      en: "Duplicate browser MCPs detected (Playwright + Puppeteer). Removing one saves ~3,400-5,200 tokens/turn immediately.",
      ko: "브라우저 MCP가 중복(Playwright + Puppeteer)되어 있습니다. 하나만 제거해도 턴당 3,400~5,200 토큰을 즉시 절감합니다."
    });
  }
  if (items.some((i) => !i.disabled && i.name.toLowerCase().includes("filesystem"))) {
    prescriptions.push({
      severity: "high",
      en: "Filesystem MCP is redundant in Claude Code, Cursor, and Codex CLI (native file tools exist). Save ~2,400 tokens/turn.",
      ko: "Claude Code·Cursor·Codex는 내장 파일 도구가 있어 Filesystem MCP가 중복입니다. 비활성화 시 턴당 2,400 토큰 절감."
    });
  }
  const topHeavy = items.filter((i) => !i.disabled && i.tokens >= 4000);
  if (topHeavy.length >= 2) {
    const savable = topHeavy.slice(1).reduce((acc, cur) => acc + cur.tokens, 0);
    prescriptions.push({
      severity: "medium",
      en: `${topHeavy.length} heavy MCP servers (>=4K tokens each). Moving ${topHeavy.length - 1} to project-only configs saves ~${savable.toLocaleString()} tokens/turn.`,
      ko: `4,000+ 토큰 대형 서버가 ${topHeavy.length}개입니다. ${topHeavy.length - 1}개를 프로젝트별 설정으로 분리하면 턴당 약 ${savable.toLocaleString()} 토큰을 절감합니다.`
    });
  }
  if (totalTokensPerTurn > 10000) {
    prescriptions.push({
      severity: "medium",
      en: "Enable deferred / lazy tool loading (Tool Search) or split configs into `coding` vs `ops` profiles.",
      ko: "Tool Search(지연 로딩)를 켜거나 글로벌 설정을 `코딩용` / `문서·운영용` 프로필로 분리하세요."
    });
  }
  if (prescriptions.length === 0) {
    prescriptions.push({
      severity: "low",
      en: "Your MCP footprint is lean! Keep total upfront schema under 7,000 tokens for max 5-hour quota longevity.",
      ko: "MCP 설정이 매우 쾌적합니다! 5시간 한도를 오래 유지하려면 턴당 선소모를 7,000 토큰 이하로 유지하세요."
    });
  }

  return {
    activeCount,
    totalTools,
    totalTokensPerTurn,
    contextWindow,
    contextPct,
    turnsPerSession,
    sessionOverheadTokens,
    fiveHourOverheadTokens,
    fiveHourDrainPct,
    grade,
    level,
    labelEn,
    labelKo,
    healthScore,
    items,
    prescriptions
  };
}

/**
 * Convert canonical servers map into target IDE format.
 * Targets: "claude", "cursor", "codex", "vscode", "windsurf"
 */
export function convertMcpConfig(servers, targetIde) {
  const activeEntries = Object.entries(servers);

  if (targetIde === "claude") {
    const out = { mcpServers: {} };
    for (const [name, cfg] of activeEntries) {
      if (cfg.url && !cfg.command) {
        out.mcpServers[name] = { type: "http", url: cfg.url };
      } else {
        const entry = { command: cfg.command || "npx", args: cfg.args || [] };
        if (cfg.env && Object.keys(cfg.env).length > 0) entry.env = cfg.env;
        out.mcpServers[name] = entry;
      }
    }
    return {
      filename: "claude_desktop_config.json",
      language: "json",
      content: JSON.stringify(out, null, 2)
    };
  }

  if (targetIde === "cursor") {
    const out = { mcpServers: {} };
    for (const [name, cfg] of activeEntries) {
      if (cfg.url && !cfg.command) {
        out.mcpServers[name] = { url: cfg.url };
      } else {
        const entry = { command: cfg.command || "npx", args: cfg.args || [] };
        if (cfg.env && Object.keys(cfg.env).length > 0) entry.env = cfg.env;
        out.mcpServers[name] = entry;
      }
    }
    return {
      filename: "mcp.json",
      language: "json",
      content: JSON.stringify(out, null, 2)
    };
  }

  if (targetIde === "vscode") {
    const out = { servers: {} };
    for (const [name, cfg] of activeEntries) {
      if (cfg.url && !cfg.command) {
        out.servers[name] = { type: "http", url: cfg.url };
      } else {
        const entry = {
          type: "stdio",
          command: cfg.command || "npx",
          args: cfg.args || []
        };
        if (cfg.env && Object.keys(cfg.env).length > 0) entry.env = cfg.env;
        out.servers[name] = entry;
      }
    }
    return {
      filename: "vscode-mcp.json",
      language: "json",
      content: JSON.stringify(out, null, 2)
    };
  }

  if (targetIde === "windsurf") {
    const out = { mcpServers: {} };
    for (const [name, cfg] of activeEntries) {
      if (cfg.url && !cfg.command) {
        out.mcpServers[name] = { serverUrl: cfg.url };
      } else {
        const entry = { command: cfg.command || "npx", args: cfg.args || [] };
        if (cfg.env && Object.keys(cfg.env).length > 0) entry.env = cfg.env;
        out.mcpServers[name] = entry;
      }
    }
    return {
      filename: "mcp_config.json",
      language: "json",
      content: JSON.stringify(out, null, 2)
    };
  }

  if (targetIde === "codex") {
    const blocks = [];
    for (const [name, cfg] of activeEntries) {
      const safeName = /^[A-Za-z0-9_-]+$/.test(name) ? name : `"${name}"`;
      const lines = [`[mcp_servers.${safeName}]`];
      if (cfg.url && !cfg.command) {
        lines.push(`url = ${JSON.stringify(cfg.url)}`);
      } else {
        lines.push(`command = ${JSON.stringify(cfg.command || "npx")}`);
        lines.push(`args = ${JSON.stringify(cfg.args || [])}`);
      }
      if (cfg.env && Object.keys(cfg.env).length > 0) {
        lines.push("");
        lines.push(`[mcp_servers.${safeName}.env]`);
        for (const [ek, ev] of Object.entries(cfg.env)) {
          lines.push(`${ek} = ${JSON.stringify(String(ev))}`);
        }
      }
      blocks.push(lines.join("\n"));
    }
    return {
      filename: "config.toml",
      language: "toml",
      content: blocks.join("\n\n") + "\n"
    };
  }

  throw new Error(`Unsupported target IDE: ${targetIde}`);
}
