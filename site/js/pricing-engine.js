/**
 * AI Coding Subscription (Claude / Cursor / Codex) vs API Prompt Caching Simulator
 * 100% browser-local deterministic pricing math.
 */

export const MODEL_PRICING = {
  "claude-sonnet": {
    name: "Claude Sonnet 4.x",
    inputPer1M: 3.0,
    cachedInputPer1M: 0.3, // 90% prompt caching discount
    outputPer1M: 15.0
  },
  "claude-opus": {
    name: "Claude Opus 4.x",
    inputPer1M: 15.0,
    cachedInputPer1M: 1.5, // 90% prompt caching discount
    outputPer1M: 75.0
  },
  "gpt-codex": {
    name: "OpenAI GPT-5 / Codex",
    inputPer1M: 2.5,
    cachedInputPer1M: 0.25, // 90% cached input discount
    outputPer1M: 10.0
  },
  "gemini-pro": {
    name: "Gemini 2.5 Pro",
    inputPer1M: 1.25,
    cachedInputPer1M: 0.31, // ~75% context caching discount
    outputPer1M: 10.0
  }
};

export const SUBSCRIPTION_PLANS = [
  { id: "claude-pro", name: "Claude Pro", monthlyUsd: 20, maxTurnsPerMonth: 1800 },
  { id: "cursor-pro", name: "Cursor Pro", monthlyUsd: 20, maxTurnsPerMonth: 1500 },
  { id: "codex-plus", name: "ChatGPT / Codex Plus", monthlyUsd: 20, maxTurnsPerMonth: 1800 },
  { id: "claude-max-5x", name: "Claude Max 5x", monthlyUsd: 100, maxTurnsPerMonth: 9000 },
  { id: "claude-max-20x", name: "Claude Max 20x", monthlyUsd: 200, maxTurnsPerMonth: 36000 },
  { id: "codex-pro", name: "ChatGPT / Codex Pro", monthlyUsd: 200, maxTurnsPerMonth: 30000 }
];

let catalogUpdatedAt = "2026-12-30";

export function applyPricingCatalog(catalog) {
  if (!catalog || typeof catalog !== "object") return false;
  if (catalog.models && Object.keys(catalog.models).length > 0) {
    for (const k of Object.keys(MODEL_PRICING)) {
      delete MODEL_PRICING[k];
    }
    for (const [k, v] of Object.entries(catalog.models)) {
      MODEL_PRICING[k] = {
        name: v.name,
        inputPer1M: Number(v.inputPer1M),
        cachedInputPer1M: Number(v.cachedInputPer1M),
        outputPer1M: Number(v.outputPer1M)
      };
    }
  }
  if (Array.isArray(catalog.subscriptions) && catalog.subscriptions.length > 0) {
    SUBSCRIPTION_PLANS.length = 0;
    for (const p of catalog.subscriptions) {
      SUBSCRIPTION_PLANS.push({
        id: p.id,
        name: p.name,
        monthlyUsd: Number(p.monthlyUsd),
        maxTurnsPerMonth: Number(p.maxTurnsPerMonth)
      });
    }
    SUBSCRIPTION_PLANS.sort((a, b) => a.monthlyUsd - b.monthlyUsd || a.maxTurnsPerMonth - b.maxTurnsPerMonth);
  }
  if (catalog.updatedAt) {
    catalogUpdatedAt = String(catalog.updatedAt);
  }
  return true;
}

export function getCatalogUpdatedAt() {
  return catalogUpdatedAt;
}

/**
 * Calculate monthly API cost (uncached vs cached) and compare with flat subscriptions.
 */
export function calculateCodingEconomics(params = {}) {
  const modelKey = MODEL_PRICING[params.modelKey] ? params.modelKey : "claude-sonnet";
  const model = MODEL_PRICING[modelKey];

  const daysPerMonth = clamp(Number(params.daysPerMonth ?? 22), 1, 31);
  const sessionsPerDay = clamp(Number(params.sessionsPerDay ?? 3), 1, 30);
  const turnsPerSession = clamp(Number(params.turnsPerSession ?? 20), 1, 200);
  const avgPromptTokens = clamp(Number(params.avgPromptTokens ?? 12000), 500, 180000);
  const mcpOverheadTokens = clamp(Number(params.mcpOverheadTokens ?? 15000), 0, 100000);
  const avgOutputTokens = clamp(Number(params.avgOutputTokens ?? 1200), 100, 32000);
  const cacheHitRatePct = clamp(Number(params.cacheHitRatePct ?? 75), 0, 95);
  const currentSubUsd = clamp(Number(params.currentSubUsd ?? 100), 0, 500);

  const monthlyTurns = daysPerMonth * sessionsPerDay * turnsPerSession;
  const inputTokensPerTurn = avgPromptTokens + mcpOverheadTokens;
  const totalInputTokens = monthlyTurns * inputTokensPerTurn;
  const totalOutputTokens = monthlyTurns * avgOutputTokens;

  // Uncached API cost
  const uncachedInputCost = (totalInputTokens / 1_000_000) * model.inputPer1M;
  const outputCost = (totalOutputTokens / 1_000_000) * model.outputPer1M;
  const monthlyApiUncachedUsd = round2(uncachedInputCost + outputCost);

  // Cached API cost
  const hitRatio = cacheHitRatePct / 100;
  const cachedInputCost =
    ((totalInputTokens * hitRatio) / 1_000_000) * model.cachedInputPer1M +
    ((totalInputTokens * (1 - hitRatio)) / 1_000_000) * model.inputPer1M;
  const monthlyApiCachedUsd = round2(cachedInputCost + outputCost);

  // Portion of monthly cached API cost specifically caused by MCP schema bloat
  const mcpTokensMonthly = monthlyTurns * mcpOverheadTokens;
  const mcpMonthlyCachedUsd = round2(
    ((mcpTokensMonthly * hitRatio) / 1_000_000) * model.cachedInputPer1M +
      ((mcpTokensMonthly * (1 - hitRatio)) / 1_000_000) * model.inputPer1M
  );
  const mcpMonthlyUncachedUsd = round2((mcpTokensMonthly / 1_000_000) * model.inputPer1M);

  const cacheSavingsUsd = round2(monthlyApiUncachedUsd - monthlyApiCachedUsd);

  // Find best flat subscription tier that covers monthlyTurns
  const suitableFlat =
    SUBSCRIPTION_PLANS.find((p) => p.maxTurnsPerMonth >= monthlyTurns) ||
    SUBSCRIPTION_PLANS[SUBSCRIPTION_PLANS.length - 1];

  // Optimal recommendation
  let winner = "api_cached";
  let recommendedPlanEn = `API + ${cacheHitRatePct}% Prompt Caching ($${monthlyApiCachedUsd.toFixed(2)}/mo)`;
  let recommendedPlanKo = `API + 프롬프트 캐싱 ${cacheHitRatePct}% ($${monthlyApiCachedUsd.toFixed(2)}/월)`;
  let optimalCostUsd = monthlyApiCachedUsd;

  if (suitableFlat.monthlyUsd < monthlyApiCachedUsd) {
    winner = "subscription";
    recommendedPlanEn = `${suitableFlat.name} ($${suitableFlat.monthlyUsd}/mo flat)`;
    recommendedPlanKo = `${suitableFlat.name} (월 $${suitableFlat.monthlyUsd} 정액제)`;
    optimalCostUsd = suitableFlat.monthlyUsd;
  }

  const savingsVsCurrentSubUsd = round2(currentSubUsd - optimalCostUsd);

  // Break-even monthly turns where API (cached) equals currentSubUsd
  const costPerTurnCached = monthlyTurns > 0 ? monthlyApiCachedUsd / monthlyTurns : 0;
  const breakEvenTurnsPerMonth =
    costPerTurnCached > 0 && currentSubUsd > 0 ? Math.round(currentSubUsd / costPerTurnCached) : 0;

  return {
    modelKey,
    modelName: model.name,
    monthlyTurns,
    inputTokensPerTurn,
    totalInputTokens,
    totalOutputTokens,
    cacheHitRatePct,
    monthlyApiUncachedUsd,
    monthlyApiCachedUsd,
    cacheSavingsUsd,
    mcpMonthlyCachedUsd,
    mcpMonthlyUncachedUsd,
    currentSubUsd,
    suitableFlat,
    winner,
    optimalCostUsd: round2(optimalCostUsd),
    savingsVsCurrentSubUsd,
    breakEvenTurnsPerMonth,
    recommendedPlanEn,
    recommendedPlanKo
  };
}

function clamp(v, min, max) {
  if (Number.isNaN(v)) return min;
  return Math.min(max, Math.max(min, v));
}

function round2(n) {
  return Math.round(n * 100) / 100;
}
