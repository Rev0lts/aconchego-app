import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Lightbulb, Lock, RotateCcw, ShieldCheck, TriangleAlert } from "lucide-react";
import type { Ctx } from "./AppMae";
import { Bloqueado, Cabecalho, diaAtual } from "./comum";
import { hojeISO, ls, useLocal } from "../lib/store";
import { idadeMeses } from "../lib/sono";
import { Botao, Cartao, Confete, cx, useToast } from "../ui";

export default function Plano({ ctx }: { ctx: Ctx }) {
  const toast = useToast();
  const [passos, setPassos] = useLocal<Record<number, number[]>>("ac_passos", {});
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

  const dias = ctx.itens("sono").filter((x) => x.tipo === "dia");
  const intro = ctx.itens("sono").find((x) => x.tipo === "intro");
  const seguro = ctx.itens("sono").find((x) => x.tipo === "guia");
  const meses = idadeMeses(ctx.bebe?.nasc);
  const d = dias.find((x) => x.dia === visto);
  const marc = passos[visto] || [];
  const ok = (n: number) => (passos[n] || []).length >= (dias.find((x) => x.dia === n)?.passos.length ?? 99);
  const total = dias.filter((x) => ok(x.dia)).length;

  function marcar(i: number) {
    const arr = passos[visto] || [];
    const novo = arr.includes(i) ? arr.filter((x) => x !== i) : [...arr, i];
    setPassos({ ...passos, [visto]: novo });
    if (d && novo.length === d.passos.length && arr.length !== d.passos.length) {
      setFesta(true);
      toast(`Dia ${visto} concluído 🎉`);
      setTimeout(() => setFesta(false), 2600);
    }
  }

  return (
    <>
      <Confete ativo={festa} />
      <Cabecalho etiqueta="Plano Sono Tranquilo" titulo={`${total} de 10 dias concluídos`}>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-linha">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-rosa-300 to-rosa-400" initial={{ width: 0 }} animate={{ width: `${total * 10}%` }} transition={{ duration: 0.8 }} />
        </div>
      </Cabecalho>

      <div className="sem-barra flex gap-2 overflow-x-auto px-4 pb-4 pt-1">
        <motion.button whileTap={{ scale: 0.92 }} onClick={() => setVisto(0)}
          className={cx("grid h-[62px] w-[54px] shrink-0 place-items-center rounded-[20px] border-2", visto === 0 ? "border-rosa-400 bg-rosa-t" : "border-linha bg-surface")}>
          <ShieldCheck size={22} className="text-salvia-400" />
        </motion.button>
        {dias.map((x) => {
          const trava = x.dia > atual, feito = ok(x.dia);
          return (
            <motion.button
              key={x.dia} whileTap={{ scale: 0.92 }}
              onClick={() => (trava ? toast(`O Dia ${x.dia} libera em ${x.dia - atual} dia${x.dia - atual > 1 ? "s" : ""}`) : setVisto(x.dia))}
              className={cx(
                "flex h-[62px] w-[54px] shrink-0 flex-col items-center justify-center rounded-[20px] border-2 font-extrabold",
                visto === x.dia ? "border-rosa-400 bg-rosa-t" : feito ? "border-transparent bg-salvia-200 text-salvia-600" : "border-linha bg-surface",
                trava && "opacity-45",
              )}
            >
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
                <h2 className="text-2xl font-semibold">{seguro.titulo}</h2>
                <p className="mt-1 text-ink-soft">{seguro.texto[0]}</p>
                <ul className="mt-4 space-y-3">
                  {seguro.lista.map((l: string, i: number) => (
                    <li key={i} className="flex gap-3"><span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-salvia-200 text-salvia-600"><Check size={12} strokeWidth={3} /></span>{l}</li>
                  ))}
                </ul>
              </Cartao>
              <Cartao tom="manteiga" className="flex gap-3"><TriangleAlert className="shrink-0 text-manteiga-400" /><p className="text-sm">{seguro.alerta}</p></Cartao>
              <Cartao tom="rosa">
                <h3 className="text-lg font-semibold">Sobre o plano</h3>
                {intro.texto.map((t: string, i: number) => <p key={i} className="mt-2 text-sm">{t}</p>)}
                <p className="mt-2 text-sm text-ink-soft">{intro.idade}</p>
                <Botao variante="claro" className="mt-4 !py-2.5 text-sm" onClick={() => {
                  if (confirm("Recomeçar o plano a partir de hoje? O diário não será apagado.")) {
                    ls.set("ac_inicio", hojeISO()); setPassos({}); setVisto(1); toast("Plano recomeçado");
                  }
                }}><RotateCcw size={16} /> Recomeçar do Dia 1</Botao>
              </Cartao>
            </>
          ) : d ? (
            <>
              <Cartao>
                <span className="text-[11px] font-extrabold uppercase tracking-[.08em] text-rosa-600 noite:text-rosa-300">Dia {d.dia} de 10</span>
                <h2 className="mt-1 text-[1.6rem] font-semibold leading-tight">{d.titulo}</h2>
                <p className="mt-2 font-bold">{d.objetivo}</p>
                <p className="mt-2 text-ink-soft">{d.porque}</p>
                {d.so_4m && meses !== null && meses < 4 && (
                  <div className="mt-4 flex gap-3 rounded-2xl bg-manteiga-t p-4 text-sm">
                    <TriangleAlert size={20} className="shrink-0 text-manteiga-400" />
                    {ctx.bebe?.nome} tem menos de 4 meses. Por enquanto, pule este dia e continue com ritual, janelas e ambiente.
                  </div>
                )}
                <div className="mt-5 space-y-2.5">
                  {d.passos.map((p: string, i: number) => {
                    const feito = marc.includes(i);
                    return (
                      <motion.button
                        key={i} layout whileTap={{ scale: 0.98 }} onClick={() => marcar(i)}
                        className={cx("flex w-full items-start gap-3 rounded-2xl border-2 p-4 text-left transition-colors", feito ? "border-transparent bg-salvia-t" : "border-linha bg-surface")}
                      >
                        <motion.span
                          animate={{ scale: feito ? [1, 1.25, 1] : 1 }}
                          className={cx("mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2", feito ? "border-salvia-400 bg-salvia-400 text-white" : "border-linha")}
                        >
                          {feito && <Check size={14} strokeWidth={3.5} />}
                        </motion.span>
                        <span className={cx(feito && "text-ink-mute line-through decoration-linha")}>{p}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </Cartao>
              <Cartao tom="salvia" className="flex gap-3">
                <Lightbulb className="shrink-0 text-salvia-400" />
                <div><p className="text-xs font-extrabold uppercase tracking-[.08em] text-salvia-600 noite:text-salvia-200">Dica</p><p className="mt-1">{d.dica}</p></div>
              </Cartao>
              {d.dia === atual && d.dia < 10 && <p className="pb-2 text-center text-sm text-ink-mute">O Dia {d.dia + 1} libera amanhã ✨</p>}
            </>
          ) : null}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
