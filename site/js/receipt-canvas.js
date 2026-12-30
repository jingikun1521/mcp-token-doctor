/**
 * Thermal Receipt PNG Card Generator (HTML5 Canvas)
 * Clean EN/KO rendering with safe Windows/macOS/Linux system font fallbacks.
 */

const FONT_SANS = '"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", "Segoe UI", Arial, sans-serif';
const FONT_MONO = '"Consolas", "Malgun Gothic", "Courier New", monospace';

export function renderReceiptCanvas(canvas, diagnosis, pricing, lang = "en", siteUrl = "jingikun1521.github.io/mcp-token-doctor") {
  const W = 800;
  const H = 1040;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  const isKo = lang === "ko";
  const shortHost = siteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");

  // Outer dark background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, "#0b1120");
  bgGrad.addColorStop(1, "#172554");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Paper card geometry
  const px = 64;
  const py = 46;
  const pw = W - px * 2;
  const ph = H - py * 2;
  const toothW = 16;
  const toothH = 10;

  // Drop shadow
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  drawZigzagPaper(ctx, px, py, pw, ph, toothW, toothH);
  ctx.fillStyle = "#fdfcf7";
  ctx.fill();
  ctx.restore();

  // Subtle border
  drawZigzagPaper(ctx, px, py, pw, ph, toothW, toothH);
  ctx.strokeStyle = "#e2e0d4";
  ctx.lineWidth = 2;
  ctx.stroke();

  const left = px + 44;
  const right = px + pw - 44;
  const innerW = right - left;
  let y = py + 58;

  // Header
  ctx.fillStyle = "#0f172a";
  ctx.font = `700 28px ${FONT_SANS}`;
  ctx.textAlign = "center";
  ctx.fillText("MCP TOKEN DOCTOR", W / 2, y);
  y += 28;

  ctx.fillStyle = "#475569";
  ctx.font = `600 14px ${FONT_MONO}`;
  ctx.fillText(
    isKo ? "MCP 컨텍스트 비만도 & AI 구독 처방 영수증" : "CONTEXT BLOAT & AI CODING COST RECEIPT",
    W / 2,
    y
  );
  y += 22;

  const dateStr = new Date().toISOString().slice(0, 10);
  ctx.fillStyle = "#64748b";
  ctx.font = `500 13px ${FONT_MONO}`;
  ctx.fillText(`DATE: ${dateStr}   |   100% LOCAL · ZERO UPLOAD`, W / 2, y);
  y += 22;

  drawDashedLine(ctx, left, right, y);
  y += 30;

  // Grade Stamp Box
  const gradeColor =
    diagnosis.level === "critical"
      ? "#dc2626"
      : diagnosis.level === "bloated"
        ? "#d97706"
        : diagnosis.level === "moderate"
          ? "#2563eb"
          : "#16a34a";

  ctx.fillStyle = hexToRgba(gradeColor, 0.1);
  roundRect(ctx, left, y, innerW, 92, 10);
  ctx.fill();
  ctx.strokeStyle = gradeColor;
  ctx.lineWidth = 2.5;
  roundRect(ctx, left, y, innerW, 92, 10);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = gradeColor;
  ctx.font = `800 44px ${FONT_SANS}`;
  ctx.fillText(`GRADE ${diagnosis.grade}`, left + 22, y + 58);

  ctx.textAlign = "right";
  ctx.fillStyle = "#0f172a";
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.fillText(isKo ? diagnosis.labelKo : diagnosis.labelEn, right - 22, y + 42);

  ctx.fillStyle = "#475569";
  ctx.font = `600 15px ${FONT_MONO}`;
  ctx.fillText(
    isKo
      ? `건강 점수 ${diagnosis.healthScore}/100 · 활성 서버 ${diagnosis.activeCount}개`
      : `HEALTH SCORE ${diagnosis.healthScore}/100 · ${diagnosis.activeCount} ACTIVE SERVERS`,
    right - 22,
    y + 70
  );
  y += 116;

  // Core KPI Rows
  const kpiRows = [
    [
      isKo ? "턴당 MCP 선소모 토큰" : "UPFRONT MCP TOKENS / TURN",
      `${diagnosis.totalTokensPerTurn.toLocaleString()} tok`
    ],
    [
      isKo ? "200K 컨텍스트 창 점유율" : "200K CONTEXT WINDOW SHARE",
      `${diagnosis.contextPct}%`
    ],
    [
      isKo ? "5시간 한도 예상 소진율" : "5-HOUR QUOTA DRAIN EST.",
      `${diagnosis.fiveHourDrainPct}%`
    ],
    [
      isKo ? "등록된 총 MCP 도구 수" : "TOTAL MCP TOOL SCHEMAS",
      `${diagnosis.totalTools} tools`
    ]
  ];

  for (const [label, val] of kpiRows) {
    drawKeyVal(ctx, left, right, y, label, val, "#1e293b", "#0f172a", true);
    y += 30;
  }

  y += 6;
  drawDashedLine(ctx, left, right, y);
  y += 28;

  // Top 5 Servers Breakdown
  ctx.textAlign = "left";
  ctx.fillStyle = "#0f172a";
  ctx.font = `700 16px ${FONT_SANS}`;
  ctx.fillText(isKo ? "TOP MCP 서버별 토큰 점유" : "TOP MCP SERVERS BY TOKEN WEIGHT", left, y);
  y += 24;

  const topServers = diagnosis.items.slice(0, 5);
  const maxTok = Math.max(1, ...topServers.map((s) => s.tokens));

  for (const srv of topServers) {
    const label = `${srv.name} (${srv.tools} tools)`;
    const val = `${srv.tokens.toLocaleString()} tok`;
    drawKeyVal(ctx, left, right, y, label, val, "#334155", "#0f172a", false);
    y += 10;

    // Bar
    ctx.fillStyle = "#e2e8f0";
    roundRect(ctx, left, y, innerW, 8, 4);
    ctx.fill();
    const barW = Math.max(8, (srv.tokens / maxTok) * innerW);
    ctx.fillStyle = srv.tokens >= 4000 ? "#ef4444" : srv.tokens >= 2000 ? "#f59e0b" : "#10b981";
    roundRect(ctx, left, y, barW, 8, 4);
    ctx.fill();
    y += 26;
  }

  y += 8;
  drawDashedLine(ctx, left, right, y);
  y += 28;

  // Subscription vs API Caching Summary
  ctx.textAlign = "left";
  ctx.fillStyle = "#0f172a";
  ctx.font = `700 16px ${FONT_SANS}`;
  ctx.fillText(
    isKo ? `구독 vs API 캐싱 처방 (${pricing.modelName})` : `SUBSCRIPTION VS API CACHING (${pricing.modelName})`,
    left,
    y
  );
  y += 28;

  drawKeyVal(
    ctx,
    left,
    right,
    y,
    isKo ? "월 API 비용 (캐시 미적용)" : "MONTHLY API (NO CACHE)",
    `$${pricing.monthlyApiUncachedUsd.toFixed(2)}/mo`,
    "#475569",
    "#475569",
    false
  );
  y += 26;

  drawKeyVal(
    ctx,
    left,
    right,
    y,
    isKo ? `월 API 비용 (캐시 ${pricing.cacheHitRatePct}% 적중)` : `MONTHLY API (${pricing.cacheHitRatePct}% CACHE HIT)`,
    `$${pricing.monthlyApiCachedUsd.toFixed(2)}/mo`,
    "#0f172a",
    "#0f172a",
    true
  );
  y += 26;

  drawKeyVal(
    ctx,
    left,
    right,
    y,
    isKo ? "현재 월 구독료" : "CURRENT SUBSCRIPTION",
    `$${pricing.currentSubUsd.toFixed(2)}/mo`,
    "#475569",
    "#475569",
    false
  );
  y += 32;

  // Highlighted Prescription Box
  ctx.fillStyle = "#0f172a";
  roundRect(ctx, left, y, innerW, 74, 10);
  ctx.fill();

  ctx.textAlign = "left";
  ctx.fillStyle = "#94a3b8";
  ctx.font = `600 13px ${FONT_SANS}`;
  ctx.fillText(isKo ? "최적 처방 (OPTIMAL PLAN)" : "OPTIMAL PRESCRIPTION", left + 18, y + 26);

  ctx.fillStyle = "#38bdf8";
  ctx.font = `700 18px ${FONT_SANS}`;
  const planText = isKo ? pricing.recommendedPlanKo : pricing.recommendedPlanEn;
  ctx.fillText(planText, left + 18, y + 54);

  const saveSign = pricing.savingsVsCurrentSubUsd >= 0 ? "SAVE" : "OVER";
  const saveColor = pricing.savingsVsCurrentSubUsd >= 0 ? "#4ade80" : "#fb923c";
  ctx.textAlign = "right";
  ctx.fillStyle = saveColor;
  ctx.font = `800 20px ${FONT_MONO}`;
  ctx.fillText(
    `${saveSign} $${Math.abs(pricing.savingsVsCurrentSubUsd).toFixed(2)}/mo`,
    right - 18,
    y + 48
  );
  y += 96;

  // Decorative Barcode + Footer URL
  const barY = Math.min(y + 4, py + ph - 74);
  drawBarcode(ctx, left + 80, barY, innerW - 160, 28);

  ctx.textAlign = "center";
  ctx.fillStyle = "#475569";
  ctx.font = `700 14px ${FONT_MONO}`;
  ctx.fillText(`${shortHost}   #MCPTokenDoctor #VibeCoding`, W / 2, barY + 50);
}

function drawKeyVal(ctx, left, right, y, label, val, labelColor, valColor, bold) {
  ctx.textAlign = "left";
  ctx.fillStyle = labelColor;
  ctx.font = `${bold ? 700 : 500} 15px ${FONT_SANS}`;
  ctx.fillText(label, left, y);

  ctx.textAlign = "right";
  ctx.fillStyle = valColor;
  ctx.font = `${bold ? 700 : 600} 16px ${FONT_MONO}`;
  ctx.fillText(val, right, y);
}

function drawDashedLine(ctx, x1, x2, y) {
  ctx.save();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

function drawZigzagPaper(ctx, x, y, w, h, toothW, toothH) {
  ctx.beginPath();
  ctx.moveTo(x, y + toothH);
  const steps = Math.floor(w / toothW);
  const actualTooth = w / steps;
  for (let i = 0; i < steps; i++) {
    ctx.lineTo(x + i * actualTooth + actualTooth / 2, y);
    ctx.lineTo(x + (i + 1) * actualTooth, y + toothH);
  }
  ctx.lineTo(x + w, y + h - toothH);
  for (let i = steps; i > 0; i--) {
    ctx.lineTo(x + i * actualTooth - actualTooth / 2, y + h);
    ctx.lineTo(x + (i - 1) * actualTooth, y + h - toothH);
  }
  ctx.closePath();
}

function drawBarcode(ctx, x, y, w, h) {
  const pattern = [2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 1, 2, 1, 3, 2, 1, 2, 1, 3, 1, 2, 1, 1, 2, 3];
  let cx = x;
  let i = 0;
  ctx.fillStyle = "#1e293b";
  while (cx < x + w - 4) {
    const bw = pattern[i % pattern.length] * 2;
    if (i % 2 === 0) {
      ctx.fillRect(cx, y, Math.min(bw, x + w - cx), h);
    }
    cx += bw + 2;
    i++;
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function hexToRgba(hex, alpha) {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
