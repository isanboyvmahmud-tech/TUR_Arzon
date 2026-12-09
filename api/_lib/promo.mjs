import crypto from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Returns ISO week key in Asia/Tashkent (UTC+5), e.g. "2026-W49".
 */
export function getTashkentWeekInfo(now = new Date()) {
  const tashkentMs = now.getTime() + 5 * 60 * 60 * 1000;
  const local = new Date(tashkentMs);

  const temp = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((temp - yearStart) / 86400000 + 1) / 7);
  const weekKey = `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;

  const monday = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - (dayNum - 1)));
  const sunday = new Date(Date.UTC(monday.getUTCFullYear(), monday.getUTCMonth(), monday.getUTCDate() + 6));
  const fmt = (d) =>
    `${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${d.getUTCFullYear()}`;

  return {
    weekKey,
    rangeLabel: `${fmt(monday)} – ${fmt(sunday)}`
  };
}

/**
 * Generates deterministic, unguessable weekly code using HMAC-SHA256.
 * Both Vercel serverless functions and local server.mjs derive the exact same code for a given week.
 */
export function getWeeklyPromoDetails({ secret, discountPercent = 10, now = new Date() } = {}) {
  if (!secret) {
    throw new Error("Missing PROMO_SECRET or TELEGRAM_BOT_TOKEN");
  }
  const { weekKey, rangeLabel } = getTashkentWeekInfo(now);
  const digest = crypto.createHmac("sha256", String(secret)).update(`turarzon:${weekKey}`).digest();

  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += ALPHABET[digest[i] % ALPHABET.length];
  }

  return {
    weekKey,
    rangeLabel,
    code: `TUR-${suffix}`,
    discountPercent: Number(discountPercent) || 10
  };
}

function timingSafeMatch(expectedStr, actualStr) {
  const expected = Buffer.from(String(expectedStr).toUpperCase(), "utf8");
  const actual = Buffer.from(String(actualStr).toUpperCase(), "utf8");
  if (expected.length === 0 || expected.length !== actual.length) {
    return false;
  }
  return crypto.timingSafeEqual(expected, actual);
}

export function verifyPromoCode(
  rawInput,
  {
    secret,
    discountPercent = 10,
    now = new Date(),
    customCode = process.env.CUSTOM_PROMO_CODE,
    customDiscount = process.env.CUSTOM_PROMO_DISCOUNT,
    customExpiresAt = process.env.CUSTOM_PROMO_EXPIRES_AT
  } = {}
) {
  const normalized = String(rawInput || "").trim().toUpperCase();
  if (!normalized || normalized.length > 32) {
    return { valid: false, discountPercent: 0 };
  }

  // Check special time-limited custom promo code first (e.g. 3-day campaign)
  const cleanCustom = String(customCode || "").trim().toUpperCase();
  if (cleanCustom) {
    const expMs = customExpiresAt ? Date.parse(String(customExpiresAt).trim()) : NaN;
    const isNotExpired = !customExpiresAt || (!Number.isNaN(expMs) && now.getTime() <= expMs);
    if (isNotExpired && timingSafeMatch(cleanCustom, normalized)) {
      const pct = Math.min(95, Math.max(1, Number(customDiscount) || 0));
      if (pct > 0) {
        return { valid: true, discountPercent: pct, code: cleanCustom, custom: true };
      }
    }
  }

  if (!secret) {
    return { valid: false, discountPercent: 0 };
  }

  const details = getWeeklyPromoDetails({ secret, discountPercent, now });
  const isMatch = timingSafeMatch(details.code, normalized);
  return isMatch
    ? { valid: true, discountPercent: details.discountPercent, code: details.code, weekKey: details.weekKey }
    : { valid: false, discountPercent: 0 };
}

export async function sendAdminPromoTelegram({ token, adminChatId, code, weekKey, rangeLabel, discountPercent }) {
  const text = [
    `🎟 <b>YANGI HAFTALIK PROMOKOD!</b>`,
    ``,
    `📅 <b>Hafta:</b> ${weekKey} (${rangeLabel})`,
    `🔑 <b>Promokod:</b> <code>${code}</code>`,
    `💥 <b>Qo'shimcha chegirma:</b> -${discountPercent}%`,
    ``,
    `<i>Bu kod saytning o'zida ko'rinmaydi — faqat siz bergan mijozlar bron qilishda qo'llay oladi.</i>`
  ].join("\n");

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: adminChatId,
      text,
      parse_mode: "HTML"
    })
  });
  const data = await res.json();
  if (!data.ok) {
    throw new Error(data.description || "Telegram sendMessage failed");
  }
  return true;
}
