import { verifyPromoCode } from "../_lib/promo.mjs";
import { readJsonBody, sendJson } from "../_lib/booking.mjs";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { ok: false, error: "Method Not Allowed" });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, 400, { ok: false, valid: false, error: err.message });
  }

  const secret = process.env.PROMO_SECRET || process.env.TELEGRAM_BOT_TOKEN || "";
  const discountPercent = Number(process.env.PROMO_DISCOUNT_PERCENT) || 10;
  const result = verifyPromoCode(body.code, { secret, discountPercent });

  return sendJson(res, 200, {
    ok: true,
    valid: result.valid,
    discountPercent: result.valid ? result.discountPercent : 0
  });
}
