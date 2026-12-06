import { verifyPromoCode } from "./promo.mjs";

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

export async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") {
    return req.body;
  }
  if (typeof req.body === "string") {
    return req.body ? JSON.parse(req.body) : {};
  }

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

function formatUsd(amount) {
  return "$" + Number(amount).toLocaleString("en-US");
}

export function buildTelegramMessage(body, refCode, verifiedPromo) {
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

export async function processBookingRequest({ body, token, chatId, promoSecret, promoDiscountPercent }) {
  const name = String(body.name || "").trim();
  const phone = String(body.phone || "").trim();
  if (!name || !phone) {
    return { status: 400, payload: { ok: false, error: "Name and phone are required" } };
  }

  if (!token) {
    return { status: 500, payload: { ok: false, code: "MISSING_TOKEN", error: "TELEGRAM_BOT_TOKEN missing" } };
  }
  if (!chatId) {
    return { status: 503, payload: { ok: false, code: "MISSING_CHAT_ID", error: "TELEGRAM_CHAT_ID missing" } };
  }

  const verifiedPromo = body.promoCode
    ? verifyPromoCode(body.promoCode, {
        secret: promoSecret || token,
        discountPercent: promoDiscountPercent
      })
    : { valid: false, discountPercent: 0 };

  const refCode = "TA-" + Math.floor(100000 + Math.random() * 900000);
  const text = buildTelegramMessage(body, refCode, verifiedPromo);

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
    return {
      status: 502,
      payload: { ok: false, code: "TELEGRAM_ERROR", error: tgData.description || "Telegram API error" }
    };
  }

  return { status: 200, payload: { ok: true, refCode } };
}
