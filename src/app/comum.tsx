import { comEmoji } from "../lib/emoji";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Lock, Smartphone, X } from "lucide-react";
import { ls, useLocal, hojeISO } from "../lib/store";
import type { Evento } from "../lib/sono";
import { dormindo } from "../lib/sono";
import { Botao, Cartao, cx } from "../ui";

export function useDiario() {
  const [ev, setEv] = useLocal<Evento[]>("ac_diario", []);
  const ordenado = [...ev].sort((a, b) => a.t - b.t);
  return {
    ev: ordenado,
    dorme: dormindo(ordenado),
    registrar(t?: number) {
      const tipo = dormindo(ls.get<Evento[]>("ac_diario", [])) ? "acorda" : "dorme";
      setEv((p) => [...p, { t: t ?? Date.now(), e: tipo }]);
      return tipo;
    },
    desfazer() {
      setEv((p) => [...p].sort((a, b) => a.t - b.t).slice(0, -1));
    },
  };
}

export function diaAtual() {
  if (ls.get("ac_revisao", false)) return 10;
  const ini = ls.get("ac_inicio", hojeISO());
  const d = Math.floor((new Date(hojeISO() + "T12:00:00").getTime() - new Date(ini + "T12:00:00").getTime()) / 864e5) + 1;
  return Math.max(1, Math.min(10, d));
}

export function Cabecalho({ etiqueta, titulo, children }: { etiqueta: string; titulo: string; children?: React.ReactNode }) {
  return (
    <header className="px-5 pb-3 pt-[calc(22px+env(safe-area-inset-top))]">
      <span className="text-[11px] font-extrabold uppercase tracking-[.1em] text-rosa-600 noite:text-rosa-300">{comEmoji(etiqueta)}</span>
      <h1 className="mt-0.5 text-[1.85rem] font-semibold leading-tight">{comEmoji(titulo)}</h1>
      {comEmoji(children)}
    </header>
  );
}

export function Bloqueado({ nome, desc, url, emoji }: { nome: string; desc: string; url: string; emoji: string }) {
  return (
    <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-rosa-100 via-lilas-100 to-azul-100 p-6 text-center text-ameixa">
      <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-white/80 text-2xl">{comEmoji(emoji)}</div>
      <div className="mb-1 inline-flex items-center gap-1 rounded-full bg-white/70 px-3 py-1 text-xs font-extrabold"><Lock size={12} /> Conteúdo extra</div>
      <h2 className="mt-2 text-xl font-semibold">{comEmoji(nome)}</h2>
      <p className="mx-auto mt-1 max-w-[30ch] text-sm text-ameixa-soft">{comEmoji(desc)}</p>
      {url ? <Botao href={url} alvo="_blank" className="mt-4 w-full">Liberar agora</Botao> : <p className="mt-3 text-sm font-bold text-ameixa-soft">Em breve</p>}
    </div>
  );
}

/** Convite para colocar o app na tela inicial. */
export function Instalar() {
  const [fechado, setFechado] = useLocal("ac_instalar_ok", false);
  const [prompt, setPrompt] = useState<any>(null);
  useEffect(() => {
    const h = (e: Event) => {
      e.preventDefault();
      setPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  const instalado = window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone;
  if (instalado || fechado) return null;
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua);
  const safari = ios && !/crios|fxios|edgios|instagram|fban|fbav/i.test(ua);
  return (
    <Cartao tom="azul" className="relative">
      <button aria-label="Fechar" onClick={() => setFechado(true)} className="absolute right-4 top-4 text-ink-mute"><X size={20} /></button>
      <div className="flex gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface text-azul-400"><Smartphone size={22} /></div>
        <div className="pr-6">
          <h3 className="text-lg font-semibold">Coloque o Aconchego na tela inicial</h3>
          {ios && !safari && <p className="mt-1 text-sm text-ink-soft">Abra este link no <b>Safari</b> para instalar.</p>}
          {safari && <p className="mt-1 text-sm text-ink-soft">Toque em <b>Compartilhar</b> (quadrado com seta) e depois em <b>Adicionar à Tela de Início</b>.</p>}
          {!ios && prompt && (
            <Botao variante="claro" className="mt-3 !py-2" onClick={async () => { prompt.prompt(); await prompt.userChoice; setPrompt(null); }}>Instalar app</Botao>
          )}
          {!ios && !prompt && <p className="mt-1 text-sm text-ink-soft">No Chrome, toque em <b>⋮</b> e depois em <b>Instalar app</b>.</p>}
        </div>
      </div>
    </Cartao>
  );
}

export function Pilula({ ativo, onClick, children, className = "" }: { ativo?: boolean; onClick?: () => void; children: React.ReactNode; className?: string }) {
  return (
    <motion.button
      whileTap={{ scale: 0.94 }} onClick={onClick}
      className={cx("shrink-0 rounded-full border-2 px-4 py-2 text-sm font-extrabold transition-colors", ativo ? "border-rosa-400 bg-rosa-t text-ink" : "border-linha bg-surface text-ink-soft", className)}
    >
      {comEmoji(children)}
    </motion.button>
  );
}
