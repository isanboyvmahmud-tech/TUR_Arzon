import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.join(__dirname, ".env");

function readEnv() {
  if (!fs.existsSync(ENV_PATH)) return {};
  const raw = fs.readFileSync(ENV_PATH, "utf8");
  const out = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    out[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return out;
}

function updateEnvChatId(chatId) {
  let raw = fs.existsSync(ENV_PATH) ? fs.readFileSync(ENV_PATH, "utf8") : "";
  if (/^TELEGRAM_CHAT_ID=.*$/m.test(raw)) {
    raw = raw.replace(/^TELEGRAM_CHAT_ID=.*$/m, `TELEGRAM_CHAT_ID=${chatId}`);
  } else {
    raw = raw.trimEnd() + `\nTELEGRAM_CHAT_ID=${chatId}\n`;
  }
  fs.writeFileSync(ENV_PATH, raw, "utf8");
}

async function main() {
  const env = readEnv();
  const token = process.env.TELEGRAM_BOT_TOKEN || env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.error("Xatolik: .env faylida TELEGRAM_BOT_TOKEN topilmadi.");
    process.exit(1);
  }

  const meRes = await fetch(`https://api.telegram.org/bot${token}/getMe`);
  const meData = await meRes.json();
  if (!meData.ok) {
    console.error("Bot token noto'g'ri yoki ishlamayapti:", meData.description);
    process.exit(1);
  }
  console.log(`\nBot topildi: @${meData.result.username} (${meData.result.first_name})`);

  const updRes = await fetch(`https://api.telegram.org/bot${token}/getUpdates?limit=50`);
  const updData = await updRes.json();
  const updates = updData.result || [];

  const chats = new Map();
  for (const u of updates) {
    const src = u.message || u.edited_message || u.my_chat_member || u.channel_post;
    const chat = src?.chat;
    if (chat) {
      chats.set(chat.id, {
        id: chat.id,
        type: chat.type,
        title: chat.title || chat.username || chat.first_name || "Nomsiz"
      });
    }
  }

  const allChats = [...chats.values()];
  const groupChats = allChats.filter((c) => c.type === "group" || c.type === "supergroup");

  if (allChats.length === 0) {
    console.log("\nHozircha bot hech qaysi guruhda xabar ko'rmadi.");
    console.log("Qilinadigan ishlar:");
    console.log(`  1. Telegram'da guruhingizni oching va @${meData.result.username} botini qo'shing (Admin qilsangiz yaxshiroq).`);
    console.log("  2. Guruh ichida /start deb yozing.");
    console.log("  3. So'ng yana 'npm run telegram:id' buyrug'ini ishga tushiring.\n");
    process.exit(0);
  }

  console.log("\nTopilgan chatlar:");
  for (const c of allChats) {
    console.log(`  - [${c.type}] ${c.title} -> ID: ${c.id}`);
  }

  const target = groupChats[groupChats.length - 1] || allChats[allChats.length - 1];
  updateEnvChatId(target.id);
  console.log(`\n.env fayliga saqlandi: TELEGRAM_CHAT_ID=${target.id} (${target.title})`);

  const testRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: target.id,
      text: "✅ <b>TurArzon bron boti muvaffaqiyatli ulandi!</b>\nSaytdan kelgan barcha bronlar shu guruhga yuboriladi.",
      parse_mode: "HTML"
    })
  });
  const testData = await testRes.json();
  if (testData.ok) {
    console.log("Test xabar guruhga muvaffaqiyatli yuborildi!\n");
  } else {
    console.error("Test xabar yuborishda xatolik:", testData.description);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Xatolik:", err.message);
  process.exit(1);
});
