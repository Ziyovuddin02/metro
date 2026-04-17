const { Telegraf, session, Markup } = require("telegraf");
const fs = require("fs");
const XLSX = require("xlsx");

const bot = new Telegraf("8756228473:AAGaQEaOc3BXI_1H9W6aEYItEzJnmSrbmgg");
const ADMIN_IDS = [1514472577, 379398449];

bot.use(session());

// 🌐 MATNLAR
const texts = {
  uz: {
    start: "👋 Assalomu alaykum!\n Chinoz tumanidagi chet davlatlariga chiquvchi migrantlarni ro'yhatga olish bo'tiga xush kelibsiz!/\n\nFamiliya Ismingizni kiriting:",
    phone: "📞 Telefon raqamingizni yuboring:",
    phoneManual: "Telefon raqamni qo'lda kiritish",
    phoneEnter: "Telefon raqamingizni yozing:",
    district: "Siz yashab turgan tumaningiz:",
    mfy: "MFY nomi:",
    street: "Ko‘cha nomi:",
    house: "Uy raqami:",
    language: "Chet tillarini bilasizmi?:",
    salary: "Qancha oylik olishni xohlaysiz?",
    problem: " Sizni qiynayotgan muammo va kamchiliklar bormi?:",
    goal: "Chetga chiqishdan asosiy maqsadingiz qanday?",
    saved: "✅ Ma’lumot saqlandi!"
  },
  ru: {
    start: "👋 Здравствуйте!\nДобро пожаловать в бот регистрации мигрантов Чиназского района!\n\nВведите ФИО:",
    phone: "📞 Отправьте номер телефона:",
    phoneManual: "Ввести номер вручную",
    phoneEnter: "Введите номер телефона:",
    district: "Ваш район:",
    mfy: "Название МФЙ:",
    street: "Название улицы:",
    house: "Номер дома:",
    language: "Знаете ли иностранные языки?:",
    salary: "Какую зарплату хотите получать?",
    problem: "Какие у вас проблемы или трудности?:",
    goal: "Какова основная цель выезда за границу?",
    saved: "✅ Данные сохранены!"
  }
};

// START
bot.start((ctx) => {
  ctx.session = { step: 0, data: {}, lang: "" };

  ctx.reply(
    "Tilni tanlang / Выберите язык",
    Markup.keyboard([
      ["🇺🇿 O‘zbekcha", "🇷🇺 Русский"]
    ]).resize()
  );
});





bot.command("export", async (ctx) => {
  if (!ADMIN_IDS.includes(ctx.from.id)) {
    return ctx.reply("❌ Siz admin emassiz!");
  }

  if (!fs.existsSync("db.json")) return ctx.reply("Ma'lumot yo'q");

  let db = JSON.parse(fs.readFileSync("db.json"));

  if (!fs.existsSync("data")) fs.mkdirSync("data");

  const data = db.users.map((u) => ({
    "Sana": u.created_at,
    "Ism": u.fullname,
    "Telefon": u.phone,
    "Tuman": u.district,
    "MFY": u.mfy,
    "Kocha": u.street,
    "Uy": u.house,
    "Til": u.language,
    "Oylik": u.salary,
    "Muammo": u.problem,
    "Maqsad": u.goal
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Migrantlar");

  const filePath = "data/export.xlsx";
  XLSX.writeFile(wb, filePath);

  await ctx.replyWithDocument({ source: filePath });
});

















// TEXT
bot.on("text", (ctx) => {
  if (!ctx.session) return;

  const text = ctx.message.text;
  const step = ctx.session.step;
  let lang = ctx.session.lang;

  // 🌐 til tanlash
  if (!lang) {
    if (text.includes("O‘zbek")) {
      ctx.session.lang = "uz";
      ctx.session.step = 1;
      return ctx.reply(texts.uz.start);
    }

    if (text.includes("Русский")) {
      ctx.session.lang = "ru";
      ctx.session.step = 1;
      return ctx.reply(texts.ru.start);
    }
  }

  lang = ctx.session.lang;

  switch (step) {
    case 1:
      ctx.session.data.fullname = text;
      ctx.session.step = 2;

      return ctx.reply(
        texts[lang].phone,
        Markup.keyboard([
          [Markup.button.contactRequest("📲")],
          [texts[lang].phoneManual]
        ]).resize()
      );

    case 2:
      if (text === texts[lang].phoneManual) {
        ctx.session.step = 3;
        return ctx.reply(texts[lang].phoneEnter);
      }
      break;

    case 3:
      ctx.session.data.phone = text;
      ctx.session.step = 4;
      return ctx.reply(texts[lang].district);

    case 4:
      ctx.session.data.district = text;
      ctx.session.step = 5;
      return ctx.reply(texts[lang].mfy);

    case 5:
      ctx.session.data.mfy = text;
      ctx.session.step = 6;
      return ctx.reply(texts[lang].street);

    case 6:
      ctx.session.data.street = text;
      ctx.session.step = 7;
      return ctx.reply(texts[lang].house);

    case 7:
      ctx.session.data.house = text;
      ctx.session.step = 8;
      return ctx.reply(texts[lang].language);

    case 8:
      ctx.session.data.language = text;
      ctx.session.step = 9;
      return ctx.reply(texts[lang].salary);

    case 9:
      ctx.session.data.salary = text;
      ctx.session.step = 10;
      return ctx.reply(texts[lang].problem);

    case 10:
      ctx.session.data.problem = text;
      ctx.session.step = 11;
      return ctx.reply(texts[lang].goal);

    case 11:
      ctx.session.data.goal = text;

      saveData(ctx.session.data);

      return ctx.reply(texts[lang].saved, Markup.removeKeyboard());
  }
});

// CONTACT
bot.on("contact", (ctx) => {
  if (!ctx.session) return;

  ctx.session.data.phone = ctx.message.contact.phone_number;
  ctx.session.step = 4;

  const lang = ctx.session.lang || "uz";
  ctx.reply(texts[lang].district, Markup.removeKeyboard());
});

// SAVE (SANA QO‘SHILGAN)
function saveData(data) {
  let db;

  if (fs.existsSync("db.json")) {
    db = JSON.parse(fs.readFileSync("db.json"));
  } else {
    db = { users: [] };
  }

  const now = new Date();
  const sana = now.toLocaleString("uz-UZ", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });

  db.users.push({
    id: Date.now(),
    created_at: sana,
    ...data,
  });

  fs.writeFileSync("db.json", JSON.stringify(db, null, 2));
}

// START
bot.launch();
console.log("🔥 2 TILLI + SANA BOT ishga tushdi");