import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ensureWeeklyPromo, verifyPromoCode } from "./promo-manager.mjs";
import { processBookingRequest, readJsonBody, sendJson } from "./api/_lib/booking.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = __dirname;
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const ENV_PATH = path.join(ROOT_DIR, ".env");

const BLOCKED_FILES = new Set([
  ".env",
  ".env.example",
  ".gitignore",
  ".vercelignore",
  ".promo-state.json",
  "vercel.json",
  "server.mjs",
  "promo-manager.mjs",
  "telegram-setup.mjs",
  "package.json",
  "package-lock.json"
]);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2"
};

function loadEnv() {
  if (!fs.existsSync(ENV_PATH)) return;
  const raw = fs.readFileSync(ENV_PATH, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function persistChatIdToEnv(chatId) {
  if (!fs.existsSync(ENV_PATH)) return;
  let raw = fs.readFileSync(ENV_PATH, "utf8");
  if (/^TELEGRAM_CHAT_ID=.*$/m.test(raw)) {
    raw = raw.replace(/^TELEGRAM_CHAT_ID=.*$/m, `TELEGRAM_CHAT_ID=${chatId}`);
  } else {
    raw = raw.trimEnd() + `\nTELEGRAM_CHAT_ID=${chatId}\n`;
  }
  fs.writeFileSync(ENV_PATH, raw, "utf8");
}

function getPromoConfig() {
  return {
    token: process.env.TELEGRAM_BOT_TOKEN || "",
    adminChatId: process.env.TELEGRAM_ADMIN_CHAT_ID || process.env.TELEGRAM_CHAT_ID || "",
    secret: process.env.PROMO_SECRET || process.env.TELEGRAM_BOT_TOKEN || "",
    discountPercent: Number(process.env.PROMO_DISCOUNT_PERCENT) || 10
  };
}

async function discoverGroupChatId(token) {
  const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates?limit=50`);
  const data = await res.json();
  if (!data.ok || !Array.isArray(data.result)) return "";
  const candidates = [];
  for (const u of data.result) {
    const src = u.message || u.edited_message || u.my_chat_member || u.channel_post;
    const chat = src?.chat;
    if (chat) candidates.push(chat);
  }
  const group = [...candidates].reverse().find((c) => c.type === "group" || c.type === "supergroup");
  const picked = group || candidates[candidates.length - 1];
  if (!picked) return "";
  const id = String(picked.id);
  process.env.TELEGRAM_CHAT_ID = id;
  persistChatIdToEnv(id);
  return id;
}

function resolveSafePath(reqUrl) {
  const cleanUrl = decodeURIComponent((reqUrl || "/").split("?")[0]);
  const relativePath = cleanUrl === "/" ? "index.html" : cleanUrl.replace(/^\/+/, "");
  const segments = relativePath.split(/[\\/]/);
  if (segments.some((seg) => seg.startsWith(".")) || segments[0].toLowerCase() === "api") {
    return null;
  }
  if (BLOCKED_FILES.has(relativePath.toLowerCase())) {
    return null;
  }
  const fullPath = path.resolve(PUBLIC_DIR, relativePath);
  if (!fullPath.startsWith(PUBLIC_DIR)) {
    return null;
  }
  return fullPath;
}

loadEnv();

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  if (req.method === "POST" && urlPath === "/api/promo/validate") {
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      return sendJson(res, 400, { ok: false, valid: false, error: err.message });
    }
    const result = await verifyPromoCode(body.code, getPromoConfig());
    return sendJson(res, 200, {
      ok: true,
      valid: result.valid,
      discountPercent: result.valid ? result.discountPercent : 0
    });
  }

  if (req.method === "POST" && urlPath === "/api/booking") {
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }

    const token = process.env.TELEGRAM_BOT_TOKEN || "";
    let chatId = process.env.TELEGRAM_CHAT_ID || "";
    if (!chatId && token) {
      chatId = await discoverGroupChatId(token);
    }

    try {
      const result = await processBookingRequest({
        body,
        token,
        chatId,
        promoSecret: process.env.PROMO_SECRET || "",
        promoDiscountPercent: Number(process.env.PROMO_DISCOUNT_PERCENT) || 10
      });
      return sendJson(res, result.status, result.payload);
    } catch (err) {
      return sendJson(res, 502, { ok: false, code: "NETWORK_ERROR", error: err.message });
    }
  }

  const filePath = resolveSafePath(req.url);
  if (!filePath) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  let target = filePath;
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    target = path.join(target, "index.html");
  }

  if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }

  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    "Cache-Control": "no-cache"
  });
  fs.createReadStream(target).pipe(res);
});

let port = Number(process.env.PORT) || 5173;

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    port += 1;
    server.listen(port, "127.0.0.1");
  } else {
    console.error("Server error:", err);
    process.exit(1);
  }
});

server.on("listening", async () => {
  const addr = server.address();
  const activePort = typeof addr === "object" && addr ? addr.port : port;
  const tgStatus = process.env.TELEGRAM_CHAT_ID
    ? `Ulangan (${process.env.TELEGRAM_CHAT_ID})`
    : "Guruh ulanmagan (npm run telegram:id bajaring)";

  console.log(`\n  TurArzon dev server ishga tushdi!`);
  console.log(`  Local:    http://localhost:${activePort}/`);
  console.log(`  Telegram: ${tgStatus}`);

  await ensureWeeklyPromo(getPromoConfig());
  console.log(`  Promokod: Haftalik tizim faol (faqat admin Telegramida ko'rinadi)`);
  console.log(`  To'xtatish: Ctrl + C\n`);

  const promoTimer = setInterval(() => {
    ensureWeeklyPromo(getPromoConfig()).catch(() => {});
  }, 15 * 60 * 1000);
  promoTimer.unref();
});

server.listen(port, "127.0.0.1");
