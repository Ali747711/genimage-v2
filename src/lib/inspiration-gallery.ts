import type { Locale } from "@/lib/i18n"

/**
 * Curated inspiration images served from `public/inspiration/`. This module is
 * the single source of gallery metadata so it can later be replaced by the
 * `inspiration` list from `GET /api/config` without touching components.
 */
export interface GalleryImage {
  id: string
  /** Public URL of the original file (never cropped or re-encoded). */
  src: string
  width: number
  height: number
  /** Short concept name shown under the image. */
  label: Readonly<Record<Locale, string>>
  /** Describes the visual concept, deliberately not the brand in the photo. */
  alt: Readonly<Record<Locale, string>>
}

export const INSPIRATION_GALLERY: readonly GalleryImage[] = [
  {
    id: "perfume-roses",
    src: "/inspiration/perfume-roses.png",
    width: 1122,
    height: 1402,
    label: { uz: "Atirgullar orasida atir", ru: "Духи среди роз" },
    alt: {
      uz: "Pushti tahririy yorug‘likda atirgullar va shisha orasida qo‘lda ushlangan atir flakoni.",
      ru: "Флакон духов в руке среди роз и стекла в розовом editorial-свете.",
    },
  },
  {
    id: "beauty-flat-lay",
    src: "/inspiration/beauty-flat-lay.jpg",
    width: 564,
    height: 705,
    label: { uz: "Kosmetika, ustdan ko‘rinish", ru: "Косметика, вид сверху" },
    alt: {
      uz: "Och fonda qiya terilgan kosmetika mahsulotlari, qo‘lda chizilgan belgilar va ravoqsimon sarlavha.",
      ru: "Косметика, разложенная под углом на светлом фоне, с рисованными штрихами и заголовком дугой.",
    },
  },
  {
    id: "oval-mirror",
    src: "/inspiration/oval-mirror.jpg",
    width: 563,
    height: 704,
    label: { uz: "Oval ko‘zgudagi mahsulot", ru: "Продукт в овальном зеркале" },
    alt: {
      uz: "Pushti tusdagi sahna: mahsulot tik turgan oval ko‘zgu ichida ko‘rinadi.",
      ru: "Розовая тональная сцена: продукт виден внутри напольного овального зеркала.",
    },
  },
  {
    id: "diagonal-bottle",
    src: "/inspiration/diagonal-bottle.jpg",
    width: 736,
    height: 981,
    label: { uz: "Diagonal flakon", ru: "Флакон по диагонали" },
    alt: {
      uz: "To‘q yashil fonda diagonal joylashgan asosiy flakon, vertikal oq chiziq va ixcham chegirma matni.",
      ru: "Главный флакон по диагонали на тёмно-зелёном фоне, вертикальная белая полоса и короткое предложение со скидкой.",
    },
  },
  {
    id: "circular-benefits",
    src: "/inspiration/circular-benefits.jpg",
    width: 564,
    height: 705,
    label: { uz: "Afzalliklar doira bo‘ylab", ru: "Преимущества по кругу" },
    alt: {
      uz: "Qiya turgan banka, atrofida doira bo‘ylab joylashgan afzalliklar yozuvlari.",
      ru: "Наклонённая банка, вокруг неё по кругу расположены подписи с преимуществами.",
    },
  },
  {
    id: "plinth-lineup",
    src: "/inspiration/plinth-lineup.jpg",
    width: 736,
    height: 1104,
    label: { uz: "Poydevordagi rangli qator", ru: "Яркий ряд на подиуме" },
    alt: {
      uz: "Moviy osmon fonida oq poydevor ustida turgan rang-barang mahsulotlar qatori.",
      ru: "Ряд разноцветных продуктов на белом подиуме на фоне голубого неба.",
    },
  },
  {
    id: "fruit-cutting",
    src: "/inspiration/fruit-cutting.jpg",
    width: 564,
    height: 752,
    label: { uz: "Meva kesayotgan qo‘llar", ru: "Руки режут фрукт" },
    alt: {
      uz: "To‘q yashil fonda shisha yonida meva kesayotgan qo‘llar va katta qalin sarlavha.",
      ru: "Руки режут фрукт рядом с бутылкой на тёмно-зелёном фоне, крупный жирный заголовок.",
    },
  },
  {
    id: "stacked-cups",
    src: "/inspiration/stacked-cups.jpg",
    width: 564,
    height: 752,
    label: { uz: "Ustma-ust stakanlar", ru: "Стаканы друг на друге" },
    alt: {
      uz: "Qizil fonda ustma-ust qo‘yilgan stakanlar, yoy bo‘ylab takrorlangan yozuv va keskin soyalar.",
      ru: "Стаканы друг на друге на красном фоне, повторяющаяся надпись по дуге и резкие тени.",
    },
  },
]

export function findGalleryImage(id: string): GalleryImage | undefined {
  return INSPIRATION_GALLERY.find((image) => image.id === id)
}
