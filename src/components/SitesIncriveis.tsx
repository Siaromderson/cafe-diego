"use client";

import { useEffect } from "react";

/**
 * Carrega o motor de rolagem (public/sites-incriveis.js) sempre que a home
 * monta. Com next/script o motor rodaria só uma vez por sessão — e, ao voltar
 * para a home pela navegação do Next, os elementos data-fx ficariam invisíveis.
 * Ao sair, limpa o "fundo que viaja" para não vazar para outras páginas.
 */
export function SitesIncriveis() {
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "/sites-incriveis.js";
    script.async = true;
    document.body.appendChild(script);
    return () => {
      script.remove();
      const raiz = document.documentElement;
      raiz.classList.remove("fx-fundo-ativo", "fx-pronto");
      raiz.style.removeProperty("--fx-fundo");
      raiz.style.removeProperty("--fx-tinta");
    };
  }, []);
  return null;
}
