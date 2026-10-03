/**
 * Uzbek (Latin) UI copy. This object defines the message shape: `ru.ts` must
 * provide exactly the same keys (checked by the `Messages` type).
 * Apostrophes: o‘/g‘ use U+2018, the glottal stop uses U+2019.
 */
export const uz = {
  app: {
    name: "genImage",
  },
  shell: {
    navLabel: "Asosiy navigatsiya",
    createPost: "Post yaratish",
    inspiration: "Ilhom",
    sheetTitle: "Menyu",
    sheetDescription: "Bo‘limlar, holat va interfeys tili.",
    toggleSidebar: "Menyuni ochish yoki yopish",
  },
  status: {
    previewMode: "Namuna rejimi",
    previewDetail: "OpenAI ulanmagan · faqat test namunalari",
    ready: "OpenAI tayyor",
    readyDetail: "Generatsiya pullik API orqali ishlaydi",
    notConfigured: "OpenAI sozlanmagan",
    notConfiguredDetail: "Generatsiya o‘chirilgan, forma ishlaydi",
    language: "Interfeys tili",
  },
  pages: {
    create: {
      title: "Post yaratish",
      context: "Instagram uchun 4:5 post",
    },
    inspiration: {
      title: "Ilhom",
      context: "Tanlangan namunaviy rasmlar",
    },
  },
  form: {
    heading: "Post ma’lumotlari",
    description: "Bitta tayyor poster uchun uch qadam.",
    stepLabel: (step: number) => `${step}-qadam.`,
    optional: "ixtiyoriy",
    product: {
      title: "Mahsulot",
      note: "Mahsulotning aniq surati, shaffof fonli PNG yoki tayyor poster.",
      choose: "Mahsulot rasmini tanlang",
      previewAlt: (name: string) => `Tanlangan mahsulot rasmi: ${name}`,
      required: "Mahsulot rasmini tanlang.",
    },
    inspiration: {
      title: "Ilhom",
      note: "Galereyadan namuna tanlang yoki o‘zingiznikini yuklang. Faqat bittasi ishlatiladi.",
      choose: "O‘z rasmingizni yuklang",
      previewAlt: (name: string) => `Tanlangan ilhom rasmi: ${name}`,
      required: "Galereyadan namuna tanlang yoki o‘z rasmingizni yuklang.",
      chooseGallery: "Galereyadan tanlash",
      or: "yoki",
      galleryBadge: "Galereya",
      change: "Almashtirish",
      changeLabel: (label: string) => `“${label}” namunasini almashtirish`,
      uploadOwn: "O‘zimnikini yuklash",
      removeLabel: (label: string) => `“${label}” namunasini olib tashlash`,
      selected: (label: string) => `“${label}” namunasi tanlandi.`,
    },
    details: {
      title: "Ko‘rsatmalar va tafsilotlar",
      note: "Mahsulot, taklif va kerakli uslubni yozing.",
    },
    counter: (length: number, max: number) =>
      `${max} belgidan ${length} tasi ishlatildi.`,
    fields: {
      productName: {
        label: "Mahsulot nomi",
        help: "Aynan o‘zingiz yozadigan shaklda — harflari va belgilari bilan.",
      },
      offerDetails: {
        label: "Mahsulot va taklif tafsilotlari",
        help: "Tarkib, miqdor, hajm, narx, chegirma, aloqa. Faqat aniq ma’lumotlarni yozing — yetishmagan narsa o‘ylab topilmaydi.",
      },
      exactText: {
        label: "Postdagi aniq matn",
        help: "So‘zma-so‘z ko‘rsatiladi. Bo‘sh qolsa, yangi reklama matni qo‘shilmaydi (qadoqdagi yozuvlar qolishi mumkin).",
      },
      creativeInstructions: {
        label: "Ijodiy ko‘rsatmalar",
        help: "Masalan: “Shu savat kompozitsiyasini brend ranglarimiz bilan qiling” yoki “Pushti gulli tahririy sahna yarating”.",
      },
      posterLanguage: {
        label: "Poster tili",
        help: "Postdagi matn tili. Interfeys tilidan alohida tanlanadi.",
        options: {
          uz: "O‘zbekcha (lotin)",
          ru: "Ruscha",
        },
      },
    },
    errors: {
      productNameRequired: "Mahsulot nomini kiriting.",
      creativeInstructionsRequired: "Ijodiy ko‘rsatmalarni yozing.",
      tooLong: (max: number, over: number) =>
        `Ko‘pi bilan ${max} belgi. ${over} ta belgini qisqartiring.`,
      summary: (count: number) =>
        `Yaratishdan oldin ${count} ta maydonni to‘g‘rilang.`,
    },
    mismatch: {
      title: "Til mos kelmasligi mumkin",
      cyrillicInUzbek:
        "Aniq matnda kirill harflari bor, poster tili esa o‘zbekcha (lotin). Matn tarjima qilinmaydi va o‘zgartirilmaydi — kerak bo‘lsa, o‘zingiz tuzating.",
      latinInRussian:
        "Aniq matn lotin harflarida, poster tili esa ruscha. Matn tarjima qilinmaydi va o‘zgartirilmaydi — kerak bo‘lsa, o‘zingiz tuzating.",
    },
    generate: "Yaratish",
    generating: "Yaratilmoqda…",
    paidNotice:
      "Generatsiya sozlangan pullik OpenAI API orqali ishlaydi. Har bir urinish uchun to‘lov olinishi mumkin.",
    fixtureNotice:
      "Hozir namuna rejimi: API chaqirilmaydi, faqat belgilangan test namunasi ko‘rsatiladi.",
    notConfiguredHint: "OpenAI sozlanmaguncha generatsiya o‘chirilgan.",
    activeHint:
      "Joriy generatsiya tugashini kuting. Hozirgi o‘zgarishlar keyingi generatsiyaga tegishli.",
  },
  gallery: {
    dialogTitle: "Ilhom galereyasi",
    dialogDescription:
      "Kompozitsiya, yorug‘lik va kayfiyat uchun bitta namunani tanlang. Rasmlar asl nisbatda ko‘rsatiladi.",
    gridLabel: "Ilhom namunalari",
    selected: "Tanlandi",
    inUse: "Ishlatilmoqda",
    use: "Shu namunani ishlatish",
    cancel: "Bekor qilish",
    close: "Yopish",
    pageIntro:
      "Postingiz uchun kompozitsiya, yorug‘lik va kayfiyat namunasini tanlang. Rasmlar asl nisbatda, kesilmasdan ko‘rsatiladi.",
    noneSelected: "Avval rasmni tanlang.",
    replacesUpload: "Yuklangan rasmingiz o‘rniga shu namuna ishlatiladi.",
    current: "Joriy ilhom",
    currentNone: "Hali tanlanmagan.",
    currentUpload: (name: string) => `Yuklangan fayl: ${name}`,
    uploadTitle: "O‘zingiznikini yuklang",
    uploadNote: "O‘z rasmingiz galereyadagi tanlovning o‘rnini egallaydi.",
    continue: "Post yaratishga o‘tish",
    pickHeading: "Galereyadan tanlash",
  },
  upload: {
    dragHint: "yoki shu yerga sudrab olib keling",
    dropAccept: "Rasmni shu yerga qo‘yib yuboring",
    dropReject: "Bu fayl turi qo‘llab-quvvatlanmaydi",
    checking: "Rasm tekshirilmoqda…",
    requirements: (maxSize: string) => `JPEG, PNG yoki WebP · ${maxSize} gacha`,
    replace: "Almashtirish",
    remove: "Olib tashlash",
    replaceLabel: (name: string) => `${name} faylini almashtirish`,
    removeLabel: (name: string) => `${name} faylini olib tashlash`,
    dismissLabel: "Xabarni yopish",
    selected: (name: string, state: string) => `${name} tanlandi. ${state}.`,
    state: {
      local: "Mahalliy ko‘rinish · yuklanmagan",
      uploading: "Yuklanmoqda…",
      uploaded: "Yuklandi",
      error: "Yuklashda xato",
    },
    rejectedFiles: (count: number) => `${count} ta fayl`,
    keptCurrent: "Joriy rasmingiz o‘zgarmadi.",
    errors: {
      invalidType:
        "Bu fayl turi qo‘llab-quvvatlanmaydi. JPEG, PNG yoki WebP rasm tanlang.",
      tooLarge: (size: string, limit: string) =>
        `Fayl hajmi ${size}. Har bir rasm uchun chegara — ${limit}.`,
      tooMany: "Bir vaqtda bitta rasm tanlang.",
      combinedTooLarge: (limit: string) =>
        `Ikkala rasm birgalikda ${limit} dan oshmasligi kerak. Kichikroq fayl tanlang.`,
      unreadable:
        "Bu faylni rasm sifatida ochib bo‘lmadi. U shikastlangan bo‘lishi mumkin — boshqa fayl tanlang.",
      animated:
        "Animatsiyali rasmlar qo‘llab-quvvatlanmaydi. Harakatsiz rasm tanlang.",
      tooManyPixels: (limit: number) =>
        `Rasm ${limit} megapikseldan katta. Kichikroq rasm tanlang.`,
      unknown: "Faylni tekshirib bo‘lmadi. Boshqa rasm tanlang.",
    },
  },
  units: {
    b: "B",
    kb: "KB",
    mb: "MB",
  },
  result: {
    heading: "Natija",
    fixtureBadge: "Test namunasi",
    fixtureCaptionLead: "Test namunasi.",
    fixtureCaption:
      "Faqat maket uchun namuna rasm — bu ilova tomonidan yaratilmagan.",
    fixtureFlow: "Namunaviy jarayon: API chaqirilmaydi, natija haqiqiy emas.",
    fixtureAlt:
      "Maket uchun 4:5 namunaviy atir posteri: pushti atirgullar orasida pushti shisha atir flakonini ushlab turgan qo‘l, “Radiant Pink” sarlavhasi bilan.",
    empty: {
      title: "Hali natija yo‘q",
      description:
        "Uch qadamni to‘ldiring va “Yaratish” tugmasini bosing. Tayyor post shu yerda chiqadi.",
    },
    stages: {
      preparing_prompt: "Prompt tayyorlanmoqda",
      generating_image: "Post yaratilmoqda",
      saving_result: "Natija saqlanmoqda",
    },
    stageNames: {
      preparing_prompt: "Prompt tayyorlash",
      generating_image: "Post yaratish",
      saving_result: "Natijani saqlash",
    },
    stageState: {
      done: "bajarildi",
      current: "jarayonda",
      pending: "navbatda",
    },
    active: {
      title: "Generatsiya ketmoqda",
      elapsed: "O‘tgan vaqt",
      seconds: (count: number) => `${count} s`,
      note: "Rasm tayyor bo‘lgach shu yerda chiqadi.",
    },
    completed: {
      announce: "Post tayyor.",
      alt: "Yaratilgan 4:5 Instagram posti",
      download: "Yuklab olish",
      generateAnother: "Yana yaratish",
      generateAnotherHint:
        "Joriy ma’lumotlar bilan yangi pullik generatsiya boshlanadi.",
    },
    meta: {
      label: "Generatsiya ma’lumotlari",
      model: "Model",
      size: "O‘lcham",
      quality: "Sifat",
      format: "Format",
      duration: "Davomiylik",
    },
    prompt: {
      toggle: "Yaratilgan prompt",
      readOnly: "Faqat o‘qish uchun",
      copy: "Nusxa olish",
      copied: "Nusxa olindi",
      copyFailed: "Nusxa olib bo‘lmadi. Matnni qo‘lda belgilang.",
    },
    previous: {
      title: "Oldingi natija",
      note: "Oxirgi muvaffaqiyatli post hali ham yuklab olinadi.",
    },
    failed: {
      title: (stage: string) => `“${stage}” bosqichida xato`,
      kinds: {
        configuration: "Serverdagi OpenAI sozlamalarini tuzatish kerak.",
        billing_or_quota:
          "OpenAI hisobida mablag‘ qolmagan yoki limitga yetilgan.",
        rate_limit:
          "OpenAI’ga juda ko‘p so‘rov yuborildi. Bir daqiqa kutib, qayta urinib ko‘ring.",
        refused:
          "OpenAI xavfsizlik tekshiruvi so‘rovni rad etdi. Rasmlar yoki ko‘rsatmalarni o‘zgartiring.",
        invalid_output: "Model foydalanib bo‘lmaydigan natija qaytardi.",
        timeout: "OpenAI belgilangan vaqtda javob bermadi.",
        network: "OpenAI bilan aloqa uzildi.",
        upstream: "OpenAI xato qaytardi.",
        storage: "Natijani saqlab bo‘lmadi.",
        unknown: "Kutilmagan xato yuz berdi.",
      },
      outcomeUnknown:
        "OpenAI tomonidagi natija noma’lum: so‘rov u yerda bajarilgan bo‘lishi mumkin.",
      outcomeKnown: "OpenAI’da tugallanmagan so‘rov qolmagan.",
      mayChargeAgain:
        "Bu urinish uchun to‘lov olingan bo‘lishi mumkin; qayta urinish — yana bir pullik generatsiya.",
      noExtraCharge:
        "Bu urinish uchun to‘lov olinmagan; qayta urinish — odatiy pullik generatsiya.",
      tryAgain: "Qayta urinish",
    },
    interrupted: {
      title: "Generatsiya to‘xtatildi",
      body: "Ish davomida server qayta ishga tushdi, shuning uchun jarayon to‘xtadi. OpenAI tomonidagi natija noma’lum bo‘lishi mumkin. Hech narsa avtomatik qayta boshlanmaydi.",
    },
    busy: {
      title: "Boshqa generatsiya ishlayapti",
      body: "Bir vaqtda faqat bitta generatsiya ishlaydi. U tugagach, qayta urinib ko‘ring.",
    },
    notConfigured: {
      title: "OpenAI sozlanmagan",
      body: "Serverda OpenAI sozlamalari yo‘q, shuning uchun generatsiya o‘chirilgan. Formani to‘ldirish va rasmlarni tanlash mumkin.",
    },
  },
}

export type Messages = typeof uz
