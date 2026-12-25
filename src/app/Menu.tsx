import { abrirColica } from "./Colica";
import { confirmar } from "../ui";
import { Emoji } from "../lib/emoji";
import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  Microscope,
  CalendarHeart, Camera, CloudUpload, FileText, HeartPulse, Home, Lamp, Lock, LogOut, Luggage, Menu as IcMenu, Moon, MoonStar,
  Music, Plus, Settings2, Smartphone, Sprout, Timer, X, type LucideIcon,
} from "lucide-react";
import { abrirRegistro } from "./Registrar";
import { abrirInstalar } from "./Passos";
import { abrirMadrugada } from "./metodo";
import { idadeMeses } from "../lib/sono";
import { abrirLuz, abrirSons } from "../lib/sons";
import { compartilharResumo } from "../lib/resumo";
import { ls } from "../lib/store";
import { semanaGestacao } from "../lib/semanas";
import { Folha, cx, useToast } from "../ui";

export const abrirMenu = () => window.dispatchEvent(new CustomEvent("ac-menu"));

type Aba = { to: string; rot: string; Ic: LucideIcon; end?: boolean } | "mais" | "menu";
const ABAS_BEBE: Aba[] = [
  { to: "/app", rot: "Início", Ic: Home, end: true },
  { to: "/app/sono", rot: "Sono", Ic: Moon },
  "mais",
  { to: "/app/agenda", rot: "Agenda", Ic: CalendarHeart },
  "menu",
];
const ABAS_GEST: Aba[] = [
  { to: "/app", rot: "Início", Ic: Home, end: true },
  { to: "/app/agenda", rot: "Agenda", Ic: CalendarHeart },
  "mais",
  { to: "/app/preparo", rot: "Mala", Ic: Luggage },
  "menu",
];

/** Até o 3º trimestre, a aba é dos exames; a mala ganha o lugar a partir de 28 semanas. */
const abasGestante = (): Aba[] => {
  const sem = semanaGestacao(ls.get<{ nasc?: string; gestante?: boolean } | null>("ac_bebe", null)?.nasc);
  return sem >= 28 ? ABAS_GEST : ABAS_GEST.map((a) => (typeof a === "object" && a.to === "/app/preparo" ? { to: "/app/saude", rot: "Exames", Ic: Microscope } : a));
};

/** Barra de baixo: 4 abas + o botão de registrar no meio; a última abre o menu. */
export function Navegacao({ gestante }: { gestante: boolean }) {
  const [menu, setMenu] = useState(false);
  useEffect(() => { const h = () => setMenu(true); window.addEventListener("ac-menu", h); return () => window.removeEventListener("ac-menu", h); }, []);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-linha bg-surface pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_-18px_rgba(58,50,86,.35)]">
      <div className="mx-auto flex h-[64px] max-w-[560px] items-center px-1">
        {(gestante ? abasGestante() : ABAS_BEBE).map((a) => {
          if (a === "mais") return (
            <div key="mais" className="flex flex-1 justify-center">
              <motion.button whileTap={{ scale: 0.92 }} onClick={() => abrirRegistro()} aria-label="Registrar"
                className="grid h-11 w-14 place-items-center rounded-2xl bg-gradient-to-br from-[#a79bff] to-[#7f6ff0] text-white shadow-[0_8px_18px_-10px_rgba(111,95,224,.9)] noite:text-[#17142b] noite:from-[#b9adff] noite:to-[#9688ff]">
                <Plus size={24} strokeWidth={2.6} />
              </motion.button>
            </div>
          );
          const item = (ativo: boolean, Ic: LucideIcon, rot: string) => (
            <div className="flex flex-col items-center gap-0.5">
              <span className={cx("grid h-8 w-14 place-items-center rounded-full transition-colors", ativo ? "bg-lilas-t text-rosa-600" : "text-ink-mute")}>
                <Ic size={21} strokeWidth={ativo ? 2.4 : 2} />
              </span>
              <span className={cx("text-[11px] font-bold transition-colors", ativo ? "text-ink" : "text-ink-mute")}>{rot}</span>
            </div>
          );
          if (a === "menu") return (
            <button key="menu" onClick={() => setMenu(true)} className="flex-1">{item(menu, IcMenu, "Menu")}</button>
          );
          return (
            <NavLink key={a.to} to={a.to} end={a.end} className="flex-1">
              {({ isActive }) => item(isActive && !menu, a.Ic, a.rot)}
            </NavLink>
          );
        })}
      </div>
      <MenuFolha aberto={menu} fechar={() => setMenu(false)} gestante={gestante} />
    </nav>
  );
}

const TOM = ["bg-lilas-t", "bg-azul-t", "bg-rosa-t", "bg-salvia-t", "bg-manteiga-t"];
const EMO_MENU: Record<string, string> = {
  "Início": "🏡", "Agenda": "🗓️", "Agenda do pré-natal": "🗓️", "Receitas, remédios e vacinas": "🩺", "Exames, vacinas e remédios": "🩺",
  "Mala da maternidade": "🧳", "Cronômetro de contrações": "⏱️", "Programa de sono": "💤", "Memórias e mesversários": "📸",
  "Fases do desenvolvimento": "🌱", "Resumo para o pediatra": "📋", "Sons para dormir": "🎶", "Luz noturna": "💡", "Modo madrugada": "🌙", "Choro e cólica": "🤗",
  "Perfil e ajustes": "🧸", "Cópia de segurança": "💾", "Colocar na tela inicial": "📱", "Sair": "👋",
};
type Item = { rot: string; Ic: LucideIcon; ir?: string; acao?: () => unknown; trava?: boolean; sub?: string };

function MenuFolha({ aberto, fechar, gestante }: { aberto: boolean; fechar: () => void; gestante: boolean }) {
  const navigate = useNavigate();
  const loc = useLocation();
  const toast = useToast();
  const cache = ls.get<{ modulos?: string[]; bloqueados?: Record<string, string> } | null>("ac_cache", null);
  const temFases = !!cache?.modulos?.includes("fases");
  const grupos: { titulo: string; itens: Item[] }[] = gestante ? [
    { titulo: "Gestação", itens: [
      { rot: "Início", Ic: Home, ir: "/app" },
      { rot: "Agenda do pré-natal", Ic: CalendarHeart, ir: "/app/agenda" },
      { rot: "Exames, vacinas e remédios", Ic: HeartPulse, ir: "/app/saude" },
      { rot: "Mala da maternidade", Ic: Luggage, ir: "/app/preparo" },
      { rot: "Cronômetro de contrações", Ic: Timer, ir: "/app/contracoes" },
    ] },
    { titulo: "Ferramentas", itens: [
      { rot: "Sons para dormir", Ic: Music, acao: abrirSons },
      { rot: "Luz noturna", Ic: Lamp, acao: abrirLuz },
    ] },
  ] : [
    { titulo: "O bebê", itens: [
      { rot: "Início", Ic: Home, ir: "/app" },
      { rot: "Agenda", Ic: CalendarHeart, ir: "/app/agenda" },
      { rot: "Receitas, remédios e vacinas", Ic: HeartPulse, ir: "/app/saude" },
      { rot: "Programa de sono", Ic: Moon, ir: "/app/sono" },
      { rot: "Memórias e mesversários", Ic: Camera, ir: "/app/memorias" },
      { rot: "Fases do desenvolvimento", Ic: Sprout, ir: "/app/fases", trava: !temFases },
    ] },
    { titulo: "Ferramentas", itens: [
      { rot: "Resumo para o pediatra", Ic: FileText, sub: "PDF", acao: async () => { try { await compartilharResumo(); } catch { toast("Não deu para gerar o PDF"); } } },
      { rot: "Sons para dormir", Ic: Music, acao: abrirSons },
      { rot: "Luz noturna", Ic: Lamp, acao: abrirLuz },
      { rot: "Modo madrugada", Ic: MoonStar, acao: abrirMadrugada },
      ...((idadeMeses(ls.get<{ nasc?: string } | null>("ac_bebe", null)?.nasc) ?? 0) < 6 ? [{ rot: "Choro e cólica", Ic: MoonStar, acao: abrirColica }] : []),
    ] },
  ];
  grupos.push({ titulo: "Conta", itens: [
    { rot: "Perfil e ajustes", Ic: Settings2, ir: "/app/perfil" },
    { rot: "Cópia de segurança", Ic: CloudUpload, ir: "/app/perfil" },
    { rot: "Colocar na tela inicial", Ic: Smartphone, acao: abrirInstalar },
    { rot: "Sair", Ic: LogOut, acao: async () => { if (await confirmar("Sair da sua conta neste celular? Seus registros continuam guardados aqui.", { ok: "Sair" })) { ls.del("ac_token"); ls.del("ac_cache"); location.href = "/app"; } } },
  ] });
  return (
    <Folha aberta={aberto} fechar={fechar}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[1.8rem] leading-none">Menu</h2>
        <button aria-label="Fechar menu" onClick={fechar} className="grid h-11 w-11 place-items-center rounded-2xl border border-linha text-ink-soft"><X size={20} /></button>
      </div>
      <div className="space-y-6 pb-2">
        {grupos.map((g) => (
          <div key={g.titulo}>
            <p className="mb-2 flex items-center gap-2 px-2 font-serif text-[1.2rem] leading-none text-ink"><span className="h-5 w-1.5 rounded-full bg-gradient-to-b from-rosa-300 to-rosa-400" />{g.titulo}</p>
            <div className="space-y-0.5">
              {g.itens.map((it, k) => {
                const ativo = !!it.ir && (it.ir === "/app" ? loc.pathname === "/app" || loc.pathname === "/app/" : loc.pathname.startsWith(it.ir)) && it.rot !== "Cópia de segurança";
                return (
                  <button key={it.rot} onClick={() => { fechar(); if (it.ir) navigate(it.ir); else setTimeout(() => it.acao?.(), 250); }}
                    className={cx("flex w-full items-center gap-3.5 rounded-[20px] border px-2.5 py-2 text-left text-[16px] font-bold transition-colors",
                      ativo ? "border-linha bg-surface-2 text-ink" : "border-transparent text-ink-soft active:bg-surface-2")}>
                    <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-[14px]", TOM[k % TOM.length])}><Emoji e={EMO_MENU[it.rot] ?? "💗"} className="!h-6 !w-6" /></span>
                    <span className="flex-1">{it.rot}</span>
                    {it.sub && <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-bold text-ink-mute">{it.sub}</span>}
                    {it.trava && <Lock size={15} className="text-ink-mute" />}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Folha>
  );
}

