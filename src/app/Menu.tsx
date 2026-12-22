import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  CalendarHeart, Camera, CloudUpload, FileText, HeartPulse, Home, Lamp, Lock, LogOut, Luggage, Menu as IcMenu, Moon, MoonStar,
  Music, Plus, Settings2, Smartphone, Sprout, Timer, X, type LucideIcon,
} from "lucide-react";
import { abrirRegistro } from "./Registrar";
import { abrirInstalar } from "./Passos";
import { abrirMadrugada } from "./metodo";
import { abrirLuz, abrirSons } from "../lib/sons";
import { compartilharResumo } from "../lib/resumo";
import { ls } from "../lib/store";
import { Folha, cx, useToast } from "../ui";

export const abrirMenu = () => window.dispatchEvent(new CustomEvent("ac-menu"));

type Aba = { to: string; rot: string; Ic: LucideIcon; end?: boolean } | "mais" | "menu";
const ABAS_BEBE: Aba[] = [
  { to: "/app", rot: "Hoje", Ic: Home, end: true },
  { to: "/app/sono", rot: "Sono", Ic: Moon },
  "mais",
  { to: "/app/agenda", rot: "Agenda", Ic: CalendarHeart },
  "menu",
];
const ABAS_GEST: Aba[] = [
  { to: "/app", rot: "Hoje", Ic: Home, end: true },
  { to: "/app/agenda", rot: "Agenda", Ic: CalendarHeart },
  "mais",
  { to: "/app/preparo", rot: "Mala", Ic: Luggage },
  "menu",
];

/** Barra de baixo: 4 abas + o botão de registrar no meio; a última abre o menu. */
export function Navegacao({ gestante }: { gestante: boolean }) {
  const [menu, setMenu] = useState(false);
  useEffect(() => { const h = () => setMenu(true); window.addEventListener("ac-menu", h); return () => window.removeEventListener("ac-menu", h); }, []);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-linha bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-[560px] items-end justify-around px-2 pt-1.5">
        {(gestante ? ABAS_GEST : ABAS_BEBE).map((a) => {
          if (a === "mais") return (
            <div key="mais" className="flex flex-1 justify-center">
              <motion.button whileTap={{ scale: 0.9 }} onClick={() => abrirRegistro()} aria-label="Registrar"
                className="-mt-6 grid h-[60px] w-[60px] place-items-center rounded-[20px] bg-gradient-to-br from-rosa-300 to-rosa-400 text-white shadow-[0_12px_26px_-8px_rgba(214,110,135,.75)]">
                <Plus size={30} strokeWidth={2.6} />
              </motion.button>
            </div>
          );
          if (a === "menu") return (
            <button key="menu" onClick={() => setMenu(true)} className={cx("flex flex-1 flex-col items-center gap-1 pb-2 pt-1.5 text-[11px] font-bold", menu ? "text-rosa-600 noite:text-rosa-200" : "text-ink-mute")}>
              <IcMenu size={23} strokeWidth={menu ? 2.4 : 2} />Menu
            </button>
          );
          return (
            <NavLink key={a.to} to={a.to} end={a.end} className="flex-1">
              {({ isActive }) => (
                <div className={cx("flex flex-col items-center gap-1 pb-2 pt-1.5 text-[11px] font-bold transition-colors", isActive && !menu ? "text-rosa-600 noite:text-rosa-200" : "text-ink-mute")}>
                  <a.Ic size={23} strokeWidth={isActive && !menu ? 2.4 : 2} />
                  {a.rot}
                </div>
              )}
            </NavLink>
          );
        })}
      </div>
      <MenuFolha aberto={menu} fechar={() => setMenu(false)} gestante={gestante} />
    </nav>
  );
}

type Item = { rot: string; Ic: LucideIcon; ir?: string; acao?: () => unknown; trava?: boolean; sub?: string };

function MenuFolha({ aberto, fechar, gestante }: { aberto: boolean; fechar: () => void; gestante: boolean }) {
  const navigate = useNavigate();
  const loc = useLocation();
  const toast = useToast();
  const cache = ls.get<{ modulos?: string[]; bloqueados?: Record<string, string> } | null>("ac_cache", null);
  const temFases = !!cache?.modulos?.includes("fases");
  const grupos: { titulo: string; itens: Item[] }[] = gestante ? [
    { titulo: "Gestação", itens: [
      { rot: "Visão geral", Ic: Home, ir: "/app" },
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
      { rot: "Visão geral", Ic: Home, ir: "/app" },
      { rot: "Agenda", Ic: CalendarHeart, ir: "/app/agenda" },
      { rot: "Saúde, remédios e vacinas", Ic: HeartPulse, ir: "/app/saude" },
      { rot: "Assistente de sono", Ic: Moon, ir: "/app/sono" },
      { rot: "Memórias e mesversários", Ic: Camera, ir: "/app/memorias" },
      { rot: "Fases do desenvolvimento", Ic: Sprout, ir: "/app/fases", trava: !temFases },
    ] },
    { titulo: "Ferramentas", itens: [
      { rot: "Resumo para o pediatra", Ic: FileText, sub: "PDF", acao: async () => { try { await compartilharResumo(); } catch { toast("Não deu para gerar o PDF"); } } },
      { rot: "Sons para dormir", Ic: Music, acao: abrirSons },
      { rot: "Luz noturna", Ic: Lamp, acao: abrirLuz },
      { rot: "Modo madrugada", Ic: MoonStar, acao: abrirMadrugada },
    ] },
  ];
  grupos.push({ titulo: "Conta", itens: [
    { rot: "Perfil e ajustes", Ic: Settings2, ir: "/app/perfil" },
    { rot: "Cópia de segurança", Ic: CloudUpload, ir: "/app/perfil" },
    { rot: "Colocar na tela inicial", Ic: Smartphone, acao: abrirInstalar },
    { rot: "Sair", Ic: LogOut, acao: () => { if (confirm("Sair da sua conta neste celular? Seus registros continuam guardados aqui.")) { ls.del("ac_token"); ls.del("ac_cache"); location.href = "/app"; } } },
  ] });
  return (
    <Folha aberta={aberto} fechar={fechar}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[1.6rem] font-semibold">Menu</h2>
        <button aria-label="Fechar menu" onClick={fechar} className="grid h-11 w-11 place-items-center rounded-2xl border border-linha text-ink-soft"><X size={20} /></button>
      </div>
      <div className="space-y-5 pb-2">
        {grupos.map((g) => (
          <div key={g.titulo}>
            <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-[.14em] text-ink-mute">{g.titulo}</p>
            <div className="space-y-0.5">
              {g.itens.map((it) => {
                const ativo = !!it.ir && (it.ir === "/app" ? loc.pathname === "/app" || loc.pathname === "/app/" : loc.pathname.startsWith(it.ir)) && it.rot !== "Cópia de segurança";
                return (
                  <button key={it.rot} onClick={() => { fechar(); if (it.ir) navigate(it.ir); else setTimeout(() => it.acao?.(), 250); }}
                    className={cx("flex w-full items-center gap-4 rounded-2xl border px-3 py-3.5 text-left text-[16px] font-bold transition-colors",
                      ativo ? "border-linha bg-surface-2 text-ink" : "border-transparent text-ink-soft active:bg-surface-2")}>
                    <it.Ic size={21} className={ativo ? "text-rosa-600 noite:text-rosa-200" : "text-ink-mute"} strokeWidth={2} />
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

