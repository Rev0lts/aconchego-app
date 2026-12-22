import { comEmoji, Emoji } from "../lib/emoji";
import { createPortal } from "react-dom";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ChevronRight, Lamp, Moon, Music, Play, ShieldCheck, TriangleAlert } from "lucide-react";
import { abrirLuz, abrirSons } from "../lib/sons";
import type { Ctx } from "./AppMae";
import { Bloqueado, Cabecalho, useDiario } from "./comum";
import { CheckinManha, Diagnostico, Escada, Fome, HoraDormir, ICONES, Madrugada, Quarto, Relatorio, Ritual, Sinais, Sonecas, TocadorRitual, useEscada } from "./ferramentas";
import { DESP, PASSOS_RITUAL, RITUAL_PADRAO, abrirMadrugada, checkinsOrdenados, horaDeDormirHoje, hm, min, type Horarios } from "./metodo";
import { DIAS_SEM, isoDe } from "../lib/dados";
import { dur, hhmm, useAgora, useLocal } from "../lib/store";
import { idadeMeses, janelaPara, sessoes, sonoEntre } from "../lib/sono";
import { Botao, Cartao, Folha, Pergunta, cx } from "../ui";

const PASSOS_SETUP = [
  { id: "diag", t: "Entender o sono de hoje", d: "6 perguntas rápidas" },
  { id: "hora", t: "Achar a hora de dormir", d: "O app calcula para você" },
  { id: "ritual", t: "Montar o ritual da noite", d: "A sequência que dá sono" },
];

type Ferr = { id: string; e: string; n: string; d: string; C: (p: { ctx: Ctx; concluir: () => void; feita: boolean }) => JSX.Element };
const FERRS: Ferr[] = [
  { id: "sonecas", e: "☀️", n: "Sonecas do dia", d: "Horários sugeridos para hoje", C: Sonecas },
  { id: "fome", e: "🍼", n: "Fome ou hábito?", d: "Decida na hora, à noite", C: Fome },
  { id: "sinais", e: "👀", n: "Sinais de sono", d: "O momento certo de deitar", C: Sinais },
  { id: "quarto", e: "🛏️", n: "Quarto ideal", d: "Checklist do ambiente", C: Quarto },
  { id: "ritual", e: "🛁", n: "Editar o ritual", d: "Mudar a ordem e os passos", C: Ritual },
  { id: "hora", e: "⏰", n: "Hora de dormir", d: "Recalcular os horários", C: HoraDormir },
  { id: "madru", e: "🌙", n: "Ajustes da madrugada", d: "Tempo de espera antes de entrar", C: Madrugada },
  { id: "diag", e: "🔍", n: "Refazer diagnóstico", d: "Quando algo mudar", C: Diagnostico },
];

export default function Sono({ ctx }: { ctx: Ctx }) {
  const nome = ctx.bebe?.nome ?? "bebê";
  const [setup, setSetup] = useLocal<number>("ac_sono_setup", 0);
  if (ctx.bebe?.gestante) {
    return (
      <>
        <Cabecalho etiqueta="Sono" titulo="Sono do bebê" />
        <div className="space-y-3 px-4">
          <Cartao tom="lilas"><p className="font-semibold">O assistente de sono abre quando o bebê nascer.</p><p className="mt-1 text-sm text-ink-soft">Enquanto isso, os sons e a luz noturna já podem ajudar você a descansar.</p></Cartao>
          <div className="grid grid-cols-2 gap-2.5">
            <Botao variante="claro" onClick={abrirSons}><Music size={18} /> Sons</Botao>
            <Botao variante="claro" onClick={abrirLuz}><Lamp size={18} /> Luz</Botao>
          </div>
        </div>
      </>
    );
  }
  if (!ctx.tem("sono")) {
    return (
      <>
        <Cabecalho etiqueta="Sono" titulo={`O sono de ${nome}`} />
        <div className="px-4"><Bloqueado nome="Assistente de sono" desc="Hora de dormir calculada, escada sem choro e guia da madrugada." url={ctx.checkout("sono")} emoji="🌙" /></div>
      </>
    );
  }
  return (
    <>
      <Cabecalho etiqueta="Assistente de sono" titulo={`O sono de ${nome}`} />
      <div className="px-4">{setup < 3 ? <Configurar ctx={ctx} passo={setup} avancar={() => setSetup(setup + 1)} /> : <Painel ctx={ctx} />}</div>
    </>
  );
}

/* ---------------- Configuração em 3 passos ---------------- */
function Configurar({ ctx, passo, avancar }: { ctx: Ctx; passo: number; avancar: () => void }) {
  const C = [Diagnostico, HoraDormir, Ritual][passo];
  return (
    <div className="space-y-4">
      <Cartao tom="lilas">
        <p className="text-xs font-extrabold uppercase tracking-wider text-ink-soft">Vamos montar o plano de {comEmoji(ctx.bebe?.nome)}</p>
        <p className="mt-1 font-semibold">Três passos, uns 5 minutos. Depois o app te guia todas as noites.</p>
        <div className="mt-4 space-y-2">
          {PASSOS_SETUP.map((p, i) => (
            <div key={p.id} className={cx("flex items-center gap-3 rounded-2xl p-2.5", i === passo && "bg-surface")}>
              <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-extrabold", i < passo ? "bg-salvia-400 text-white" : i === passo ? "bg-rosa-400 text-white" : "bg-surface text-ink-mute")}>{comEmoji(i < passo ? "✓" : i + 1)}</span>
              <div><p className="text-sm font-bold leading-tight">{comEmoji(p.t)}</p><p className="text-xs text-ink-soft">{comEmoji(p.d)}</p></div>
            </div>
          ))}
        </div>
      </Cartao>
      <AnimatePresence mode="wait">
        <motion.div key={passo} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
          <Cartao><C ctx={ctx} concluir={() => { avancar(); window.scrollTo({ top: 0, behavior: "smooth" }); }} feita={false} /></Cartao>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ---------------- Painel diário ---------------- */
function Painel({ ctx }: { ctx: Ctx }) {
  const nome = ctx.bebe?.nome ?? "bebê";
  const agora = useAgora(30000);
  const [horarios] = useLocal<Horarios | null>("ac_horarios", null);
  const [ritual] = useLocal<string[]>("ac_ritual", RITUAL_PADRAO);
  const [degrau] = useLocal<number>("ac_degrau", 0);
  const { ev } = useDiario();
  const { assoc, degraus } = useEscada(ctx);
  const [tocando, setTocando] = useState(false);
  const [aberta, setAberta] = useState<string | null>(null);
  const [mais, setMais] = useLocal<boolean>("ac_sono_mais", false);
  const hd = horaDeDormirHoje(horarios);
  const durRitual = ritual.reduce((a, p) => a + (PASSOS_RITUAL[p]?.min ?? 5), 0);
  const iniRitual = hd ? hm(min(hd.hora) - durRitual) : null;
  const h = new Date(agora).getHours();
  const manha = h >= 5 && h < 12;
  const meses = idadeMeses(ctx.bebe?.nasc);
  const jan = janelaPara(meses ?? 0);
  const problemas = ctx.itens("sono").find((x) => x.tipo === "problemas")?.lista ?? [];
  const seguro = ctx.itens("sono").find((x) => x.tipo === "guia");
  const guia = ctx.itens("sono").filter((x) => x.tipo === "dia").sort((a, b) => a.dia - b.dia);
  const ferr = FERRS.find((f) => f.id === aberta);

  // minutos até começar o ritual
  let falta: number | null = null;
  if (iniRitual) { const d = new Date(agora); const m = d.getHours() * 60 + d.getMinutes(); falta = ((min(iniRitual) - m) % 1440 + 1440) % 1440; }

  return (
    <div className="space-y-5">
      {/* Esta noite */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#5a4d72] via-[#7a5065] to-[#3b3040] p-6 text-white shadow-macia">
        {[...Array(9)].map((_, i) => <span key={i} className="absolute h-1 w-1 animate-[brilha_3s_ease-in-out_infinite] rounded-full bg-white" style={{ left: `${(i * 37) % 95}%`, top: `${(i * 23) % 60}%`, animationDelay: `${i * 0.3}s` }} />)}
        <p className="relative text-xs font-extrabold uppercase tracking-wider opacity-80">Esta noite</p>
        {hd ? (
          <div className="relative mt-1 flex items-end justify-between gap-3">
            <div>
              <p className="font-serif text-6xl font-semibold leading-none">{comEmoji(hd.hora)}</p>
              <p className="mt-2 text-sm opacity-90">Hora de {comEmoji(nome)} estar no berço</p>
            </div>
            <div className="rounded-2xl bg-white/15 px-3 py-2 text-right text-sm backdrop-blur">
              <p className="opacity-80">Ritual às</p><p className="text-xl font-bold">{comEmoji(iniRitual)}</p>
            </div>
          </div>
        ) : <p className="relative mt-1">Calcule a hora de dormir em “Hora de dormir”.</p>}
        {falta !== null && falta < 120 && <p className="relative mt-3 rounded-2xl bg-white/15 px-3 py-2 text-sm font-bold"><Emoji e="✨" /> Faltam {comEmoji(dur(falta))} para começar o ritual</p>}
        {hd && !hd.chegou && <p className="relative mt-2 text-xs opacity-80">A cada 2 noites boas o horário adianta 15 min. Faltam {comEmoji(hd.faltam)} ajuste{comEmoji(hd.faltam === 1 ? "" : "s")} até o horário ideal.</p>}
        <div className="relative mt-4 grid grid-cols-2 gap-2">
          <button onClick={() => setTocando(true)} className="flex items-center justify-center gap-2 rounded-full bg-white py-3 font-extrabold text-ameixa"><Play size={18} fill="currentColor" /> Ritual guiado</button>
          <button onClick={abrirMadrugada} className="flex items-center justify-center gap-2 rounded-full bg-white/20 py-3 font-extrabold"><Moon size={18} /> Acordou</button>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 gap-2.5">
        <motion.button whileTap={{ scale: 0.96 }} onClick={abrirSons} className="flex items-center gap-3 rounded-[22px] bg-lilas-t p-4 text-left"><Music className="text-lilas-400" /><span><span className="block font-bold leading-tight">Sons</span><span className="text-xs text-ink-soft">ruído branco, shhh</span></span></motion.button>
        <motion.button whileTap={{ scale: 0.96 }} onClick={abrirLuz} className="flex items-center gap-3 rounded-[22px] bg-manteiga-t p-4 text-left"><Lamp className="text-manteiga-400" /><span><span className="block font-bold leading-tight">Luz noturna</span><span className="text-xs text-ink-soft">tela quente e fraca</span></span></motion.button>
      </div>

      {manha && <CheckinManha nome={nome} />}

      {/* Escada */}
      <button onClick={() => setAberta("escada")} className="block w-full text-left">
        <Cartao tom="rosa">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold uppercase tracking-wider text-ink-soft">Escada da autonomia</p>
            <ChevronRight size={18} className="text-ink-mute" />
          </div>
          {degraus ? (
            <>
              <div className="mt-2 flex items-center gap-3">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-surface text-3xl">{comEmoji(ICONES[assoc]?.[degrau] ?? "🌙")}</span>
                <div><p className="text-sm text-ink-soft">Degrau {comEmoji(degrau + 1)} de {comEmoji(degraus.length)}</p><p className="text-lg font-semibold leading-tight">{comEmoji(degraus[degrau]?.titulo)}</p></div>
              </div>
              <div className="mt-3 flex items-end gap-1">
                {degraus.map((_, i) => <div key={i} className={cx("flex-1 rounded-md", i <= degrau ? "bg-rosa-400" : "bg-surface")} style={{ height: 8 + i * 5 }} />)}
              </div>
              <p className="mt-3 text-sm"><b>Hoje à noite:</b> {comEmoji(degraus[degrau]?.como)}</p>
            </>
          ) : <p className="mt-2 text-sm">{comEmoji(nome)} já dorme sozinho no berço. A escada fica para quando precisar. Foque no horário e nas sonecas.</p>}
        </Cartao>
      </button>

      <Semana ev={ev} />

      <button onClick={() => setMais(!mais)} className="flex w-full items-center justify-between rounded-[22px] bg-surface px-5 py-4 font-bold shadow-macia">
        <span>Ferramentas, dúvidas e guias</span><ChevronDown size={20} className={cx("text-ink-mute transition-transform", mais && "rotate-180")} />
      </button>
      {mais && (<>
      {/* Janela */}
      <Cartao tom="azul" className="flex items-center gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-surface text-2xl"><Emoji e="⏳" /></span>
        <div className="text-sm"><p className="font-bold">Janela acordado para a idade: {comEmoji(dur(jan.de))} a {comEmoji(dur(jan.a))}</p><p className="text-ink-soft">{comEmoji((() => { const s = sessoes(ev).at(-1); return s && !s[2] ? `Acordou às ${hhmm(s[1])}. Comece a soneca perto de ${hhmm(s[1] + jan.de * 6e4)}.` : "Registre os sonos no botão + para ver a previsão."; })())}</p></div>
      </Cartao>

      {/* Ferramentas */}
      <section>
        <h2 className="mb-2.5 px-1 text-xl font-semibold">Ferramentas</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {[{ id: "relatorio", e: "📈", n: "Relatório", d: "Como as noites evoluíram" } as Pick<Ferr, "id" | "e" | "n" | "d">, ...FERRS].map((f) => (
            <motion.button key={f.id} whileTap={{ scale: 0.96 }} onClick={() => setAberta(f.id)} className="rounded-[22px] bg-surface p-4 text-left shadow-macia">
              <span className="text-2xl">{comEmoji(f.e)}</span><p className="mt-1.5 font-bold leading-tight">{comEmoji(f.n)}</p><p className="mt-0.5 text-xs text-ink-soft">{comEmoji(f.d)}</p>
            </motion.button>
          ))}
        </div>
      </section>

      {/* Situações difíceis */}
      {problemas.length > 0 && (
        <button onClick={() => setAberta("problemas")} className="block w-full text-left">
          <Cartao tom="manteiga" className="flex items-center gap-3"><span className="text-2xl"><Emoji e="🆘" /></span><div className="flex-1"><p className="font-bold">E se acontecer…</p><p className="text-sm text-ink-soft">{comEmoji(problemas.length)} situações difíceis: dentes, doença, fase dos 4 meses, viagem</p></div><ChevronRight size={18} className="text-ink-mute" /></Cartao>
        </button>
      )}

      {/* Guia */}
      {guia.length > 0 && (
        <section>
          <h2 className="mb-1 px-1 text-xl font-semibold">Entenda o método</h2>
          <p className="mb-2.5 px-1 text-sm text-ink-soft">Leituras de 1 minuto, quando quiser.</p>
          <div className="sem-barra -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
            {guia.map((g: any) => (
              <motion.button key={g.dia} whileTap={{ scale: 0.97 }} onClick={() => setAberta(`guia-${g.dia}`)} className="w-44 shrink-0 rounded-[22px] bg-gradient-to-br from-manteiga-100 to-rosa-100 p-4 text-left text-ameixa">
                <span className="text-2xl">{comEmoji(g.cards?.[0]?.emoji)}</span><p className="mt-2 font-bold leading-tight">{comEmoji(g.titulo)}</p><p className="mt-1 text-xs opacity-80">{comEmoji(g.cards?.length)} cartões</p>
              </motion.button>
            ))}
          </div>
        </section>
      )}

      {seguro && (
        <button onClick={() => setAberta("seguro")} className="block w-full text-left">
          <Cartao tom="salvia" className="flex items-center gap-3"><ShieldCheck className="shrink-0 text-salvia-400" /><p className="flex-1 font-bold">Sono seguro: as regras de ouro</p><ChevronRight size={18} className="text-ink-mute" /></Cartao>
        </button>
      )}
      </>)}
      <p className="pb-2 text-center text-xs text-ink-mute">O Aconchego não substitui o pediatra. Febre, falta de ar ou perda de peso: procure atendimento.</p>

      {comEmoji(createPortal(<AnimatePresence>{tocando && <TocadorRitual passos={ritual} fechar={() => setTocando(false)} />}</AnimatePresence>, document.body))}
      <Folha aberta={!!aberta} fechar={() => setAberta(null)}>
        {aberta === "escada" && <Escada ctx={ctx} concluir={() => setAberta(null)} feita />}
        {aberta === "relatorio" && <Relatorio ctx={ctx} concluir={() => setAberta(null)} feita />}
        {ferr && <ferr.C ctx={ctx} concluir={() => setAberta(null)} feita />}
        {comEmoji(aberta?.startsWith("guia-") && (() => {
          const g = guia.find((x: any) => `guia-${x.dia}` === aberta);
          return g && (
            <div className="space-y-3">
              <h2 className="text-2xl font-semibold">{comEmoji(g.titulo)}</h2><p className="text-ink-soft">{comEmoji(g.subtitulo)}</p>
              {g.cards.map((c: any) => <Cartao key={c.titulo} className="!bg-surface-2"><p className="text-2xl">{comEmoji(c.emoji)}</p><p className="mt-1 font-bold">{comEmoji(c.titulo)}</p><p className="mt-1 text-sm text-ink-soft">{comEmoji(c.texto)}</p></Cartao>)}
            </div>
          );
        })())}
        {aberta === "problemas" && (
          <div className="space-y-2"><h2 className="mb-2 text-2xl font-semibold">E se acontecer…</h2>{problemas.map((p: any) => <Pergunta key={p.titulo} q={p.titulo}><p>{comEmoji(p.texto)}</p></Pergunta>)}</div>
        )}
        {aberta === "seguro" && seguro && (
          <div className="space-y-3">
            <h2 className="text-2xl font-semibold">{comEmoji(seguro.titulo)}</h2><p className="text-ink-soft">{comEmoji(seguro.texto?.[0])}</p>
            <ul className="space-y-2">{seguro.lista?.map((l: string) => <li key={l} className="flex gap-2 rounded-2xl bg-salvia-t p-3 text-sm"><span>✓</span>{comEmoji(l)}</li>)}</ul>
            <Cartao tom="manteiga" className="flex gap-3"><TriangleAlert className="shrink-0 text-manteiga-400" /><p className="text-sm">{comEmoji(seguro.alerta)}</p></Cartao>
          </div>
        )}
      </Folha>
    </div>
  );
}

/* ---------------- Gráfico da semana ---------------- */
function Semana({ ev }: { ev: ReturnType<typeof useDiario>["ev"] }) {
  const cs = Object.fromEntries(checkinsOrdenados());
  const dias = Array.from({ length: 7 }, (_, k) => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 6 + k);
    const ini = d.getTime() - 4 * 36e5, fim = ini + 864e5; // de 20h da véspera até 20h
    return { d, iso: isoDe(d), total: sonoEntre(ev, ini, fim), c: cs[isoDe(d)] };
  });
  const max = Math.max(14 * 60, ...dias.map((x) => x.total));
  const temDados = dias.some((x) => x.total > 0 || x.c);
  return (
    <Cartao>
      <p className="text-xs font-extrabold uppercase tracking-wider text-ink-soft">Últimos 7 dias</p>
      {temDados ? (
        <>
          <div className="mt-3 flex h-32 items-end gap-2">
            {dias.map((x, i) => (
              <div key={x.iso} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[10px] font-bold text-ink-mute">{comEmoji(x.total ? dur(x.total).replace(" min", "") : "")}</span>
                <motion.div initial={{ height: 0 }} animate={{ height: `${Math.max(4, (x.total / max) * 88)}px` }} transition={{ delay: i * 0.05 }} className={cx("w-full rounded-t-xl", i === 6 ? "bg-rosa-400" : "bg-lilas-200")} />
              </div>
            ))}
          </div>
          <div className="mt-1 flex gap-2">{dias.map((x) => <span key={x.iso} className="flex-1 text-center text-[11px] font-bold text-ink-soft">{comEmoji(DIAS_SEM[x.d.getDay()])}</span>)}</div>
          <div className="mt-1 flex gap-2">{dias.map((x) => <span key={x.iso} title={x.c ? `${DESP[x.c.desp]} despertares` : ""} className="flex-1 text-center text-xs">{comEmoji(x.c ? ["🌟", "🌙", "🌙", "😵", "😵"][x.c.desp] : "·")}</span>)}</div>
          <p className="mt-2 text-xs text-ink-soft">Barras: horas de sono registradas. Ícones: despertares no check-in da manhã (<Emoji e="🌟" /> nenhum).</p>
        </>
      ) : <p className="mt-2 text-sm text-ink-soft">Registre os sonos no botão + e faça o check-in da manhã: aqui aparece a evolução da semana.</p>}
    </Cartao>
  );
}
