import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Lightbulb, Lock, RotateCcw, ShieldCheck, TriangleAlert, Wand2 } from "lucide-react";
import type { Ctx } from "./AppMae";
import { Bloqueado, Cabecalho, diaAtual } from "./comum";
import { CheckinManha, FERRAMENTAS } from "./ferramentas";
import { hojeISO, ls, useLocal } from "../lib/store";
import { idadeMeses } from "../lib/sono";
import { Botao, Cartao, Confete, cx, useToast } from "../ui";

const GRAD: Record<string, string> = {
  rosa: "from-rosa-200 via-rosa-100 to-manteiga-100",
  lilas: "from-lilas-200 via-lilas-100 to-rosa-100",
  manteiga: "from-manteiga-200 via-[#fbe2c8] to-rosa-100",
  azul: "from-azul-200 via-azul-100 to-lilas-100",
  salvia: "from-salvia-200 via-salvia-100 to-azul-100",
};

export default function Plano({ ctx }: { ctx: Ctx }) {
  const toast = useToast();
  const [missoes, setMissoes] = useLocal<Record<number, number[]>>("ac_missoes", {});
  const [ferr, setFerr] = useLocal<Record<number, boolean>>("ac_ferr", {});
  const atual = diaAtual();
  const [visto, setVisto] = useState<number>(atual);
  const [festa, setFesta] = useState(false);

  if (!ctx.tem("sono"))
    return (
      <>
        <Cabecalho etiqueta="Plano Sono Tranquilo" titulo="10 dias" />
        <div className="px-4"><Bloqueado nome="Plano Sono Tranquilo" desc="Os 10 dias para criar a rotina de sono do bebê." url={ctx.checkout("sono")} emoji="🌙" /></div>
      </>
    );

  const dias = ctx.itens("sono").filter((x) => x.tipo === "dia" && x.missoes);
  const seguro = ctx.itens("sono").find((x) => x.tipo === "guia");
  const intro = ctx.itens("sono").find((x) => x.tipo === "intro");
  const completo = (d: any) => !!ferr[d.dia] && (missoes[d.dia] || []).length >= d.missoes.length;
  const total = dias.filter(completo).length;

  function comemorar(dia: number) {
    setFesta(true);
    toast(`Dia ${dia} concluído 🎉`);
    setTimeout(() => setFesta(false), 2600);
  }
  function marcar(d: any, i: number) {
    const arr = missoes[d.dia] || [];
    const novo = arr.includes(i) ? arr.filter((x) => x !== i) : [...arr, i];
    setMissoes({ ...missoes, [d.dia]: novo });
    if (!completo(d) && ferr[d.dia] && novo.length >= d.missoes.length) comemorar(d.dia);
  }
  function concluirFerramenta(d: any) {
    const novoF = { ...ferr, [d.dia]: true };
    setFerr(novoF);
    const arr = missoes[d.dia] || [];
    if (!arr.includes(0)) setMissoes({ ...missoes, [d.dia]: [...arr, 0] });
    const nm = arr.includes(0) ? arr : [...arr, 0];
    if (nm.length >= d.missoes.length) comemorar(d.dia);
    else toast("Ferramenta concluída ✨");
  }

  return (
    <>
      <Confete ativo={festa} />
      <Cabecalho etiqueta="Plano Sono Tranquilo" titulo={total === 10 ? "Plano completo 🎉" : `${total} de 10 dias concluídos`}>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-linha">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-rosa-300 via-lilas-400 to-azul-400" initial={{ width: 0 }} animate={{ width: `${total * 10}%` }} transition={{ duration: 0.8 }} />
        </div>
      </Cabecalho>

      <div className="sem-barra flex gap-2 overflow-x-auto px-4 pb-4 pt-1">
        <motion.button whileTap={{ scale: 0.92 }} onClick={() => setVisto(0)} aria-label="Sono seguro"
          className={cx("grid h-[62px] w-[54px] shrink-0 place-items-center rounded-[20px] border-2", visto === 0 ? "border-rosa-400 bg-rosa-t" : "border-linha bg-surface")}>
          <ShieldCheck size={22} className="text-salvia-400" />
        </motion.button>
        {dias.map((x) => {
          const trava = x.dia > atual, feito = completo(x);
          return (
            <motion.button key={x.dia} whileTap={{ scale: 0.92 }}
              onClick={() => (trava ? toast(`O Dia ${x.dia} libera em ${x.dia - atual} dia${x.dia - atual > 1 ? "s" : ""}`) : setVisto(x.dia))}
              className={cx("flex h-[62px] w-[54px] shrink-0 flex-col items-center justify-center rounded-[20px] border-2 font-extrabold",
                visto === x.dia ? "border-rosa-400 bg-rosa-t" : feito ? "border-transparent bg-salvia-200 text-salvia-600" : "border-linha bg-surface", trava && "opacity-45")}>
              <span className="text-[9px] tracking-wider text-ink-mute">DIA</span>
              {trava ? <Lock size={15} className="mt-0.5 text-ink-mute" /> : feito ? <Check size={18} strokeWidth={3} /> : <span className="text-lg leading-none">{x.dia}</span>}
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={visto} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-4 px-4">
          {visto === 0 ? (
            <>
              <Cartao>
                <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-salvia-200 text-salvia-600"><ShieldCheck /></div>
                <h2 className="text-2xl font-semibold">{seguro?.titulo}</h2>
                <p className="mt-1 text-ink-soft">{seguro?.texto?.[0]}</p>
                <ul className="mt-4 space-y-3">
                  {seguro?.lista?.map((l: string, i: number) => (
                    <li key={i} className="flex gap-3"><span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-salvia-200 text-salvia-600"><Check size={12} strokeWidth={3} /></span>{l}</li>
                  ))}
                </ul>
              </Cartao>
              <Cartao tom="manteiga" className="flex gap-3"><TriangleAlert className="shrink-0 text-manteiga-400" /><p className="text-sm">{seguro?.alerta}</p></Cartao>
              {intro && (
                <Cartao tom="rosa">
                  <h3 className="text-lg font-semibold">Sobre o plano</h3>
                  <p className="mt-2 text-sm">{intro.idade}</p>
                  <Botao variante="claro" className="mt-4 !py-2.5 text-sm" onClick={() => {
                    if (confirm("Recomeçar o plano a partir de hoje? Diário e check-ins continuam guardados.")) {
                      ls.set("ac_inicio", hojeISO()); setMissoes({}); setFerr({}); setVisto(1); toast("Plano recomeçado");
                    }
                  }}><RotateCcw size={16} /> Recomeçar do Dia 1</Botao>
                </Cartao>
              )}
            </>
          ) : (
            (() => {
              const d = dias.find((x) => x.dia === visto);
              return d ? <Dia ctx={ctx} d={d} feitas={missoes[d.dia] || []} ferrFeita={!!ferr[d.dia]} marcar={(i) => marcar(d, i)} concluir={() => concluirFerramenta(d)} ehHoje={d.dia === atual} /> : null;
            })()
          )}
        </motion.div>
      </AnimatePresence>
    </>
  );
}

function Dia({ ctx, d, feitas, ferrFeita, marcar, concluir, ehHoje }: { ctx: Ctx; d: any; feitas: number[]; ferrFeita: boolean; marcar: (i: number) => void; concluir: () => void; ehHoje: boolean }) {
  const F = FERRAMENTAS[d.ferramenta];
  const meses = idadeMeses(ctx.bebe?.nasc);
  const trilho = useRef<HTMLDivElement>(null);
  const [card, setCard] = useState(0);
  const nome = ctx.bebe?.nome ?? "seu bebê";

  return (
    <>
      {/* Capa do dia */}
      <div className={cx("relative overflow-hidden rounded-[32px] bg-gradient-to-br p-6 text-ameixa", GRAD[d.cor] ?? GRAD.rosa)}>
        <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/35" />
        <div className="absolute -bottom-12 right-10 h-24 w-24 rounded-full bg-white/25" />
        <span className="relative text-[11px] font-extrabold uppercase tracking-[.1em] opacity-70">Dia {d.dia} de 10</span>
        <h2 className="relative mt-1 text-[1.85rem] font-semibold leading-tight">{d.titulo}</h2>
        <p className="relative mt-1 font-bold opacity-75">{d.subtitulo}</p>
        <div className="relative mt-4 flex gap-2 text-xs font-extrabold">
          <span className={cx("rounded-full px-3 py-1", ferrFeita ? "bg-salvia-400 text-white" : "bg-white/70")}>{ferrFeita ? "✓ " : ""}{F?.nome}</span>
          <span className="rounded-full bg-white/70 px-3 py-1">{feitas.length}/{d.missoes.length} missões</span>
        </div>
      </div>

      {d.dia === 1 && ehHoje && <CheckinManha nome={nome} compacto />}

      {d.so_4m && meses !== null && meses < 4 && (
        <Cartao tom="manteiga" className="flex gap-3 text-sm">
          <TriangleAlert size={20} className="shrink-0 text-manteiga-400" />
          {nome} tem menos de 4 meses. Leia o dia e conheça a ferramenta, mas por enquanto continue com ritual, janelas e ambiente. Volte a ele depois dos 4 meses.
        </Cartao>
      )}

      {/* Entenda */}
      <section>
        <p className="mb-2 px-1 text-xs font-extrabold uppercase tracking-[.08em] text-ink-soft">Entenda · {card + 1}/{d.cards.length}</p>
        <div ref={trilho} onScroll={(e) => { const el = e.currentTarget; setCard(Math.round(el.scrollLeft / (el.clientWidth * 0.86))); }}
          className="sem-barra -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1">
          {d.cards.map((c: any, i: number) => (
            <div key={i} className="w-[86%] shrink-0 snap-center rounded-[28px] bg-surface p-5 shadow-macia">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-rosa-t text-2xl">{c.emoji}</div>
              <h3 className="mt-3 text-lg font-semibold leading-snug">{c.titulo}</h3>
              <p className="mt-2 text-[15px] text-ink-soft">{c.texto}</p>
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-center gap-1.5">
          {d.cards.map((_: any, i: number) => <span key={i} className={cx("h-1.5 rounded-full transition-all", i === card ? "w-5 bg-rosa-400" : "w-1.5 bg-linha")} />)}
        </div>
      </section>

      {/* Faça agora */}
      <section className="rounded-[32px] border-2 border-rosa-200 bg-surface p-5 noite:border-linha">
        <p className="mb-3 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[.08em] text-rosa-600 noite:text-rosa-300"><Wand2 size={14} /> Faça agora · {F?.nome}</p>
        {F && <F.C ctx={ctx} concluir={concluir} feita={ferrFeita} />}
      </section>

      {/* Missões */}
      <section>
        <p className="mb-2 px-1 text-xs font-extrabold uppercase tracking-[.08em] text-ink-soft">Missões de hoje</p>
        <div className="space-y-2.5">
          {d.missoes.map((m: any, i: number) => {
            const ok = feitas.includes(i);
            return (
              <motion.button key={i} whileTap={{ scale: 0.98 }} onClick={() => marcar(i)}
                className={cx("flex w-full items-start gap-3 rounded-[22px] border-2 p-4 text-left", ok ? "border-transparent bg-salvia-t" : "border-linha bg-surface")}>
                <motion.span animate={{ scale: ok ? [1, 1.25, 1] : 1 }} className={cx("mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2", ok ? "border-salvia-400 bg-salvia-400 text-white" : "border-linha")}>
                  {ok && <Check size={14} strokeWidth={3.5} />}
                </motion.span>
                <span>
                  <span className={cx("block font-bold", ok && "text-ink-mute line-through decoration-linha")}>{m.titulo}</span>
                  <span className="block text-sm text-ink-soft">{m.detalhe}</span>
                </span>
              </motion.button>
            );
          })}
        </div>
      </section>

      <Cartao tom="lilas" className="flex gap-3">
        <Lightbulb className="shrink-0 text-lilas-400" />
        <div><p className="text-xs font-extrabold uppercase tracking-[.08em] text-lilas-400">Dica de quem já passou</p><p className="mt-1">{d.dica}</p></div>
      </Cartao>
      {ehHoje && d.dia < 10 && <p className="pb-2 text-center text-sm text-ink-mute">O Dia {d.dia + 1} libera amanhã ✨</p>}
    </>
  );
}
