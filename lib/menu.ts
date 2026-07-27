import type { Locale } from "@/lib/locale";

export type PlatosRow = {
  id: number;
  name: string;
  desc: string;
  priceLabel: string | null;
};

export type TragosRow = {
  id: number;
  name: string;
  copa: string | null;
};

export type VinosRow = {
  id: number;
  name: string;
  /** Origen, uva, nota corta. */
  desc: string;
  copa: string | null;
  botella: string | null;
};

export type MenuData = {
  ok: boolean;
  platos: PlatosRow[];
  tragos: TragosRow[];
  vinos: VinosRow[];
};

/**
 * Carta propia del sitio (ya no se trae de una API externa).
 * Recuperada el 2026-07-27 desde la última versión online de brutobar.com,
 * después de que el backend externo (menu-bruta.simpled.app) dejara de responder.
 * Para actualizar precios/platos, editar directamente acá.
 */
const MENU_DATA: MenuData = {
  ok: true,
  platos: [
    {
      id: 1,
      name: "Chivito Uruguayo con papas fritas",
      desc: "Solomillo, tomate, lechuga, mayo, panceta, jamon-queso y huevo duro",
      priceLabel: "18",
    },
    { id: 4, name: "Milanesa napolitana con fritas", desc: "", priceLabel: "21" },
    { id: 3, name: "Milanesa con fritas", desc: "", priceLabel: "18" },
    {
      id: 5,
      name: "Calamar patagónico",
      desc: "a lo pelayo con papas panaderas",
      priceLabel: "16",
    },
    { id: 6, name: "Gambas al ajillo", desc: "con papas panaderas", priceLabel: "15" },
    {
      id: 7,
      name: "Berenjena mediterránea",
      desc: "Muzza, rucula, jamon crudo, lasca de parmesano y reducción de tomates",
      priceLabel: "12",
    },
    { id: 100, name: "Gildas x4", desc: "", priceLabel: "6" },
    { id: 34, name: "Porción de fritas", desc: "", priceLabel: "6" },
    { id: 101, name: "Provolone capresse", desc: "", priceLabel: "12" },
    {
      id: 102,
      name: "Postres",
      desc: "Flan con dulce de leche. Salchichón de chocolate",
      priceLabel: "7",
    },
    { id: 103, name: "Tacos", desc: "x2. Cochinitas", priceLabel: "12" },
    { id: 104, name: "Steak tartar", desc: "", priceLabel: "18" },
    { id: 37, name: "Croquetas x4", desc: "", priceLabel: "13" },
    {
      id: 105,
      name: "Ensalada Bruto",
      desc: "Remolacha, queso de cabra",
      priceLabel: "13",
    },
    { id: 106, name: "Olivas", desc: "", priceLabel: "2.5" },
  ],
  tragos: [
    { id: 15, name: "Negroni", copa: "11" },
    { id: 14, name: "Americano", copa: "10" },
    { id: 13, name: "Aperol", copa: "10" },
    { id: 39, name: "Espresso Martini", copa: "11" },
    { id: 16, name: "Margarita", copa: "12" },
    { id: 17, name: "Mezcalinha", copa: "13" },
    { id: 38, name: "Bloody Mary", copa: "11" },
    { id: 20, name: "Whisky Johnnie Negro", copa: "11" },
    { id: 19, name: "Whisky Johnnie Rojo", copa: "8" },
    { id: 12, name: "Combinados", copa: "10" },
    { id: 21, name: "Coctel sin alcohol", copa: "8" },
    { id: 9, name: "Caña", copa: "3.5" },
    { id: 8, name: "Cañita", copa: "2.7" },
    { id: 22, name: "Refresco", copa: "3" },
    { id: 23, name: "Agua", copa: "2.5" },
    { id: 107, name: "Limonada de albahaca", copa: "6" },
    { id: 108, name: "Nestea casero", copa: "4" },
    { id: 109, name: "Limonada", copa: "6" },
    { id: 110, name: "Bruta", copa: "13" },
    { id: 111, name: "El Cubano", copa: "13" },
    { id: 112, name: "Bruto", copa: "13" },
  ],
  vinos: [
    { id: 24, name: "Marqués de Vizhoja", desc: "Albariño", copa: "5", botella: "22" },
    { id: 25, name: "Bardos", desc: "Verdejo", copa: "5", botella: "22" },
    { id: 26, name: "Cava", desc: "", copa: "6", botella: "25" },
    { id: 27, name: "Bideona Laderas", desc: "Rioja", copa: null, botella: "26" },
    { id: 31, name: "Viñas del Vero", desc: "Somontano", copa: "5", botella: "20" },
    { id: 28, name: "Aniago", desc: "Ribera del Duero", copa: "5", botella: "22" },
    {
      id: 29,
      name: "Pepe Yllera",
      desc: "Ribera del Duero",
      copa: null,
      botella: "28",
    },
    { id: 32, name: "L'Arnaude", desc: "", copa: null, botella: "26" },
    {
      id: 30,
      name: "Garzón",
      desc: "Tannat Uruguayo",
      copa: null,
      botella: "42",
    },
    {
      id: 114,
      name: "Choza",
      desc: "Rioja Crianza 23",
      copa: "5",
      botella: "22",
    },
  ],
};

/** Carta propia del sitio: ya no depende de ningún servicio externo. */
export async function getMenuData(): Promise<MenuData> {
  return MENU_DATA;
}

type SchemaMenuItem = {
  "@type": "MenuItem";
  name: string;
  description?: string;
  offers?: unknown | unknown[];
};

export function menuDataToSchemaMenuItems(
  data: MenuData,
  locale: Locale = "es",
): {
  platos: SchemaMenuItem[];
  tragos: SchemaMenuItem[];
  vinos: SchemaMenuItem[];
} {
  const glass = locale === "en" ? "Glass" : "Copa";
  const bottle = locale === "en" ? "Bottle" : "Botella";
  const platos: SchemaMenuItem[] = data.platos.map((p) => {
    const item: SchemaMenuItem = {
      "@type": "MenuItem",
      name: p.name,
      ...(p.desc ? { description: p.desc } : {}),
    };
    if (p.priceLabel != null) {
      item.offers = {
        "@type": "Offer",
        price: p.priceLabel,
        priceCurrency: "EUR",
      };
    }
    return item;
  });

  const tragos: SchemaMenuItem[] = data.tragos.map((t) => {
    const item: SchemaMenuItem = {
      "@type": "MenuItem",
      name: t.name,
    };
    if (t.copa != null) {
      item.offers = {
        "@type": "Offer",
        price: t.copa,
        priceCurrency: "EUR",
      };
    }
    return item;
  });

  const vinos: SchemaMenuItem[] = data.vinos.map((v) => {
    const offers: unknown[] = [];
    if (v.copa != null) {
      offers.push({
        "@type": "Offer",
        name: glass,
        price: v.copa,
        priceCurrency: "EUR",
      });
    }
    if (v.botella != null) {
      offers.push({
        "@type": "Offer",
        name: bottle,
        price: v.botella,
        priceCurrency: "EUR",
      });
    }
    const item: SchemaMenuItem = {
      "@type": "MenuItem",
      name: v.name,
      ...(v.desc ? { description: v.desc } : {}),
      ...(offers.length > 0 ? { offers } : {}),
    };
    return item;
  });

  return { platos, tragos, vinos };
}
