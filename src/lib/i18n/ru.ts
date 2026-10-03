import type { Messages } from "./uz"

const pluralRules = new Intl.PluralRules("ru")

/** Picks the Russian noun form for a count (1 файл, 2 файла, 5 файлов). */
function plural(count: number, one: string, few: string, many: string): string {
  const form = pluralRules.select(count)
  if (form === "one") return one
  if (form === "few") return few
  return many
}

/** Russian UI copy. Typed against the Uzbek source so keys never drift. */
export const ru: Messages = {
  app: {
    name: "genImage",
  },
  shell: {
    navLabel: "Основная навигация",
    createPost: "Создать пост",
    inspiration: "Референсы",
    sheetTitle: "Меню",
    sheetDescription: "Разделы, статус и язык интерфейса.",
    toggleSidebar: "Открыть или закрыть меню",
  },
  status: {
    previewMode: "Демо-режим",
    previewDetail: "OpenAI не подключён · только тестовые образцы",
    ready: "OpenAI готов",
    readyDetail: "Генерация идёт через платный API",
    notConfigured: "OpenAI не настроен",
    notConfiguredDetail: "Генерация отключена, форма работает",
    language: "Язык интерфейса",
  },
  pages: {
    create: {
      title: "Создать пост",
      context: "Пост 4:5 для Instagram",
    },
    inspiration: {
      title: "Референсы",
      context: "Подборка референсов",
    },
  },
  form: {
    heading: "Данные поста",
    description: "Три шага до готового постера.",
    stepLabel: (step: number) => `Шаг ${step}.`,
    optional: "необязательно",
    product: {
      title: "Продукт",
      note: "Чёткое фото продукта, PNG с прозрачным фоном или готовый постер.",
      choose: "Выберите фото продукта",
      previewAlt: (name: string) => `Выбранное фото продукта: ${name}`,
      required: "Выберите фото продукта.",
    },
    inspiration: {
      title: "Референс",
      note: "Выберите референс из галереи или загрузите свой. Используется только один.",
      choose: "Загрузите своё изображение",
      previewAlt: (name: string) => `Выбранный референс: ${name}`,
      required: "Выберите референс из галереи или загрузите своё изображение.",
      chooseGallery: "Выбрать из галереи",
      or: "или",
      galleryBadge: "Галерея",
      change: "Заменить",
      changeLabel: (label: string) => `Заменить референс «${label}»`,
      uploadOwn: "Загрузить своё",
      removeLabel: (label: string) => `Убрать референс «${label}»`,
      selected: (label: string) => `Выбран референс «${label}».`,
    },
    details: {
      title: "Инструкции и детали",
      note: "Опишите продукт, предложение и нужный стиль.",
    },
    counter: (length: number, max: number) =>
      `${length} из ${max} ${plural(max, "символа", "символов", "символов")}.`,
    fields: {
      productName: {
        label: "Название продукта",
        help: "Точно так, как вы его пишете, — с теми же буквами и знаками.",
      },
      offerDetails: {
        label: "Детали продукта и предложения",
        help: "Состав, количество, объём, цена, скидка, контакты. Указывайте только точные факты — недостающее не будет придумано.",
      },
      exactText: {
        label: "Точный текст на постере",
        help: "Будет показан слово в слово. Если оставить пустым, новый рекламный текст не добавится (надписи на упаковке могут остаться).",
      },
      creativeInstructions: {
        label: "Творческие указания",
        help: "Например: «Используйте эту композицию с корзиной в цветах нашего бренда» или «Создайте розовую цветочную editorial-сцену».",
      },
      posterLanguage: {
        label: "Язык постера",
        help: "Язык текста на постере. Выбирается отдельно от языка интерфейса.",
        options: {
          uz: "Узбекский (латиница)",
          ru: "Русский",
        },
      },
    },
    errors: {
      productNameRequired: "Введите название продукта.",
      creativeInstructionsRequired: "Напишите творческие указания.",
      tooLong: (max: number, over: number) =>
        `Не более ${max} ${plural(max, "символа", "символов", "символов")}. Сократите на ${over}.`,
      summary: (count: number) =>
        `Перед генерацией исправьте ${count} ${plural(count, "поле", "поля", "полей")}.`,
    },
    mismatch: {
      title: "Возможно, язык не совпадает",
      cyrillicInUzbek:
        "В точном тексте есть кириллица, а язык постера — узбекский (латиница). Текст не переводится и не меняется — при необходимости исправьте его сами.",
      latinInRussian:
        "Точный текст написан латиницей, а язык постера — русский. Текст не переводится и не меняется — при необходимости исправьте его сами.",
    },
    generate: "Сгенерировать",
    generating: "Генерация…",
    paidNotice:
      "Генерация идёт через настроенный платный OpenAI API. Каждый запуск может быть оплачен.",
    fixtureNotice:
      "Сейчас демо-режим: API не вызывается, показывается только помеченный тестовый образец.",
    notConfiguredHint: "Генерация недоступна, пока не настроен OpenAI.",
    activeHint:
      "Дождитесь окончания текущей генерации. Изменения сейчас применятся к следующей.",
  },
  gallery: {
    dialogTitle: "Галерея референсов",
    dialogDescription:
      "Выберите один референс композиции, света и настроения. Изображения показаны в исходных пропорциях.",
    gridLabel: "Референсы",
    selected: "Выбрано",
    inUse: "Используется",
    use: "Использовать этот референс",
    cancel: "Отмена",
    close: "Закрыть",
    pageIntro:
      "Выберите референс композиции, света и настроения для поста. Изображения показаны в исходных пропорциях, без обрезки.",
    noneSelected: "Сначала выберите изображение.",
    replacesUpload: "Этот референс заменит загруженное изображение.",
    current: "Текущий референс",
    currentNone: "Пока не выбран.",
    currentUpload: (name: string) => `Загруженный файл: ${name}`,
    uploadTitle: "Загрузите своё",
    uploadNote: "Ваше изображение заменит выбор из галереи.",
    continue: "Перейти к созданию поста",
    pickHeading: "Выбор из галереи",
  },
  upload: {
    dragHint: "или перетащите его сюда",
    dropAccept: "Отпустите изображение здесь",
    dropReject: "Этот тип файла не поддерживается",
    checking: "Проверяем изображение…",
    requirements: (maxSize: string) => `JPEG, PNG или WebP · до ${maxSize}`,
    replace: "Заменить",
    remove: "Удалить",
    replaceLabel: (name: string) => `Заменить ${name}`,
    removeLabel: (name: string) => `Удалить ${name}`,
    dismissLabel: "Закрыть сообщение",
    selected: (name: string, state: string) => `Выбран файл ${name}. ${state}.`,
    state: {
      local: "Локальный просмотр · не загружено",
      uploading: "Загрузка…",
      uploaded: "Загружено",
      error: "Ошибка загрузки",
    },
    rejectedFiles: (count: number) =>
      `${count} ${plural(count, "файл", "файла", "файлов")}`,
    keptCurrent: "Текущее изображение не изменилось.",
    errors: {
      invalidType:
        "Неподдерживаемый тип файла. Выберите изображение JPEG, PNG или WebP.",
      tooLarge: (size: string, limit: string) =>
        `Размер файла — ${size}. Лимит — ${limit} на изображение.`,
      tooMany: "Выберите одно изображение.",
      combinedTooLarge: (limit: string) =>
        `Оба изображения вместе должны быть не больше ${limit}. Выберите файл поменьше.`,
      unreadable:
        "Не удаётся открыть файл как изображение. Возможно, он повреждён — выберите другой.",
      animated:
        "Анимированные изображения не поддерживаются. Выберите статичное.",
      tooManyPixels: (limit: number) =>
        `Изображение больше ${limit} мегапикселей. Выберите изображение поменьше.`,
      unknown: "Не удалось проверить файл. Выберите другое изображение.",
    },
  },
  units: {
    b: "Б",
    kb: "КБ",
    mb: "МБ",
  },
  result: {
    heading: "Результат",
    fixtureBadge: "Тестовый образец",
    fixtureCaptionLead: "Тестовый образец.",
    fixtureCaption:
      "Изображение только для макета — не создано этим приложением.",
    fixtureFlow:
      "Демонстрационный процесс: API не вызывается, результат ненастоящий.",
    fixtureAlt:
      "Образец постера 4:5 для макета: рука держит розовый стеклянный флакон духов среди розовых роз, заголовок «Radiant Pink».",
    empty: {
      title: "Результата пока нет",
      description:
        "Заполните три шага и нажмите «Сгенерировать». Готовый пост появится здесь.",
    },
    stages: {
      preparing_prompt: "Готовим промпт",
      generating_image: "Генерируем пост",
      saving_result: "Сохраняем результат",
    },
    stageNames: {
      preparing_prompt: "подготовка промпта",
      generating_image: "генерация поста",
      saving_result: "сохранение результата",
    },
    stageState: {
      done: "готово",
      current: "выполняется",
      pending: "ожидает",
    },
    active: {
      title: "Идёт генерация",
      elapsed: "Прошло",
      seconds: (count: number) => `${count} с`,
      note: "Изображение появится здесь, когда будет готово.",
    },
    completed: {
      announce: "Пост готов.",
      alt: "Сгенерированный пост 4:5 для Instagram",
      download: "Скачать",
      generateAnother: "Сгенерировать ещё",
      generateAnotherHint:
        "Запустит новую платную генерацию с текущими данными.",
    },
    meta: {
      label: "Параметры генерации",
      model: "Модель",
      size: "Размер",
      quality: "Качество",
      format: "Формат",
      duration: "Длительность",
    },
    prompt: {
      toggle: "Сгенерированный промпт",
      readOnly: "Только для чтения",
      copy: "Копировать",
      copied: "Скопировано",
      copyFailed: "Не удалось скопировать. Выделите текст вручную.",
    },
    previous: {
      title: "Предыдущий результат",
      note: "Последний успешный пост по-прежнему можно скачать.",
    },
    failed: {
      title: (stage: string) => `Ошибка на этапе «${stage}»`,
      kinds: {
        configuration: "Нужно исправить настройки OpenAI на сервере.",
        billing_or_quota:
          "На аккаунте OpenAI закончились средства или исчерпан лимит.",
        rate_limit:
          "Слишком много запросов к OpenAI. Подождите минуту и попробуйте снова.",
        refused:
          "Запрос отклонён проверкой безопасности OpenAI. Измените изображения или указания.",
        invalid_output: "Модель вернула непригодный результат.",
        timeout: "OpenAI не ответил вовремя.",
        network: "Связь с OpenAI прервалась.",
        upstream: "OpenAI вернул ошибку.",
        storage: "Не удалось сохранить результат.",
        unknown: "Произошла непредвиденная ошибка.",
      },
      outcomeUnknown:
        "Результат на стороне OpenAI неизвестен: запрос мог там выполниться.",
      outcomeKnown: "Незавершённых запросов к OpenAI не осталось.",
      mayChargeAgain:
        "За эту попытку уже могла быть списана оплата; повторная попытка — ещё одна платная генерация.",
      noExtraCharge:
        "За эту попытку оплата не списана; повторная попытка — обычная платная генерация.",
      tryAgain: "Попробовать снова",
    },
    interrupted: {
      title: "Генерация прервана",
      body: "Во время работы сервер перезапустился, и процесс остановился. Результат на стороне OpenAI может быть неизвестен. Ничего не перезапускается автоматически.",
    },
    busy: {
      title: "Уже идёт другая генерация",
      body: "Одновременно выполняется только одна генерация. Попробуйте снова, когда она завершится.",
    },
    notConfigured: {
      title: "OpenAI не настроен",
      body: "На сервере нет настроек OpenAI, поэтому генерация отключена. Форму можно заполнять и выбирать изображения.",
    },
  },
}
