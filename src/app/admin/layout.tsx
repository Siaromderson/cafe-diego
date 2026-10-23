import type { Viewport } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { hasSupabase } from "@/lib/env";
import { getCurrentUser, getIsAdmin } from "@/lib/auth";
import { BrandMark } from "@/components/BrandMark";
import { RealtimeRefresh } from "@/components/admin/RealtimeRefresh";
import { AdminNav } from "@/components/admin/AdminNav";
import { Toaster } from "@/components/admin/Toast";
import { Icon, type IconName } from "@/components/admin/icons";

/** Painel no celular: ocupa a tela toda (barra de abas respeita o "queixo" do iPhone). */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#140c07",
};

/** Tela cheia de aviso (painel indisponível / acesso restrito). */
function Gate({
  icon,
  title,
  children,
}: {
  icon: IconName;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="glass w-full max-w-md rounded-3xl px-6 py-10 text-center sm:px-10">
        <BrandMark />
        <span className="mx-auto mt-8 flex h-11 w-11 items-center justify-center rounded-full border border-gold/25 bg-gold/[0.08] text-gold">
          <Icon name={icon} className="h-5 w-5" />
        </span>
        <h1 className="font-display mt-4 text-3xl font-semibold text-cream">
          {title}
        </h1>
        <div className="mt-2 text-sm leading-relaxed text-cream/60">
          {children}
        </div>
      </div>
    </main>
  );
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!hasSupabase) {
    return (
      <Gate icon="settings" title="Painel indisponível">
        <p>
          Configure o Supabase (variáveis de ambiente) para ativar o painel
          administrativo.
        </p>
      </Gate>
    );
  }

  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const admin = await getIsAdmin();
  if (!admin) {
    return (
      <Gate icon="user" title="Acesso restrito">
        <p>Sua conta ({user.email}) não tem permissão de administrador.</p>
        <Link
          href="/"
          className="btn-ghost mt-6 inline-flex rounded-full px-6 py-2 text-sm"
        >
          Voltar à loja
        </Link>
      </Gate>
    );
  }

  return (
    <div className="min-h-screen">
      <RealtimeRefresh />
      <Toaster />
      <AdminNav email={user.email} />
      <div className="lg:pl-60">
        <main className="mx-auto w-full max-w-6xl px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 lg:px-10 lg:pb-16 lg:pt-10">
          {children}
        </main>
      </div>
    </div>
  );
}
