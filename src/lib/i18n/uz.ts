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
    previewDetail: "OpenAI chaqirilmaydi · to‘lovsiz test",
    ready: "OpenAI tayyor",
    readyDetail: "Generatsiya pullik API orqali ishlaydi",
    notConfigured: "OpenAI sozlanmagan",
    notConfiguredDetail: "Generatsiya o‘chirilgan, forma ishlaydi",
    connecting: "Serverga ulanmoqda…",
    connectingDetail: "Mahalliy server holati o‘qilmoqda",
    unreachable: "Server javob bermayapti",
    unreachableDetail: "Mahalliy server ishlamayapti, generatsiya o‘chirilgan",
    lost: "Aloqa uzildi",
    lostDetail: "Generatsiya holatini olib bo‘lmayapti",
    mode: (name: string) => `Server rejimi: ${name}`,
    modes: {
      api: "OpenAI API",
      fixture: "test namunalari",
    },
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
      "“Yaratish” va “Yana yaratish” sozlangan OpenAI API’ga yangi pullik so‘rov yuboradi. Har bir urinish uchun to‘lov olinishi mumkin.",
    fixtureNotice:
      "Test rejimi: OpenAI chaqirilmaydi, to‘lov olinmaydi. Natija — belgilangan test rasmi.",
    notConfiguredHint: "OpenAI sozlanmaguncha generatsiya o‘chirilgan.",
    connectingHint: "Mahalliy serverga ulanmoqda…",
    unreachableHint:
      "Mahalliy server bilan aloqa yo‘q — generatsiya o‘chirilgan.",
    uploadingHint: "Rasm yuklanishi tugashini kuting.",
    unconfirmedHint:
      "Avval tasdiqlanmagan so‘rovni qayta yuboring yoki bekor qiling.",
    activeHint:
      "Joriy generatsiya tugashini kuting. Hozirgi o‘zgarishlar keyingi generatsiyaga tegishli.",
  },
  composer: {
    attachments: "Tanlangan rasmlar",
    addImage: "Rasm qo‘shish yoki almashtirish",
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
      uploading: "Yuklanmoqda…",
      uploaded: "Yuklandi",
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
      serverRejected: "Server bu faylni qabul qilmadi. Boshqa rasm tanlang.",
      unreachable:
        "Faylni mahalliy serverga yuklab bo‘lmadi. Server ishlayotganini tekshiring va faylni qayta tanlang.",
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
    fixtureCaption: "Mahalliy test rasmi — OpenAI tomonidan yaratilmagan.",
    fixtureFlow: "Test rejimi: OpenAI chaqirilmaydi, natija haqiqiy emas.",
    fixtureAlt:
      "“FIXTURE” deb belgilangan mahalliy test rasmi; OpenAI tomonidan yaratilmagan.",
    loading: "Server holati o‘qilmoqda…",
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
        "Joriy ma’lumotlar bilan OpenAI’ga yangi pullik so‘rov yuboriladi.",
      generateAnotherFixtureHint:
        "Joriy ma’lumotlar bilan yangi test generatsiyasi boshlanadi — to‘lovsiz.",
    },
    notes: {
      title: "Model eslatmalari",
      concept: "Konsepsiya",
      warnings: "Ogohlantirishlar",
      advisory: "Faqat maslahat: kiritgan ma’lumotlaringiz o‘zgartirilmagan.",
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
    connection: {
      reconnect: "Qayta ulanish",
      reconnecting: "Ulanmoqda…",
      unreachableTitle: "Mahalliy server javob bermayapti",
      unreachableBody:
        "genImage serveri ishga tushirilganini tekshiring. Qayta ulanish faqat holatni o‘qiydi — yangi generatsiya boshlanmaydi.",
      lostTitle: "Server bilan aloqa uzildi",
      lostBody:
        "Generatsiya holatini bir necha marta olib bo‘lmadi. Qayta ulanish faqat holatni tekshiradi, yangi so‘rov yubormaydi.",
    },
    unconfirmed: {
      title: "Server so‘rovni tasdiqlamadi",
      body: "Javob kelmadi. “Qayta yuborish” aynan shu so‘rovni o‘sha kalit bilan yuboradi — server uni ikki marta bajarmaydi. “Bekor qilish” uni unutadi va server holatini qayta o‘qiydi. Hech narsa avtomatik qayta yuborilmaydi.",
      action: "Qayta yuborish",
      discard: "Bekor qilish",
    },
    rejected: {
      title: "Server so‘rovni qabul qilmadi",
      reasons: {
        invalid_input: "Ma’lumotlar server tekshiruvidan o‘tmadi.",
        unknown_asset:
          "Yuklangan rasm serverda topilmadi. Rasmni qayta tanlang.",
        wrong_asset_role:
          "Rasm boshqa qadam uchun yuklangan. Uni kerakli qadamda qayta tanlang.",
        unknown_gallery_id:
          "Tanlangan galereya namunasi serverda yo‘q. Boshqasini tanlang.",
        combined_too_large:
          "Ikkala rasm birgalikda juda katta. Kichikroq fayl tanlang.",
        idempotency_conflict:
          "Bu so‘rov kaliti boshqa ma’lumotlar bilan ishlatilgan. “Yaratish”ni qayta bosing.",
        forbidden_origin:
          "Server so‘rovlarni faqat mahalliy genImage ilovasidan qabul qiladi.",
        unexpected: "Server kutilmagan javob qaytardi.",
      },
      fields: (names: string) => `Tekshiring: ${names}.`,
    },
  },
}

export type Messages = typeof uz
