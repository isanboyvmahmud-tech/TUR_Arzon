import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATE_PATH = path.join(__dirname, ".promo-state.json");
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Returns ISO week key in Asia/Tashkent (UTC+5), e.g. "2026-W49".
 */
export function getTashkentWeekInfo(now = new Date()) {
  const tashkentMs = now.getTime() + 5 * 60 * 60 * 1000;
  const local = new Date(tashkentMs);

  // ISO week calculation in UTC fields of shifted Tashkent date
  const temp = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((temp - yearStart) / 86400000) + 1) / 7);
  const weekKey = `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;

  // Calculate Monday..Sunday dates in Tashkent for readable notification
  const monday = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - (dayNum - 1)));
  const sunday = new Date(Date.UTC(monday.getUTCFullYear(), monday.getUTCMonth(), monday.getUTCDate() + 6));
  const fmt = (d) =>
    `${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${d.getUTCFullYear()}`;

  return {
    weekKey,
    rangeLabel: `${fmt(monday)} – ${fmt(sunday)}`
  };
}

function generatePromoCode() {
  const bytes = crypto.randomBytes(6);
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `TUR-${suffix}`;
}

function readState() {
  try {
    if (!fs.existsSync(STATE_PATH)) return null;
    return JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
  } catch {
    return null;
  }
}

function writeState(state) {
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2), "utf8");
}

async function sendPromoNotification(token, chatId, state, rangeLabel) {
  const text = [
    `🎟 <b>YANGI HAFTALIK PROMOKOD!</b>`,
    ``,
    `📅 <b>Hafta:</b> ${state.weekKey} (${rangeLabel})`,
    `🔑 <b>Promokod:</b> <code>${state.code}</code>`,
    `💥 <b>Qo'shimcha chegirma:</b> -${state.discountPercent}%`,
    ``,
    `<i>Bu kod saytning o'zida ko'rinmaydi — faqat siz bergan mijozlar bron qilishda qo'llay oladi.</i>`
  ].join("\n");

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "HTML"
    })
  });
  const data = await res.json();
  return data.ok === true;
}

export async function ensureWeeklyPromo({ token, adminChatId, discountPercent = 10 } = {}) {
  const { weekKey, rangeLabel } = getTashkentWeekInfo();
  let state = readState();
  let changed = false;

  if (!state || state.weekKey !== weekKey || !state.code) {
    state = {
      weekKey,
      rangeLabel,
      code: generatePromoCode(),
      discountPercent: Number(discountPercent) || 10,
      createdAt: new Date().toISOString(),
      notifiedWeekKey: ""
    };
    writeState(state);
    changed = true;
  }

  if (token && adminChatId && state.notifiedWeekKey !== weekKey) {
    try {
      const sent = await sendPromoNotification(token, adminChatId, state, rangeLabel);
      if (sent) {
        state.notifiedWeekKey = weekKey;
        writeState(state);
      }
    } catch (err) {
      console.error("Promo Telegram notification error:", err.message);
    }
  }

  return { state, rotated: changed };
}

export async function verifyPromoCode(rawInput, config) {
  const normalized = String(rawInput || "").trim().toUpperCase();
  if (!normalized || normalized.length > 32) {
    return { valid: false, discountPercent: 0 };
  }

  const { state } = await ensureWeeklyPromo(config);
  const expected = Buffer.from(String(state.code).toUpperCase(), "utf8");
  const actual = Buffer.from(normalized, "utf8");

  if (expected.length !== actual.length) {
    return { valid: false, discountPercent: 0 };
  }

  const isMatch = crypto.timingSafeEqual(expected, actual);
  return isMatch
    ? { valid: true, discountPercent: state.discountPercent, code: state.code }
    : { valid: false, discountPercent: 0 };
}
