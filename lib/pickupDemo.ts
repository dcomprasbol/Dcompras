// Datos de ejemplo del Punto Dcompras para /punto/demo (presentaciones y
// capturas). Nada de esto existe en la base: son pedidos inventados, con
// fechas relativas a "ahora" para que siempre se vean al día.

import { addBusinessDays, dropoffDeadline, type PickupOrderView } from "@/lib/pickupRules";

export const DEMO_POINT = {
  id: "demo-punto",
  name: "Punto Dcompras El Parralito",
  city: "Tarija",
  address: "Zona central",
  hours: "Lun a sáb · 9:00–12:30 y 15:00–19:30",
  fee: 6,
  freeDays: 5,
  storageFeePerDay: 2,
};

type Seed = {
  code: string;
  customer: string;
  store: string;
  items: [string, number][];
  status: PickupOrderView["pickupStatus"];
  /** Horas atrás en que se hizo el pedido. */
  orderedH: number;
  /** Horas atrás en que se recibió en el punto. */
  receivedH?: number;
  /** Horas atrás en que salió (entregado o devuelto). */
  outH?: number;
  photo?: string;
  paid?: boolean;
  collected?: number;
  pickupCode?: string;
};

const SEEDS: Seed[] = [
  // Por llegar
  { code: "7K2P9Q", customer: "Daniela Flores", store: "La Vitrina Chapaca", items: [["Chompa tejida (M)", 1], ["Bufanda de alpaca", 1]], status: "esperando_vendedor", orderedH: 3 },
  { code: "B4T8XM", customer: "Jorge Vaca", store: "TecnoTarija", items: [["Audífonos inalámbricos", 1]], status: "esperando_vendedor", orderedH: 6 },
  { code: "Q9W3RE", customer: "Valeria Castillo", store: "Belleza Natural", items: [["Set de cuidado facial", 1], ["Crema de manos", 2]], status: "esperando_vendedor", orderedH: 78 },
  { code: "M2N6ZA", customer: "Luis Arce Mendoza", store: "Artesanías del Valle", items: [["Canasta tejida grande", 1]], status: "esperando_vendedor", orderedH: 1, paid: false },
  // En almacén
  { code: "H5J7KD", customer: "Camila Ríos", store: "La Vitrina Chapaca", items: [["Chompa tejida (S)", 1]], status: "en_punto", orderedH: 30, receivedH: 4, photo: "/landing/moda.jpg", pickupCode: "4821" },
  { code: "R8S2LP", customer: "Andrés Gutiérrez", store: "TecnoTarija", items: [["Cargador rápido USB-C", 1], ["Funda para celular", 1]], status: "en_punto", orderedH: 50, receivedH: 26, photo: "/landing/tecnologia.jpg", pickupCode: "7350" },
  { code: "C3V9TY", customer: "Sofía Mendoza", store: "Artesanías del Valle", items: [["Juego de mates de cerámica", 1]], status: "en_punto", orderedH: 60, receivedH: 40, photo: "/landing/artesanias.jpg", pickupCode: "2964" },
  { code: "P6X4GU", customer: "Mariana Paz", store: "Belleza Natural", items: [["Kit de maquillaje", 1]], status: "en_punto", orderedH: 240, receivedH: 200, photo: "/landing/belleza.jpg", pickupCode: "5187" },
  // Entregados
  { code: "E7F2HW", customer: "Rodrigo Suárez", store: "La Vitrina Chapaca", items: [["Poncho chapaco", 1]], status: "retirado", orderedH: 70, receivedH: 44, outH: 1, photo: "/landing/moda.jpg", collected: 6 },
  { code: "T1Y8NB", customer: "Gabriela Ortiz", store: "Belleza Natural", items: [["Perfume floral 50 ml", 1]], status: "retirado", orderedH: 52, receivedH: 28, outH: 2, photo: "/landing/belleza.jpg", collected: 6 },
  { code: "K9U5DS", customer: "Fernando Ruiz", store: "TecnoTarija", items: [["Parlante bluetooth", 1]], status: "retirado", orderedH: 80, receivedH: 50, outH: 3, photo: "/landing/tecnologia.jpg", collected: 6 },
  { code: "W3Z6JC", customer: "Paola Romero", store: "Artesanías del Valle", items: [["Tapiz de lana", 1]], status: "retirado", orderedH: 140, receivedH: 120, outH: 30, photo: "/landing/artesanias.jpg", collected: 6 },
  { code: "N8A4VE", customer: "Diego Cardozo", store: "La Vitrina Chapaca", items: [["Gorro de lana", 2]], status: "retirado", orderedH: 300, receivedH: 270, outH: 150, photo: "/landing/moda.jpg", collected: 10 },
  { code: "G2L7QF", customer: "Carla Vargas", store: "Belleza Natural", items: [["Shampoo natural", 1]], status: "devuelto", orderedH: 400, receivedH: 380, outH: 90, photo: "/landing/belleza.jpg" },
];

const PRICES: Record<string, number> = {
  "Chompa tejida (M)": 150, "Chompa tejida (S)": 150, "Bufanda de alpaca": 90, "Audífonos inalámbricos": 120,
  "Set de cuidado facial": 85, "Crema de manos": 25, "Canasta tejida grande": 95, "Cargador rápido USB-C": 70,
  "Funda para celular": 35, "Juego de mates de cerámica": 110, "Kit de maquillaje": 160, "Poncho chapaco": 220,
  "Perfume floral 50 ml": 130, "Parlante bluetooth": 180, "Tapiz de lana": 240, "Gorro de lana": 45, "Shampoo natural": 40,
};

/** Historial del mes: entregas de días anteriores para que se vean las ganancias. */
function historySeeds(): Seed[] {
  const customers = ["Lucía Aguilar", "Marco Barrientos", "Natalia Cuéllar", "Pablo Ibáñez", "Rocío Tejerina", "Iván Ayllón",
    "Fabiola Baldiviezo", "Sergio Trigo", "Ana Molina", "Cristian Ávila", "Elena Arze", "Hugo Navajas"];
  const stores = Object.keys(STORE_SLUG);
  const products = Object.keys(PRICES);
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const out: Seed[] = [];
  for (let day = 2; day <= 29; day++) {
    const n = Math.floor(rnd() * 3) + (day % 6 === 0 ? 0 : 1); // 0 a 3 por día
    for (let k = 0; k < n; k++) {
      const outH = day * 24 - 10 - Math.floor(rnd() * 8);
      const late = rnd() < 0.15;
      out.push({
        code: Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(rnd() * 31)]).join(""),
        customer: customers[Math.floor(rnd() * customers.length)],
        store: stores[Math.floor(rnd() * stores.length)],
        items: [[products[Math.floor(rnd() * products.length)], 1]],
        status: "retirado",
        orderedH: outH + 60,
        receivedH: outH + (late ? 170 : 30),
        outH,
        photo: ["/landing/moda.jpg", "/landing/belleza.jpg", "/landing/tecnologia.jpg", "/landing/artesanias.jpg"][k % 4],
        collected: late ? 6 + 2 * (1 + Math.floor(rnd() * 3)) : 6,
      });
    }
  }
  return out;
}

const STORE_SLUG: Record<string, string> = {
  "La Vitrina Chapaca": "la-vitrina-chapaca",
  TecnoTarija: "tecnotarija",
  "Belleza Natural": "belleza-natural",
  "Artesanías del Valle": "artesanias-del-valle",
};

export function demoPickupData(
  point: { id: string; name: string; freeDays: number } = DEMO_POINT,
  now = new Date()
): { orders: PickupOrderView[]; codes: Record<string, string> } {
  const ago = (h?: number) => (h == null ? null : new Date(now.getTime() - h * 3600_000).toISOString());
  const codes: Record<string, string> = {};
  const orders = [...SEEDS, ...historySeeds()].map((s, i): PickupOrderView => {
    const id = `demo-${i}-${s.code.toLowerCase()}`;
    if (s.pickupCode) codes[id] = s.pickupCode;
    const receivedAt = ago(s.receivedH);
    return {
      id,
      code: s.code,
      ticket: `DEMO${s.code}`,
      pointId: point.id,
      pointName: point.name,
      customerName: s.customer,
      customerPhone: "70000000",
      storeName: s.store,
      storeWhatsapp: "70000000",
      storeSlug: STORE_SLUG[s.store] ?? "tienda",
      paid: s.paid ?? true,
      paidAt: s.paid === false ? null : ago(s.orderedH - 0.2),
      paymentMethod: "qr",
      total: s.items.reduce((sum, [label, q]) => sum + (PRICES[label] ?? 100) * q, 0),
      dropoffDeadline:
        s.status === "esperando_vendedor" && s.paid !== false
          ? dropoffDeadline(ago(s.orderedH - 0.2)!, 2).toISOString()
          : null,
      pickupStatus: s.status,
      pickupFee: 6,
      pickupDeadline: receivedAt ? addBusinessDays(new Date(receivedAt), point.freeDays).toISOString() : null,
      pickupReceivedAt: receivedAt,
      pickupReceivedBy: receivedAt ? "encargado@dcompras.shop" : null,
      pickupIntakePhoto: s.photo ?? null,
      pickupPickedUpAt: s.status === "retirado" ? ago(s.outH) : null,
      pickupDeliveredBy: s.status === "retirado" ? "encargado@dcompras.shop" : null,
      pickupCollectedAmount: s.collected ?? null,
      pickupReturnedAt: s.status === "devuelto" ? ago(s.outH) : null,
      createdAt: ago(s.orderedH)!,
      items: s.items.map(([label, quantity]) => ({ label, quantity })),
    };
  });
  return { orders, codes };
}
