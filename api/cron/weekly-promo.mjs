import { getWeeklyPromoDetails, sendAdminPromoTelegram } from "../_lib/promo.mjs";
import { sendJson } from "../_lib/booking.mjs";

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return sendJson(res, 405, { ok: false, error: "Method Not Allowed" });
  }

  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.authorization || "";
    if (authHeader !== `Bearer ${cronSecret}`) {
      return sendJson(res, 401, { ok: false, error: "Unauthorized" });
    }
  }

  const token = process.env.TELEGRAM_BOT_TOKEN || "";
  const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID || process.env.TELEGRAM_CHAT_ID || "";
  const secret = process.env.PROMO_SECRET || token;
  const discountPercent = Number(process.env.PROMO_DISCOUNT_PERCENT) || 10;

  if (!token || !adminChatId) {
    return sendJson(res, 500, { ok: false, error: "TELEGRAM_BOT_TOKEN or TELEGRAM_ADMIN_CHAT_ID missing" });
  }

  try {
    const details = getWeeklyPromoDetails({ secret, discountPercent });
    await sendAdminPromoTelegram({
      token,
      adminChatId,
      code: details.code,
      weekKey: details.weekKey,
      rangeLabel: details.rangeLabel,
      discountPercent: details.discountPercent
    });
    return sendJson(res, 200, { ok: true, weekKey: details.weekKey });
  } catch (err) {
    return sendJson(res, 502, { ok: false, error: err.message });
  }
}
