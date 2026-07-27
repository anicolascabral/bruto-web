import { cache } from "react";
import { kv } from "@vercel/kv";
import type { Locale } from "@/lib/locale";

/** Key en Redis (Upstash) donde se guarda la última carta bien descargada de la API. */
const KV_LAST_GOOD_KEY = "menu:last-good";

const MENU_ITEMS_URL =
  process.env.MENU_ITEMS_URL?.replace(/\/$/, "") ??
  "https://menu-bruta.simpled.app/api/items";

type MenuApiItem = {
  id: number;
  name: string;
  description: string;
  type: "comida" | "trago";
  active: number;
  price: number | null;
  price_copa: number | null;
  price_botella: number | null;
  sort_order: number;
};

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
 * Backup de emergencia: última carta buena servida por brutobar.com,
 * recuperada el 2026-07-27 cuando menu-bruta.simpled.app dejó de responder.
 * Se usa SOLO si la API externa falla o devuelve vacío — no se edita a mano
 * para el día a día, eso se hace en el admin de la API.
 */
const MENU_FALLBACK: MenuData = {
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

function formatPrice(val: number | null | undefined): string | null {
  if (val == null) return null;
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

/**
 * Orden de venta curado por marketing / menu engineering.
 * Los ids listados aparecen PRIMERO y en este orden exacto.
 * Los ids que no estén en la lista caen al final, ordenados por `sort_order` del admin.
 * Si un id aquí ya no existe en la API (ítem borrado), simplemente se ignora.
 * Si aparece un ítem nuevo en el admin, se añade al final hasta que lo incluyas aquí.
 */
const CURATED_ORDER = {
  platos: [
    1, // Chivito Uruguayo — firma
    4, // Milanesa napolitana — ancla de precio alto
    3, // Milanesa con fritas
    5, // Calamar patagónico
    6, // Gambas al ajillo
    7, // Berenjena mediterránea
    2, // Malfatti de espinaca
    35, // Ensalada de pera caramelizada
    37, // Croquetas x4
    36, // Gildas x3
    34, // Porción de fritas
    33, // Postre — cierre
  ],
  tragos: [
    15, // Negroni — firma listening bar
    14, // Americano
    13, // Aperol
    39, // Espresso Martini
    16, // Margarita
    17, // Mezcalinha — ancla alta
    38, // Bloody Mary
    20, // Whisky Johnnie Negro
    19, // Whisky Johnnie Rojo
    12, // Combinados
    10, // Mini Mojito
    11, // Mini Caipi
    21, // Coctel sin alcohol
    9, // Caña
    8, // Cañita
    22, // Refresco
    23, // Agua
  ],
  vinos: [
    24, // Marqués de Vizhoja — Albariño
    25, // Bardos — Verdejo
    26, // Cava
    27, // Bideona Laderas — Rioja
    31, // Viñas del Vero — Somontano
    28, // Aniago — Ribera
    29, // Pepe Yllera — Ribera (sólo botella)
    32, // L'Arnaude
    30, // Garzón Tannat — cierre con identidad uruguaya
  ],
} as const;

function sortByCurated<T extends { id: number }>(
  items: T[],
  curated: readonly number[],
  fallbackKey: (t: T) => number,
): T[] {
  const rank = new Map<number, number>();
  curated.forEach((id, idx) => rank.set(id, idx));
  return [...items].sort((a, b) => {
    const ra = rank.get(a.id);
    const rb = rank.get(b.id);
    if (ra != null && rb != null) return ra - rb;
    if (ra != null) return -1;
    if (rb != null) return 1;
    return fallbackKey(a) - fallbackKey(b);
  });
}

/** Server-only: cached + deduped across layout + Menu in one request. */
export const getMenuData = cache(async (): Promise<MenuData> => {
  try {
    const res = await fetch(MENU_ITEMS_URL, {
      next: { revalidate: 300 },
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error(String(res.status));
    const items = (await res.json()) as MenuApiItem[];
    const active = items.filter((i) => i.active);
    const comida = sortByCurated(
      active.filter((i) => i.type === "comida"),
      CURATED_ORDER.platos,
      (i) => i.sort_order,
    );
    const tragoRaw = active.filter((i) => i.type === "trago");
    const tragosOnly = sortByCurated(
      tragoRaw.filter((i) => i.price_botella == null),
      CURATED_ORDER.tragos,
      (i) => i.sort_order,
    );
    const vinos = sortByCurated(
      tragoRaw.filter((i) => i.price_botella != null),
      CURATED_ORDER.vinos,
      (i) => i.sort_order,
    );

    const data: MenuData = {
      ok: true,
      platos: comida.map((i) => ({
        id: i.id,
        name: i.name,
        desc: (i.description ?? "").trim(),
        priceLabel: formatPrice(i.price),
      })),
      tragos: tragosOnly.map((i) => ({
        id: i.id,
        name: i.name,
        copa: formatPrice(i.price_copa),
      })),
      vinos: vinos.map((i) => ({
        id: i.id,
        name: i.name,
        desc: (i.description ?? "").trim(),
        copa: formatPrice(i.price_copa),
        botella: formatPrice(i.price_botella),
      })),
    };

    const isEmpty =
      data.platos.length + data.tragos.length + data.vinos.length === 0;
    if (isEmpty) return (await getLastGoodOrFallback());

    kv.set(KV_LAST_GOOD_KEY, data).catch(() => {});
    return data;
  } catch {
    return getLastGoodOrFallback();
  }
});

/** Último dato bueno guardado en Redis; si no hay nada ahí, el snapshot fijo del código. */
async function getLastGoodOrFallback(): Promise<MenuData> {
  try {
    const cached = await kv.get<MenuData>(KV_LAST_GOOD_KEY);
    if (cached && cached.platos.length + cached.tragos.length + cached.vinos.length > 0) {
      return cached;
    }
  } catch {
    // Redis no disponible: seguimos al snapshot fijo.
  }
  return MENU_FALLBACK;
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
