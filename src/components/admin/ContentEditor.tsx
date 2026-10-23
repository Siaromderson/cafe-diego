"use client";

import { useMemo, useState } from "react";
import {
  CONTENT_GROUPS,
  contentFromValues,
  whatsappDisplay,
  type ContentFieldDef,
} from "@/lib/content-data";
import { summarizeAtSentence } from "@/lib/text-summary";
import { SitePreview } from "./SitePreview";
import { SettingField } from "./SettingField";
import { LeaveGuard, SaveBar, useSettingsForm } from "./SettingsForm";
import { Icon, type IconName } from "./icons";
import { Panel } from "./ui";

/*
 * Editor de conteúdo com prévia ao vivo e UM botão de salvar.
 * Os campos ficam agrupados por parte da página (na mesma ordem do site).
 * Ao digitar, a miniatura (`SitePreview`) atualiza na hora; nada muda na
 * loja até clicar em "Salvar alterações" na barra que aparece embaixo.
 */

interface Block {
  title?: string;
  hint?: string;
  keys: string[];
  cols?: 1 | 2 | 3;
}
interface Section {
  id: string;
  icon: IconName;
  title: string;
  description: string;
  blocks: Block[];
}

const SECTIONS: Section[] = [
  {
    id: "topo",
    icon: "sparkle",
    title: "Topo da página",
    description: "A primeira coisa que o cliente vê: selo, título, frase e botões.",
    blocks: [
      { keys: ["content_hero_badge"], cols: 1 },
      { keys: ["content_hero_title_top", "content_hero_title_highlight"] },
      { keys: ["content_hero_subtitle"], cols: 1 },
      { keys: ["content_hero_cta_primary", "content_hero_cta_secondary"] },
      {
        title: "Linha de destaques",
        hint: "A linha fininha embaixo dos botões. Cada item junta as duas partes, assim: 100% Arábica · Grão ou Moído como preferir · 24h Entrega CG.",
        keys: [
          "content_hero_stat1_top",
          "content_hero_stat1_bottom",
          "content_hero_stat2_top",
          "content_hero_stat2_bottom",
          "content_hero_stat3_top",
          "content_hero_stat3_bottom",
        ],
      },
      {
        title: "Aparência do título",
        hint: "Tamanho e peso das letras do topo.",
        keys: [
          "content_hero_title_size",
          "content_hero_title_weight",
          "content_hero_subtitle_size",
        ],
        cols: 3,
      },
    ],
  },
  {
    id: "legado",
    icon: "content",
    title: "O Legado (a história)",
    description:
      "Na página inicial aparece um resumo. O texto inteiro fica na página “A história”.",
    blocks: [
      { keys: ["content_historia_kicker", "content_historia_title"] },
      { keys: ["content_historia_p1"], cols: 1 },
      { keys: ["content_historia_p2"], cols: 1 },
    ],
  },
  {
    id: "entrega",
    icon: "truck",
    title: "Como funciona a entrega",
    description: "O título e os 3 passos que explicam como pedir e receber.",
    blocks: [
      {
        keys: [
          "content_entrega_kicker",
          "content_entrega_title_top",
          "content_entrega_title_highlight",
        ],
        cols: 3,
      },
      {
        title: "Passo 1",
        keys: ["content_entrega_step1_title", "content_entrega_step1_desc"],
        cols: 1,
      },
      {
        title: "Passo 2",
        keys: ["content_entrega_step2_title", "content_entrega_step2_desc"],
        cols: 1,
      },
      {
        title: "Passo 3",
        keys: ["content_entrega_step3_title", "content_entrega_step3_desc"],
        cols: 1,
      },
    ],
  },
  {
    id: "rodape",
    icon: "phone",
    title: "Rodapé e contatos",
    description: "Contatos e frases que aparecem no fim de todas as páginas.",
    blocks: [
      { keys: ["whatsapp", "content_contact_instagram"] },
      { keys: ["mercadolivre_store"], cols: 1 },
      { keys: ["content_contact_address", "content_footer_credit"] },
      { keys: ["content_footer_tagline", "content_footer_delivery"] },
    ],
  },
];

/** Rótulos/dicas mais claros que os padrões (só no painel). */
const OVERRIDES: Record<string, { label?: string; hint?: string; rows?: number }> = {
  content_hero_badge: {
    hint: "Linha pequena em letras maiúsculas, logo abaixo da logo.",
  },
  content_hero_subtitle: { rows: 3 },
  content_hero_stat1_top: { label: "Item 1 — destaque", hint: "Ex.: 100%" },
  content_hero_stat1_bottom: { label: "Item 1 — complemento", hint: "Ex.: Arábica" },
  content_hero_stat2_top: { label: "Item 2 — destaque", hint: "Ex.: Grão ou Moído" },
  content_hero_stat2_bottom: {
    label: "Item 2 — complemento",
    hint: "Ex.: como preferir",
  },
  content_hero_stat3_top: { label: "Item 3 — destaque", hint: "Ex.: 24h" },
  content_hero_stat3_bottom: {
    label: "Item 3 — complemento",
    hint: "Ex.: Entrega CG (também aparece na seção de entrega)",
  },
  content_historia_p1: {
    label: "Texto da história",
    rows: 7,
  },
  content_historia_p2: {
    label: "Frase de fechamento",
    hint: "Aparece grande no fim da página inicial. Ex.: Quem prova, leva. E quem leva, volta.",
    rows: 2,
  },
  content_entrega_step1_title: { label: "Título" },
  content_entrega_step2_title: { label: "Título" },
  content_entrega_step3_title: { label: "Título" },
  content_entrega_step1_desc: { label: "Descrição", rows: 2 },
  content_entrega_step2_desc: { label: "Descrição", rows: 2 },
  content_entrega_step3_desc: { label: "Descrição", rows: 3 },
  content_footer_tagline: { rows: 3 },
  content_footer_delivery: { rows: 3 },
};

const GRID: Record<number, string> = {
  1: "grid gap-4",
  2: "grid gap-4 sm:grid-cols-2",
  3: "grid gap-4 sm:grid-cols-3",
};

export function ContentEditor({
  initial,
}: {
  initial: Record<string, string>;
}) {
  const form = useSettingsForm(initial);
  const { values, setValue } = form;
  const [previewOpen, setPreviewOpen] = useState(false);
  const content = useMemo(() => contentFromValues(values), [values]);

  // Definições dos campos (rótulo/tipo) vindas de content-data.
  const defs = useMemo(() => {
    const m = new Map<string, ContentFieldDef>();
    for (const g of CONTENT_GROUPS) for (const f of g.fields) m.set(f.key, f);
    return m;
  }, []);

  // Campo novo em content-data que ainda não tem lugar no layout? Vai pro fim.
  const sections = useMemo(() => {
    const placed = new Set(SECTIONS.flatMap((s) => s.blocks.flatMap((b) => b.keys)));
    const extra = [...defs.keys()].filter((k) => !placed.has(k));
    return extra.length
      ? [
          ...SECTIONS,
          {
            id: "outros",
            icon: "pencil" as IconName,
            title: "Outros textos",
            description: "Demais textos da loja.",
            blocks: [{ keys: extra }],
          },
        ]
      : SECTIONS;
  }, [defs]);

  const changedIn = (s: Section) =>
    s.blocks.reduce((n, b) => n + b.keys.filter((k) => form.isChanged(k)).length, 0);

  const renderField = (key: string) => {
    const def = defs.get(key);
    if (!def) return null;
    const o = OVERRIDES[key] ?? {};
    let hint: React.ReactNode = o.hint ?? def.hint;
    if (key === "content_historia_p1") {
      hint = (
        <>
          Na página inicial aparece só o começo, com o botão “Ler a história
          completa”:{" "}
          <span className="italic text-cream/60">
            “{summarizeAtSentence(values[key] ?? "")}”
          </span>
        </>
      );
    }
    if (key === "whatsapp") {
      hint = (
        <>
          Só números, com DDD. Aparece como{" "}
          <span className="tabular-nums text-cream/65">
            {whatsappDisplay(values[key] || "")}
          </span>
          .
        </>
      );
    }
    return (
      <SettingField
        key={key}
        settingKey={key}
        label={o.label ?? def.label}
        hint={hint}
        value={values[key] ?? ""}
        onChange={(v) =>
          setValue(key, key === "whatsapp" ? v.replace(/\D/g, "") : v)
        }
        multiline={def.kind === "multiline"}
        rows={o.rows}
        options={def.kind === "select" ? def.options : undefined}
        changed={form.isChanged(key)}
        inputMode={key === "whatsapp" ? "tel" : key === "mercadolivre_store" ? "url" : undefined}
      />
    );
  };

  return (
    <>
      <LeaveGuard when={form.dirty} />

      <div
        className={`xl:grid xl:grid-cols-[minmax(0,1fr)_21rem] xl:items-start xl:gap-6 ${
          form.dirty ? "pb-36 sm:pb-28" : ""
        }`}
      >
        <div className="min-w-0 space-y-5">
          {/* Atalhos para cada parte da página */}
          <nav
            aria-label="Partes da página"
            className="glass-soft flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {sections.map((s) => {
              const n = changedIn(s);
              return (
                <a
                  key={s.id}
                  href={`#sec-${s.id}`}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold tracking-wide text-cream/60 transition-colors hover:bg-white/[0.06] hover:text-cream"
                >
                  {s.title.replace(/ \(.*\)$/, "")}
                  {n > 0 && (
                    <span className="rounded-full bg-gold/15 px-1.5 text-[10px] tabular-nums text-gold">
                      {n}
                    </span>
                  )}
                </a>
              );
            })}
          </nav>

          {sections.map((s) => (
            <div key={s.id} id={`sec-${s.id}`} className="scroll-mt-28 lg:scroll-mt-6">
              <Panel icon={s.icon} title={s.title} description={s.description}>
                <div className="space-y-5">
                  {s.blocks.map((b, i) => (
                    <div
                      key={i}
                      className={
                        b.title
                          ? "rounded-xl border border-white/[0.07] bg-white/[0.02] p-4"
                          : ""
                      }
                    >
                      {b.title && (
                        <div className="mb-3">
                          <p className="text-sm font-semibold text-cream">{b.title}</p>
                          {b.hint && (
                            <p className="mt-0.5 text-xs leading-relaxed text-cream/45">
                              {b.hint}
                            </p>
                          )}
                        </div>
                      )}
                      <div className={GRID[b.cols ?? 2]}>
                        {b.keys.map((k) => renderField(k))}
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          ))}
        </div>

        {/* Desktop: prévia sempre visível, fixa ao lado */}
        <aside className="hidden xl:sticky xl:top-6 xl:block">
          <p className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-cream/50">
            <Icon name="eye" className="h-3.5 w-3.5" />
            Prévia ao vivo
            {form.dirty && (
              <span className="ml-auto rounded-full border border-gold/25 bg-gold/10 px-2 py-0.5 text-[10px] normal-case tracking-normal text-gold">
                com alterações não salvas
              </span>
            )}
          </p>
          <SitePreview content={content} />
        </aside>
      </div>

      {/* Celular: botão flutuante + folha deslizante (não cobre o formulário) */}
      <button
        type="button"
        onClick={() => setPreviewOpen(true)}
        className={`btn-gold fixed right-4 z-30 flex items-center gap-2 rounded-full px-5 py-3 text-sm shadow-lg transition-[bottom] xl:hidden ${
          form.dirty
            ? "bottom-[calc(12.5rem+env(safe-area-inset-bottom))] sm:bottom-[calc(10rem+env(safe-area-inset-bottom))]"
            : "bottom-[calc(5rem+env(safe-area-inset-bottom))]"
        }`}
      >
        <Icon name="eye" className="h-4 w-4" />
        Prévia
      </button>
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end xl:hidden">
          <button
            type="button"
            aria-label="Fechar prévia"
            onClick={() => setPreviewOpen(false)}
            className="absolute inset-0 bg-black/60"
          />
          <div className="animate-pop-in relative max-h-[88vh] overflow-hidden rounded-t-3xl border-t border-white/10 bg-coffee-2 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium text-cream/80">
                Prévia da loja
              </span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="btn-ghost rounded-full px-4 py-1.5 text-sm"
              >
                Fechar
              </button>
            </div>
            <SitePreview content={content} />
          </div>
        </div>
      )}

      <SaveBar
        count={form.changed.length}
        saving={form.saving}
        error={form.error}
        onSave={form.save}
        onDiscard={form.discard}
      />
    </>
  );
}
