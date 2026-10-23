"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseServer, getSupabaseAdmin } from "@/lib/supabase/server";
import { getIsAdmin } from "@/lib/auth";
import { T } from "@/lib/tables";
import { hasUazapi } from "@/lib/env";
import { sendTestToStore } from "@/lib/whatsapp";
import { whatsappDisplay } from "@/lib/content-data";
import {
  normalizePhone,
  preparePhone,
  isValidBrazilPhone,
} from "@/lib/phone";
import { externalUrl } from "@/lib/types";
import { EDITABLE_SETTING_KEYS } from "@/lib/settings-keys";
import { MANUAL_PAYMENTS } from "@/lib/order-origin";
import {
  PICKUP_KEY,
  DELIVERY_KEY,
  DELIVERY_QUOTE_KEY,
} from "@/lib/shipping-city";

const BUCKET = "produtos";

async function guard() {
  if (!(await getIsAdmin())) throw new Error("Não autorizado");
  return getSupabaseServer();
}

/** Sobe um arquivo para o Storage e devolve a URL pública (ou null). */
async function uploadImage(file: File | null): Promise<string | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const sb = getSupabaseAdmin();
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const path = `${Date.now()}-${Math.round(Math.random() * 1e6)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const { error } = await sb.storage
    .from(BUCKET)
    .upload(path, buffer, {
      contentType: file.type || "image/jpeg",
      upsert: false,
    });
  if (error) {
    console.error("[upload] falha ao subir imagem:", error.message);
    return null;
  }
  return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function setOrderStatus(id: string, status: string) {
  const sb = await guard();
  const patch: Record<string, unknown> = { status };
  if (status === "paid") patch.paid_at = new Date().toISOString();
  await sb.from(T.orders).update(patch).eq("id", id);
  revalidatePath("/admin");
  revalidatePath("/admin/entregues");
  revalidatePath("/admin/clientes");
}

/** Marca um pedido como cancelado (sai da lista de ativos, mas fica no histórico). */
export async function cancelOrder(id: string) {
  return setOrderStatus(id, "canceled");
}

/** Apaga um pedido em definitivo (itens + pedido). */
export async function deleteOrder(id: string) {
  const sb = await guard();
  await sb.from(T.orderItems).delete().eq("order_id", id);
  await sb.from(T.orders).delete().eq("id", id);
  revalidatePath("/admin");
  revalidatePath("/admin/entregues");
  revalidatePath("/admin/clientes");
}

/** Apaga TODOS os pedidos (itens + pedidos). Não mexe nos cadastros de clientes. */
export async function clearAllOrders() {
  const sb = await guard();
  // Apaga todos os itens e depois todos os pedidos. O filtro "not null" no id
  // garante que a operação atinge todas as linhas.
  await sb.from(T.orderItems).delete().not("id", "is", null);
  await sb.from(T.orders).delete().not("id", "is", null);
  revalidatePath("/admin");
  revalidatePath("/admin/entregues");
  revalidatePath("/admin/clientes");
}

/**
 * Exclui um cliente em definitivo: apaga os pedidos dele (itens em cascata),
 * o cadastro (endereços em cascata) e a conta de acesso. Casa pelo telefone
 * e/ou e-mail — que é como a lista de clientes é agrupada.
 * Ação destrutiva: a tela exige dupla confirmação antes de chamar aqui.
 */
export async function deleteCustomer(opts: { phone?: string; email?: string }) {
  if (!(await getIsAdmin())) throw new Error("Não autorizado");
  const sb = getSupabaseAdmin();
  const phone = normalizePhone(opts.phone);
  const email = String(opts.email || "").trim().toLowerCase();
  if (!phone && !email) return;

  // Cadastros (auth.users) que casam com esse cliente.
  const ids = new Set<string>();
  if (phone) {
    const { data } = await sb.from(T.customers).select("id").eq("phone", phone);
    (data ?? []).forEach((c) => ids.add(c.id));
  }
  if (email) {
    const { data } = await sb.from(T.customers).select("id").eq("email", email);
    (data ?? []).forEach((c) => ids.add(c.id));
  }

  // Apaga os pedidos (order_items caem em cascata pela FK).
  if (phone) await sb.from(T.orders).delete().eq("customer_phone", phone);
  if (email) await sb.from(T.orders).delete().eq("customer_email", email);
  for (const id of ids) await sb.from(T.orders).delete().eq("customer_id", id);

  // Apaga o cadastro (endereços em cascata) e a conta de acesso.
  for (const id of ids) {
    await sb.from(T.customers).delete().eq("id", id);
    try {
      await sb.auth.admin.deleteUser(id);
    } catch {
      // conta já removida ou inexistente — segue
    }
  }

  revalidatePath("/admin/clientes");
  revalidatePath("/admin");
  revalidatePath("/admin/entregues");
}

export type SaveProductState =
  | { ok: boolean; error?: string; warning?: string }
  | null;

/** Colunas novas cuja ausência no banco o painel precisa avisar (não some calado). */
const COLUMN_HINT: Record<string, string> = {
  mercadolivre_url:
    "O link do Mercado Livre não foi salvo: rode supabase/add_mercadolivre.sql no Supabase e salve de novo.",
};

export async function saveProduct(
  _prev: SaveProductState,
  formData: FormData
): Promise<SaveProductState> {
  const sb = await guard();
  const id = formData.get("id") as string | null;

  // ---- Imagens: upload direto de arquivos (Storage) ----
  const uploadedMain = await uploadImage(formData.get("image_file") as File);
  const image_url =
    uploadedMain || String(formData.get("image_url") || "").trim();

  const extraFiles = (formData.getAll("image_files") as File[]).filter(
    (f) => f && typeof f !== "string" && f.size > 0
  );
  const uploadedExtras: string[] = [];
  for (const f of extraFiles) {
    const u = await uploadImage(f);
    if (u) uploadedExtras.push(u);
  }
  const keptImages = String(formData.get("images_existing") || "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const images = [...keptImages, ...uploadedExtras];

  const row = {
    slug: String(formData.get("slug") || "").trim(),
    name: String(formData.get("name") || "").trim(),
    line: String(formData.get("line") || ""),
    category: String(formData.get("category") || "cafe"),
    type: String(formData.get("type") || "grao"),
    weight_g: Number(formData.get("weight_g") || 0),
    price_cents: Math.round(Number(formData.get("price_reais") || 0) * 100),
    description: String(formData.get("description") || ""),
    body: Number(formData.get("body") || 3),
    sweetness: Number(formData.get("sweetness") || 3),
    bitterness: Number(formData.get("bitterness") || 3),
    acidity: Number(formData.get("acidity") || 3),
    aroma: Number(formData.get("aroma") || 3),
    aftertaste: Number(formData.get("aftertaste") || 3),
    tier: String(formData.get("tier") || "superior"),
    image_url,
    images,
    stock: Number(formData.get("stock") || 0),
    active: formData.get("active") === "on",
    sort: Number(formData.get("sort") || 0),
    mercadolivre_url: externalUrl(String(formData.get("mercadolivre_url") || "")),
  };
  const rawMl = String(formData.get("mercadolivre_url") || "").trim();
  if (rawMl && !row.mercadolivre_url) {
    return {
      ok: false,
      error: "O link do Mercado Livre não parece válido. Cole o endereço completo do anúncio.",
    };
  }
  // Grava no banco de forma resiliente: se o Postgres/PostgREST reclamar de
  // uma coluna que não existe (migração ainda não rodada — category, tier,
  // sweetness, etc.), removemos essa coluna e tentamos de novo. Assim o
  // cadastro funciona mesmo com o banco atrás do código. Outras falhas
  // (slug duplicado, constraint) voltam como mensagem legível para o painel.
  const data: Record<string, unknown> = { ...row };
  const dropped: string[] = [];
  for (let attempt = 0; attempt < 12; attempt++) {
    const { error } = id
      ? await sb.from(T.products).update(data).eq("id", id)
      : await sb.from(T.products).insert(data);

    if (!error) {
      revalidatePath("/admin/produtos");
      revalidatePath("/");
      const warning = dropped
        .filter((c) => c in COLUMN_HINT && row[c as keyof typeof row])
        .map((c) => COLUMN_HINT[c])
        .join(" ");
      return warning ? { ok: true, warning } : { ok: true };
    }

    const missing = missingColumnName(error);
    if (missing && missing in data) {
      delete data[missing];
      dropped.push(missing);
      continue; // tenta de novo sem a coluna que o banco não conhece
    }
    return { ok: false, error: friendlyDbError(error) };
  }
  return {
    ok: false,
    error: "Não foi possível salvar: o banco recusou vários campos do produto.",
  };
}

/**
 * Nome da coluna que o banco não reconhece, extraído do erro.
 * 42703 (Postgres): column "x" does not exist.
 * PGRST204 (PostgREST): Could not find the 'x' column ... in the schema cache.
 */
function missingColumnName(error: {
  code?: string;
  message?: string;
}): string | null {
  if (error.code !== "42703" && error.code !== "PGRST204") return null;
  const m = (error.message ?? "").match(/['"]([a-z_]+)['"]/i);
  return m ? m[1] : null;
}

/** Traduz o erro do banco para uma frase curta e útil no painel. */
function friendlyDbError(error: { code?: string; message?: string }): string {
  if (error.code === "23505") {
    return "Já existe um produto com esse slug. Escolha outro slug (URL).";
  }
  if (error.code === "23514") {
    return "Um valor não é aceito pelo banco (categoria/tipo/nível). Verifique se rodou as migrações mais recentes.";
  }
  return `Não foi possível salvar o produto: ${error.message ?? "erro desconhecido"}`;
}

export async function deleteProduct(id: string) {
  const sb = await guard();
  await sb.from(T.products).delete().eq("id", id);
  revalidatePath("/admin/produtos");
  revalidatePath("/");
}

/** Sobe/desce um produto na ordem da loja, trocando o "sort" com o vizinho. */
export async function moveProduct(id: string, dir: "up" | "down") {
  const sb = await guard();
  const { data } = await sb
    .from(T.products)
    .select("id, sort")
    .order("sort", { ascending: true });
  const list = (data ?? []) as { id: string; sort: number | null }[];
  const i = list.findIndex((p) => p.id === id);
  if (i === -1) return;
  const j = dir === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= list.length) return;

  // Troca de posição e renumera todos (0..n-1) — resolve empates/sort repetido.
  [list[i], list[j]] = [list[j], list[i]];
  await Promise.all(
    list.map((p, idx) =>
      p.sort === idx
        ? Promise.resolve()
        : sb.from(T.products).update({ sort: idx }).eq("id", p.id)
    )
  );
  revalidatePath("/admin/produtos");
  revalidatePath("/");
}

/**
 * Dispara uma mensagem de teste no WhatsApp da loja (botão do admin).
 * Retorna um resultado amigável para a UI mostrar sucesso/erro.
 */
export async function sendTestWhatsapp(): Promise<{
  ok: boolean;
  message: string;
}> {
  if (!(await getIsAdmin())) return { ok: false, message: "Não autorizado." };
  if (!hasUazapi) {
    return {
      ok: false,
      message:
        "UAZAPI não configurada. Defina UAZAPI_URL e UAZAPI_TOKEN no servidor e reinicie.",
    };
  }

  const r = await sendTestToStore();
  if (r.ok) {
    const dest = r.to ? ` para ${whatsappDisplay(r.to)}` : "";
    return {
      ok: true,
      message: `Mensagem de teste enviada${dest}. Confira o WhatsApp.`,
    };
  }

  const detail =
    r.error ??
    (r.raw ? JSON.stringify(r.raw).slice(0, 200) : "erro desconhecido");
  return {
    ok: false,
    message: `Falha ao enviar${
      r.status ? ` (HTTP ${r.status})` : ""
    }: ${detail}`,
  };
}

export async function saveSetting(key: string, value: string) {
  const sb = await guard();
  await sb.from(T.settings).upsert({ key, value });
  revalidatePath("/admin/config");
  revalidatePath("/admin/conteudo");
  revalidatePath("/"); // textos/contatos aparecem na loja
}

export type ActionResult = { ok: boolean; error?: string };

/**
 * Salva várias configurações de uma vez (botão único "Salvar alterações"
 * das telas Conteúdo e Configurações). Só aceita chaves conhecidas.
 */
export async function saveSettings(
  entries: Record<string, string>
): Promise<ActionResult> {
  if (!(await getIsAdmin())) {
    return { ok: false, error: "Sua sessão expirou. Entre de novo no painel." };
  }
  const rows = Object.entries(entries ?? {})
    .filter(([key]) => EDITABLE_SETTING_KEYS.has(key))
    .map(([key, value]) => ({ key, value: String(value ?? "") }));
  if (rows.length === 0) return { ok: true };

  const sb = await getSupabaseServer();
  const { error } = await sb.from(T.settings).upsert(rows);
  if (error) {
    console.error("[saveSettings]", error.message);
    return {
      ok: false,
      error: "Não foi possível salvar agora. Confira a internet e tente de novo.",
    };
  }
  revalidatePath("/");
  revalidatePath("/historia");
  revalidatePath("/admin/config");
  revalidatePath("/admin/conteudo");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Pedido manual (WhatsApp, feira, Mercado Livre, balcão…)
// ---------------------------------------------------------------------------

export interface ManualOrderInput {
  channel: string;
  customer: { name: string; phone?: string; email?: string };
  items: { productId: string; qty: number; unitPriceCents: number }[];
  shipping: {
    method: string; // pickup | delivery | delivery_quote
    cents: number;
    address?: {
      cep?: string;
      street?: string;
      number?: string;
      complement?: string;
      district?: string;
      city?: string;
      reference?: string;
    };
  };
  paymentMethod: string;
  paid: boolean;
  notes?: string;
}

const MAX_CENTS = 10_000_000; // R$ 100 mil — trava contra digitação errada

/**
 * Lança um pedido feito fora do site. Regra do estoque: o gatilho do banco
 * só baixa o estoque quando o status MUDA para "pago" (AFTER UPDATE). Por
 * isso o pedido entra como "aguardando", os itens são gravados e, se já foi
 * pago, ele é atualizado para "pago" em seguida.
 */
export async function createManualOrder(
  input: ManualOrderInput
): Promise<ActionResult & { id?: string; warning?: string }> {
  if (!(await getIsAdmin())) {
    return { ok: false, error: "Sua sessão expirou. Entre de novo no painel." };
  }

  // ---- Validação ----
  const name = String(input?.customer?.name ?? "").trim();
  if (!name) return { ok: false, error: "Escreva o nome do cliente." };

  const rawPhone = String(input.customer.phone ?? "").trim();
  const phone = rawPhone ? preparePhone(rawPhone) : "";
  if (rawPhone && !isValidBrazilPhone(phone)) {
    return {
      ok: false,
      error: "O telefone parece incompleto. Digite com DDD, ex.: (67) 99999-0000 — ou deixe em branco.",
    };
  }
  const email = String(input.customer.email ?? "").trim().toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "O e-mail parece errado. Confira ou deixe em branco." };
  }

  const rawItems = (input.items ?? []).filter((i) => i && i.productId);
  if (rawItems.length === 0) {
    return { ok: false, error: "Adicione pelo menos um produto ao pedido." };
  }
  for (const i of rawItems) {
    if (!Number.isFinite(i.qty) || Math.floor(i.qty) < 1) {
      return { ok: false, error: "A quantidade de cada produto precisa ser 1 ou mais." };
    }
    if (
      !Number.isFinite(i.unitPriceCents) ||
      i.unitPriceCents < 0 ||
      i.unitPriceCents > MAX_CENTS
    ) {
      return { ok: false, error: "Confira o preço dos produtos." };
    }
  }

  const method = [PICKUP_KEY, DELIVERY_KEY, DELIVERY_QUOTE_KEY].includes(
    input.shipping?.method
  )
    ? input.shipping.method
    : PICKUP_KEY;
  const pickup = method === PICKUP_KEY;
  const shippingCents = pickup
    ? 0
    : Math.max(0, Math.round(Number(input.shipping?.cents) || 0));
  if (shippingCents > MAX_CENTS) {
    return { ok: false, error: "Confira o valor do frete." };
  }

  const a = input.shipping?.address ?? {};
  const clean = (v?: string) => String(v ?? "").trim();
  const address = pickup
    ? null
    : {
        cep: clean(a.cep),
        street: clean(a.street),
        number: clean(a.number),
        complement: clean(a.complement),
        district: clean(a.district),
        city: clean(a.city) || "Campo Grande",
        reference: clean(a.reference),
      };

  const paymentMethod = MANUAL_PAYMENTS.some((p) => p.key === input.paymentMethod)
    ? input.paymentMethod
    : "outro";
  const channel = String(input.channel ?? "").trim().slice(0, 60) || "Outro";
  const notes = String(input.notes ?? "").trim().slice(0, 2000);

  // ---- Produtos (nome atual do catálogo; preço pode ter sido ajustado) ----
  const sb = getSupabaseAdmin();
  const ids = [...new Set(rawItems.map((i) => i.productId))];
  const { data: products, error: prodErr } = await sb
    .from(T.products)
    .select("id, name")
    .in("id", ids);
  if (prodErr) {
    return { ok: false, error: "Não foi possível ler os produtos. Tente de novo." };
  }
  const byId = new Map((products ?? []).map((p) => [p.id as string, p.name as string]));
  if (ids.some((id) => !byId.has(id))) {
    return {
      ok: false,
      error: "Um dos produtos escolhidos não existe mais. Remova e escolha de novo.",
    };
  }

  const lines = rawItems.map((i) => ({
    product_id: i.productId,
    name: byId.get(i.productId) ?? "Produto",
    qty: Math.min(999, Math.floor(i.qty)),
    unit_price_cents: Math.round(i.unitPriceCents),
  }));
  const subtotal = lines.reduce((n, l) => n + l.qty * l.unit_price_cents, 0);
  const totalCents = subtotal + shippingCents;

  // Cliente já cadastrado com esse WhatsApp? Vincula (aparece em "Minhas compras").
  let customerId: string | null = null;
  if (phone) {
    const { data: existing } = await sb
      .from(T.customers)
      .select("id")
      .eq("phone", phone)
      .limit(1)
      .maybeSingle();
    if (existing?.id) customerId = existing.id;
  }

  // ---- Grava: pedido (aguardando) → itens → (pago) ----
  const { data: order, error } = await sb
    .from(T.orders)
    .insert({
      customer_id: customerId,
      status: "pending",
      source: "manual",
      channel,
      notes,
      total_cents: totalCents,
      shipping_cents: shippingCents,
      shipping_method: method,
      reference_id: `MN-${Date.now().toString(36).toUpperCase()}`,
      customer_name: name,
      customer_phone: phone,
      customer_email: email,
      address_json: address,
      payment_method: paymentMethod,
    })
    .select("id")
    .single();

  if (error || !order) {
    console.error("[createManualOrder] pedido:", error?.message);
    const schema = error && missingColumnName(error);
    return {
      ok: false,
      error: schema
        ? "O banco ainda não tem os campos de pedido manual. Rode supabase/add_order_source.sql no Supabase."
        : "Não foi possível salvar o pedido. Tente de novo.",
    };
  }

  const { error: itemsErr } = await sb
    .from(T.orderItems)
    .insert(lines.map((l) => ({ ...l, order_id: order.id })));
  if (itemsErr) {
    console.error("[createManualOrder] itens:", itemsErr.message);
    await sb.from(T.orders).delete().eq("id", order.id); // não deixa pedido sem itens
    return { ok: false, error: "Não foi possível salvar os itens do pedido. Tente de novo." };
  }

  let warning: string | undefined;
  if (input.paid) {
    // Mudar para "pago" dispara a baixa de estoque no banco.
    const { error: paidErr } = await sb
      .from(T.orders)
      .update({ status: "paid", paid_at: new Date().toISOString() })
      .eq("id", order.id);
    if (paidErr) {
      console.error("[createManualOrder] pago:", paidErr.message);
      warning =
        "Pedido salvo, mas não deu para marcar como pago. Mude o status para “Pago” na lista.";
    }
  }

  revalidatePath("/admin");
  revalidatePath("/admin/entregues");
  revalidatePath("/admin/clientes");
  revalidatePath("/admin/produtos"); // estoque mudou
  return warning ? { ok: true, id: order.id, warning } : { ok: true, id: order.id };
}
