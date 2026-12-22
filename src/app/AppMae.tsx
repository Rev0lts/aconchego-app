import { useEffect, useMemo, useState } from "react";
import { NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { CalendarHeart, Home, Moon, Sprout, Timer } from "lucide-react";
import { buscarConteudo, CHECKOUT, type Sessao } from "../lib/api";
import { ls, useLocal } from "../lib/store";
import { cx } from "../ui";
import Login from "./Login";
import Boas from "./Boas";
import Inicio from "./Inicio";
import Plano from "./Plano";
import Diario from "./Diario";
import Janelas from "./Janelas";
import Fases from "./Fases";
import ModoMadrugada from "./Madrugada";

export type Bebe = { nome: string; nasc: string };
export type Ctx = { sessao: Sessao; bebe: Bebe | null; tem: (m: string) => boolean; itens: (m: string) => any[]; checkout: (m: string) => string };

function useTemaNoite() {
  const [pref, setPref] = useLocal<"auto" | "claro" | "noite">("ac_tema", "auto");
  const [hora, setHora] = useState(new Date().getHours());
  useEffect(() => {
    const i = setInterval(() => setHora(new Date().getHours()), 60000);
    return () => clearInterval(i);
  }, []);
  const noite = pref === "noite" || (pref === "auto" && (hora >= 20 || hora < 6));
  useEffect(() => {
    document.documentElement.classList.toggle("noite", noite);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", noite ? "#2b2230" : "#fff8f3");
    return () => document.documentElement.classList.remove("noite");
  }, [noite]);
  return { noite, alternar: () => setPref(noite ? "claro" : "noite") };
}

// Modo revisão: /app?revisar=1 libera todos os dias do plano neste aparelho (/app?revisar=0 desliga).
const qRev = new URLSearchParams(location.search).get("revisar");
if (qRev === "1") ls.set("ac_revisao", true);
if (qRev === "0") ls.del("ac_revisao");

export default function AppMae() {
  const [token, setToken] = useLocal<string | null>("ac_token", null);
  const [sessao, setSessao] = useLocal<Sessao | null>("ac_cache", null);
  const [bebe] = useLocal<Bebe | null>("ac_bebe", null);
  const [erroRede, setErroRede] = useState(false);
  const tema = useTemaNoite();
  useEffect(() => { const t = setTimeout(() => sessionStorage.removeItem("ac_recarregou"), 5000); return () => clearTimeout(t); }, []);

  useEffect(() => {
    if (!token) return;
    buscarConteudo(token)
      .then((r) => {
        if (r.ok && r.conteudo) setSessao({ nome: r.nome, modulos: r.modulos, bloqueados: r.bloqueados || {}, conteudo: r.conteudo });
        else if (r.status === 401 || r.status === 403) {
          ls.del("ac_token");
          ls.del("ac_cache");
        }
      })
      .catch(() => setErroRede(true));
  }, [token, setSessao]);

  const ctx = useMemo<Ctx | null>(() => {
    if (!sessao) return null;
    return {
      sessao, bebe,
      tem: (m) => sessao.modulos.includes(m),
      itens: (m) => sessao.conteudo.filter((c) => c.modulo === m).map((c) => ({ chave: c.chave, ...c.dados })),
      checkout: (m) => sessao.bloqueados?.[m] || CHECKOUT[m] || "",
    };
  }, [sessao, bebe]);

  useEffect(() => {
    if (sessao?.modulos.includes("sono") && bebe && !ls.get("ac_inicio", null)) {
      const d = new Date();
      ls.set("ac_inicio", `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
    }
  }, [sessao, bebe]);

  if (!token) return <Login aoEntrar={(t) => setToken(t)} />;
  if (!ctx) return <Carregando erro={erroRede} />;
  if (!bebe) return <Boas nomeMae={ctx.sessao.nome} />;

  return (
    <div className="min-h-dvh bg-fundo pb-[calc(96px+env(safe-area-inset-bottom))]">
      {ls.get("ac_revisao", false) && (
        <div className="sticky top-0 z-30 bg-lilas-200 py-1.5 text-center text-xs font-extrabold text-ameixa">Modo revisão · todos os dias liberados</div>
      )}
      <div className="mx-auto max-w-[560px]">
        <Paginas ctx={ctx} tema={tema} />
      </div>
      <Navegacao />
      <ModoMadrugada ctx={ctx} />
    </div>
  );
}

function Paginas({ ctx, tema }: { ctx: Ctx; tema: { noite: boolean; alternar: () => void } }) {
  const loc = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.main key={loc.pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
        <Routes location={loc}>
          <Route index element={<Inicio ctx={ctx} tema={tema} />} />
          <Route path="plano" element={<Plano ctx={ctx} />} />
          <Route path="diario" element={<Diario />} />
          <Route path="janelas" element={<Janelas ctx={ctx} />} />
          <Route path="fases" element={<Fases ctx={ctx} />} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
      </motion.main>
    </AnimatePresence>
  );
}

const ABAS = [
  { to: "/app", rot: "Início", Ic: Home, end: true },
  { to: "/app/plano", rot: "Plano", Ic: CalendarHeart },
  { to: "/app/diario", rot: "Diário", Ic: Moon },
  { to: "/app/janelas", rot: "Janelas", Ic: Timer },
  { to: "/app/fases", rot: "Fases", Ic: Sprout },
];

function Navegacao() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(10px+env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-[520px] justify-around rounded-[28px] border border-linha bg-surface/90 p-1.5 shadow-macia backdrop-blur-xl">
        {ABAS.map(({ to, rot, Ic, end }) => (
          <NavLink key={to} to={to} end={end} className="relative flex-1">
            {({ isActive }) => (
              <div className={cx("relative z-10 flex flex-col items-center gap-0.5 py-2 text-[11px] font-extrabold transition-colors", isActive ? "text-btn-ink noite:text-rosa-200" : "text-ink-mute")}>
                {isActive && <motion.div layoutId="aba" className="absolute inset-0 -z-10 rounded-[22px] bg-rosa-t" transition={{ type: "spring", bounce: 0.25, duration: 0.5 }} />}
                <Ic size={22} strokeWidth={isActive ? 2.4 : 2} />
                {rot}
              </div>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

function Carregando({ erro }: { erro: boolean }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-fundo p-8 text-center">
      <div>
        <motion.img src="/icon-192.png" className="mx-auto h-20 w-20 rounded-[30%]" animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 2 }} />
        <p className="mt-4 text-ink-soft">{erro ? "Sem conexão. Conecte-se à internet na primeira vez que abrir o app." : "Preparando seu cantinho…"}</p>
      </div>
    </div>
  );
}
