import { comEmoji } from "../lib/emoji";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, HeartPulse, Moon, Smile, Utensils } from "lucide-react";
import type { Ctx } from "./AppMae";
import { Bloqueado, Cabecalho } from "./comum";
import { useLocal } from "../lib/store";
import { idadeMeses } from "../lib/sono";
import { Cartao, cx } from "../ui";
import { Emoji } from "../lib/emoji";

export default function Fases({ ctx }: { ctx: Ctx }) {
  const bebe = ctx.bebe!;
  const meses = idadeMeses(bebe.nasc);
  const passou12 = meses !== null && meses >= 12;
  const atual = meses === null || passou12 ? null : Math.min(12, Math.max(1, Math.floor(meses) + 1));
  const [mes, setMes] = useState(atual ?? (passou12 ? 12 : 1));
  const [vistos, setVistos] = useLocal<Record<string, boolean>>("ac_marcos", {});
  const trilho = useRef<HTMLDivElement>(null);
  useEffect(() => { trilho.current?.querySelector("[data-on='1']")?.scrollIntoView({ inline: "center", block: "nearest" }); }, [mes]);

  if (!ctx.tem("fases"))
    return (
      <>
        <Cabecalho etiqueta="Guia das Fases" titulo="Mês a mês" />
        <div className="px-4">
          <Bloqueado nome="Guia das Fases 0 a 12 meses" desc={`Um cartão por mês com o que esperar de ${bebe.nome}: sono, alimentação, comportamento, marcos e quando falar com o pediatra.`} url={ctx.checkout("fases")} emoji="🌱" />
        </div>
      </>
    );

  const intro = ctx.itens("fases").find((x) => x.tipo === "intro");
  const fases = ctx.itens("fases").filter((x) => x.tipo === "fase");
  const f = fases.find((x) => x.mes === mes);
  const blocos = [
    { t: "Sono", v: f.sono, Ic: Moon, bg: "bg-azul-t", cor: "text-azul-400" },
    { t: "Alimentação", v: f.alimentacao, Ic: Utensils, bg: "bg-manteiga-t", cor: "text-manteiga-400" },
    { t: "Comportamento", v: f.comportamento, Ic: Smile, bg: "bg-rosa-t", cor: "text-rosa-400" },
  ];

  return (
    <>
      <Cabecalho etiqueta="Guia das Fases" titulo={`${bebe.nome}, mês a mês`} />
      {passou12 && (
        <div className="mb-3 space-y-3 px-4">
          <div className="rounded-[28px] bg-gradient-to-br from-salvia-t via-azul-t to-lilas-t p-5 text-ink">
            <p className="text-[12px] font-extrabold text-ink-soft">{comEmoji(bebe.nome)} já passou do 1º aniversário <Emoji e="🎈" /></p>
            <h2 className="mt-1 text-[1.4rem] font-semibold leading-tight">Depois do primeiro ano</h2>
            <p className="mt-2 text-[15px] leading-relaxed">Este guia cobre de 0 a 12 meses, e os cartões abaixo continuam ótimos para relembrar. Daqui para frente, o que costuma acontecer até os 2 anos:</p>
          </div>
          {[
            { t: "Sono", v: "De 11 a 14 horas por dia. Entre 12 e 18 meses, as duas sonecas costumam virar uma só, depois do almoço. Ritual e horário fixos continuam fazendo diferença.", Ic: Moon, bg: "bg-azul-t", cor: "text-azul-400" },
            { t: "Alimentação", v: "Come a comida da família, em pedaços, e quer comer sozinho. É normal o apetite variar de um dia para o outro.", Ic: Utensils, bg: "bg-manteiga-t", cor: "text-manteiga-400" },
            { t: "Comportamento", v: "Anda, sobe em tudo, imita os adultos e fala as primeiras palavras. As birras aparecem: são o jeito dele de lidar com o que ainda não sabe dizer.", Ic: Smile, bg: "bg-rosa-t", cor: "text-rosa-400" },
          ].map(({ t, v, Ic, bg, cor }) => (
            <div key={t} className={cx("flex gap-3 rounded-[24px] p-4", bg)}>
              <div className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-surface", cor)}><Ic size={20} /></div>
              <div><p className="text-xs font-extrabold uppercase tracking-[.06em] text-ink-soft">{t}</p><p className="mt-0.5">{v}</p></div>
            </div>
          ))}
          <Cartao tom="manteiga" className="flex gap-3">
            <HeartPulse className="shrink-0 text-rosa-400" />
            <p className="text-sm"><b>Quando falar com o pediatra:</b> se aos 18 meses ainda não anda, não fala nenhuma palavra ou não aponta para mostrar algo, ou se perder habilidades que já tinha.</p>
          </Cartao>
          <p className="pt-2 text-[13px] font-extrabold text-ink-soft">Relembrar o primeiro ano, mês a mês</p>
        </div>
      )}
      <div ref={trilho} className="sem-barra flex gap-2 overflow-x-auto px-4 pb-4">
        {fases.map((x) => (
          <motion.button key={x.mes} data-on={x.mes === mes ? "1" : "0"} whileTap={{ scale: 0.93 }} onClick={() => setMes(x.mes)}
            className={cx("shrink-0 rounded-full border px-4 py-2 text-sm font-extrabold", x.mes === mes ? "border-rosa-400 bg-rosa-t" : "border-linha bg-surface text-ink-soft")}>
            {comEmoji(x.mes === atual && "● ")}{x.mes - 1}–{x.mes} {x.mes === 1 ? "mês" : "meses"}
          </motion.button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={mes} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} className="space-y-3 px-4">
          <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-lilas-t via-rosa-t to-azul-t p-6 text-ink">
            <span className="text-[11px] font-extrabold uppercase tracking-[.08em] text-lilas-400">{mes === atual ? mes === 1 ? "Primeiro mês de vida" : `${mes - 1} ${mes - 1 === 1 ? "mês completo" : "meses completos"} · vivendo o ${mes}º mês` : `${mes}º mês · de ${mes - 1} a ${mes} ${mes === 1 ? "mês" : "meses"}`}</span>
            <h2 className="mt-1 text-[1.7rem] font-semibold leading-tight">{comEmoji(f.titulo)}</h2>
            <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-surface/40" />
          </div>
          {blocos.map(({ t, v, Ic, bg, cor }) => (
            <div key={t} className={cx("flex gap-3 rounded-[24px] p-4", bg)}>
              <div className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-surface", cor)}><Ic size={20} /></div>
              <div><p className="text-xs font-extrabold uppercase tracking-[.06em] text-ink-soft">{comEmoji(t)}</p><p className="mt-0.5">{comEmoji(v)}</p></div>
            </div>
          ))}
          <Cartao>
            <h3 className="text-lg font-semibold">Marcos esperados</h3>
            <p className="text-sm text-ink-soft">Toque nos que você já viu {comEmoji(bebe.nome)} fazer.</p>
            <div className="mt-3 space-y-2">
              {f.marcos.map((m: string, i: number) => {
                const k = `${mes}-${i}`, ok = !!vistos[k];
                return (
                  <motion.button key={k} whileTap={{ scale: 0.98 }} onClick={() => setVistos({ ...vistos, [k]: !ok })}
                    className={cx("flex w-full items-center gap-3 rounded-2xl border p-3 text-left", ok ? "border-transparent bg-salvia-t" : "border-linha")}>
                    <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-full border-2", ok ? "border-salvia-400 bg-salvia-400 text-white" : "border-linha")}>{ok && <Check size={14} strokeWidth={3.5} />}</span>
                    {comEmoji(m)}
                  </motion.button>
                );
              })}
            </div>
          </Cartao>
          <Cartao tom="manteiga" className="flex gap-3">
            <HeartPulse className="shrink-0 text-rosa-400" />
            <div><p className="font-bold">Quando falar com o pediatra</p><p className="mt-1 text-sm">{comEmoji(f.alerta)}</p></div>
          </Cartao>
          <p className="px-2 pb-2 text-center text-xs text-ink-mute">{comEmoji(intro?.texto?.[1])}</p>
        </motion.div>
      </AnimatePresence>
    </>
  );
}
