import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ensureWeeklyPromo, verifyPromoCode } from "./promo-manager.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = __dirname;
const ENV_PATH = path.join(ROOT_DIR, ".env");

const BLOCKED_FILES = new Set([
  ".env",
  ".env.example",
  ".gitignore",
  ".promo-state.json",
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
    discountPercent: Number(process.env.PROMO_DISCOUNT_PERCENT) || 10
  };
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 65536) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const text = Buffer.concat(chunks).toString("utf8");
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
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

function formatUsd(amount) {
  return "$" + Number(amount).toLocaleString("en-US");
}

function buildTelegramMessage(body, refCode, verifiedPromo) {
  const now = new Date().toLocaleString("ru-RU", { timeZone: "Asia/Tashkent" });
  const langLabel = (body.lang || "uz").toUpperCase();

  if (body.type === "contact") {
    const lines = [
      `💬 <b>YANGI MASLAHAT SO'ROVI</b>`,
      `🆔 Kod: <code>${escapeHtml(refCode)}</code>`,
      ``,
      `👤 <b>Mijoz:</b> ${escapeHtml(body.name)}`,
      `📞 <b>Aloqa:</b> ${escapeHtml(body.phone)}`,
      `🌍 <b>Yo'nalish:</b> ${escapeHtml(body.destination || "Maslahat kerak")}`
    ];
    if (body.message) {
      lines.push(`📝 <b>Izoh:</b> ${escapeHtml(body.message)}`);
    }
    lines.push(``, `🌐 Til: ${escapeHtml(langLabel)} • 🕒 ${escapeHtml(now)}`);
    return lines.join("\n");
  }

  let finalPriceText = body.totalPrice;
  if (verifiedPromo?.valid && Number.isFinite(Number(body.baseTotalUsd)) && Number(body.baseTotalUsd) > 0) {
    const base = Number(body.baseTotalUsd);
    const discounted = Math.round(base * (1 - verifiedPromo.discountPercent / 100));
    finalPriceText = formatUsd(discounted);
  }

  const lines = [
    `✈️ <b>YANGI TUR BRONI</b>`,
    `🆔 Buyurtma: <code>${escapeHtml(refCode)}</code>`,
    ``,
    `📍 <b>Yo'nalish:</b> ${escapeHtml(body.tourName)}`,
    `🏷 <b>Toifa:</b> ${escapeHtml(body.tierName)}`,
    `👥 <b>Sayohatchilar:</b> ${escapeHtml(body.guests)} kishi`,
    `📅 <b>Jo'nash sanasi:</b> ${escapeHtml(body.date)}`,
    `💵 <b>Yakuniy narx:</b> <b>${escapeHtml(finalPriceText)}</b>`
  ];
  if (body.savedAmount) {
    lines.push(`🎉 <b>Mavsumiy chegirma:</b> ${escapeHtml(body.savedAmount)}`);
  }
  if (verifiedPromo?.valid) {
    lines.push(`🎟 <b>Promokod:</b> <code>${escapeHtml(verifiedPromo.code)}</code> (-${verifiedPromo.discountPercent}%)`);
  }
  lines.push(
    ``,
    `👤 <b>Mijoz:</b> ${escapeHtml(body.name)}`,
    `📞 <b>Telefon / TG:</b> ${escapeHtml(body.phone)}`
  );
  if (body.notes) {
    lines.push(`📝 <b>Izoh:</b> ${escapeHtml(body.notes)}`);
  }
  lines.push(``, `🌐 Til: ${escapeHtml(langLabel)} • 🕒 ${escapeHtml(now)}`);
  return lines.join("\n");
}

async function handlePromoValidate(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    sendJson(res, 400, { ok: false, valid: false, error: err.message });
    return;
  }

  const result = await verifyPromoCode(body.code, getPromoConfig());
  sendJson(res, 200, {
    ok: true,
    valid: result.valid,
    discountPercent: result.valid ? result.discountPercent : 0
  });
}

async function handleBookingRequest(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    sendJson(res, 400, { ok: false, error: err.message });
    return;
  }

  const name = String(body.name || "").trim();
  const phone = String(body.phone || "").trim();
  if (!name || !phone) {
    sendJson(res, 400, { ok: false, error: "Name and phone are required" });
    return;
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    sendJson(res, 500, { ok: false, code: "MISSING_TOKEN", error: "TELEGRAM_BOT_TOKEN missing in .env" });
    return;
  }

  let chatId = process.env.TELEGRAM_CHAT_ID;
  if (!chatId) {
    chatId = await discoverGroupChatId(token);
  }
  if (!chatId) {
    sendJson(res, 503, {
      ok: false,
      code: "MISSING_CHAT_ID",
      error: "Telegram group chat ID not configured yet. Add @tur_arzonbot to your group and run npm run telegram:id."
    });
    return;
  }

  const verifiedPromo = body.promoCode
    ? await verifyPromoCode(body.promoCode, getPromoConfig())
    : { valid: false, discountPercent: 0 };

  const refCode = "TA-" + Math.floor(100000 + Math.random() * 900000);
  const text = buildTelegramMessage(body, refCode, verifiedPromo);

  try {
    const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML"
      })
    });
    const tgData = await tgRes.json();
    if (!tgData.ok) {
      sendJson(res, 502, { ok: false, code: "TELEGRAM_ERROR", error: tgData.description || "Telegram API error" });
      return;
    }
    sendJson(res, 200, { ok: true, refCode });
  } catch (err) {
    sendJson(res, 502, { ok: false, code: "NETWORK_ERROR", error: err.message });
  }
}

function resolveSafePath(reqUrl) {
  const cleanUrl = decodeURIComponent((reqUrl || "/").split("?")[0]);
  const relativePath = cleanUrl === "/" ? "index.html" : cleanUrl.replace(/^\/+/, "");
  const segments = relativePath.split(/[\\/]/);
  if (segments.some((seg) => seg.startsWith("."))) {
    return null;
  }
  if (BLOCKED_FILES.has(relativePath.toLowerCase())) {
    return null;
  }
  const fullPath = path.resolve(ROOT_DIR, relativePath);
  if (!fullPath.startsWith(ROOT_DIR)) {
    return null;
  }
  return fullPath;
}

loadEnv();

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  if (req.method === "POST" && urlPath === "/api/promo/validate") {
    await handlePromoValidate(req, res);
    return;
  }

  if (req.method === "POST" && urlPath === "/api/booking") {
    await handleBookingRequest(req, res);
    return;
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

  // Check every 15 minutes for week turnover
  const promoTimer = setInterval(() => {
    ensureWeeklyPromo(getPromoConfig()).catch(() => {});
  }, 15 * 60 * 1000);
  promoTimer.unref();
});

server.listen(port, "127.0.0.1");
