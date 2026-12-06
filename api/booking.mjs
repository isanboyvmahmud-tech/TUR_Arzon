import { processBookingRequest, readJsonBody, sendJson } from "./_lib/booking.mjs";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { ok: false, error: "Method Not Allowed" });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, 400, { ok: false, error: err.message });
  }

  try {
    const result = await processBookingRequest({
      body,
      token: process.env.TELEGRAM_BOT_TOKEN || "",
      chatId: process.env.TELEGRAM_CHAT_ID || "",
      promoSecret: process.env.PROMO_SECRET || "",
      promoDiscountPercent: Number(process.env.PROMO_DISCOUNT_PERCENT) || 10
    });
    return sendJson(res, result.status, result.payload);
  } catch (err) {
    return sendJson(res, 502, { ok: false, code: "NETWORK_ERROR", error: err.message });
  }
}
