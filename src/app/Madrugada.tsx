import { comEmoji } from "../lib/emoji";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import type { Ctx } from "./AppMae";
import { useDiario } from "./comum";
import { useEscada } from "./ferramentas";
import { hojeISO, ls, useLocal } from "../lib/store";
import { idadeMeses } from "../lib/sono";
import { Anel, cx, useToast } from "../ui";

/** Guia passo a passo para cada despertar noturno. Abre por evento "ac-madrugada". */
export default function ModoMadrugada({ ctx }: { ctx: Ctx }) {
  const [aberto, setAberto] = useState(false);
  const [registrar, setRegistrar] = useState(false);
  useEffect(() => {
    const h = (e: Event) => { setRegistrar(!!(e as CustomEvent<{ registrar?: boolean }>).detail?.registrar); setAberto(true); };
    window.addEventListener("ac-madrugada", h);
    return () => window.removeEventListener("ac-madrugada", h);
  }, []);
  return <AnimatePresence>{aberto && <Guia ctx={ctx} registrar={registrar} fechar={() => setAberto(false)} />}</AnimatePresence>;
}

function Guia({ ctx, registrar, fechar }: { ctx: Ctx; registrar: boolean; fechar: () => void }) {
  const toast = useToast();
  const diario = useDiario();
  const [cfg] = useLocal<{ espera: number }>("ac_madru", { espera: 3 });
  const [degrau] = useLocal<number>("ac_degrau", 0);
  const { degraus } = useEscada(ctx);
  const nome = ctx.bebe?.nome ?? "o bebê";
  const meses = idadeMeses(ctx.bebe?.nasc) ?? 6;
  const novinho = meses < 4;
  const [passo, setPasso] = useState(novinho ? 5 : 0);
  const [resta, setResta] = useState(cfg.espera * 60);

  // O despertar entra no diário quando a mãe diz que o bebê acordou: pelo botão "Acordou" (registrar)
  // ou ao usar o guia. Só abrir pelo menu, para conhecer, não registra nada.
  const [marcado, setMarcado] = useState(false);
  const acordou = () => { if (!marcado && diario.dorme) diario.registrar(); setMarcado(true); };
  useEffect(() => {
    if (registrar) acordou();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (passo !== 0) return;
    const t = setInterval(() => setResta((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [passo]);

  const ajuda = novinho || !degraus
    ? "Acalme do jeito que ele precisar, com o mínimo de luz e conversa."
    : degraus[Math.min(degrau, degraus.length - 1)].madrugada;

  const passos = [
    {
      emoji: "🫶", titulo: "Respire. Ouça um pouquinho.",
      texto: `Muitos bebês resmungam e voltam a dormir sozinhos. Se for choro forte, entre na hora.`,
      extra: (
        <div className="mt-6 flex flex-col items-center">
          <Anel valor={1 - resta / (cfg.espera * 60)} tamanho={150} traco={10} cor="#f2b3be">
            <span className="font-serif text-4xl font-semibold tabular-nums">{comEmoji(Math.floor(resta / 60))}:{comEmoji(String(resta % 60).padStart(2, "0"))}</span>
          </Anel>
        </div>
      ),
      botoes: [{ t: resta === 0 ? "Entrar agora" : "Choro forte: entrar agora", f: () => { acordou(); setPasso(1); } }, { t: "Voltou a dormir sozinho 💤", f: () => { acordou(); dormiu(true); } }],
    },
    { emoji: "🌑", titulo: "Entre sem acender a luz", texto: "Pouca conversa, voz baixa, movimentos lentos. Madrugada é chata de propósito.", botoes: [{ t: "Entrei", f: () => setPasso(2) }] },
    { emoji: "🪜", titulo: "Use a ajuda do seu degrau", texto: ajuda, botoes: [{ t: "Ele dormiu 💤", f: () => dormiu(false) }, { t: "Continua chorando", f: () => setPasso(3) }, { t: "Pode ser fome", f: () => setPasso(4) }] },
    novinho
      ? { emoji: "🤗", titulo: "Acalme do jeito que funcionar", texto: "Colo, balanço, chiado, fralda limpa. Nessa idade, ajudar a dormir é exatamente o que ele precisa. Quando acalmar, devolva ao berço de barriga para cima.", botoes: [{ t: "Ele dormiu 💤", f: () => dormiu(false) }, { t: "Pode ser fome", f: () => setPasso(4) }] }
      : { emoji: "🤗", titulo: "Pegue, acalme, devolva", texto: "Choro forte não é para aguentar sozinho. Pegue no colo até acalmar e volte para o berço sonolento. Repita quantas vezes precisar: isso também ensina.", botoes: [{ t: "Ele dormiu 💤", f: () => dormiu(false) }, { t: "Voltar para a ajuda do degrau", f: () => setPasso(2) }] },
    novinho
      ? { emoji: "🍼", titulo: "Ofereça a mamada", texto: "Luz baixa, sem conversa. Se ele dormir mamando, tudo bem nessa idade. Depois, de volta ao berço de barriga para cima.", botoes: [{ t: "Mamou e dormiu 💤", f: () => { mamou(); dormiu(false); } }, { t: "Mamou, ainda acordado", f: () => { mamou(); setPasso(3); } }] }
      : { emoji: "🍼", titulo: "Ofereça a mamada", texto: "Luz baixa, sem conversa. Termine antes de ele apagar e devolva ao berço sonolento.", botoes: [{ t: "Mamou e dormiu 💤", f: () => { mamou(); dormiu(false); } }, { t: "Mamou, ainda acordado", f: () => { mamou(); setPasso(2); } }] },
    {
      emoji: "🫶", titulo: "Pode atender, sem esperar",
      texto: "Antes dos 4 meses, acordar de madrugada é esperado: quase sempre é fome, fralda ou vontade de colo. Luz baixa e voz calma.",
      botoes: [{ t: "Pode ser fome", f: () => { acordou(); setPasso(4); } }, { t: "Acalmar no colo", f: () => { acordou(); setPasso(3); } }, { t: "Voltou a dormir sozinho 💤", f: () => { acordou(); dormiu(true); } }],
    },
  ];

  function mamou() {
    const k = `ac_mamadas_${hojeISO()}`;
    ls.set(k, ls.get(k, 0) + 1);
  }
  function dormiu(sozinho: boolean) {
    if (!diario.dorme) diario.registrar();
    toast(sozinho ? `${nome} voltou a dormir sozinho 🌟` : `${nome} dormiu. Boa noite 💗`);
    fechar();
  }

  const p = passos[passo];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex flex-col bg-[#17142b] px-6 pb-[calc(24px+env(safe-area-inset-bottom))] pt-[calc(18px+env(safe-area-inset-top))] text-[#f2efff]">
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold opacity-60">Modo madrugada</span>
        <button onClick={fechar} aria-label="Fechar" className="opacity-70"><X /></button>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={passo} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="text-6xl">{comEmoji(p.emoji)}</div>
          <h2 className="mt-5 text-[1.9rem] font-semibold leading-tight">{comEmoji(p.titulo)}</h2>
          <p className="mt-3 max-w-sm text-lg opacity-75">{comEmoji(p.texto)}</p>
          {comEmoji("extra" in p && p.extra)}
        </motion.div>
      </AnimatePresence>
      <div className="space-y-2.5">
        {p.botoes.map((b, k) => (
          <button key={b.t} onClick={b.f} className={cx("w-full rounded-full py-4 text-lg font-extrabold", k === 0 ? "bg-[#b9adff] text-[#2a2459]" : "border border-white/15 text-[#f2efff]")}>{comEmoji(b.t)}</button>
        ))}
      </div>
    </motion.div>
  );
}
