export interface Box540 {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type DishCategoryScreen = "soup" | "soyuqlar" | "kanape";

export interface CategoryDish {
  id: string;
  name: string;
  price: string;
  imageLabel: string;
  cardBox: Box540;
  imageBox: Box540;
  arrowBox?: Box540;
}

export const categoryDishes: Partial<Record<DishCategoryScreen, readonly CategoryDish[]>> = {
  soyuqlar: [
    {
      id: "yungulvari-yasil-zeytun",
      name: "Yüngülvari yaşıl zeytun",
      price: "3 ₼",
      imageLabel: "Тарелка с зелёными оливками — Yüngülvari yaşıl zeytun",
      cardBox: { x: 236, y: 126, width: 289, height: 72 },
      imageBox: { x: 241, y: 132, width: 80, height: 60 },
      arrowBox: { x: 200, y: 142, width: 29, height: 38 },
    },
    {
      id: "tursu-assortisi",
      name: "Turşu assortisi",
      price: "6 ₼",
      imageLabel: "Банка с ассорти солений — Turşu assortisi",
      cardBox: { x: 236, y: 207, width: 289, height: 72 },
      imageBox: { x: 241, y: 208, width: 80, height: 69 },
      arrowBox: { x: 200, y: 223, width: 29, height: 38 },
    },
    {
      id: "tursu",
      name: "Turşu",
      price: "5 ₼",
      imageLabel: "Тарелка с солёными огурцами — Turşu",
      cardBox: { x: 236, y: 286, width: 289, height: 72 },
      imageBox: { x: 241, y: 292, width: 80, height: 60 },
      arrowBox: { x: 200, y: 302, width: 29, height: 38 },
    },
    {
      id: "pastet",
      name: "Paştet",
      price: "6 ₼",
      imageLabel: "Тарелка с паштетом — Paştet",
      cardBox: { x: 236, y: 366, width: 289, height: 72 },
      imageBox: { x: 241, y: 372, width: 80, height: 60 },
      arrowBox: { x: 200, y: 382, width: 29, height: 38 },
    },
    {
      id: "yasil-qoroxlu-yumurta",
      name: "Yaşıl qoroxlu qaynadılmış yumurta",
      price: "4 ₼",
      imageLabel: "Яйца с зелёным горошком — Yaşıl qoroxlu qaynadılmış yumurta",
      cardBox: { x: 236, y: 446, width: 289, height: 72 },
      imageBox: { x: 241, y: 452, width: 80, height: 60 },
      arrowBox: { x: 200, y: 462, width: 29, height: 38 },
    },
    {
      id: "skumbriya-kartof",
      name: "Skumbriya qaynadılmış kartof ilə",
      price: "9 ₼",
      imageLabel: "Скумбрия с варёным картофелем — Skumbriya qaynadılmış kartof ilə",
      cardBox: { x: 236, y: 526, width: 289, height: 72 },
      imageBox: { x: 241, y: 532, width: 80, height: 60 },
      arrowBox: { x: 200, y: 542, width: 29, height: 38 },
    },
    {
      id: "siyenek-kartof",
      name: "Siyənək qaynadılmış kartof ilə",
      price: "10 ₼",
      imageLabel: "Сельдь с варёным картофелем — Siyənək qaynadılmış kartof ilə",
      cardBox: { x: 236, y: 606, width: 289, height: 72 },
      imageBox: { x: 241, y: 612, width: 80, height: 60 },
      arrowBox: { x: 200, y: 622, width: 29, height: 38 },
    },
  ],
  soup: [
    {
      id: "bors",
      name: "Borş",
      price: "6 ₼",
      imageLabel: "Тарелка борща — Borş",
      cardBox: { x: 30, y: 261, width: 480, height: 146 },
      imageBox: { x: 57, y: 266, width: 186, height: 136 },
    },
    {
      id: "dusbere",
      name: "Düşbərə",
      price: "6 ₼",
      imageLabel: "Тарелка дюшбере — Düşbərə",
      cardBox: { x: 30, y: 478, width: 480, height: 146 },
      imageBox: { x: 57, y: 483, width: 186, height: 136 },
    },
  ],
};

export function getCategoryDishes(screen: string): readonly CategoryDish[] {
  return categoryDishes[screen as DishCategoryScreen] ?? [];
}
