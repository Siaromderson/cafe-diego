"use client";

import { useActionState, useState, useTransition } from "react";
import {
  saveProduct,
  deleteProduct,
  moveProduct,
  type SaveProductState,
} from "@/app/admin/actions";
import {
  BRL,
  COFFEE_TIERS,
  PRODUCT_CATEGORIES,
  SENSORY_ATTRS,
  externalUrl,
  type Product,
} from "@/lib/types";
import { ConfirmButton } from "./ConfirmButton";
import { toast } from "./Toast";
import { SensoryBars } from "@/components/SensoryMeters";
import { Icon } from "./icons";
import {
  Notice,
  PRODUCT_ROW_GRID,
  SelectBox,
  fileCls,
  hintCls,
  inputCls,
  labelCls,
} from "./ui";

/** Rótulo sem margem (quando divide a linha com um link). */
const labelInline = labelCls.replace("mb-1.5 ", "");

const categoryLabel = (key?: string) =>
  PRODUCT_CATEGORIES.find((c) => c.key === key)?.label ?? "Café";

/** Cor do estoque: esgotado (vinho), acabando (âmbar), normal. */
const stockTone = (stock?: number) =>
  stock == null
    ? "text-cream/45"
    : stock <= 0
      ? "text-wine-bright"
      : stock <= 5
        ? "text-amber-bright"
        : "text-cream/75";

function StatusPill({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
        active
          ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"
          : "border-white/10 bg-white/[0.03] text-cream/45"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-emerald-300" : "bg-cream/30"
        }`}
      />
      {active ? "Ativo" : "Inativo"}
    </span>
  );
}

function MlPill() {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-cream/70"
      title="Tem link do anúncio no Mercado Livre"
    >
      <Icon name="store" className="h-3 w-3 text-gold" />
      Mercado Livre
    </span>
  );
}

/** Bloco do formulário: título + descrição à esquerda, campos à direita. */
function FormSection({
  title,
  description,
  icon,
  children,
}: {
  title: string;
  description?: string;
  icon: Parameters<typeof Icon>[0]["name"];
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-4 py-6 first:pt-0 md:grid-cols-[11rem_minmax(0,1fr)] md:gap-8 xl:grid-cols-[13rem_minmax(0,1fr)]">
      <div>
        <h3 className="flex items-center gap-2 text-sm font-semibold text-cream">
          <Icon name={icon} className="h-4 w-4 text-gold" />
          {title}
        </h3>
        {description && (
          <p className="mt-1 text-xs leading-relaxed text-cream/45">
            {description}
          </p>
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** Miniatura com botão × para remover. */
function Thumb({
  src,
  onRemove,
  label,
  large = false,
}: {
  src: string;
  onRemove: () => void;
  label: string;
  large?: boolean;
}) {
  return (
    <div className="relative shrink-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        className={`rounded-xl bg-black/20 object-contain ring-1 ring-white/10 ${
          large ? "h-24 w-20" : "h-16 w-14"
        }`}
      />
      <button
        type="button"
        onClick={onRemove}
        aria-label={label}
        title="Remover foto"
        className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-wine-bright text-white shadow ring-2 ring-espresso hover:brightness-110"
      >
        <Icon name="x" className="h-3 w-3" strokeWidth={2.25} />
      </button>
    </div>
  );
}

export function ProductForm({
  product,
  index,
  total,
}: {
  product?: Product;
  index?: number;
  total?: number;
}) {
  const [open, setOpen] = useState(!product);
  const [moving, startMove] = useTransition();
  const [mlUrl, setMlUrl] = useState(product?.mercadolivre_url ?? "");
  const [state, formAction, saving] = useActionState(
    async (prev: SaveProductState, fd: FormData) => {
      const res = await saveProduct(prev, fd);
      // Cadastro novo: o React limpa os campos sozinho; o link (controlado) não.
      if (!product && res?.ok) setMlUrl("");
      if (res?.ok) {
        toast(
          product
            ? "Produto salvo — já está no site."
            : "Produto cadastrado — já está no site."
        );
      } else if (res?.error) {
        toast(res.error, "error");
      }
      return res;
    },
    null
  );
  const [mainUrl, setMainUrl] = useState(product?.image_url ?? "");
  const [gallery, setGallery] = useState<string[]>(product?.images ?? []);
  const [category, setCategory] = useState(product?.category ?? "cafe");
  // Notas sensoriais em estado só para a prévia do radar (o form segue não-controlado).
  const [sensory, setSensory] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      SENSORY_ATTRS.map(({ key }) => [key, (product?.[key] as number | undefined) ?? 3])
    )
  );
  const p = product;
  const isCafe = category === "cafe";
  const mlHref = externalUrl(mlUrl);

  const canReorder = index != null && total != null && total > 1;
  const isFirst = index === 0;
  const isLast = index != null && total != null && index === total - 1;

  // ---------- Linha da lista (recolhida) ----------
  if (p && !open) {
    const arrow =
      "flex h-6 w-7 items-center justify-center rounded-md text-cream/50 transition-colors hover:bg-white/[0.07] hover:text-gold disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-cream/50";
    return (
      <div
        className={`${PRODUCT_ROW_GRID} px-3 py-3 transition-colors hover:bg-white/[0.025] sm:px-5`}
      >
        {/* ordem */}
        <div className="flex flex-col items-center gap-0.5">
          {canReorder && (
            <>
              <button
                type="button"
                onClick={() => startMove(() => moveProduct(p.id, "up"))}
                disabled={moving || isFirst}
                aria-label={`Subir ${p.name}`}
                className={arrow}
              >
                <Icon name="arrowUp" className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => startMove(() => moveProduct(p.id, "down"))}
                disabled={moving || isLast}
                aria-label={`Descer ${p.name}`}
                className={arrow}
              >
                <Icon name="arrowDown" className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>

        {/* produto */}
        <div className="flex min-w-0 items-center gap-3">
          {p.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={p.image_url}
              alt=""
              className="h-12 w-10 shrink-0 rounded-lg bg-black/20 object-contain ring-1 ring-white/[0.08]"
            />
          ) : (
            <span className="flex h-12 w-10 shrink-0 items-center justify-center rounded-lg bg-black/20 text-cream/30 ring-1 ring-white/[0.08]">
              <Icon name="image" className="h-4 w-4" />
            </span>
          )}
          <div className="min-w-0">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              <p className="truncate text-sm font-medium text-cream">
                {p.name}
              </p>
              {p.mercadolivre_url && <MlPill />}
            </div>
            {/* meta compacta (abaixo de xl) */}
            <p className="mt-0.5 text-xs leading-relaxed tabular-nums text-cream/50 xl:hidden">
              {categoryLabel(p.category)} · {p.weight_g}g ·{" "}
              <span className="text-cream/75">{BRL(p.price_cents)}</span>
              {p.stock != null && (
                <>
                  {" "}
                  ·{" "}
                  <span className={stockTone(p.stock)}>estoque {p.stock}</span>
                </>
              )}
            </p>
            <div className="mt-1 xl:hidden">
              <StatusPill active={p.active} />
            </div>
            {/* linha/slug (xl) */}
            <p className="mt-0.5 hidden truncate text-xs text-cream/40 xl:block">
              {p.line || `/${p.slug}`}
            </p>
          </div>
        </div>

        {/* colunas da tabela (xl) */}
        <span className="hidden text-sm text-cream/70 xl:block">
          {categoryLabel(p.category)}
        </span>
        <span className="hidden text-sm tabular-nums text-cream/70 xl:block">
          {p.weight_g}g
        </span>
        <span className="hidden text-right text-sm font-medium tabular-nums text-cream xl:block">
          {BRL(p.price_cents)}
        </span>
        <span
          className={`hidden text-right text-sm tabular-nums xl:block ${stockTone(p.stock)}`}
        >
          {p.stock ?? "—"}
        </span>
        <span className="hidden xl:block">
          <StatusPill active={p.active} />
        </span>

        {/* ação */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={`Editar ${p.name}`}
            className="btn-ghost inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm sm:px-3 sm:py-1.5"
          >
            <Icon name="pencil" className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Editar</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------- Formulário (editar / novo) ----------
  return (
    <form
      action={formAction}
      className={
        p
          ? "bg-black/[0.18] px-4 pt-5 sm:px-6"
          : "glass rounded-2xl px-4 pt-5 sm:px-6 sm:pt-6"
      }
    >
      {p && <input type="hidden" name="id" value={p.id} />}

      {p && (
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gold/80">
              Editando produto
            </p>
            <p className="truncate text-base font-semibold text-cream">
              {p.name}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Fechar edição"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-cream/50 transition-colors hover:bg-white/[0.06] hover:text-cream"
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="divide-y divide-white/[0.07]">
        {/* ---- Informações ---- */}
        <FormSection
          icon="tag"
          title="Informações"
          description="Nome, endereço na loja, categoria e descrição."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls} htmlFor={`name-${p?.id ?? "new"}`}>
                Nome
              </label>
              <input
                id={`name-${p?.id ?? "new"}`}
                name="name"
                defaultValue={p?.name}
                className={inputCls}
                required
              />
            </div>
            <div>
              <label className={labelCls} htmlFor={`slug-${p?.id ?? "new"}`}>
                Slug (URL)
              </label>
              <input
                id={`slug-${p?.id ?? "new"}`}
                name="slug"
                defaultValue={p?.slug}
                placeholder="ex: cafe-tradicional-1kg"
                className={inputCls}
                required
              />
            </div>
            <div>
              <span className={labelCls}>Categoria</span>
              <SelectBox
                name="category"
                aria-label="Categoria"
                value={category}
                onChange={(e) => setCategory(e.target.value as typeof category)}
              >
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </SelectBox>
            </div>
            {isCafe && (
              <div>
                <span className={labelCls}>Tipo</span>
                <SelectBox
                  name="type"
                  aria-label="Tipo"
                  defaultValue={p?.type ?? "grao"}
                >
                  <option value="grao">Em grãos</option>
                  <option value="moido">Moído</option>
                </SelectBox>
              </div>
            )}
            {isCafe && (
              <div className="sm:col-span-2">
                <label className={labelCls} htmlFor={`line-${p?.id ?? "new"}`}>
                  Linha
                </label>
                <input
                  id={`line-${p?.id ?? "new"}`}
                  name="line"
                  defaultValue={p?.line}
                  placeholder="ex: 100% Arábica"
                  className={inputCls}
                />
              </div>
            )}
            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor={`desc-${p?.id ?? "new"}`}>
                Descrição
              </label>
              <textarea
                id={`desc-${p?.id ?? "new"}`}
                name="description"
                defaultValue={p?.description}
                rows={3}
                className={`${inputCls} resize-y leading-relaxed`}
              />
            </div>
          </div>
        </FormSection>

        {/* ---- Preço e estoque ---- */}
        <FormSection
          icon="banknote"
          title="Preço e estoque"
          description="Aparecem na loja em tempo real."
        >
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <div>
              <label className={labelCls} htmlFor={`price-${p?.id ?? "new"}`}>
                Preço (R$)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-cream/40">
                  R$
                </span>
                <input
                  id={`price-${p?.id ?? "new"}`}
                  name="price_reais"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={p ? (p.price_cents / 100).toFixed(2) : ""}
                  className={`${inputCls} pl-9 tabular-nums`}
                  required
                />
              </div>
            </div>
            <div>
              <label className={labelCls} htmlFor={`weight-${p?.id ?? "new"}`}>
                Peso (g)
              </label>
              <input
                id={`weight-${p?.id ?? "new"}`}
                name="weight_g"
                type="number"
                defaultValue={p?.weight_g ?? 1000}
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor={`stock-${p?.id ?? "new"}`}>
                Estoque
              </label>
              <input
                id={`stock-${p?.id ?? "new"}`}
                name="stock"
                type="number"
                defaultValue={p?.stock ?? 999}
                className={`${inputCls} tabular-nums`}
              />
            </div>
          </div>
        </FormSection>

        {/* ---- Fotos ---- */}
        <FormSection
          icon="image"
          title="Fotos"
          description="Suba direto do computador. O × remove uma foto (vale ao salvar)."
        >
          <div className="space-y-5">
            <div>
              <span className={labelCls}>Imagem principal</span>
              <input type="hidden" name="image_url" value={mainUrl} readOnly />
              <div className="flex items-center gap-4">
                {mainUrl ? (
                  <Thumb
                    src={mainUrl}
                    large
                    label="Remover foto principal"
                    onRemove={() => setMainUrl("")}
                  />
                ) : (
                  <span className="flex h-24 w-20 shrink-0 items-center justify-center rounded-xl border border-dashed border-white/15 text-cream/30">
                    <Icon name="image" className="h-6 w-6" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <input
                    name="image_file"
                    type="file"
                    accept="image/*"
                    aria-label="Enviar imagem principal"
                    className={fileCls}
                  />
                  <p className={hintCls}>
                    {mainUrl
                      ? "Suba uma foto para substituir, ou clique no × para remover a atual."
                      : "Suba uma foto do seu computador."}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <span className={labelCls}>Fotos extras (galeria)</span>
              <input
                type="hidden"
                name="images_existing"
                value={gallery.join("\n")}
                readOnly
              />
              {gallery.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-3 pt-1">
                  {gallery.map((src, i) => (
                    <Thumb
                      key={src + i}
                      src={src}
                      label="Remover foto"
                      onRemove={() =>
                        setGallery((g) => g.filter((_, j) => j !== i))
                      }
                    />
                  ))}
                </div>
              )}
              <input
                name="image_files"
                type="file"
                accept="image/*"
                multiple
                aria-label="Enviar fotos extras"
                className={fileCls}
              />
              <p className={hintCls}>
                Pode escolher várias de uma vez. Elas são adicionadas às fotos
                atuais.
              </p>
            </div>
          </div>
        </FormSection>

        {/* ---- Mercado Livre ---- */}
        <FormSection
          icon="store"
          title="Venda no Mercado Livre"
          description="Opcional. Leva o cliente direto ao seu anúncio."
        >
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <label className={labelInline} htmlFor={`ml-${p?.id ?? "new"}`}>
              Link do anúncio
            </label>
            {mlHref && (
              <a
                href={mlHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-gold transition-colors hover:text-cream"
              >
                Abrir anúncio
                <Icon name="external" className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
          <div className="relative">
            <Icon
              name="link"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cream/35"
            />
            <input
              id={`ml-${p?.id ?? "new"}`}
              name="mercadolivre_url"
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              value={mlUrl}
              onChange={(e) => setMlUrl(e.target.value)}
              placeholder="https://produto.mercadolivre.com.br/MLB-..."
              className={`${inputCls} pl-10`}
            />
          </div>
          <p className={hintCls}>
            Cole o link do anúncio deste produto no Mercado Livre. Com o link
            preenchido, a loja mostra o botão “Comprar no Mercado Livre”. Deixe
            vazio para não mostrar.
          </p>
        </FormSection>

        {/* ---- Classificação sensorial (só café) ---- */}
        {isCafe && (
          <FormSection
            icon="sparkle"
            title="Classificação sensorial"
            description="De 0 a 5 — vira as réguas do perfil sensorial na loja."
          >
            <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
              <div
                className="grid grid-cols-2 gap-4 sm:grid-cols-3"
                onInput={(e) => {
                  const t = e.target as HTMLInputElement;
                  if (t.name in sensory) {
                    setSensory((v) => ({ ...v, [t.name]: Number(t.value) }));
                  }
                }}
              >
              {SENSORY_ATTRS.map(({ key, label: attrLabel }) => (
                <div key={key}>
                  <label
                    className={labelCls}
                    htmlFor={`${key}-${p?.id ?? "new"}`}
                  >
                    {attrLabel}
                  </label>
                  <input
                    id={`${key}-${p?.id ?? "new"}`}
                    name={key}
                    type="number"
                    min={0}
                    max={5}
                    defaultValue={(p?.[key] as number | undefined) ?? 3}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
              ))}
            </div>
              <div className="w-full rounded-2xl border border-white/8 bg-black/20 px-5 py-4 md:w-64">
                <span className="mb-3 block text-[11px] uppercase tracking-[0.14em] text-cream/45">
                  Prévia na loja
                </span>
                <SensoryBars values={SENSORY_ATTRS.map(({ key }) => sensory[key])} />
              </div>
            </div>
          </FormSection>
        )}

        {/* ---- Exibição ---- */}
        <FormSection
          icon="eye"
          title="Exibição"
          description="Onde e se o produto aparece na loja."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {isCafe && (
              <div>
                <span className={labelCls}>Nível (Pirâmide do Café)</span>
                <SelectBox
                  name="tier"
                  aria-label="Nível (Pirâmide do Café)"
                  defaultValue={p?.tier ?? "superior"}
                >
                  {COFFEE_TIERS.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.label}
                    </option>
                  ))}
                </SelectBox>
              </div>
            )}
            <div>
              <label className={labelCls} htmlFor={`sort-${p?.id ?? "new"}`}>
                Ordem
              </label>
              <input
                id={`sort-${p?.id ?? "new"}`}
                name="sort"
                type="number"
                defaultValue={p?.sort ?? 0}
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-white/[0.025] p-4 sm:col-span-2">
              <span>
                <span className="block text-sm font-medium text-cream">
                  Produto ativo
                </span>
                <span className="text-xs text-cream/45">
                  Visível na loja. Desligue para esconder sem apagar.
                </span>
              </span>
              <span className="relative inline-flex shrink-0">
                <input
                  name="active"
                  type="checkbox"
                  defaultChecked={p?.active ?? true}
                  className="peer sr-only"
                />
                <span className="h-6 w-11 rounded-full border border-white/10 bg-white/10 transition-colors peer-checked:border-gold/60 peer-checked:bg-gold/80 peer-focus-visible:ring-2 peer-focus-visible:ring-gold/50" />
                <span className="pointer-events-none absolute left-0.5 top-0.5 h-[18px] w-[18px] rounded-full bg-cream/70 shadow transition-transform duration-200 peer-checked:translate-x-5 peer-checked:bg-espresso" />
              </span>
            </label>
          </div>
        </FormSection>
      </div>

      {/* ---- Avisos + ações (barra fixa no rodapé enquanto edita) ---- */}
      <div
        className={`sticky bottom-0 z-10 -mx-4 mt-2 space-y-3 border-t border-white/[0.08] bg-[rgba(18,11,7,0.88)] px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 ${
          p ? "" : "rounded-b-2xl"
        }`}
      >
        {state?.error && <Notice tone="error">{state.error}</Notice>}
        {state?.ok && (
          <Notice tone="success">Produto salvo com sucesso.</Notice>
        )}
        {state?.ok && state.warning && (
          <Notice tone="warning">{state.warning}</Notice>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {p && (
            <ConfirmButton
              label={
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="trash" className="h-3.5 w-3.5" />
                  Excluir
                </span>
              }
              className="rounded-lg px-3 py-2 text-sm text-wine-bright transition-colors hover:bg-wine-bright/10"
              title="Excluir este produto?"
              message={
                <>
                  <strong>{p.name}</strong> sai da loja e do painel em
                  definitivo. Para só esconder, desligue “Produto ativo”.
                </>
              }
              confirmLabel="Excluir produto"
              danger
              successMessage={`${p.name} foi excluído.`}
              action={() => deleteProduct(p.id)}
            />
          )}
          <div className="ml-auto flex items-center gap-2">
            {p && (
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn-ghost rounded-full px-4 py-2.5 text-sm sm:px-5"
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="btn-gold inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm disabled:opacity-50 sm:px-6"
            >
              {saving ? (
                "Salvando…"
              ) : (
                <>
                  <Icon name="check" className="h-4 w-4" />
                  {p ? (
                    <span>
                      Salvar
                      <span className="hidden sm:inline"> alterações</span>
                    </span>
                  ) : (
                    "Cadastrar produto"
                  )}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
