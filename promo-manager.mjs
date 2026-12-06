import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getWeeklyPromoDetails, sendAdminPromoTelegram, verifyPromoCode as verifyHmacPromo } from "./api/_lib/promo.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATE_PATH = path.join(__dirname, ".promo-state.json");

function readState() {
  try {
    if (!fs.existsSync(STATE_PATH)) return {};
    return JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
  } catch {
    return {};
  }
}

function writeState(state) {
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2), "utf8");
}

export async function ensureWeeklyPromo({ token, adminChatId, secret, discountPercent = 10 } = {}) {
  const details = getWeeklyPromoDetails({ secret: secret || token, discountPercent });
  const prev = readState();
  const rotated = prev.weekKey !== details.weekKey || prev.code !== details.code;

  let notifiedWeekKey = rotated ? "" : prev.notifiedWeekKey || "";

  if (token && adminChatId && notifiedWeekKey !== details.weekKey) {
    try {
      await sendAdminPromoTelegram({
        token,
        adminChatId,
        code: details.code,
        weekKey: details.weekKey,
        rangeLabel: details.rangeLabel,
        discountPercent: details.discountPercent
      });
      notifiedWeekKey = details.weekKey;
    } catch (err) {
      console.error("Promo Telegram notification error:", err.message);
    }
  }

  writeState({
    weekKey: details.weekKey,
    rangeLabel: details.rangeLabel,
    code: details.code,
    discountPercent: details.discountPercent,
    notifiedWeekKey
  });

  return { state: details, rotated };
}

export async function verifyPromoCode(rawInput, config) {
  return verifyHmacPromo(rawInput, {
    secret: config.secret || config.token,
    discountPercent: config.discountPercent
  });
}
