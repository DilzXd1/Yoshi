const { Telegraf } = require("telegraf");
const fs = require("fs");

const BOT_TOKEN = "ISI_TOKEN_BOT_KAMU";
const bot = new Telegraf(BOT_TOKEN);

/* ================= DATABASE ================= */
const DB_FILE = "./database.json";

function loadDB() {
  return JSON.parse(fs.readFileSync(DB_FILE));
}

function saveDB(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

/* ================= UTIL ================= */
function isOwner(id, db) {
  return db.owner.includes(id);
}
function isAdmin(id, db) {
  return db.admin.includes(id) || isOwner(id, db);
}
function isReseller(id, db) {
  return db.reseller.includes(id) || isAdmin(id, db);
}

/* ================= TRACK GROUP ================= */
bot.on("message", async (ctx, next) => {
  if (ctx.chat.type.includes("group")) {
    const db = loadDB();
    if (!db.groups.includes(ctx.chat.id)) {
      db.groups.push(ctx.chat.id);
      saveDB(db);
    }
  }
  next();
});

/* ================= BLACKLIST ================= */
bot.command("addblacklist", (ctx) => {
  const db = loadDB();
  if (!isOwner(ctx.from.id, db))
    return ctx.reply("❌ Owner only");

  if (!ctx.chat.type.includes("group"))
    return ctx.reply("❌ Gunakan di group");

  if (db.blacklist_group.includes(ctx.chat.id))
    return ctx.reply("⚠️ Group sudah di blacklist");

  db.blacklist_group.push(ctx.chat.id);
  saveDB(db);

  ctx.reply("✅ Group berhasil di blacklist");
});

bot.command("delblacklist", (ctx) => {
  const db = loadDB();
  if (!isOwner(ctx.from.id, db))
    return ctx.reply("❌ Owner only");

  db.blacklist_group = db.blacklist_group.filter(
    (id) => id !== ctx.chat.id
  );
  saveDB(db);

  ctx.reply("✅ Group dihapus dari blacklist");
});

bot.command("listblacklist", (ctx) => {
  const db = loadDB();
  if (!isOwner(ctx.from.id, db))
    return ctx.reply("❌ Owner only");

  if (db.blacklist_group.length === 0)
    return ctx.reply("📭 Blacklist kosong");

  ctx.reply(
    "🚫 Blacklist Group:\n" +
      db.blacklist_group.map((id) => `- ${id}`).join("\n")
  );
});

/* ================= SHARE ================= */
/*
Cara pakai:
reply text → /share
*/
bot.command("share", async (ctx) => {
  const db = loadDB();
  if (!isAdmin(ctx.from.id, db))
    return ctx.reply("❌ Admin only");

  if (!ctx.message.reply_to_message)
    return ctx.reply("⚠️ Reply text yang ingin di share");

  const text = ctx.message.reply_to_message.text;
  if (!text) return ctx.reply("❌ Hanya support text");

  let sent = 0;
  let skipped = 0;

  for (const groupId of db.groups) {
    if (db.blacklist_group.includes(groupId)) {
      skipped++;
      continue;
    }

    try {
      await bot.telegram.sendMessage(groupId, text);
      sent++;
    } catch (e) {}
  }

  ctx.reply(
    `📢 Share selesai\n✅ Terkirim: ${sent}\n🚫 Dilewati (Blacklist): ${skipped}`
  );
});

/* ================= ROLE MANAGEMENT ================= */
bot.command("addadmin", (ctx) => {
  const db = loadDB();
  if (!isOwner(ctx.from.id, db))
    return ctx.reply("❌ Owner only");

  const id = Number(ctx.message.text.split(" ")[1]);
  if (!id) return ctx.reply("⚠️ /addadmin <id>");

  if (!db.admin.includes(id)) db.admin.push(id);
  saveDB(db);

  ctx.reply("✅ Admin ditambahkan");
});

bot.command("addreseller", (ctx) => {
  const db = loadDB();
  if (!isAdmin(ctx.from.id, db))
    return ctx.reply("❌ Admin only");

  const id = Number(ctx.message.text.split(" ")[1]);
  if (!id) return ctx.reply("⚠️ /addreseller <id>");

  if (!db.reseller.includes(id)) db.reseller.push(id);
  saveDB(db);

  ctx.reply("✅ Reseller ditambahkan");
});

bot.command("listrole", (ctx) => {
  const db = loadDB();
  ctx.reply(
    `👑 Owner: ${db.owner.join(", ")}
🛡 Admin: ${db.admin.join(", ")}
💼 Reseller: ${db.reseller.join(", ")}`
  );
});

/* ================= START ================= */
bot.launch();
console.log("🤖 Bot Telegram berjalan");

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
