import { sql, dbReady, newId, nowISO } from "@/lib/db";
import { calculateCommission, type CommissionPayer } from "@/lib/commission";
import { persistImage, persistImages } from "@/lib/storage";
import { isAutoQrEnabled } from "@/lib/paymentConfig";
import { generatePickupTicket } from "@/lib/pickupRules";

export type Store = {
  id: string;
  slug: string;
  name: string;
  ownerName: string | null;
  whatsapp: string;
  city: string | null;
  userId: string;
  status: string;
  paymentQrImageUrl: string | null;
  paymentInstructions: string | null;
  category: string | null;
  themeColor: string;
  logoUrl: string | null;
  fontChoice: string;
  tagline: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  facebookUrl: string | null;
  rejectionNote: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountHolder: string | null;
  bankAccountType: string | null;
  dropAt: string | null;
  deletedAt: string | null;
  storeStyle: string | null;
  deletedBy: string | null;
  deletionReason: string | null;
  deletionNote: string | null;
  originalSlug: string | null;
  suspensionNote: string | null;
  commissionPayer: CommissionPayer;
  tutorialSeenAt: string | null;
  createdAt: string;
};

export type Variant = { id: string; productId: string; label: string; stock: number };
export type Product = {
  id: string;
  storeId: string;
  name: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  imageUrl: string | null;
  images: string[];
  tags: string[];
  active: boolean;
  createdAt: string;
  variants: Variant[];
};

export type OrderItem = {
  id: string;
  orderId: string;
  productId: string;
  variantId: string | null;
  quantity: number;
  unitPrice: number;
  label: string;
};
export type Order = {
  id: string;
  storeId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  deliveryType: string;
  deliveryLat: number | null;
  deliveryLng: number | null;
  paymentMethod: string;
  status: string;
  total: number;
  sipIdQr: string | null;
  sipQrImage: string | null;
  sipBancoDestino: string | null;
  sipCuentaDestino: string | null;
  infinityOrderId: string | null;
  paidAt: string | null;
  commissionAmount: number | null;
  netAmount: number | null;
  payoutId: string | null;
  estimatedDelivery: string | null;
  deliveredAt: string | null;
  receivedAt: string | null;
  rating: number | null;
  review: string | null;
  buyerId: string | null;
  commissionPayer: CommissionPayer;
  marketingOptIn: boolean;
  reminderSentAt: string | null;
  paymentAmountUnique: number | null;
  paymentReceiptUrl: string | null;
  paymentReceiptAt: string | null;
  pickupPointId: string | null;
  pickupFee: number | null;
  pickupStatus: PickupStatus | null;
  pickupCode: string | null;
  pickupReceivedAt: string | null;
  pickupReceivedBy: string | null;
  pickupIntakePhoto: string | null;
  pickupDeadline: string | null;
  pickupPickedUpAt: string | null;
  pickupDeliveredBy: string | null;
  pickupHandoverPhoto: string | null;
  pickupCollectedAmount: number | null;
  pickupReturnedAt: string | null;
  pickupTicket: string | null;
  createdAt: string;
  items: OrderItem[];
};

export type PickupStatus = "esperando_vendedor" | "en_punto" | "retirado" | "devuelto";

// ---------- Stores ----------

export async function getStoreBySlug(slug: string): Promise<Store | null> {
  await dbReady;
  const rows = await sql<Store[]>`SELECT * FROM stores WHERE slug = ${slug}`;
  return rows[0] || null;
}

// La tienda ACTIVA de un usuario (no cuenta las eliminadas): así, después
// de cerrar su tienda, el mismo correo puede crear una nueva sin conflicto.
export async function getStoreByUserId(userId: string): Promise<Store | null> {
  await dbReady;
  const rows = await sql<Store[]>`
    SELECT * FROM stores WHERE user_id = ${userId} AND deleted_at IS NULL
    ORDER BY created_at DESC LIMIT 1
  `;
  return rows[0] || null;
}

// Última tienda de este usuario que eliminó el admin (en los últimos 30
// días), para mostrarle el motivo cuando vuelve a entrar.
export async function getRecentAdminClosedStore(userId: string): Promise<Store | null> {
  await dbReady;
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const rows = await sql<Store[]>`
    SELECT * FROM stores
    WHERE user_id = ${userId} AND deleted_by = 'admin' AND deleted_at >= ${cutoff}
    ORDER BY deleted_at DESC LIMIT 1
  `;
  const latest = rows[0];
  if (!latest) return null;
  // Si ya creó otra tienda después, el aviso ya no hace falta.
  const active = await getStoreByUserId(userId);
  return active ? null : latest;
}

// Correo de la cuenta dueña de la tienda (Supabase Auth), para avisarle de
// una suspensión o eliminación.
export async function getUserEmail(userId: string): Promise<string | null> {
  await dbReady;
  const rows = await sql<{ email: string | null }[]>`SELECT email FROM auth.users WHERE id = ${userId}`;
  return rows[0]?.email ?? null;
}

export async function getStoreById(storeId: string): Promise<Store | null> {
  await dbReady;
  const rows = await sql<Store[]>`SELECT * FROM stores WHERE id = ${storeId}`;
  return rows[0] || null;
}

export async function createStore(input: {
  slug: string;
  name: string;
  ownerName: string | null;
  whatsapp: string;
  city: string | null;
  userId: string;
  category: string | null;
  themeColor: string;
  logoUrl: string | null;
  fontChoice: string;
  tagline: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  facebookUrl: string | null;
  storeStyle: string | null;
}): Promise<Store> {
  await dbReady;
  const id = newId();
  const createdAt = nowISO();
  input = { ...input, logoUrl: await persistImage(input.logoUrl, "logos") };
  await sql`
    INSERT INTO stores (
      id, slug, name, owner_name, whatsapp, city, user_id,
      category, theme_color, logo_url, font_choice, tagline,
      instagram_url, tiktok_url, facebook_url, store_style, created_at
    )
    VALUES (
      ${id}, ${input.slug}, ${input.name}, ${input.ownerName}, ${input.whatsapp}, ${input.city}, ${input.userId},
      ${input.category}, ${input.themeColor}, ${input.logoUrl}, ${input.fontChoice}, ${input.tagline},
      ${input.instagramUrl}, ${input.tiktokUrl}, ${input.facebookUrl}, ${input.storeStyle}, ${createdAt}
    )
  `;
  return (await getStoreBySlug(input.slug))!;
}

export async function listAllStores(): Promise<Store[]> {
  await dbReady;
  // Las eliminadas (soft-delete, ver softDeleteStore) no van acá — tienen su
  // propia vista en ReportsPanel, para no mezclarlas con la cola normal de
  // revisión/tiendas activas.
  return sql<Store[]>`
    SELECT * FROM stores
    WHERE deleted_at IS NULL
    ORDER BY (status = 'pendiente') DESC, created_at DESC
  `;
}

// El admin de plataforma aprueba/rechaza desde acá; al rechazar puede dejar
// una nota que el vendedor ve en su panel. Aprobar limpia cualquier nota
// vieja.
export async function updateStoreStatus(
  storeId: string,
  status: string,
  rejectionNote?: string | null
): Promise<void> {
  await dbReady;
  await sql`
    UPDATE stores
    SET status = ${status}, rejection_note = ${status === "rechazada" ? rejectionNote ?? null : null}
    WHERE id = ${storeId}
  `;
}

// El propio vendedor pide una segunda revisión después de un rechazo: vuelve
// a la cola ('pendiente') y se limpia la nota anterior. Solo aplica si la
// tienda está efectivamente rechazada — no sirve para "saltarse" la cola.
export async function resubmitStoreForReview(storeId: string): Promise<boolean> {
  await dbReady;
  const result = await sql`
    UPDATE stores SET status = 'pendiente', rejection_note = NULL
    WHERE id = ${storeId} AND status = 'rechazada'
  `;
  return result.count > 0;
}

// Solo se usa para que un vendedor rechazado pueda empezar de cero; la ruta
// API que la llama exige status = 'rechazada' antes de invocarla.
export async function deleteStore(storeId: string): Promise<void> {
  await dbReady;
  await sql`DELETE FROM stores WHERE id = ${storeId}`;
}

// Eliminar una tienda YA APROBADA (con historial real: pedidos, plata
// cobrada, posible liquidación pendiente) es distinto de deleteStore de
// arriba — acá NUNCA se borra la fila, solo se esconde. El storefront
// público la deja de mostrar solo (exige status = 'aprobada'), pero el
// admin de plataforma la sigue viendo en "Tiendas eliminadas" con todos sus
// datos de facturación intactos, por si queda algo pendiente de liquidar.
export async function softDeleteStore(
  storeId: string,
  info: { by: "vendedor" | "admin"; reason?: string | null; note?: string | null }
): Promise<void> {
  await dbReady;
  // El slug se renombra para liberarlo: el dueño (o cualquiera) puede volver
  // a usar ese nombre/link en una tienda nueva.
  await sql`
    UPDATE stores SET
      status = 'eliminada',
      deleted_at = ${nowISO()},
      deleted_by = ${info.by},
      deletion_reason = ${info.reason ?? null},
      deletion_note = ${info.note ?? null},
      original_slug = COALESCE(original_slug, slug),
      slug = slug || '--eliminada-' || substr(id, 1, 8),
      suspension_note = NULL
    WHERE id = ${storeId} AND deleted_at IS NULL
  `;
}

export async function setStoreSuspended(storeId: string, suspended: boolean, note: string | null): Promise<void> {
  await dbReady;
  await sql`
    UPDATE stores SET
      status = ${suspended ? "suspendida" : "aprobada"},
      suspension_note = ${suspended ? note : null}
    WHERE id = ${storeId} AND deleted_at IS NULL
  `;
}

// Resumen de por qué los vendedores cierran su tienda (encuesta al cerrar).
export async function listCloseFeedback(): Promise<
  { storeName: string; reason: string | null; note: string | null; deletedAt: string }[]
> {
  await dbReady;
  return sql`
    SELECT name AS store_name, deletion_reason AS reason, deletion_note AS note, deleted_at
    FROM stores WHERE deleted_by = 'vendedor'
    ORDER BY deleted_at DESC LIMIT 200
  `;
}

// Para la vista de "Tiendas eliminadas" del admin — por defecto, solo las
// borradas en los últimos `withinDays` (30 = "un mes", como se acordó),
// para no acumular para siempre. Compara como texto porque deleted_at es
// TEXT (ISO), igual que el resto de las fechas de esta tabla.
export async function listDeletedStores(withinDays = 30): Promise<Store[]> {
  await dbReady;
  const cutoff = new Date(Date.now() - withinDays * 24 * 60 * 60 * 1000).toISOString();
  return sql<Store[]>`
    SELECT * FROM stores
    WHERE deleted_at IS NOT NULL AND deleted_at >= ${cutoff}
    ORDER BY deleted_at DESC
  `;
}

export async function updateStoreSettings(
  storeId: string,
  fields: Partial<
    Pick<
      Store,
      | "ownerName"
      | "whatsapp"
      | "city"
      | "paymentQrImageUrl"
      | "paymentInstructions"
      | "category"
      | "themeColor"
      | "logoUrl"
      | "fontChoice"
      | "tagline"
      | "instagramUrl"
      | "tiktokUrl"
      | "facebookUrl"
      | "bankName"
      | "bankAccountNumber"
      | "bankAccountHolder"
      | "bankAccountType"
      | "dropAt"
      | "storeStyle"
      | "commissionPayer"
    >
  >
): Promise<void> {
  await dbReady;
  fields = { ...fields };
  if (fields.logoUrl !== undefined) fields.logoUrl = await persistImage(fields.logoUrl, "logos");
  if (fields.paymentQrImageUrl !== undefined) {
    fields.paymentQrImageUrl = await persistImage(fields.paymentQrImageUrl, "payment-qr");
  }
  const keys = Object.keys(fields) as (keyof typeof fields)[];
  if (keys.length === 0) return;
  await sql`UPDATE stores SET ${sql(fields as Record<string, unknown>, ...keys)} WHERE id = ${storeId}`;
}

// ---------- Products ----------

async function attachVariants(product: Omit<Product, "variants">): Promise<Product> {
  const variants = await sql<Variant[]>`SELECT * FROM variants WHERE product_id = ${product.id}`;
  return { ...product, variants };
}

export async function listActiveProducts(storeId: string): Promise<Product[]> {
  await dbReady;
  const rows = await sql<Omit<Product, "variants">[]>`
    SELECT * FROM products WHERE store_id = ${storeId} AND active = true ORDER BY created_at DESC
  `;
  return Promise.all(rows.map(attachVariants));
}

export async function getProductById(productId: string): Promise<Product | null> {
  await dbReady;
  const rows = await sql<Omit<Product, "variants">[]>`SELECT * FROM products WHERE id = ${productId}`;
  return rows[0] ? attachVariants(rows[0]) : null;
}

export async function createProduct(input: {
  storeId: string;
  name: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  imageUrl: string | null;
  images?: string[];
  tags?: string[];
  variants: { label: string; stock: number }[];
}): Promise<Product> {
  await dbReady;
  const id = newId();
  const createdAt = nowISO();
  // La portada (image_url) siempre es la primera foto de la galería, para
  // que todo lo que lee una sola imagen (carrito, checkout, tarjeta de
  // producto, pedidos) siga funcionando sin cambios.
  const images = await persistImages(
    (input.images && input.images.length > 0
      ? input.images
      : input.imageUrl
        ? [input.imageUrl]
        : []
    ).slice(0, 5),
    "products"
  );
  const coverImage = images[0] ?? null;
  await sql`
    INSERT INTO products (id, store_id, name, description, price, compare_at_price, image_url, images, tags, active, created_at)
    VALUES (${id}, ${input.storeId}, ${input.name}, ${input.description}, ${input.price}, ${input.compareAtPrice}, ${coverImage}, ${sql.json(images)}, ${sql.json(input.tags ?? [])}, true, ${createdAt})
  `;

  for (const v of input.variants) {
    await sql`INSERT INTO variants (id, product_id, label, stock) VALUES (${newId()}, ${id}, ${v.label}, ${v.stock})`;
  }

  return (await getProductById(id))!;
}

export async function setProductActive(productId: string, active: boolean): Promise<void> {
  await dbReady;
  await sql`UPDATE products SET active = ${active} WHERE id = ${productId}`;
}

export async function updateProduct(
  productId: string,
  fields: Partial<
    Pick<Product, "name" | "description" | "price" | "compareAtPrice" | "imageUrl" | "images" | "tags">
  >
): Promise<void> {
  await dbReady;
  // "tags" (jsonb) también va aparte, por la misma razón que "images".
  const { tags, ...withoutTags } = fields;
  if (tags !== undefined) {
    await sql`UPDATE products SET tags = ${sql.json(tags)} WHERE id = ${productId}`;
  }
  fields = withoutTags;
  // "images" (jsonb) va aparte del resto: sql() no sabe serializar un array
  // de strings a jsonb en un SET dinámico, y además la portada (image_url)
  // siempre tiene que quedar igual a images[0] — ver createProduct.
  const { images, imageUrl, ...rest } = fields;
  if (images !== undefined) {
    const trimmed = await persistImages(images.slice(0, 5), "products");
    await sql`
      UPDATE products SET images = ${sql.json(trimmed)}, image_url = ${trimmed[0] ?? null}
      WHERE id = ${productId}
    `;
  } else if (imageUrl !== undefined) {
    const stored = await persistImage(imageUrl, "products");
    await sql`UPDATE products SET image_url = ${stored} WHERE id = ${productId}`;
  }
  const keys = Object.keys(rest) as (keyof typeof rest)[];
  if (keys.length > 0) {
    await sql`UPDATE products SET ${sql(rest as Record<string, unknown>, ...keys)} WHERE id = ${productId}`;
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  await dbReady;
  await sql`DELETE FROM variants WHERE product_id = ${productId}`;
  await sql`DELETE FROM products WHERE id = ${productId}`;
}

// ---------- Avisos de restock ----------
// "Avisame" para tallas/variantes agotadas (ver AddToCartForm). El vendedor
// ve la lista de contactos interesados en su panel de productos.

export type StockNotification = {
  id: string;
  storeId: string;
  productId: string;
  variantId: string | null;
  contact: string;
  createdAt: string;
};

export async function createStockNotification(input: {
  storeId: string;
  productId: string;
  variantId: string | null;
  contact: string;
}): Promise<void> {
  await dbReady;
  await sql`
    INSERT INTO stock_notifications (id, store_id, product_id, variant_id, contact, created_at)
    VALUES (${newId()}, ${input.storeId}, ${input.productId}, ${input.variantId}, ${input.contact}, ${nowISO()})
  `;
}

export async function listStockNotificationsByStore(
  storeId: string
): Promise<StockNotification[]> {
  await dbReady;
  return sql<StockNotification[]>`
    SELECT * FROM stock_notifications WHERE store_id = ${storeId} ORDER BY created_at DESC
  `;
}

// ---------- Orders ----------

async function attachItems(order: Omit<Order, "items">): Promise<Order> {
  const items = await sql<OrderItem[]>`SELECT * FROM order_items WHERE order_id = ${order.id}`;
  return { ...order, items };
}

export async function listOrders(storeId: string): Promise<Order[]> {
  await dbReady;
  const rows = await sql<Omit<Order, "items">[]>`
    SELECT * FROM orders WHERE store_id = ${storeId} ORDER BY created_at DESC
  `;
  return Promise.all(rows.map(attachItems));
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  await dbReady;
  const rows = await sql<Omit<Order, "items">[]>`SELECT * FROM orders WHERE id = ${orderId}`;
  return rows[0] ? attachItems(rows[0]) : null;
}

export type BuyerOrder = Order & { storeName: string; storeSlug: string };

// Para /mis-pedidos: todas las compras de un comprador logueado, de
// cualquier tienda de Dcompras — no solo la de una tienda puntual.
export async function listOrdersByBuyerId(buyerId: string): Promise<BuyerOrder[]> {
  await dbReady;
  const rows = await sql<(Omit<Order, "items"> & { storeName: string; storeSlug: string })[]>`
    SELECT o.*, s.name AS store_name, s.slug AS store_slug
    FROM orders o
    JOIN stores s ON s.id = o.store_id
    WHERE o.buyer_id = ${buyerId}
    ORDER BY o.created_at DESC
  `;
  return Promise.all(rows.map(async (row) => ({ ...(await attachItems(row)), storeName: row.storeName, storeSlug: row.storeSlug })));
}

// Para que un comprador SIN cuenta pueda volver a encontrar su pedido si
// cerró la pestaña y perdió el link de seguimiento: el teléfono que él mismo
// escribió al pedir es lo único que hace falta (ver /[slug]/mi-pedido). No
// es una credencial fuerte, pero es la misma idea que "seguimiento por
// teléfono" de cualquier delivery — y el orderId real (que sí es secreto)
// sigue siendo lo único que da acceso al detalle completo del pedido.
export async function listOrdersByPhone(storeId: string, phone: string): Promise<Order[]> {
  await dbReady;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 6) return [];
  const rows = await sql<Omit<Order, "items">[]>`
    SELECT * FROM orders
    WHERE store_id = ${storeId} AND regexp_replace(customer_phone, '\\D', '', 'g') = ${digits}
    ORDER BY created_at DESC
    LIMIT 20
  `;
  return Promise.all(rows.map(attachItems));
}

export async function updateOrderStatus(orderId: string, status: string): Promise<void> {
  await dbReady;

  // La primera vez que un pedido pasa a 'pagado' calculamos su comisión y
  // neto (lib/commission.ts) y fijamos paid_at — de ahí para adelante es
  // idempotente: re-marcar 'pagado' o cambiar a otro estado no vuelve a
  // tocar esos montos. Ese mismo "solo la primera vez" es lo que aprovechamos
  // para descontar el stock acá (ver createOrderWithItems: un pedido con QR
  // NO descuenta stock al crearse, recién cuando se confirma el pago — así
  // un comprador que nunca paga no deja reservado ni un talle para siempre).
  if (status === "pagado") {
    const rows = await sql<
      {
        total: number;
        sipIdQr: string | null;
        infinityOrderId: string | null;
        paidAt: string | null;
        paymentMethod: string;
        commissionPayer: CommissionPayer;
      }[]
    >`
      SELECT total, sip_id_qr, infinity_order_id, paid_at, payment_method, commission_payer FROM orders WHERE id = ${orderId}
    `;
    const order = rows[0];
    if (order && order.paidAt === null) {
      const { commissionAmount, netAmount } = calculateCommission(
        Number(order.total),
        Boolean(order.sipIdQr) || Boolean(order.infinityOrderId),
        order.commissionPayer
      );
      await sql.begin(async (tx) => {
        // "AND paid_at IS NULL" hace que el propio UPDATE sea el candado: si
        // llegan dos confirmaciones a la vez (los bancos reintentan
        // webhooks), solo una actualiza la fila y descuenta stock; la otra
        // no actualiza nada y sale sin tocar el stock.
        const won = await tx`
          UPDATE orders
          SET status = 'pagado', paid_at = ${nowISO()},
              commission_amount = ${commissionAmount}, net_amount = ${netAmount}
          WHERE id = ${orderId} AND paid_at IS NULL
          RETURNING id
        `;
        if (won.length === 0) return;
        // Contra entrega ya descontó su stock al crear el pedido (ahí sí es
        // un compromiso inmediato, no hay pago que esperar) — no lo toques
        // de nuevo acá o quedaría descontado doble.
        if (order.paymentMethod === "qr") {
          const items = await tx<{ variantId: string | null; quantity: number }[]>`
            SELECT variant_id, quantity FROM order_items WHERE order_id = ${orderId}
          `;
          for (const item of items) {
            if (item.variantId) {
              await tx`UPDATE variants SET stock = stock - ${item.quantity} WHERE id = ${item.variantId}`;
            }
          }
        }
      });
      return;
    }
  }

  // Igual que con paid_at: la primera vez que el VENDEDOR marca 'entregado'
  // fijamos delivered_at, y no se vuelve a tocar después. Esto ya no es lo
  // último del flujo — todavía falta que el comprador confirme que de
  // verdad le llegó (ver confirmOrderReceived), que es lo que pasa el
  // pedido a 'recibido'.
  if (status === "entregado") {
    const rows = await sql<{ deliveredAt: string | null }[]>`
      SELECT delivered_at FROM orders WHERE id = ${orderId}
    `;
    const order = rows[0];
    if (order && order.deliveredAt === null) {
      await sql`
        UPDATE orders SET status = 'entregado', delivered_at = ${nowISO()} WHERE id = ${orderId}
      `;
      return;
    }
  }

  await sql`UPDATE orders SET status = ${status} WHERE id = ${orderId}`;
}

// Último paso del flujo: el propio comprador confirma que de verdad le
// llegó el pedido, desde su link de seguimiento — separado de 'entregado'
// (que lo marca el vendedor) porque una cosa es que el vendedor diga que lo
// despachó/entregó y otra que el comprador confirme que lo tiene en la
// mano. Solo se puede confirmar un pedido que esté en 'entregado' (no se
// puede saltar directo desde otro estado). Calificación y comentario son
// opcionales — si no vienen, quedan en null.
export async function confirmOrderReceived(
  orderId: string,
  input: { rating: number | null; review: string | null }
): Promise<boolean> {
  await dbReady;
  const result = await sql`
    UPDATE orders
    SET status = 'recibido', received_at = ${nowISO()}, rating = ${input.rating}, review = ${input.review}
    WHERE id = ${orderId} AND status = 'entregado'
  `;
  return result.count > 0;
}

// Fecha estimada de llegada (yyyy-mm-dd), la fija el vendedor típicamente al
// despachar el pedido — se muestra en el link de seguimiento del comprador.
// null la borra (por si el vendedor se equivocó o quiere quitarla).
export async function updateOrderEstimatedDelivery(
  orderId: string,
  estimatedDelivery: string | null
): Promise<void> {
  await dbReady;
  await sql`UPDATE orders SET estimated_delivery = ${estimatedDelivery} WHERE id = ${orderId}`;
}

// Guarda el QR dinámico que devolvió SIP al crear el pedido (ver
// lib/sip.ts → generarQr), para mostrarlo en la pantalla de confirmación
// del checkout sin tener que volver a pedirlo.
export async function updateOrderSipInfo(
  orderId: string,
  fields: { sipIdQr: string; sipQrImage: string; sipBancoDestino: string; sipCuentaDestino: string }
): Promise<void> {
  await dbReady;
  await sql`
    UPDATE orders
    SET sip_id_qr = ${fields.sipIdQr}, sip_qr_image = ${fields.sipQrImage},
        sip_banco_destino = ${fields.sipBancoDestino}, sip_cuenta_destino = ${fields.sipCuentaDestino}
    WHERE id = ${orderId}
  `;
}

// El callback de SIP confirma el pago por id de QR, no por id de pedido —
// así encontramos a qué pedido corresponde.
export async function getOrderBySipIdQr(sipIdQr: string): Promise<Order | null> {
  await dbReady;
  const rows = await sql<Omit<Order, "items">[]>`
    SELECT * FROM orders WHERE sip_id_qr = ${sipIdQr}
  `;
  return rows[0] ? attachItems(rows[0]) : null;
}

// Guarda el id de orden que devolvió Infinity Payments al crear el pago
// (ver lib/infinityPayments.ts → createPayment), para poder identificar el
// pedido cuando llegue el webhook payment.completed.
export async function updateOrderInfinityInfo(
  orderId: string,
  infinityOrderId: string
): Promise<void> {
  await dbReady;
  await sql`UPDATE orders SET infinity_order_id = ${infinityOrderId} WHERE id = ${orderId}`;
}

export async function getOrderByInfinityOrderId(infinityOrderId: string): Promise<Order | null> {
  await dbReady;
  const rows = await sql<Omit<Order, "items">[]>`
    SELECT * FROM orders WHERE infinity_order_id = ${infinityOrderId}
  `;
  return rows[0] ? attachItems(rows[0]) : null;
}

// Red de respaldo por si el webhook de Infinity nunca llega (nos pasó con
// una URL de callback vieja, y también cuando el pago se confirma como
// "manual-admin" desde el panel de ellos, que no dispara webhook) — ver
// app/api/cron/reconcile-payments/route.ts. Solo trae pedidos con más de
// unos minutos para no pisarle el intento normal al webhook.
export async function listStalePendingQrOrders(olderThanMinutes: number): Promise<Order[]> {
  await dbReady;
  // created_at es TEXT (ISO 8601, ver lib/db.ts → nowISO), no timestamptz —
  // comparar contra now() directo en SQL falla ("operator does not exist:
  // text < timestamp with time zone"). Calculamos el corte en JS y
  // comparamos texto con texto, igual que el resto del código.
  const cutoff = new Date(Date.now() - olderThanMinutes * 60_000).toISOString();
  const rows = await sql<Omit<Order, "items">[]>`
    SELECT * FROM orders
    WHERE payment_method = 'qr'
      AND status = 'pendiente'
      AND infinity_order_id IS NOT NULL
      AND created_at < ${cutoff}
  `;
  return Promise.all(rows.map(attachItems));
}

type CartInputItem = { productId: string; variantId: string | null; quantity: number };

/**
 * Crea un pedido validando en el servidor el precio y el stock de cada item
 * (nunca se confia en lo que manda el cliente desde el carrito local), y
 * descuenta el stock de forma atomica dentro de una transaccion. Lanza un
 * Error con mensaje legible si algo no es valido, que la ruta API convierte
 * en un 400.
 */
export async function createOrderWithItems(
  storeId: string,
  customer: {
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    deliveryType: string;
    deliveryLat: number | null;
    deliveryLng: number | null;
  },
  paymentMethod: string,
  items: CartInputItem[],
  buyerId: string | null = null,
  extra: {
    commissionPayer?: CommissionPayer;
    marketingOptIn?: boolean;
    pickup?: { pointId: string; fee: number } | null;
  } = {}
): Promise<Order> {
  await dbReady;
  const orderId = newId();
  const createdAt = nowISO();

  await sql.begin(async (tx) => {
    let total = 0;
    const rowsToInsert: {
      productId: string;
      variantId: string | null;
      quantity: number;
      unitPrice: number;
      label: string;
    }[] = [];

    for (const item of items) {
      const productRows = await tx<Product[]>`SELECT * FROM products WHERE id = ${item.productId}`;
      const product = productRows[0];
      if (!product || product.storeId !== storeId || !product.active) {
        throw new Error(`Producto no disponible: ${item.productId}`);
      }

      let variant: Variant | null = null;
      // El comprador eligió una variante real (talla, color, etc.).
      if (item.variantId) {
        const variantRows = await tx<Variant[]>`
          SELECT * FROM variants WHERE id = ${item.variantId} AND product_id = ${product.id}
        `;
        variant = variantRows[0] || null;
        if (!variant) throw new Error(`Variante no encontrada para ${product.name}`);
        if (variant.stock < item.quantity) {
          throw new Error(`Stock insuficiente para ${product.name} (${variant.label})`);
        }
      } else {
        // Producto sin opciones: el frontend manda variantId=null a propósito
        // para el caso "Único" (ver AddToCartForm.tsx → isSingleUnnamed), pero
        // igual existe una fila real en `variants` con el stock de ese
        // producto — si no la resolvemos acá, el stock de un producto simple
        // (la mayoría) nunca se descontaría, con ningún flujo de pago. Si por
        // algún motivo hay más de una variante y no llegó un id (no debería
        // pasar desde el checkout real), no adivinamos cuál — se deja sin
        // tocar stock, igual que antes.
        const variantRows = await tx<Variant[]>`SELECT * FROM variants WHERE product_id = ${product.id}`;
        if (variantRows.length === 1) {
          variant = variantRows[0];
          if (variant.stock < item.quantity) {
            throw new Error(`Stock insuficiente para ${product.name}`);
          }
        }
      }

      const quantity = Math.max(1, Number(item.quantity) || 1);
      total += product.price * quantity;

      rowsToInsert.push({
        productId: product.id,
        variantId: variant ? variant.id : null,
        quantity,
        unitPrice: product.price,
        // Solo mostramos "(label)" cuando vino un variantId explícito (el
        // comprador sí eligió algo) — la variante "Único" resuelta sola acá
        // arriba no debe aparecer como "Producto (Único)", queda igual que
        // siempre: solo el nombre del producto.
        label: variant && item.variantId ? `${product.name} (${variant.label})` : product.name,
      });

      // Contra entrega descuenta stock ya mismo (aceptar ese pedido ya es un
      // compromiso, no hay pago que esperar). Un pedido con QR solo valida
      // que haya stock (el chequeo de arriba) pero no lo descuenta todavía
      // — eso pasa recién si se confirma el pago (ver updateOrderStatus),
      // así un comprador que nunca paga no deja un talle reservado para
      // siempre.
      if (variant && paymentMethod !== "qr") {
        await tx`UPDATE variants SET stock = stock - ${quantity} WHERE id = ${variant.id}`;
      }
    }

    await tx`
      INSERT INTO orders (
        id, store_id, customer_name, customer_phone, customer_address,
        delivery_type, delivery_lat, delivery_lng, payment_method, status, total, buyer_id, created_at,
        commission_payer, marketing_opt_in, pickup_point_id, pickup_fee, pickup_status, pickup_ticket
      )
      VALUES (
        ${orderId}, ${storeId}, ${customer.customerName}, ${customer.customerPhone}, ${customer.customerAddress},
        ${customer.deliveryType}, ${customer.deliveryLat}, ${customer.deliveryLng}, ${paymentMethod}, 'pendiente', ${total}, ${buyerId}, ${createdAt},
        ${extra.commissionPayer ?? "comprador"}, ${Boolean(extra.marketingOptIn)},
        ${extra.pickup?.pointId ?? null}, ${extra.pickup?.fee ?? null}, ${extra.pickup ? "esperando_vendedor" : null},
        ${extra.pickup ? generatePickupTicket() : null}
      )
    `;

    for (const row of rowsToInsert) {
      await tx`
        INSERT INTO order_items (id, order_id, product_id, variant_id, quantity, unit_price, label)
        VALUES (${newId()}, ${orderId}, ${row.productId}, ${row.variantId}, ${row.quantity}, ${row.unitPrice}, ${row.label})
      `;
    }
  });

  return (await getOrderById(orderId))!;
}

// ---------- Platform metrics ----------

export type PlatformMetrics = {
  totalGMV: number;
  totalOrders: number;
  avgOrderValue: number;
  pendingPaymentOrders: number;
  totalProducts: number;
  storesByStatus: { pendiente: number; aprobada: number; rechazada: number };
};

export async function getPlatformMetrics(): Promise<PlatformMetrics> {
  await dbReady;

  const [orderStats] = await sql<
    { totalAmount: number; orderCount: number; pendingCount: number }[]
  >`
    SELECT
      COALESCE(SUM(total), 0) AS total_amount,
      COUNT(*)::int AS order_count,
      COUNT(*) FILTER (WHERE status = 'pendiente')::int AS pending_count
    FROM orders
  `;

  const [productStats] = await sql<{ productCount: number }[]>`
    SELECT COUNT(*)::int AS product_count FROM products
  `;

  const storeRows = await sql<{ status: string; count: number }[]>`
    SELECT status, COUNT(*)::int AS count FROM stores GROUP BY status
  `;

  const storesByStatus = { pendiente: 0, aprobada: 0, rechazada: 0 };
  for (const row of storeRows) {
    if (row.status in storesByStatus) {
      storesByStatus[row.status as keyof typeof storesByStatus] = row.count;
    }
  }

  const totalOrders = orderStats.orderCount;
  const totalGMV = Number(orderStats.totalAmount);

  return {
    totalGMV,
    totalOrders,
    avgOrderValue: totalOrders > 0 ? totalGMV / totalOrders : 0,
    pendingPaymentOrders: orderStats.pendingCount,
    totalProducts: productStats.productCount,
    storesByStatus,
  };
}

export type DailySales = { date: string; total: number; orders: number };

export async function getDailySales(days: number): Promise<DailySales[]> {
  await dbReady;

  const rows = await sql<{ day: Date; totalAmount: number; orderCount: number }[]>`
    SELECT
      date_trunc('day', created_at::timestamptz) AS day,
      COALESCE(SUM(total), 0) AS total_amount,
      COUNT(*)::int AS order_count
    FROM orders
    WHERE created_at::timestamptz >= now() - make_interval(days => ${days})
    GROUP BY day
    ORDER BY day
  `;

  const byDate = new Map(rows.map((r) => [r.day.toISOString().slice(0, 10), r]));

  const result: DailySales[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    const match = byDate.get(key);
    result.push({
      date: key,
      total: match ? Number(match.totalAmount) : 0,
      orders: match ? match.orderCount : 0,
    });
  }
  return result;
}

export type TopStore = { slug: string; name: string; total: number; orders: number };

export async function getTopStoresBySales(limit: number): Promise<TopStore[]> {
  await dbReady;
  return sql<TopStore[]>`
    SELECT s.slug, s.name, COALESCE(SUM(o.total), 0) AS total, COUNT(o.id)::int AS orders
    FROM stores s
    JOIN orders o ON o.store_id = s.id
    GROUP BY s.id, s.slug, s.name
    ORDER BY total DESC
    LIMIT ${limit}
  `;
}

// Resumen para la pantalla de Inicio del panel del vendedor.
// "Por atender" = pedidos que todavía le piden algo al vendedor (confirmar
// pago, preparar o despachar). Ventas del mes: pedidos que salieron de
// 'pendiente' (pagados en adelante) desde el día 1 del mes.
export type SellerOverview = {
  products: number;
  ordersToHandle: number;
  ordersTotal: number;
  salesMonth: number;
};

export async function getSellerOverview(storeId: string): Promise<SellerOverview> {
  await dbReady;
  const [row] = await sql<SellerOverview[]>`
    SELECT
      (SELECT COUNT(*)::int FROM products WHERE store_id = ${storeId} AND active) AS products,
      (SELECT COUNT(*)::int FROM orders WHERE store_id = ${storeId}
         AND status IN ('pendiente', 'pagado', 'en_preparacion')) AS orders_to_handle,
      (SELECT COUNT(*)::int FROM orders WHERE store_id = ${storeId}) AS orders_total,
      (SELECT COALESCE(SUM(total), 0)::float FROM orders WHERE store_id = ${storeId}
         AND status <> 'pendiente'
         AND created_at::timestamptz >= date_trunc('month', now())) AS sales_month
  `;
  return row;
}

// Directorio público de tiendas (landing, /tiendas, /categoria/[x]): solo
// aprobadas, con lo justo para una tarjeta. No trae el logo ni las fotos
// (son base64 pesados): trae si hay logo y los ids de hasta 3 productos con
// foto, que la página carga por /[slug]/logo y /api/img/product/[id].
// Productos "disponibles" = activos y con stock (mismo criterio que el
// catálogo público, que oculta los agotados).
export type PublicStore = {
  slug: string;
  name: string;
  tagline: string | null;
  category: string | null;
  city: string | null;
  themeColor: string;
  hasLogo: boolean;
  productCount: number;
  previewIds: string[];
  /** El vendedor asume el pago verificado: su tienda lleva el sello "Sin recargos". */
  noSurcharge: boolean;
};

export async function listPublicStores(): Promise<PublicStore[]> {
  await dbReady;
  // El sello solo tiene sentido si hay cobro automático (si no, no hay
  // recargo que asumir).
  const autoQr = isAutoQrEnabled();
  const rows = await sql<(Omit<PublicStore, "noSurcharge"> & { commissionPayer: string })[]>`
    WITH available AS (
      SELECT p.id, p.store_id, p.image_url, p.created_at
      FROM products p
      WHERE p.active AND EXISTS (SELECT 1 FROM variants v WHERE v.product_id = p.id AND v.stock > 0)
    )
    SELECT s.slug, s.name, s.tagline, s.category, s.city, s.theme_color, s.commission_payer,
      (s.logo_url IS NOT NULL AND s.logo_url <> '') AS has_logo,
      (SELECT COUNT(*)::int FROM available a WHERE a.store_id = s.id) AS product_count,
      COALESCE((
        SELECT json_agg(x.id) FROM (
          SELECT a.id FROM available a
          WHERE a.store_id = s.id AND a.image_url IS NOT NULL AND a.image_url <> ''
          ORDER BY a.created_at DESC LIMIT 3
        ) x
      ), '[]'::json) AS preview_ids
    FROM stores s
    WHERE s.status = 'aprobada' AND s.deleted_at IS NULL
    ORDER BY product_count DESC, s.created_at ASC
  `;
  return rows.map(({ commissionPayer, ...r }) => ({ ...r, noSurcharge: autoQr && commissionPayer === "vendedor" }));
}

// Actividad de cada tienda para el directorio del admin (/plataforma):
// productos activos, pedidos y monto vendido. Mismo criterio que
// getTopStoresBySales (todos los pedidos, cualquier estado).
export type StoreActivity = { storeId: string; products: number; orders: number; sales: number };

export async function listStoreActivity(): Promise<StoreActivity[]> {
  await dbReady;
  return sql<StoreActivity[]>`
    SELECT s.id AS store_id,
      (SELECT COUNT(*)::int FROM products p WHERE p.store_id = s.id AND p.active) AS products,
      (SELECT COUNT(*)::int FROM orders o WHERE o.store_id = s.id) AS orders,
      (SELECT COALESCE(SUM(o.total), 0)::float FROM orders o WHERE o.store_id = s.id) AS sales
    FROM stores s
    WHERE s.deleted_at IS NULL
  `;
}

export type CategoryRankedStore = {
  slug: string;
  name: string;
  logoUrl: string | null;
  themeColor: string;
  tagline: string | null;
};

/**
 * Tiendas aprobadas de una categoría, ordenadas por lo que vendieron desde
 * `weekStart` (ver lib/utils.ts → startOfWeekISO) — de más a menos. No
 * devuelve el monto vendido a propósito: el ranking público es solo
 * posición/insignia (ver /categoria/[category]), nunca la cifra de ventas
 * de la tienda. "Vendido" cuenta cualquier pedido que salió de 'pendiente'
 * (pagado, en preparación, enviado o entregado) — así entran tanto las
 * ventas por QR como las contra entrega, que nunca pasan por 'pagado'.
 * LEFT JOIN a propósito: una tienda sin ventas esta semana igual aparece,
 * al final del ranking.
 */
export async function listStoresByCategoryRanked(
  category: string,
  weekStart: string
): Promise<CategoryRankedStore[]> {
  await dbReady;
  return sql<CategoryRankedStore[]>`
    SELECT s.slug, s.name, s.logo_url, s.theme_color, s.tagline
    FROM stores s
    LEFT JOIN orders o
      ON o.store_id = s.id AND o.status <> 'pendiente' AND o.created_at >= ${weekStart}
    WHERE s.status = 'aprobada' AND s.category = ${category}
    GROUP BY s.id, s.slug, s.name, s.logo_url, s.theme_color, s.tagline
    ORDER BY COALESCE(SUM(o.total), 0) DESC, s.created_at ASC
  `;
}

export type PlatformAlert = {
  type: "tienda_pendiente" | "tienda_sin_ventas" | "pedido_estancado";
  severity: "danger" | "warning" | "info";
  message: string;
  href?: string;
};

export async function getPlatformAlerts(): Promise<PlatformAlert[]> {
  await dbReady;
  const alerts: PlatformAlert[] = [];

  const stalePending = await sql<{ slug: string; name: string; days: number }[]>`
    SELECT slug, name, EXTRACT(DAY FROM now() - created_at::timestamptz)::int AS days
    FROM stores
    WHERE status = 'pendiente' AND created_at::timestamptz < now() - interval '2 days'
    ORDER BY created_at ASC
  `;
  for (const s of stalePending) {
    alerts.push({
      type: "tienda_pendiente",
      severity: "warning",
      message: `"${s.name}" lleva ${s.days} día(s) esperando revisión`,
      href: "/plataforma?seccion=solicitudes",
    });
  }

  const noSales = await sql<{ slug: string; name: string }[]>`
    SELECT s.slug, s.name
    FROM stores s
    WHERE s.status = 'aprobada'
      AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.store_id = s.id)
  `;
  for (const s of noSales) {
    alerts.push({
      type: "tienda_sin_ventas",
      severity: "info",
      message: `"${s.name}" está aprobada pero todavía no tiene ventas`,
      href: `/admin/${s.slug}`,
    });
  }

  const stuckOrders = await sql<{ id: string; slug: string; storeName: string; days: number }[]>`
    SELECT o.id, s.slug, s.name AS store_name, EXTRACT(DAY FROM now() - o.created_at::timestamptz)::int AS days
    FROM orders o
    JOIN stores s ON s.id = o.store_id
    WHERE o.status = 'pendiente' AND o.created_at::timestamptz < now() - interval '2 days'
    ORDER BY o.created_at ASC
  `;
  for (const o of stuckOrders) {
    alerts.push({
      type: "pedido_estancado",
      severity: "danger",
      message: `Pedido en "${o.storeName}" sin confirmar pago hace ${o.days} día(s)`,
      href: `/admin/${o.slug}`,
    });
  }

  return alerts;
}

// ---------- Soporte ----------

export type SupportMessage = {
  id: string;
  storeId: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
};

export async function createSupportMessage(input: {
  storeId: string;
  subject: string;
  message: string;
}): Promise<SupportMessage> {
  await dbReady;
  const id = newId();
  const createdAt = nowISO();
  await sql`
    INSERT INTO support_messages (id, store_id, subject, message, status, created_at)
    VALUES (${id}, ${input.storeId}, ${input.subject}, ${input.message}, 'abierto', ${createdAt})
  `;
  const rows = await sql<SupportMessage[]>`SELECT * FROM support_messages WHERE id = ${id}`;
  return rows[0];
}

export async function listSupportMessagesByStore(storeId: string): Promise<SupportMessage[]> {
  await dbReady;
  return sql<SupportMessage[]>`
    SELECT * FROM support_messages WHERE store_id = ${storeId} ORDER BY created_at DESC
  `;
}

export type SupportMessageWithStore = SupportMessage & {
  storeName: string;
  storeSlug: string;
  storeWhatsapp: string;
};

export async function listAllSupportMessages(): Promise<SupportMessageWithStore[]> {
  await dbReady;
  return sql<SupportMessageWithStore[]>`
    SELECT sm.*, s.name AS store_name, s.slug AS store_slug, s.whatsapp AS store_whatsapp
    FROM support_messages sm
    JOIN stores s ON s.id = sm.store_id
    ORDER BY (sm.status = 'abierto') DESC, sm.created_at DESC
  `;
}

export async function updateSupportMessageStatus(id: string, status: string): Promise<void> {
  await dbReady;
  await sql`UPDATE support_messages SET status = ${status} WHERE id = ${id}`;
}

// ---------- Liquidaciones (payouts) ----------
// Fase 3a del roadmap de pagos: liquidación manual. Un pedido "cuenta" para
// liquidar cuando está pagado Y tiene sip_id_qr o infinity_order_id (o sea,
// la plata está en la cuenta de Dcompras, no directo en la del vendedor) Y
// todavía no quedó incluido en ninguna liquidación (payout_id IS NULL).

export type Payout = {
  id: string;
  storeId: string;
  periodStart: string;
  periodEnd: string;
  grossAmount: number;
  commissionAmount: number;
  netAmount: number;
  status: "solicitado" | "transferido" | "pagado" | string;
  reference: string | null;
  receiptImageUrl: string | null;
  paidAt: string | null;
  confirmedAt: string | null;
  createdAt: string;
};

// OJO: acá va "paid_at IS NOT NULL", nunca "status = 'pagado'". El status
// avanza (en_preparacion, enviado, entregado, recibido) apenas el vendedor
// empieza a despachar, así que filtrar por status = 'pagado' hacía
// desaparecer la plata de la billetera de CUALQUIER pedido que ya hubiera
// avanzado de ahí — o sea, casi todos los pedidos entregados de verdad.
// paid_at se fija una sola vez, al confirmarse el pago, y ya no se toca
// nunca más pase lo que pase con el status.
export async function getPendingBalance(storeId: string): Promise<{
  grossAmount: number;
  commissionAmount: number;
  netAmount: number;
  orderCount: number;
}> {
  await dbReady;
  const [row] = await sql<
    { grossAmount: number; commissionAmount: number; netAmount: number; orderCount: number }[]
  >`
    SELECT
      COALESCE(SUM(total), 0) AS gross_amount,
      COALESCE(SUM(commission_amount), 0) AS commission_amount,
      COALESCE(SUM(net_amount), 0) AS net_amount,
      COUNT(*)::int AS order_count
    FROM orders
    WHERE store_id = ${storeId} AND paid_at IS NOT NULL
      AND (sip_id_qr IS NOT NULL OR infinity_order_id IS NOT NULL) AND payout_id IS NULL
  `;
  return row;
}

export type SalesReportProduct = { label: string; quantity: number; total: number };

export type SalesReport = {
  grossAmount: number;
  orderCount: number;
  products: SalesReportProduct[];
};

// Reporte de ventas por período: a propósito NO muestra comisión ni neto
// (eso ya se ve en la Billetera/liquidaciones) — acá el vendedor quiere
// control de qué vendió y cuánto generó, para cuadrarlo con lo liquidado.
// Mismo criterio que la billetera para "generó" (paid_at, no status; solo
// ventas por QR automático, que son las únicas que pasan por Dcompras),
// pero sin el filtro de "todavía sin liquidar" — acá entran también las ya
// liquidadas, porque es un histórico, no el saldo disponible.
export async function getSalesReport(
  storeId: string,
  from: string,
  to: string
): Promise<SalesReport> {
  await dbReady;
  const [totals] = await sql<{ grossAmount: number; orderCount: number }[]>`
    SELECT COALESCE(SUM(total), 0) AS gross_amount, COUNT(*)::int AS order_count
    FROM orders
    WHERE store_id = ${storeId} AND paid_at IS NOT NULL
      AND paid_at >= ${from} AND paid_at <= ${to}
      AND (sip_id_qr IS NOT NULL OR infinity_order_id IS NOT NULL)
  `;
  // oi.label (no products.name) porque ya es lo que se guardó al momento del
  // pedido — sigue mostrando bien el producto aunque después se haya
  // borrado o rebautizado (mismo criterio que el resto del sitio).
  const products = await sql<SalesReportProduct[]>`
    SELECT oi.label, SUM(oi.quantity)::int AS quantity, SUM(oi.quantity * oi.unit_price) AS total
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    WHERE o.store_id = ${storeId} AND o.paid_at IS NOT NULL
      AND o.paid_at >= ${from} AND o.paid_at <= ${to}
      AND (o.sip_id_qr IS NOT NULL OR o.infinity_order_id IS NOT NULL)
    GROUP BY oi.label
    ORDER BY total DESC
  `;
  return { grossAmount: Number(totals.grossAmount), orderCount: totals.orderCount, products };
}

export type PendingPayoutRequest = {
  id: string; // id del payout (status 'solicitado'), no de la tienda
  storeId: string;
  storeName: string;
  storeSlug: string;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountHolder: string | null;
  bankAccountType: string | null;
  paymentQrImageUrl: string | null;
  netAmount: number;
  orderCount: number;
  status: "solicitado" | "transferido";
  reference: string | null;
  receiptImageUrl: string | null;
  paidAt: string | null;
  createdAt: string;
};

// Para el panel de /plataforma: liquidaciones que un vendedor YA pidió (ver
// requestPayout) y todavía no quedaron cerradas del todo — incluye tanto
// las recién agendadas ('solicitado', el admin tiene que transferir) como
// las ya transferidas ('transferido', esperando que el propio vendedor
// confirme que le llegó la plata — ver confirmPayoutReceived). El QR de
// pago de la tienda viaja acá para que el admin pueda pagarle escaneándolo
// directo, sin tener que copiar el número de cuenta a mano.
export async function listPendingPayoutRequests(): Promise<PendingPayoutRequest[]> {
  await dbReady;
  return sql<PendingPayoutRequest[]>`
    SELECT
      p.id, s.id AS store_id, s.name AS store_name, s.slug AS store_slug,
      s.bank_name, s.bank_account_number, s.bank_account_holder, s.bank_account_type,
      s.payment_qr_image_url,
      p.net_amount, p.status, p.reference, p.receipt_image_url, p.paid_at,
      (SELECT COUNT(*) FROM orders o WHERE o.payout_id = p.id)::int AS order_count,
      p.created_at
    FROM payouts p
    JOIN stores s ON s.id = p.store_id
    WHERE p.status IN ('solicitado', 'transferido')
    ORDER BY p.created_at ASC
  `;
}

/**
 * El vendedor agenda su liquidación desde su "billetera" (AdminEarnings):
 * junta todos los pedidos pagados-y-no-liquidados de la tienda en un
 * payout nuevo con status 'solicitado' — a partir de acá esos pedidos
 * quedan "apartados" (payout_id seteado) aunque todavía no se le transfirió
 * nada; el admin recién los ve en listPendingPayoutRequests y confirma el
 * pago con confirmPayout.
 */
export async function requestPayout(storeId: string): Promise<Payout> {
  await dbReady;
  const id = newId();
  const createdAt = nowISO();

  await sql.begin(async (tx) => {
    const pending = await tx<
      { id: string; total: number; commissionAmount: number | null; netAmount: number | null; createdAt: string }[]
    >`
      SELECT id, total, commission_amount, net_amount, created_at FROM orders
      WHERE store_id = ${storeId} AND paid_at IS NOT NULL
        AND (sip_id_qr IS NOT NULL OR infinity_order_id IS NOT NULL) AND payout_id IS NULL
      ORDER BY created_at ASC
      FOR UPDATE
    `;
    if (pending.length === 0) {
      throw new Error("No hay saldo pendiente para agendar todavía");
    }

    const grossAmount = pending.reduce((s, o) => s + Number(o.total), 0);
    const commissionAmount = pending.reduce((s, o) => s + Number(o.commissionAmount || 0), 0);
    const netAmount = pending.reduce((s, o) => s + Number(o.netAmount || 0), 0);

    await tx`
      INSERT INTO payouts (
        id, store_id, period_start, period_end,
        gross_amount, commission_amount, net_amount, status, reference, paid_at, created_at
      )
      VALUES (
        ${id}, ${storeId}, ${pending[0].createdAt}, ${pending[pending.length - 1].createdAt},
        ${grossAmount}, ${commissionAmount}, ${netAmount}, 'solicitado', NULL, NULL, ${createdAt}
      )
    `;

    for (const o of pending) {
      await tx`UPDATE orders SET payout_id = ${id} WHERE id = ${o.id}`;
    }
  });

  const rows = await sql<Payout[]>`SELECT * FROM payouts WHERE id = ${id}`;
  return rows[0];
}

/**
 * El admin de plataforma confirma que ya hizo la transferencia real —
 * cierra la liquidación con el comprobante (imagen y/o número de
 * referencia). Solo se puede confirmar algo que esté 'solicitado': ni una
 * liquidación ya pagada, ni un id inventado.
 */
// El admin dice "ya transferí" y sube el comprobante — pero esto todavía
// NO cierra la liquidación. Queda en 'transferido' hasta que el propio
// vendedor confirme (ver confirmPayoutReceived) que de verdad le llegó la
// plata; así el sistema no depende solo de la palabra del admin.
export async function confirmPayout(
  payoutId: string,
  fields: { reference: string | null; receiptImageUrl: string | null }
): Promise<Payout> {
  await dbReady;
  const rows = await sql<Payout[]>`
    UPDATE payouts
    SET status = 'transferido', paid_at = ${nowISO()}, reference = ${fields.reference}, receipt_image_url = ${fields.receiptImageUrl}
    WHERE id = ${payoutId} AND status = 'solicitado'
    RETURNING *
  `;
  if (!rows[0]) {
    throw new Error("Esa liquidación no existe o ya fue confirmada");
  }
  return rows[0];
}

// El propio vendedor confirma, desde su billetera, que la plata del
// comprobante le llegó de verdad — recién acá la liquidación queda
// 'pagado' (cerrada) en el sistema. Filtra por storeId además del id del
// payout para que un vendedor no pueda confirmar la liquidación de otro.
export async function confirmPayoutReceived(payoutId: string, storeId: string): Promise<boolean> {
  await dbReady;
  const result = await sql`
    UPDATE payouts
    SET status = 'pagado', confirmed_at = ${nowISO()}
    WHERE id = ${payoutId} AND store_id = ${storeId} AND status = 'transferido'
  `;
  return result.count > 0;
}

export async function listPayoutsByStore(storeId: string): Promise<Payout[]> {
  await dbReady;
  return sql<Payout[]>`SELECT * FROM payouts WHERE store_id = ${storeId} ORDER BY created_at DESC`;
}

// ---------- Reportes y moderación (Fase 4) ----------
// Cualquiera (con o sin cuenta) puede reportar un producto o un pedido
// puntual desde la tienda pública — ver ReportButton y
// /api/stores/[slug]/reports. El admin de plataforma los revisa todos
// juntos en /plataforma (ReportsPanel), agrupados por tienda, para poder
// decidir si amonestar, suspender o eliminar a un vendedor.

export type Report = {
  id: string;
  storeId: string;
  productId: string | null;
  orderId: string | null;
  reason: string;
  message: string | null;
  reporterContact: string | null;
  status: string;
  createdAt: string;
};

export async function createReport(input: {
  storeId: string;
  productId?: string | null;
  orderId?: string | null;
  reason: string;
  message?: string | null;
  reporterContact?: string | null;
}): Promise<Report> {
  await dbReady;
  const id = newId();
  const createdAt = nowISO();
  await sql`
    INSERT INTO reports (id, store_id, product_id, order_id, reason, message, reporter_contact, status, created_at)
    VALUES (
      ${id}, ${input.storeId}, ${input.productId ?? null}, ${input.orderId ?? null},
      ${input.reason}, ${input.message ?? null}, ${input.reporterContact ?? null}, 'abierto', ${createdAt}
    )
  `;
  const rows = await sql<Report[]>`SELECT * FROM reports WHERE id = ${id}`;
  return rows[0];
}

export type ReportWithContext = Report & {
  storeName: string;
  storeSlug: string;
  productName: string | null;
  orderCode: string | null;
};

// Todos los reportes de todas las tiendas, con lo justo para que el admin
// reconozca de qué se trata cada uno y pueda ir directo a verlo (el "code"
// del pedido es el mismo de 6 caracteres que se muestra en el seguimiento,
// no el UUID completo — orderId sigue yendo aparte para armar el link).
export async function listAllReports(): Promise<ReportWithContext[]> {
  await dbReady;
  const rows = await sql<(Report & { storeName: string; storeSlug: string; productName: string | null; orderIdRaw: string | null })[]>`
    SELECT
      r.*, s.name AS store_name, s.slug AS store_slug,
      p.name AS product_name, o.id AS order_id_raw
    FROM reports r
    JOIN stores s ON s.id = r.store_id
    LEFT JOIN products p ON p.id = r.product_id
    LEFT JOIN orders o ON o.id = r.order_id
    ORDER BY (r.status = 'abierto') DESC, r.created_at DESC
  `;
  return rows.map((r) => ({
    ...r,
    orderCode: r.orderIdRaw ? r.orderIdRaw.slice(-6).toUpperCase() : null,
  }));
}

export async function updateReportStatus(id: string, status: string): Promise<void> {
  await dbReady;
  await sql`UPDATE reports SET status = ${status} WHERE id = ${id}`;
}

export type StoreWarning = {
  id: string;
  storeId: string;
  note: string | null;
  createdAt: string;
};

export async function createStoreWarning(storeId: string, note?: string | null): Promise<StoreWarning> {
  await dbReady;
  const id = newId();
  const createdAt = nowISO();
  await sql`
    INSERT INTO store_warnings (id, store_id, note, created_at)
    VALUES (${id}, ${storeId}, ${note ?? null}, ${createdAt})
  `;
  const rows = await sql<StoreWarning[]>`SELECT * FROM store_warnings WHERE id = ${id}`;
  return rows[0];
}

// Todas las amonestaciones de todas las tiendas — el panel arma el conteo
// por tienda del lado del cliente (son pocas filas, no vale la pena una
// query agrupada aparte).
export async function listAllStoreWarnings(): Promise<StoreWarning[]> {
  await dbReady;
  return sql<StoreWarning[]>`SELECT * FROM store_warnings ORDER BY created_at DESC`;
}

// ---------- Pedidos por cobrar / pago coordinado ----------

/** "Por cobrar": el vendedor le mandó el recordatorio de pago al comprador. */
export async function markOrderReminderSent(orderId: string): Promise<void> {
  await dbReady;
  await sql`UPDATE orders SET reminder_sent_at = ${nowISO()} WHERE id = ${orderId}`;
}

/**
 * Pago coordinado (QR sin cobro automático): le asigna al pedido un monto
 * con centavos únicos (ej. Bs 150,37) para que el vendedor encuentre la
 * transferencia en su banco de un vistazo. Evita repetir centavos con otro
 * pedido pendiente de la misma tienda y el mismo total. Los centavos extra
 * los paga el comprador y le llegan al vendedor (nunca pasan por Dcompras).
 */
export async function assignUniquePaymentAmount(order: { id: string; storeId: string; total: number }): Promise<number> {
  await dbReady;
  const taken = await sql<{ amount: number }[]>`
    SELECT payment_amount_unique AS amount FROM orders
    WHERE store_id = ${order.storeId} AND status = 'pendiente' AND payment_amount_unique IS NOT NULL
      AND floor(total) = floor(${order.total})
  `;
  const used = new Set(taken.map((t) => Math.round(Number(t.amount) * 100)));
  const base = Math.floor(order.total);
  let amount = base + 0.01;
  for (let attempt = 0; attempt < 30; attempt++) {
    const cents = 1 + Math.floor(Math.random() * 98); // 0,01 a 0,98
    amount = Math.round((base + cents / 100) * 100) / 100;
    if (amount > order.total && !used.has(Math.round(amount * 100))) break;
  }
  await sql`UPDATE orders SET payment_amount_unique = ${amount} WHERE id = ${order.id}`;
  return amount;
}

/** El comprador sube la captura de su transferencia (queda "por verificar"). */
export async function saveOrderPaymentReceipt(orderId: string, receipt: string): Promise<void> {
  await dbReady;
  await sql`
    UPDATE orders SET payment_receipt_url = ${receipt}, payment_receipt_at = ${nowISO()}
    WHERE id = ${orderId} AND status = 'pendiente'
  `;
}

/** Venta promedio y pedidos por mes (últimos 90 días), para simular el pago verificado. */
export async function getStoreSalesStats(storeId: string): Promise<{ avgTicket: number; monthlyOrders: number }> {
  await dbReady;
  const [row] = await sql<{ avgTicket: number | null; orders: number }[]>`
    SELECT AVG(total)::float AS avg_ticket, COUNT(*)::int AS orders FROM orders
    WHERE store_id = ${storeId} AND status <> 'pendiente'
      AND created_at::timestamptz >= now() - interval '90 days'
  `;
  return {
    avgTicket: Math.round(Number(row?.avgTicket ?? 0) * 100) / 100,
    monthlyOrders: Math.round((row?.orders ?? 0) / 3),
  };
}

// ---------- Precios en lote ----------

export type PriceChangeBatch = {
  batchId: string;
  description: string;
  createdAt: string;
  count: number;
  reverted: boolean;
};

/**
 * Aplica un lote de cambios de precio en una transacción y lo registra en
 * price_changes para poder deshacerlo. Solo toca productos de esa tienda.
 */
export async function applyPriceBatch(
  storeId: string,
  description: string,
  changes: { productId: string; oldPrice: number; newPrice: number; oldCompareAt: number | null; newCompareAt: number | null }[]
): Promise<string> {
  await dbReady;
  const batchId = newId();
  const createdAt = nowISO();
  await sql.begin(async (tx) => {
    for (const c of changes) {
      const updated = await tx`
        UPDATE products SET price = ${c.newPrice}, compare_at_price = ${c.newCompareAt}
        WHERE id = ${c.productId} AND store_id = ${storeId}
        RETURNING id
      `;
      if (updated.length === 0) continue;
      await tx`
        INSERT INTO price_changes (id, batch_id, store_id, product_id, description, old_price, new_price,
          old_compare_at, new_compare_at, created_at)
        VALUES (${newId()}, ${batchId}, ${storeId}, ${c.productId}, ${description}, ${c.oldPrice}, ${c.newPrice},
          ${c.oldCompareAt}, ${c.newCompareAt}, ${createdAt})
      `;
    }
  });
  return batchId;
}

/** Deshace un lote: vuelve cada producto al precio que tenía antes de ese lote. */
export async function revertPriceBatch(storeId: string, batchId: string): Promise<number> {
  await dbReady;
  let count = 0;
  await sql.begin(async (tx) => {
    const rows = await tx<{ productId: string; oldPrice: number; oldCompareAt: number | null }[]>`
      SELECT product_id, old_price, old_compare_at FROM price_changes
      WHERE batch_id = ${batchId} AND store_id = ${storeId} AND reverted_at IS NULL
      FOR UPDATE
    `;
    for (const r of rows) {
      await tx`
        UPDATE products SET price = ${r.oldPrice}, compare_at_price = ${r.oldCompareAt}
        WHERE id = ${r.productId} AND store_id = ${storeId}
      `;
      count++;
    }
    await tx`UPDATE price_changes SET reverted_at = ${nowISO()} WHERE batch_id = ${batchId} AND store_id = ${storeId}`;
  });
  return count;
}

export async function listPriceBatches(storeId: string, limit = 10): Promise<PriceChangeBatch[]> {
  await dbReady;
  return sql<PriceChangeBatch[]>`
    SELECT batch_id, MIN(description) AS description, MIN(created_at) AS created_at,
      COUNT(*)::int AS count, BOOL_OR(reverted_at IS NOT NULL) AS reverted
    FROM price_changes WHERE store_id = ${storeId}
    GROUP BY batch_id
    ORDER BY MIN(created_at) DESC
    LIMIT ${limit}
  `;
}

// ---------- Mis clientes ----------

export type StoreCustomer = {
  phone: string;
  name: string;
  orders: number;
  totalSpent: number;
  firstOrderAt: string;
  lastOrderAt: string;
  optIn: boolean;
  topItems: string[];
};

/**
 * Clientes de una tienda armados solos a partir de sus pedidos, agrupados
 * por teléfono (solo dígitos). Cuenta como compra todo pedido que no quedó
 * "pendiente" sin pagar (un contra entrega pendiente sí cuenta: ya es un
 * compromiso). `optIn` = marcó en algún pedido que quiere recibir novedades.
 */
export async function listStoreCustomers(storeId: string): Promise<StoreCustomer[]> {
  await dbReady;
  return sql<StoreCustomer[]>`
    WITH o AS (
      SELECT *, regexp_replace(customer_phone, '\D', '', 'g') AS phone_digits
      FROM orders
      WHERE store_id = ${storeId}
        AND (status <> 'pendiente' OR payment_method = 'contra_entrega')
    ),
    agg AS (
      SELECT phone_digits AS phone,
        (ARRAY_AGG(customer_name ORDER BY created_at DESC))[1] AS name,
        COUNT(*)::int AS orders,
        COALESCE(SUM(total), 0)::float AS total_spent,
        MIN(created_at) AS first_order_at,
        MAX(created_at) AS last_order_at,
        BOOL_OR(marketing_opt_in) AS opt_in
      FROM o
      WHERE length(phone_digits) >= 6
      GROUP BY phone_digits
    )
    SELECT agg.*,
      COALESCE((
        SELECT ARRAY_AGG(t.label ORDER BY t.qty DESC) FROM (
          SELECT oi.label, SUM(oi.quantity) AS qty
          FROM order_items oi JOIN o ON o.id = oi.order_id
          WHERE o.phone_digits = agg.phone
          GROUP BY oi.label
          ORDER BY qty DESC
          LIMIT 3
        ) t
      ), '{}') AS top_items
    FROM agg
    ORDER BY agg.total_spent DESC
  `;
}

/** El vendedor ya vio el tutorial de bienvenida (no se le vuelve a abrir solo). */
export async function markTutorialSeen(storeId: string): Promise<void> {
  await dbReady;
  await sql`UPDATE stores SET tutorial_seen_at = ${nowISO()} WHERE id = ${storeId} AND tutorial_seen_at IS NULL`;
}
