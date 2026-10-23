"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { BrandMark } from "@/components/BrandMark";
import { LogoutButton } from "@/components/LogoutButton";
import { Icon, type IconName } from "./icons";

const NAV: { href: string; label: string; short: string; icon: IconName }[] = [
  { href: "/admin", label: "Pedidos", short: "Pedidos", icon: "orders" },
  { href: "/admin/entregues", label: "Entregues", short: "Entregues", icon: "truck" },
  { href: "/admin/clientes", label: "Clientes", short: "Clientes", icon: "users" },
  { href: "/admin/produtos", label: "Produtos", short: "Produtos", icon: "package" },
  { href: "/admin/conteudo", label: "Conteúdo", short: "Conteúdo", icon: "content" },
  { href: "/admin/config", label: "Configurações", short: "Ajustes", icon: "settings" },
];

/** Celular: 4 abas fixas + "Mais" (folha com o resto). */
const TABS = NAV.slice(0, 4);
const MORE = NAV.slice(4);

const TAB_CLS = (active: boolean) =>
  `relative flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium tracking-wide transition-colors ${
    active ? "text-gold" : "text-cream/50 active:text-cream"
  }`;

const SHEET_ROW =
  "flex items-center gap-3 rounded-2xl px-3 py-3.5 text-[15px] text-cream/85 transition-colors active:bg-white/[0.06]";

/** Ícone da aba com a "pílula" dourada atrás quando ativa. */
function TabIcon({ name, active }: { name: IconName; active: boolean }) {
  return (
    <span
      className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
        active ? "bg-gold/[0.14]" : ""
      }`}
    >
      <Icon name={name} className="h-[20px] w-[20px]" strokeWidth={active ? 1.9 : 1.5} />
    </span>
  );
}

/** Vidro escuro das barras (sem a borda completa do .glass-strong). */
const BAR =
  "border-white/[0.09] bg-[linear-gradient(160deg,rgba(255,246,230,0.05),rgba(255,246,230,0.01))] bg-[rgba(18,11,7,0.78)] backdrop-blur-2xl backdrop-saturate-150";

const isActive = (pathname: string, href: string) =>
  href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

/**
 * Navegação do painel.
 * Desktop (lg+): barra lateral fixa de vidro, com loja e conta no rodapé.
 * Celular/tablet: barra superior fixa com menu rolável na horizontal.
 */
export function AdminNav({ email }: { email?: string | null }) {
  const pathname = usePathname() ?? "/admin";
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);
  const current = NAV.find((n) => isActive(pathname, n.href));
  const moreActive = MORE.some((n) => isActive(pathname, n.href));

  // Esc fecha a folha "Mais".
  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMoreOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  async function logout() {
    setMoreOpen(false);
    try {
      await supabaseBrowser().auth.signOut();
    } finally {
      router.push("/");
      router.refresh();
    }
  }

  const initial = (email ?? "?").trim().charAt(0).toUpperCase() || "?";

  return (
    <>
      {/* ---------- Desktop: barra lateral ---------- */}
      <aside
        className={`${BAR} fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r lg:flex`}
      >
        <div className="px-5 pb-4 pt-6">
          <Link
            href="/admin"
            aria-label="Início do painel"
            className="inline-block"
          >
            <BrandMark />
          </Link>
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-cream/40">
            Painel da loja
          </p>
        </div>

        <nav aria-label="Painel" className="flex-1 overflow-y-auto px-3">
          <ul className="space-y-0.5">
            {NAV.map((n) => {
              const active = isActive(pathname, n.href);
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                      active
                        ? "bg-gold/[0.09] font-medium text-cream before:absolute before:left-0 before:top-1/2 before:h-5 before:w-[3px] before:-translate-y-1/2 before:rounded-full before:bg-gold"
                        : "text-cream/60 hover:bg-white/[0.05] hover:text-cream"
                    }`}
                  >
                    <Icon
                      name={n.icon}
                      className={`h-[18px] w-[18px] ${active ? "text-gold" : ""}`}
                    />
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="space-y-3 border-t border-white/[0.07] p-3">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-cream/60 transition-colors hover:bg-white/[0.05] hover:text-gold"
          >
            <Icon name="store" className="h-[18px] w-[18px]" />
            Ver loja
            <Icon name="external" className="ml-auto h-3.5 w-3.5 opacity-60" />
          </a>
          <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold/15 text-xs font-semibold text-gold">
              {initial}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-cream/80" title={email ?? ""}>
                {email || "Administrador"}
              </p>
              <LogoutButton />
            </div>
          </div>
        </div>
      </aside>

      {/* ---------- Celular/tablet: barra superior fina ---------- */}
      <header
        className={`${BAR} sticky top-0 z-30 border-b pt-[env(safe-area-inset-top)] lg:hidden`}
      >
        <div className="flex h-12 items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/admin" aria-label="Início do painel">
            <BrandMark size="sm" />
          </Link>
          <span className="truncate text-xs font-semibold uppercase tracking-[0.14em] text-cream/45">
            {current?.label ?? "Painel"}
          </span>
        </div>
      </header>

      {/* ---------- Celular/tablet: barra de abas embaixo (estilo app) ---------- */}
      <nav
        aria-label="Painel"
        className={`${BAR} fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] lg:hidden`}
      >
        <ul className="mx-auto grid h-16 max-w-xl grid-cols-5">
          {TABS.map((n) => {
            const active = isActive(pathname, n.href);
            return (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={TAB_CLS(active)}
                >
                  <TabIcon name={n.icon} active={active} />
                  <span>{n.short}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              className={`${TAB_CLS(moreActive)} w-full`}
            >
              <TabIcon name="menu" active={moreActive} />
              <span>Mais</span>
            </button>
          </li>
        </ul>
      </nav>

      {/* Folha "Mais": Conteúdo, Configurações, Ver loja, Sair */}
      {moreOpen && (
        <div className="fixed inset-0 z-[55] flex flex-col justify-end lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setMoreOpen(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mais opções"
            className="animate-pop-in relative rounded-t-3xl border-t border-white/10 bg-[rgba(20,12,7,0.97)] px-3 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2 shadow-[0_-20px_60px_rgba(0,0,0,0.6)]"
          >
            <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-white/15" />
            <div className="mb-2 flex items-center gap-3 px-3 py-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold/15 text-sm font-semibold text-gold">
                {initial}
              </span>
              <p className="min-w-0 truncate text-sm text-cream/70">
                {email || "Administrador"}
              </p>
            </div>
            <ul className="space-y-1">
              {MORE.map((n) => {
                const active = isActive(pathname, n.href);
                return (
                  <li key={n.href}>
                    <Link
                      href={n.href}
                      onClick={() => setMoreOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`${SHEET_ROW} ${active ? "bg-gold/[0.1] text-cream" : ""}`}
                    >
                      <Icon name={n.icon} className={`h-5 w-5 ${active ? "text-gold" : "text-cream/55"}`} />
                      {n.label}
                      <Icon name="chevronRight" className="ml-auto h-4 w-4 text-cream/30" />
                    </Link>
                  </li>
                );
              })}
              <li>
                <a
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMoreOpen(false)}
                  className={SHEET_ROW}
                >
                  <Icon name="store" className="h-5 w-5 text-cream/55" />
                  Ver loja
                  <Icon name="external" className="ml-auto h-4 w-4 text-cream/30" />
                </a>
              </li>
              <li className="border-t border-white/[0.07] pt-1">
                <button type="button" onClick={logout} className={`${SHEET_ROW} w-full text-wine-bright/90`}>
                  <Icon name="logout" className="h-5 w-5" />
                  Sair
                </button>
              </li>
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
