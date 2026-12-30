/**
 * Headless Chrome CDP Visual & Runtime QA Script (Zero external dependencies, zero OS windows)
 * Starts a local static HTTP server, launches headless Chrome, verifies 0 console/page errors,
 * checks PC & Mobile layouts (0 horizontal overflow), and exports screenshots + PNG receipts.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
const SITE_DIR = path.join(ROOT, "site");
const OUT_DIR = path.join(ROOT, "tests", "qa_artifacts");
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png"
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || "/").split("?")[0];
      let filePath = path.join(SITE_DIR, cleanUrl === "/" ? "index.html" : cleanUrl);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}` });
    });
  });
}

function findBrowser() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe"
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("No Chrome/Edge executable found");
}

async function waitForDebugger(port, timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("Timed out waiting for headless browser DevTools endpoint");
}

function connectCDP(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    const events = [];

    ws.addEventListener("open", () => {
      resolve({
        send(method, params = {}) {
          return new Promise((res, rej) => {
            const id = nextId++;
            pending.set(id, { res, rej });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        events,
        close() {
          ws.close();
        }
      });
    });

    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      } else if (msg.method) {
        events.push(msg);
      }
    });

    ws.addEventListener("error", reject);
  });
}

async function evalJs(cdp, expression) {
  const res = await cdp.send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true
  });
  if (res.exceptionDetails) {
    throw new Error(`JS Exception: ${res.exceptionDetails.text}`);
  }
  return res.result?.value;
}

async function main() {
  const { server, url } = await startStaticServer();
  const browserPath = findBrowser();
  const debugPort = 9333;
  const userDataDir = path.join(OUT_DIR, "tmp_profile");
  fs.rmSync(userDataDir, { recursive: true, force: true });

  const proc = spawn(
    browserPath,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      "about:blank"
    ],
    { windowsHide: true, stdio: "ignore" }
  );

  try {
    const wsUrl = await waitForDebugger(debugPort);
    const cdp = await connectCDP(wsUrl);
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Log.enable");

    // 1) PC Viewport EN
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });
    await cdp.send("Page.navigate", { url: `${url}/?lang=en` });
    await new Promise((r) => setTimeout(r, 1200));

    const pcMetrics = await evalJs(
      cdp,
      `({
        grade: document.querySelector('#kpi-grade-val')?.textContent,
        tokens: document.querySelector('#kpi-tokens-val')?.textContent,
        bestPlan: document.querySelector('#res-best-plan')?.textContent,
        convertedLen: document.querySelector('#converted-code')?.textContent?.length || 0,
        overflowX: document.documentElement.scrollWidth - window.innerWidth
      })`
    );

    const pcShot = await cdp.send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(OUT_DIR, "qa_pc_en.png"), Buffer.from(pcShot.data, "base64"));

    // Extract EN receipt canvas PNG
    const enDataUrl = await evalJs(cdp, `document.querySelector('#receipt-canvas').toDataURL('image/png')`);
    fs.writeFileSync(
      path.join(OUT_DIR, "qa_receipt_en.png"),
      Buffer.from(enDataUrl.replace(/^data:image\/png;base64,/, ""), "base64")
    );

    // 2) Switch to Korean & extract KO receipt PNG
    await evalJs(cdp, `document.querySelector('#lang-toggle').click()`);
    await new Promise((r) => setTimeout(r, 400));
    const koDataUrl = await evalJs(cdp, `document.querySelector('#receipt-canvas').toDataURL('image/png')`);
    fs.writeFileSync(
      path.join(OUT_DIR, "qa_receipt_ko.png"),
      Buffer.from(koDataUrl.replace(/^data:image\/png;base64,/, ""), "base64")
    );

    // 3) Mobile Viewport KO (390x844)
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true
    });
    await new Promise((r) => setTimeout(r, 500));

    const mobileMetrics = await evalJs(
      cdp,
      `({
        lang: document.documentElement.lang,
        grade: document.querySelector('#kpi-grade-val')?.textContent,
        overflowX: document.documentElement.scrollWidth - window.innerWidth
      })`
    );
    const mobShot = await cdp.send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(OUT_DIR, "qa_mobile_ko.png"), Buffer.from(mobShot.data, "base64"));

    // Check console errors / exceptions
    const runtimeErrors = cdp.events.filter(
      (e) =>
        e.method === "Runtime.exceptionThrown" ||
        (e.method === "Log.entryAdded" && e.params?.entry?.level === "error") ||
        (e.method === "Runtime.consoleAPICalled" && e.params?.type === "error")
    );

    cdp.close();

    console.log("PC_METRICS:", JSON.stringify(pcMetrics));
    console.log("MOBILE_METRICS:", JSON.stringify(mobileMetrics));
    console.log("CONSOLE_ERRORS:", runtimeErrors.length);

    if (runtimeErrors.length > 0) {
      console.error("ERRORS:", JSON.stringify(runtimeErrors, null, 2));
      process.exitCode = 1;
    }
    if (pcMetrics.overflowX > 2 || mobileMetrics.overflowX > 2) {
      console.error("HORIZONTAL_OVERFLOW_DETECTED");
      process.exitCode = 1;
    }
  } finally {
    proc.kill();
    server.close();
    setTimeout(() => fs.rmSync(userDataDir, { recursive: true, force: true }), 400);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
