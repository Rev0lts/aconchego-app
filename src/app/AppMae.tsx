import { comEmoji } from "../lib/emoji";
import { useEffect, useMemo, useState } from "react";
import { NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { CalendarHeart, HeartPulse, Home, Luggage, Moon, Plus } from "lucide-react";
import { buscarConteudo, CHECKOUT, type Sessao } from "../lib/api";
import { ls, useLocal } from "../lib/store";
import { cx } from "../ui";
import Login from "./Login";
import Boas from "./Boas";
import Hoje from "./Hoje";
import Agenda from "./Agenda";
import Saude from "./Saude";
import Sono from "./Sono";
import Perfil from "./Perfil";
import Fases from "./Fases";
import Registrar, { abrirRegistro } from "./Registrar";
import Memorias from "./Memorias";
import { Contracoes, HojeGestante, Preparo, SaudeGestante } from "./Gestante";
import { LuzNoturna, MiniPlayer, Sons } from "./Sons";
import { GuiaInstalar } from "./Passos";
import ModoMadrugada from "./Madrugada";

export type Bebe = { nome: string; nasc: string; gestante?: boolean };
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
      <div className="mx-auto max-w-[560px]">
        <Paginas ctx={ctx} tema={tema} />
      </div>
      <Navegacao gestante={!!bebe.gestante} />
      <Registrar nome={bebe.nome || "o bebê"} nasc={bebe.nasc} gestante={!!bebe.gestante} />
      {!bebe.gestante && <ModoMadrugada ctx={ctx} />}
      <Sons />
      <LuzNoturna />
      <MiniPlayer />
      <GuiaInstalar />
    </div>
  );
}

function Paginas({ ctx, tema }: { ctx: Ctx; tema: { noite: boolean; alternar: () => void } }) {
  const loc = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.main key={loc.pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
        <Routes location={loc}>
          <Route index element={ctx.bebe?.gestante ? <HojeGestante ctx={ctx} /> : <Hoje ctx={ctx} tema={tema} />} />
          <Route path="agenda" element={<Agenda ctx={ctx} />} />
          <Route path="saude" element={ctx.bebe?.gestante ? <SaudeGestante ctx={ctx} /> : <Saude ctx={ctx} />} />
          <Route path="sono" element={<Sono ctx={ctx} />} />
          <Route path="memorias" element={ctx.bebe?.gestante ? <Navigate to="/app" replace /> : <Memorias ctx={ctx} />} />
          <Route path="preparo" element={<Preparo ctx={ctx} />} />
          <Route path="contracoes" element={<Contracoes />} />
          <Route path="fases" element={<Fases ctx={ctx} />} />
          <Route path="perfil" element={<Perfil ctx={ctx} tema={tema} />} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
      </motion.main>
    </AnimatePresence>
  );
}

const ABAS = [
  { to: "/app", rot: "Hoje", Ic: Home, end: true },
  { to: "/app/agenda", rot: "Agenda", Ic: CalendarHeart },
  null,
  { to: "/app/saude", rot: "Saúde", Ic: HeartPulse },
  { to: "/app/sono", rot: "Sono", Ic: Moon },
];
const ABAS_GEST = [ABAS[0], ABAS[1], null, ABAS[3], { to: "/app/preparo", rot: "Mala", Ic: Luggage }];

function Navegacao({ gestante }: { gestante: boolean }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(10px+env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-[520px] items-center justify-around rounded-[28px] border border-linha bg-surface/90 p-1.5 shadow-macia backdrop-blur-xl">
        {(gestante ? ABAS_GEST : ABAS).map((a) => a === null ? (
          <div key="mais" className="flex flex-1 justify-center">
            <motion.button whileTap={{ scale: 0.9 }} onClick={() => abrirRegistro()} aria-label="Registrar"
              className="-mt-7 grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-rosa-300 to-rosa-400 text-white shadow-[0_10px_24px_-6px_rgba(214,110,135,.7)] ring-4 ring-fundo">
              <Plus size={30} strokeWidth={2.6} />
            </motion.button>
          </div>
        ) : (
          <NavLink key={a.to} to={a.to} end={"end" in a ? a.end : false} className="relative flex-1">
            {comEmoji(({ isActive }) => (
              <div className={cx("relative z-10 flex flex-col items-center gap-0.5 py-2 text-[11px] font-extrabold transition-colors", isActive ? "text-btn-ink noite:text-rosa-200" : "text-ink-mute")}>
                {isActive && <motion.div layoutId="aba" className="absolute inset-0 -z-10 rounded-[22px] bg-rosa-t" transition={{ type: "spring", bounce: 0.25, duration: 0.5 }} />}
                <a.Ic size={22} strokeWidth={isActive ? 2.4 : 2} />
                {comEmoji(a.rot)}
              </div>
            ))}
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
        <p className="mt-4 text-ink-soft">{comEmoji(erro ? "Sem conexão. Conecte-se à internet na primeira vez que abrir o app." : "Preparando seu cantinho…")}</p>
      </div>
    </div>
  );
}
