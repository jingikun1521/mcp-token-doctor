/**
 * MCP Token Doctor — Main Browser Controller
 * Connects parser, diagnostics, multi-IDE converter, pricing simulator, receipt canvas, i18n, and monetization slots.
 */
import { SITE_CONFIG } from "./site-config.js";
import { I18N } from "./i18n.js";
import { loadCatalog } from "./catalog-loader.js";
import {
  SAMPLE_PRESETS,
  parseMcpConfig,
  diagnoseMcp,
  convertMcpConfig,
  applyMcpCatalog
} from "./mcp-engine.js";
import {
  MODEL_PRICING,
  calculateCodingEconomics,
  applyPricingCatalog,
  getCatalogUpdatedAt
} from "./pricing-engine.js";
import { renderReceiptCanvas } from "./receipt-canvas.js";

const state = {
  lang: "en",
  targetIde: "codex",
  parsed: null,
  diagnosis: null,
  pricing: null,
  converted: null
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function renderModelSelectOptions() {
  const sel = $("#inp-model");
  if (!sel) return;
  const prev = sel.value;
  sel.innerHTML = "";
  for (const [key, m] of Object.entries(MODEL_PRICING)) {
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = `${m.name} ($${m.inputPer1M} / $${m.cachedInputPer1M} cached)`;
    sel.appendChild(opt);
  }
  if (MODEL_PRICING[prev]) {
    sel.value = prev;
  }
}

async function init() {
  // Detect initial language from URL param (?lang=ko) or browser
  const urlLang = new URLSearchParams(window.location.search).get("lang");
  if (urlLang === "ko" || urlLang === "en") {
    state.lang = urlLang;
  } else if ((navigator.language || "").toLowerCase().startsWith("ko")) {
    state.lang = "ko";
  }

  // Load external auto-pruned catalog (falls back cleanly to built-in defaults if offline)
  const catalog = await loadCatalog("./data/catalog.json");
  if (catalog) {
    applyMcpCatalog(catalog);
    applyPricingCatalog(catalog);
  }
  renderModelSelectOptions();
  const badge = $("#catalog-updated-badge");
  if (badge) {
    badge.textContent = `Catalog synced: ${getCatalogUpdatedAt()} (Auto-pruned)`;
  }

  applyLanguage();
  renderMonetizationBlocks();
  bindEvents();

  // Load default bloated preset so first-time visitors see instant value
  $("#mcp-input").value = SAMPLE_PRESETS.bloated.content;
  runFullPipeline(true);
}

function bindEvents() {
  $("#lang-toggle").addEventListener("click", () => {
    state.lang = state.lang === "en" ? "ko" : "en";
    applyLanguage();
    renderMonetizationBlocks();
    if (state.diagnosis && state.pricing) {
      renderDiagnosisUI();
      renderPricingUI();
      renderReceipt();
    }
  });

  $$("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-preset");
      if (SAMPLE_PRESETS[key]) {
        $("#mcp-input").value = SAMPLE_PRESETS[key].content;
        runFullPipeline(true);
      }
    });
  });

  $("#btn-analyze").addEventListener("click", () => runFullPipeline(true));
  $("#btn-clear").addEventListener("click", () => {
    $("#mcp-input").value = "";
    $("#parse-error").hidden = true;
  });

  $$("[data-ide]").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.targetIde = tab.getAttribute("data-ide");
      $$("[data-ide]").forEach((t) => t.classList.toggle("active", t === tab));
      updateConvertedOutput();
    });
  });

  $("#btn-copy-converted").addEventListener("click", async () => {
    if (!state.converted) return;
    await copyText(state.converted.content, $("#btn-copy-converted"));
  });

  $("#btn-download-converted").addEventListener("click", () => {
    if (!state.converted) return;
    const blob = new Blob([state.converted.content], { type: "text/plain;charset=utf-8" });
    triggerDownload(blob, state.converted.filename);
  });

  // Pricing inputs live recalculation
  $$(".pricing-input").forEach((el) => {
    el.addEventListener("input", () => {
      if (el.id === "inp-cache") {
        $("#cache-val-badge").textContent = `${el.value}%`;
      }
      runPricingAndReceipt();
    });
  });

  $("#btn-download-png").addEventListener("click", () => {
    const canvas = $("#receipt-canvas");
    const link = document.createElement("a");
    link.download = `mcp-token-receipt-${state.diagnosis ? state.diagnosis.grade : "report"}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  });

  $("#btn-copy-share").addEventListener("click", async () => {
    if (!state.diagnosis || !state.pricing) return;
    const isKo = state.lang === "ko";
    const text = isKo
      ? `내 MCP 설정 진단 결과: 등급 ${state.diagnosis.grade} (${state.diagnosis.totalTokensPerTurn.toLocaleString()} 토큰/턴, 5시간 한도 ${state.diagnosis.fiveHourDrainPct}% 소진). 최적 처방: ${state.pricing.recommendedPlanKo} #MCPTokenDoctor #바이브코딩 ${SITE_CONFIG.siteUrl}`
      : `My MCP Context Bloat Check: Grade ${state.diagnosis.grade} (${state.diagnosis.totalTokensPerTurn.toLocaleString()} tokens/turn, ${state.diagnosis.fiveHourDrainPct}% 5h quota drain). Optimal plan: ${state.pricing.recommendedPlanEn} #MCPTokenDoctor #VibeCoding ${SITE_CONFIG.siteUrl}`;
    await copyText(text, $("#btn-copy-share"));
  });
}

function applyLanguage() {
  const dict = I18N[state.lang] || I18N.en;
  document.documentElement.lang = state.lang;
  $("#lang-toggle").textContent = state.lang === "en" ? "한국어" : "English";

  $$("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });
}

function runFullPipeline(syncMcpOverheadToPricing = false) {
  const raw = $("#mcp-input").value;
  const parsed = parseMcpConfig(raw);
  const errBox = $("#parse-error");

  if (!parsed.ok) {
    errBox.textContent = parsed.message;
    errBox.hidden = false;
    return;
  }

  errBox.hidden = true;
  state.parsed = parsed;
  state.diagnosis = diagnoseMcp(parsed.servers);
  $("#detected-format-val").textContent = parsed.formatDetected;

  if (syncMcpOverheadToPricing) {
    $("#inp-mcp-tok").value = String(state.diagnosis.totalTokensPerTurn);
  }

  renderDiagnosisUI();
  updateConvertedOutput();
  runPricingAndReceipt();
}

function renderDiagnosisUI() {
  const d = state.diagnosis;
  const isKo = state.lang === "ko";

  $("#kpi-servers-val").textContent = `${d.activeCount} (${d.totalTools} tools)`;
  $("#kpi-tokens-val").textContent = `${d.totalTokensPerTurn.toLocaleString()} tok`;
  $("#kpi-context-val").textContent = `${d.contextPct}%`;
  $("#kpi-quota-val").textContent = `${d.fiveHourDrainPct}%`;

  const gradeEl = $("#kpi-grade-val");
  gradeEl.textContent = `${d.grade} · ${isKo ? d.labelKo : d.labelEn}`;
  gradeEl.className = `kpi-value grade-${d.level}`;

  // Server breakdown bars
  const listEl = $("#server-breakdown-list");
  listEl.innerHTML = "";
  const maxTok = Math.max(1, ...d.items.map((i) => i.tokens));

  for (const item of d.items) {
    const pct = Math.max(4, Math.round((item.tokens / maxTok) * 100));
    const sev = item.tokens >= 4000 ? "high" : item.tokens >= 2000 ? "mid" : "low";
    const row = document.createElement("div");
    row.className = "server-row";
    row.innerHTML = `
      <div class="server-row-head">
        <strong>${escapeHtml(item.name)} <span class="muted">(${item.tools} tools)</span></strong>
        <span class="mono">${item.tokens.toLocaleString()} tok/turn</span>
      </div>
      <div class="bar-track"><div class="bar-fill bar-${sev}" style="width:${pct}%"></div></div>
      <p class="server-tip">${escapeHtml(isKo ? item.tipKo : item.tipEn)}</p>
    `;
    listEl.appendChild(row);
  }

  // Prescriptions
  const rxEl = $("#prescription-list");
  rxEl.innerHTML = "";
  for (const rx of d.prescriptions) {
    const li = document.createElement("li");
    li.className = `rx-item rx-${rx.severity}`;
    li.textContent = isKo ? rx.ko : rx.en;
    rxEl.appendChild(li);
  }
}

function updateConvertedOutput() {
  if (!state.parsed) return;
  const converted = convertMcpConfig(state.parsed.servers, state.targetIde);
  state.converted = converted;
  $("#converted-filename").textContent = converted.filename;
  $("#converted-code").textContent = converted.content;
}

function runPricingAndReceipt() {
  const pricing = calculateCodingEconomics({
    modelKey: $("#inp-model").value,
    daysPerMonth: Number($("#inp-days").value),
    sessionsPerDay: Number($("#inp-sessions").value),
    turnsPerSession: Number($("#inp-turns").value),
    avgPromptTokens: Number($("#inp-prompt-tok").value),
    mcpOverheadTokens: Number($("#inp-mcp-tok").value),
    avgOutputTokens: Number($("#inp-output-tok").value),
    cacheHitRatePct: Number($("#inp-cache").value),
    currentSubUsd: Number($("#inp-current-sub").value)
  });
  state.pricing = pricing;
  renderPricingUI();
  renderReceipt();
}

function renderPricingUI() {
  const p = state.pricing;
  const isKo = state.lang === "ko";

  $("#res-uncached").textContent = `$${p.monthlyApiUncachedUsd.toFixed(2)}/mo`;
  $("#res-cached").textContent = `$${p.monthlyApiCachedUsd.toFixed(2)}/mo`;
  $("#res-mcp-tax").textContent = `$${p.mcpMonthlyCachedUsd.toFixed(2)}/mo`;
  $("#res-best-plan").textContent = isKo ? p.recommendedPlanKo : p.recommendedPlanEn;

  const saveEl = $("#res-savings");
  if (p.savingsVsCurrentSubUsd >= 0) {
    saveEl.textContent = `+$${p.savingsVsCurrentSubUsd.toFixed(2)}/mo`;
    saveEl.className = "pricing-val val-good";
  } else {
    saveEl.textContent = `-$${Math.abs(p.savingsVsCurrentSubUsd).toFixed(2)}/mo`;
    saveEl.className = "pricing-val val-warn";
  }

  $("#res-breakeven").textContent = `${p.breakEvenTurnsPerMonth.toLocaleString()} ${I18N[state.lang].turnsUnit}`;
}

function renderReceipt() {
  if (!state.diagnosis || !state.pricing) return;
  const canvas = $("#receipt-canvas");
  renderReceiptCanvas(canvas, state.diagnosis, state.pricing, state.lang, SITE_CONFIG.siteUrl);
}

function renderMonetizationBlocks() {
  const isKo = state.lang === "ko";

  // 1) AdSense conditional activation (only injects script if enabled + publisherId set)
  if (SITE_CONFIG.adsense.enabled && SITE_CONFIG.adsense.publisherId) {
    if (!document.querySelector('script[data-adsense="true"]')) {
      const s = document.createElement("script");
      s.async = true;
      s.dataset.adsense = "true";
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        SITE_CONFIG.adsense.publisherId
      )}`;
      s.crossOrigin = "anonymous";
      document.head.appendChild(s);
    }
    $$(".ad-slot-wrapper").forEach((w) => (w.hidden = false));
  } else {
    $$(".ad-slot-wrapper").forEach((w) => (w.hidden = true));
  }

  // 2) Gumroad Digital Product Banner
  const gumroadBox = $("#gumroad-banner");
  if (gumroadBox && SITE_CONFIG.gumroad.enabled) {
    const g = SITE_CONFIG.gumroad;
    gumroadBox.hidden = false;
    gumroadBox.innerHTML = `
      <div class="promo-badge">${escapeHtml(isKo ? g.badgeKo : g.badgeEn)}</div>
      <div class="promo-body">
        <div>
          <h3>${escapeHtml(isKo ? g.titleKo : g.titleEn)}</h3>
          <p>${escapeHtml(isKo ? g.descKo : g.descEn)}</p>
        </div>
        <a class="btn btn-accent" href="${escapeHtml(g.productUrl)}" target="_blank" rel="noopener noreferrer">
          ${escapeHtml(isKo ? g.ctaKo : g.ctaEn)}
        </a>
      </div>
    `;
  }

  // 3) Affiliate Partner Cards
  const affBox = $("#affiliate-grid");
  const affDisc = $("#affiliate-disclosure");
  if (affBox && SITE_CONFIG.affiliates.enabled) {
    affDisc.textContent = isKo ? SITE_CONFIG.affiliates.disclosureKo : SITE_CONFIG.affiliates.disclosureEn;
    affBox.innerHTML = SITE_CONFIG.affiliates.items
      .map(
        (item) => `
      <article class="aff-card">
        <span class="aff-tag">${escapeHtml(isKo ? item.tagKo : item.tagEn)}</span>
        <h4>${escapeHtml(isKo ? item.titleKo : item.titleEn)}</h4>
        <p>${escapeHtml(isKo ? item.descKo : item.descEn)}</p>
        <a class="aff-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer sponsored">
          ${escapeHtml(isKo ? item.ctaKo : item.ctaEn)} ->
        </a>
      </article>
    `
      )
      .join("");
  }
}

async function copyText(text, btn) {
  const prev = btn.textContent;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  btn.textContent = I18N[state.lang].btnCopied;
  setTimeout(() => (btn.textContent = prev), 1500);
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

document.addEventListener("DOMContentLoaded", init);
