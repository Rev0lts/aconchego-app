import { SaltoPlano } from "./Salto";
import { Colica } from "./Colica";
import { confirmar } from "../ui";
import { CampoHora } from "../campos";
import { useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight, BarChart3, BookOpen, Check, ChevronRight, Clock, Eye, Footprints, Home as Casa, Lamp, Milk, Moon, MoonStar, Music, Play,
  RotateCcw, ShieldCheck, Sparkles, Stethoscope, Sun, Undo2, type LucideIcon,
} from "lucide-react";
import type { Ctx } from "./AppMae";
import { Bloqueado } from "./comum";
import { CheckinManha, Diagnostico, Escada, Fome, Madrugada, Quarto, Relatorio, Ritual, Sinais, Sonecas, TocadorRitual, useEscada } from "./ferramentas";
import { DESP, PASSOS_RITUAL, PRINCIPAL, RITUAL_PADRAO, abrirMadrugada, checkinsOrdenados, horaDeDormirHoje, bercoHojeAjustado, hm, min, type Assoc, type Diag, type Horarios } from "./metodo";
import { AULAS, type Aula } from "../lib/aulas";
import { montarDia, noites, type Bloco } from "../lib/rotina";
import { abrirLuz, abrirSons } from "../lib/sons";
import { dur, hhmm, hojeISO, ls, useAgora, useLocal } from "../lib/store";
import { idadeMeses, type Evento } from "../lib/sono";
import { Botao, Estrela, Folha, Pergunta, cx, useToast } from "../ui";
import { Emoji } from "../lib/emoji";

const SERIF = "font-serif";

/* =============================== Entrada =============================== */
export default function Sono({ ctx }: { ctx: Ctx }) {
  const [setup] = useLocal<number>("ac_sono_setup", 0);
  const [horarios] = useLocal<Horarios | null>("ac_horarios", null);
  const nome = ctx.bebe?.nome || "o bebê";
  if (ctx.bebe?.gestante) {
    return (
      <Pagina>
        <p className="inline-block rounded-full bg-lilas-t px-3 py-1 text-[12px] font-extrabold text-rosa-600">Sono</p>
        <h1 className="mt-1 text-[2.6rem] leading-[1.02]">O programa de sono começa quando o bebê nascer.</h1>
        <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">Até lá, os sons e a luz noturna já ajudam você a descansar melhor.</p>
        <div className="mt-6 flex gap-2"><Botao variante="contorno" onClick={abrirSons}><Music size={18} /> Sons</Botao><Botao variante="contorno" onClick={abrirLuz}><Lamp size={18} /> Luz noturna</Botao></div>
      </Pagina>
    );
  }
  if (!ctx.tem("sono")) {
    return <Pagina><h1 className="mb-5 text-[2.6rem] leading-[1.02]">O sono de {nome}</h1><Bloqueado nome="Programa de sono" desc="Rotina do dia calculada, hora de dormir mais cedo e o método em capítulos." url={ctx.checkout("sono")} emoji="🌙" /></Pagina>;
  }
  return setup < 3 || !horarios ? <Configurar ctx={ctx} /> : <Programa ctx={ctx} />;
}

function Pagina({ children }: { children: React.ReactNode }) {
  return <div className="px-5 pb-8 pt-[calc(22px+env(safe-area-inset-top))]">{children}</div>;
}

/* =============================== Configuração =============================== */
const ACORDAR = ["05:30", "06:00", "06:30", "07:00", "07:30", "08:00", "08:30", "09:00", "09:30"];
const DORME = ["19:00", "19:30", "20:00", "20:30", "21:00", "21:30", "22:00", "22:30", "23:00", "23:30", "00:00", "00:30"];
const ASSOC: { id: Assoc; t: string; d: string }[] = [
  { id: "peito", t: "Mamando", d: "no peito ou na mamadeira" },
  { id: "colo", t: "No colo", d: "ninando ou embalando nos braços" },
  { id: "movimento", t: "Em movimento", d: "carrinho, carro ou bola de pilates" },
  { id: "nenhuma", t: "Sozinho no berço", d: "já dorme sem ajuda" },
];

function Configurar({ ctx }: { ctx: Ctx }) {
  const nome = ctx.bebe?.nome || "o bebê";
  const meses = idadeMeses(ctx.bebe?.nasc) ?? 6;
  const [passo, setPasso] = useState(0);
  const [acordar, setAcordar] = useState("07:00");
  const [dorme, setDorme] = useState("21:30");
  const [assoc, setAssoc] = useState<Assoc | null>(null);
  const [principal, setPrincipal] = useState<number | null>(null);
  const alvoIdade = meses < 4 ? null : meses < 12 ? "19:30" : "20:00";
  const dormeM = min(dorme) < 12 * 60 ? min(dorme) + 1440 : min(dorme);
  const alvo = !alvoIdade || dormeM <= min(alvoIdade) ? dorme : alvoIdade;
  const ajustes = alvoIdade ? Math.max(0, Math.round((dormeM - min(alvo)) / 15)) : 0;
  const total = 4;
  const hojeReal = montarDia({ agora: Date.now(), meses, ev: ls.get<Evento[]>("ac_diario", []), acordarPlanejado: acordar, dormirPlanejado: dorme, ritualMin: 25, inicioT: Date.now() });
  const usarHoje = hojeReal.situacao.tipo === "dia" && Date.now() < hojeReal.berco - 30 * 6e4;
  const previa = usarHoje ? hojeReal : previaDia(meses, acordar, dorme);
  const voltar = () => setPasso((p) => Math.max(0, p - 1));

  const comecar = () => {
    ls.set("ac_horarios", { acordar, dormeReal: dorme, alvo, inicio: hojeISO(), inicioT: Date.now() } satisfies Horarios);
    ls.set("ac_diag", { assoc: assoc ?? "colo", principal: principal ?? 0, lat: 1, desp: 2, data: hojeISO() } satisfies Diag);
    // a resposta da pergunta 3 já é o ponto de partida da escada
    ls.set("ac_degrau", 0); ls.set("ac_degrau_desde", hojeISO());
    if (!localStorage.getItem("ac_ritual")) ls.set("ac_ritual", RITUAL_PADRAO);
    ls.set("ac_sono_aba", "Rotina");
    ls.set("ac_sono_setup", 3);
  };

  const opcoes = (itens: string[], valor: string, set: (v: string) => void) => (
    <div className="mt-8 grid grid-cols-3 gap-2">
      {itens.map((x) => (
        <button key={x} onClick={() => { set(x); setTimeout(() => setPasso((p) => p + 1), 180); }}
          className={cx("rounded-[20px] py-4 text-[19px] font-extrabold tabular-nums shadow-macia transition-colors", valor === x ? "bg-rosa-400 text-white noite:text-[#17142b]" : "bg-surface")}>{x}</button>
      ))}
    </div>
  );
  const lista = <T,>(itens: { id: T; t: string; d?: string }[], valor: T | null, set: (v: T) => void) => (
    <div className="mt-6 space-y-2.5">
      {itens.map((a) => (
        <button key={String(a.id)} onClick={() => { set(a.id); setTimeout(() => setPasso((p) => p + 1), 180); }} className={cx("flex w-full items-center gap-4 rounded-[22px] bg-surface p-4 text-left shadow-macia", valor === a.id && "ring-2 ring-rosa-300")}>
          <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-full border", valor === a.id ? "border-rosa-400 bg-rosa-400 text-white" : "border-linha")}>{valor === a.id && <Check size={14} />}</span>
          <span><span className="block text-[17px] font-bold">{a.t}</span>{a.d && <span className="text-[15px] text-ink-mute">{a.d}</span>}</span>
        </button>
      ))}
    </div>
  );

  return (
    <Pagina>
      <div className="flex items-center gap-3">
        {passo > 0 && <button onClick={voltar} className="rounded-full bg-surface px-3 py-1.5 text-[14px] font-bold text-ink-soft shadow-macia">Voltar</button>}
        {passo > 0 && <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2"><motion.div className="h-full rounded-full bg-gradient-to-r from-rosa-300 to-azul-400" animate={{ width: `${(Math.min(passo, total) / total) * 100}%` }} /></div>}
        {passo > 0 && <span className="text-[13px] font-bold tabular-nums text-ink-mute">{passo <= total ? `${passo} de ${total}` : "Seu plano ✨"}</span>}
      </div>
      <AnimatePresence mode="wait">
        <motion.section key={passo} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }} className="pt-10">
          {passo === 0 && (
            <>
              <Emoji e="🌙" className="!block !h-16 !w-16" />
              <p className="mt-3 inline-block rounded-full bg-lilas-t px-3 py-1 text-[12px] font-extrabold text-rosa-600">Programa de sono</p>
              <h1 className="mt-2 text-[2.3rem] leading-[1.08]">Vamos montar a rotina de {nome}.</h1>
              <p className="mt-5 max-w-[34ch] text-[17px] leading-relaxed text-ink-soft">Quatro perguntas, um minuto. Depois o app calcula o dia inteiro de {nome}: hora de acordar, sonecas, ritual e uma hora de dormir mais cedo, ajustada noite após noite.</p>
              <ul className="mt-6 space-y-2.5">
                {([["🗓️", "A rotina de hoje, que se refaz a cada sono registrado"], ["📖", "Nove capítulos curtos para entender o método"], ["🪜", "Uma escada para ele dormir sem depender de você, sem choro sozinho"]] as const).map(([e, t]) => (
                  <li key={t} className="flex items-center gap-3 rounded-[20px] bg-surface p-4 text-[16px] font-semibold shadow-macia"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-lilas-t"><Emoji e={e} className="!h-6 !w-6" /></span>{t}</li>
                ))}
              </ul>
              <Botao className="mt-8 w-full text-[17px]" onClick={() => setPasso(1)}>Começar <ArrowRight size={18} /></Botao>
            </>
          )}
          {passo === 1 && (<><Titulo k="Pergunta 1 de 4" t={`A que horas ${nome} costuma acordar de manhã?`} d="Escolha o horário mais comum. Esse horário vai ancorar o dia." />{opcoes(ACORDAR, acordar, setAcordar)}</>)}
          {passo === 2 && (<><Titulo k="Pergunta 2 de 4" t={`E a que horas ${nome} pega no sono à noite, hoje?`} d="A hora em que ele realmente dorme, não a hora em que você começa a tentar." />{opcoes(DORME, dorme, setDorme)}</>)}
          {passo === 3 && (<><Titulo k="Pergunta 3 de 4" t={`Como ${nome} pega no sono hoje?`} d="Sem certo ou errado. Isso define o primeiro degrau da escada." />{lista(ASSOC, assoc, setAssoc)}</>)}
          {passo === 4 && (<><Titulo k="Pergunta 4 de 4" t="O que mais cansa vocês hoje?" d="Vamos começar por aí." />{lista(PRINCIPAL.map((t, i) => ({ id: i, t })), principal, setPrincipal)}</>)}
          {passo === 5 && (
            <>
              <p className="inline-block rounded-full bg-lilas-t px-3 py-1 text-[12px] font-extrabold text-rosa-600">O plano de {nome}</p>
              <h1 className="mt-2 text-[2.2rem] leading-[1.1]">{alvoIdade ? `${nome} vai dormir às ${alvo}.` : meses < 2 ? `Nas primeiras semanas, a noite de ${nome} começa no sono mais longo, entre 20h e 23h.` : `${usarHoje ? "Hoje, a" : "Amanhã, a"} noite de ${nome} deve começar por volta das ${hhmm(previa.berco)}.`}</h1>
              <p className="mt-5 text-[17px] leading-relaxed text-ink-soft">
                {!alvoIdade ? `Antes dos 4 meses o relógio do bebê ainda está se formando, então não forçamos horário. O app segue as janelas de sono: o tempo acordado entre um sono e outro é de no máximo ${dur(previa.janelaMax)}, e a rotina se ajusta a cada soneca registrada.`
                  : ajustes === 0 ? `${nome} já dorme num ótimo horário. O plano vai manter esse ritmo e organizar as sonecas.`
                  : `Hoje começamos às ${dorme}. A cada 2 noites em que ${nome} pegar no sono em até 15 minutos, o app antecipa 15 minutos. São ${ajustes} ajustes até ${alvo}, ${prazo(ajustes)} se as noites forem boas.`}
              </p>
              <PrevisaoDia meses={meses} acordar={acordar} dormir={dorme} blocos={previa.blocos.filter((b) => b.estado !== "passou" && !(b.tipo === "acordar" && b.estimado))} titulo={usarHoje ? "O resto de hoje" : "O plano de amanhã"} />
              <Botao className="mt-8 w-full text-[17px]" onClick={comecar}>Começar o plano hoje</Botao>
            </>
          )}
        </motion.section>
      </AnimatePresence>
    </Pagina>
  );
}

function Titulo({ k, t, d }: { k: string; t: string; d: string }) {
  return (<><p className="inline-block rounded-full bg-lilas-t px-3 py-1 text-[12px] font-extrabold text-rosa-600">{k}</p><h1 className="mt-3 text-[2rem] leading-[1.12]">{t}</h1><p className="mt-3 text-[16px] leading-relaxed text-ink-soft">{d}</p></>);
}

/** O dia "ideal", sem nenhum registro: usado para mostrar o plano antes de começar e o plano de amanhã. */
function previaDia(meses: number, acordar: string, dormir: string, ritualMin = 25) {
  const amanha = new Date(); amanha.setHours(0, 0, 0, 0); amanha.setDate(amanha.getDate() + 1);
  return montarDia({ agora: amanha.getTime() + 60000, meses, ev: [], acordarPlanejado: acordar, dormirPlanejado: dormir, ritualMin });
}

function PrevisaoDia({ meses, acordar, dormir, titulo = "Um dia do plano", ritualMin = 25, blocos: dados }: { meses: number; acordar: string; dormir: string; titulo?: string; ritualMin?: number; blocos?: Bloco[] }) {
  const blocos = dados ?? previaDia(meses, acordar, dormir, ritualMin).blocos;
  return (
    <div className="mt-6 rounded-[26px] bg-surface p-5 shadow-macia">
      <p className="inline-block rounded-full bg-lilas-t px-3 py-1 text-[12px] font-extrabold text-rosa-600">{titulo}</p>
      <div className="mt-2 divide-y divide-linha">
        {blocos.map((b) => (
          <div key={b.id} className="flex items-center gap-3 py-2.5">
            <Emoji e={EMO[b.tipo]} className="!h-6 !w-6" />
            <span className={`${SERIF} w-14 text-[1.25rem] tabular-nums`}>{hhmm(b.ini)}</span>
            <span className="text-[16px]">{b.titulo}{b.tipo === "soneca" && b.fim ? <span className="text-ink-mute">, até {hhmm(b.fim)}</span> : null}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Quanto tempo leva para fazer os ajustes que faltam, contando 2 noites boas por ajuste. */
function prazo(ajustes: number) {
  const dias = ajustes * 2;
  if (dias <= 7) return "cerca de 1 semana";
  const sem = Math.round(dias / 7);
  if (sem <= 1) return "cerca de 1 semana";
  return sem >= 8 ? `cerca de ${Math.round(sem / 4.3)} meses` : `cerca de ${sem} semanas`;
}

/* =============================== Programa =============================== */
const EMO: Record<Bloco["tipo"], string> = { acordar: "☀️", soneca: "😴", ritual: "🛁", berco: "🌙" };
const ABAS = ["Rotina", "Aprender", "Progresso", "Ferramentas"] as const;

function Programa({ ctx }: { ctx: Ctx }) {
  const nome = ctx.bebe?.nome || "o bebê";
  const meses = idadeMeses(ctx.bebe?.nasc) ?? 6;
  const agora = useAgora(30000);
  const [aba, setAba] = useLocal<(typeof ABAS)[number]>("ac_sono_aba", "Rotina");
  const [horarios] = useLocal<Horarios>("ac_horarios", { acordar: "07:00", dormeReal: "21:00", alvo: "19:30", inicio: hojeISO() });
  useLocal<{ data: string; hora: string } | null>("ac_berco_hoje", null); // refaz a tela quando a noite de hoje é adiantada
  const [ritual] = useLocal<string[]>("ac_ritual", RITUAL_PADRAO);
  const [ev, setEv] = useLocal<Evento[]>("ac_diario", []);
  const [lidas, setLidas] = useLocal<string[]>("ac_aulas", []);
  const [aberta, setAberta] = useState<string | null>(null);
  const [tocando, setTocando] = useState(false);
  const toast = useToast();
  const plano = horaDeDormirHoje(horarios)!;
  const ritualMin = Math.max(15, Math.min(40, ritual.reduce((a, p) => a + (PASSOS_RITUAL[p]?.min ?? 4), 0)));
  const dia = montarDia({ agora, meses, ev, acordarPlanejado: horarios.acordar, dormirPlanejado: plano.hora, ritualMin, inicioT: horarios.inicioT, fixo: !!bercoHojeAjustado() });
  const diaPlano = Math.max(1, Math.round((new Date(hojeISO() + "T12:00:00").getTime() - new Date(horarios.inicio + "T12:00:00").getTime()) / 864e5) + 1);
  const seguidasNoHorario = (() => { let c = 0; for (const x of noites(ev, 7, agora).reverse()) { if (x.t === null) { if (c === 0) continue; break; } const d = new Date(x.t); const m = d.getHours() * 60 + d.getMinutes() + (d.getHours() < 12 ? 1440 : 0); if (m <= min(plano.hora) + 20) c++; else break; } return c; })();
  const semana = Math.max(1, Math.floor((new Date(hojeISO()).getTime() - new Date(horarios.inicio).getTime()) / (7 * 864e5)) + 1);
  const proxAula = AULAS.find((a) => !lidas.includes(a.id));
  const h = new Date(agora).getHours();
  const abaAtual = (ABAS as readonly string[]).includes(aba) ? aba : "Rotina";

  const add = (e: "dorme" | "acorda", msg: string) => { setEv([...ls.get<Evento[]>("ac_diario", []), { t: Date.now(), e }]); toast(msg); };
  const desfazer = () => { const l = [...ls.get<Evento[]>("ac_diario", [])].sort((a, b) => a.t - b.t); if (!l.length) return; setEv(l.slice(0, -1)); toast("Último registro desfeito"); };

  void semana;
  const sit = dia.situacao;
  // Conquista: compara as primeiras noites do plano com as mais recentes
  const conquista = (() => {
    const desde = new Date(horarios.inicio + "T12:00:00").getTime() - 864e5;
    const ns = noites(ev, 14, agora).filter((x) => x.t !== null && x.t >= desde).map((x) => { const d = new Date(x.t!); return d.getHours() * 60 + d.getMinutes() + (d.getHours() < 12 ? 1440 : 0); });
    if (ns.length < 3) return null;
    const media = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
    const ganho = Math.round(media(ns.slice(0, 2)) - media(ns.slice(-2)));
    const cks = checkinsOrdenados().filter(([d]) => d >= horarios.inicio).map(([, c]) => c.desp);
    const despAntes = cks.length >= 3 ? cks[0] : null, despAgora = cks.length >= 3 ? Math.round(media(cks.slice(-2))) : null;
    const rot = (k: number) => (k >= 4 ? "4 ou mais" : String(k));
    const acordaMenos = despAntes !== null && despAgora !== null && despAgora < despAntes ? `, e acorda menos à noite (de ${rot(despAntes)} para ${rot(despAgora)})` : "";
    if (ganho < 15 && !acordaMenos) return null;
    return ganho >= 15 ? `${nome} já pega no sono ${dur(ganho)} mais cedo do que no começo${acordaMenos}.` : `${nome} já acorda menos à noite${acordaMenos.replace(", e acorda menos à noite", "")}.`;
  })();
  const dormiuHoje = sit.tipo === "noite" && sit.desde && h >= 12 ? sit.desde : null;
  const amanhaBerco = dormiuHoje ? previaDia(meses, horarios.acordar, plano.hora, ritualMin).berco : 0;
  // Depois da meia-noite a noite ainda é a de ontem: mostra desde quando ele dorme (ou que acordou), não a hora de hoje à noite
  const madrugada = !dormiuHoje && h < 12 && (sit.tipo === "noite" || sit.tipo === "madrugada") && sit.desde ? sit : null;
  const dek = madrugada
    ? `${madrugada.tipo === "madrugada" ? "Faz " + dur((agora - madrugada.desde!) / 6e4) + " que acordou." : "Que seja uma noite tranquila."} Hoje à noite, o plano é dormir às ${hhmm(dia.berco)}.`
    : dormiuHoje
    ? dia.novinho ? `Amanhã, a noite deve começar por volta das ${hhmm(amanhaBerco)}. Boa noite!` : `Amanhã o plano é dormir às ${hhmm(amanhaBerco)}. Boa noite!`
    : dia.recem
    ? `Nas primeiras semanas não existe horário certo: a noite começa no sono mais longo e vai adiantando sozinha por volta de 6 a 8 semanas. Entre um sono e outro, no máximo ${dur(dia.janelaMax)} acordado.`
    : dia.novinho
    ? `Antes dos 4 meses não forçamos horário. O tempo acordado entre um sono e outro é de no máximo ${dur(dia.janelaMax)}, e a rotina se refaz a cada soneca.`
    : plano.chegou
      ? seguidasNoHorario >= 3 ? "Chegou! Agora o trabalho é manter 🎉" : `Este já é o horário certo para a idade. Agora é manter por 3 noites seguidas: ${seguidasNoHorario} de 3.`
      : diaPlano <= 2 && plano.boas === 0
        ? `Dia ${diaPlano} do plano. A cada 2 noites boas, o horário adianta 15 minutos até ${horarios.alvo}, ${prazo(plano.faltam)}.`
        : conquista
          ? `${conquista} Faltam ${plano.faltam} ${plano.faltam === 1 ? "ajuste" : "ajustes"} até ${horarios.alvo}, ${prazo(plano.faltam)}.`
          : `Faltam ${plano.faltam} ${plano.faltam === 1 ? "ajuste" : "ajustes"} de 15 minutos para chegar às ${horarios.alvo}, ${prazo(plano.faltam)}. ${plano.boas} ${plano.boas === 1 ? "noite boa" : "noites boas"} até agora.`;

  return (
    <div className="pb-8">
      <header className="px-4 pt-[calc(16px+env(safe-area-inset-top))]">
        <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#3b3480] via-[#4a4aa8] to-[#6f8fe0] p-6 text-[#f2efff] shadow-[0_20px_40px_-20px_rgba(60,50,160,.7)]">
          {([["right-24 top-6", 0], ["right-10 top-24", 1], ["left-[45%] top-4", 1.8], ["right-36 bottom-8", 0.6]] as const).map(([p, d], i) => <Estrela key={i} className={`absolute h-3 w-3 animate-brilha ${p}`} cor="#fff3c4" style={{ animationDelay: `${d}s` }} />)}
          <Emoji e="🌙" className="absolute right-5 top-5 !h-14 !w-14" />
          <p className="relative text-[13px] font-extrabold opacity-80">Programa de sono</p>
          <p className="relative mt-1 pr-16 text-[15px] font-bold">{madrugada ? (madrugada.tipo === "madrugada" ? `${nome} acordou de madrugada às` : `${nome} dorme desde`) : dormiuHoje ? `${nome} dormiu hoje às` : dia.recem ? `A noite de ${nome} costuma começar entre` : dia.novinho ? `A noite de ${nome} começa por volta das` : `${nome} dorme hoje às`}</p>
          <p className="relative font-serif text-[3.4rem] leading-none tabular-nums">{madrugada ? hhmm(madrugada.desde!) : dormiuHoje ? hhmm(dormiuHoje) : dia.recem ? "20h e 23h" : hhmm(dia.berco)}</p>
          <p className="relative mt-3 pr-4 text-[14px] leading-snug opacity-85">{dek}</p>
        </div>
      </header>

      <nav className="sticky top-0 z-20 mt-1 px-4 pb-2 pt-[calc(8px+env(safe-area-inset-top))] backdrop-blur-md">
        <div className="flex gap-1 rounded-full bg-surface p-1 shadow-macia">
          {ABAS.map((a) => (
            <button key={a} onClick={() => setAba(a)} className={cx("relative flex-auto whitespace-nowrap rounded-full px-2 py-2.5 text-[13px] font-extrabold transition-colors", abaAtual === a ? "text-white noite:text-[#17142b]" : "text-ink-mute")}>
              {abaAtual === a && <motion.span layoutId="aba-sono" className="absolute inset-0 rounded-full bg-gradient-to-br from-[#a79bff] to-[#7f6ff0] noite:from-[#b9adff] noite:to-[#9688ff]" />}
              <span className="relative">{a}</span>
            </button>
          ))}
        </div>
      </nav>

      <AnimatePresence mode="wait">
        <motion.div key={abaAtual} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="px-4 pt-3">
          {abaAtual === "Rotina" && (
            <div className="space-y-5">
              <SaltoPlano nome={nome} />
              <Rotina dia={dia} agora={agora} nome={nome} ritual={ritual} desfazer={desfazer} amanha={<PrevisaoDia meses={meses} acordar={horarios.acordar} dormir={horaDeDormirHoje(horarios)!.hora} ritualMin={ritualMin} titulo={dia.situacao.tipo === "noite" && new Date(agora).getHours() >= 12 ? "O plano de amanhã" : "O plano de hoje"} />}
                corrigirAcordar={(hora: string) => { const [hh, mm] = hora.split(":").map(Number); const d = new Date(agora); d.setHours(hh, mm, 0, 0); setEv([...ls.get<Evento[]>("ac_diario", []), { t: d.getTime(), e: "acorda" as const }].sort((x, y) => x.t - y.t)); toast(`Anotado: ${nome} acordou às ${hora}.`); }}
                onAcao={(b) => {
                if (b.tipo === "acordar") add("acorda", `Bom dia! A rotina de ${nome} foi recalculada.`);
                else if (b.tipo === "soneca") b.emCurso ? add("acorda", "Acordou da soneca. A próxima já foi calculada.") : add("dorme", "Soneca registrada. Bom descanso!");
                else if (b.tipo === "ritual") setTocando(true);
                else add("dorme", `Boa noite, ${nome}!`);
              }} />

              {(h >= 18 || h < 6) && dia.situacao.tipo === "dia" && (
                <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#2d2660] via-[#3b3480] to-[#1c1a3d] p-6 text-[#f2efff]">
                  <p className="text-[13px] font-extrabold opacity-70">Esta noite</p>
                  <p className={`${SERIF} mt-1 text-[1.6rem] leading-tight`}>Se {nome} acordar, toque aqui primeiro.</p>
                  <button onClick={() => abrirMadrugada({ registrar: true })} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#f2efff] py-4 text-[16px] font-extrabold text-[#2a2459]"><MoonStar size={19} /> {nome} acordou</button>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button onClick={abrirSons} className="flex items-center justify-center gap-2 rounded-full bg-white/10 py-3 text-[15px] font-bold"><Music size={17} /> Sons</button>
                    <button onClick={abrirLuz} className="flex items-center justify-center gap-2 rounded-full bg-white/10 py-3 text-[15px] font-bold"><Lamp size={17} /> Luz noturna</button>
                  </div>
                </section>
              )}

              {h >= 5 && h < 12 && horarios.inicio !== hojeISO() && <CheckinManha nome={nome} />}

              {proxAula && (
                <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-manteiga-t to-rosa-t p-5">
                  <Emoji e="📖" className="absolute right-4 top-4 !h-12 !w-12" />
                  <p className="text-[13px] font-extrabold text-ink-soft">Leitura de hoje · {proxAula.min} min</p>
                  <button onClick={() => setAberta(`aula:${proxAula.id}`)} className="mt-1 block w-full pr-14 text-left">
                    <h2 className="text-[1.45rem] leading-[1.15]">{proxAula.titulo}</h2>
                    <p className="mt-1.5 text-[15px] leading-snug text-ink-soft">{proxAula.linha}</p>
                    <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-[14px] font-extrabold text-rosa-600 shadow-macia">Ler o capítulo <ArrowRight size={16} /></span>
                  </button>
                </section>
              )}
            </div>
          )}
          {abaAtual === "Aprender" && <Aprender lidas={lidas} abrir={(id) => setAberta(`aula:${id}`)} abrirExtra={setAberta} />}
          {abaAtual === "Progresso" && <Progresso ctx={ctx} ev={ev} horarios={horarios} plano={plano} abrir={setAberta} />}
          {abaAtual === "Ferramentas" && <Ferramentas abrir={setAberta} refazer={() => ls.set("ac_sono_setup", 0)} />}
        </motion.div>
      </AnimatePresence>

      {createPortal(<AnimatePresence>{tocando && <TocadorRitual passos={ritual} fechar={() => setTocando(false)} />}</AnimatePresence>, document.body)}
      <Folha aberta={!!aberta} fechar={() => setAberta(null)}>
        {aberta?.startsWith("aula:") && (() => {
          const i = AULAS.findIndex((a) => `aula:${a.id}` === aberta);
          if (i < 0) return null;
          return <Leitor key={AULAS[i].id} aula={AULAS[i]} n={i + 1} lida={lidas.includes(AULAS[i].id)} ferramenta={(id) => setAberta(id)}
            marcar={() => { const nova = lidas.includes(AULAS[i].id) ? lidas : [...lidas, AULAS[i].id]; setLidas(nova); const prox = AULAS.find((a) => !nova.includes(a.id)); setAberta(prox ? `aula:${prox.id}` : null); if (!prox) toast("Você leu o método inteiro."); }} />;
        })()}
        {aberta && !aberta.startsWith("aula:") && <FerramentaAberta id={aberta} ctx={ctx} fechar={() => setAberta(null)} />}
      </Folha>
    </div>
  );
}

/* ---------- A rotina de hoje ---------- */
function Rotina({ dia, agora, nome, ritual, onAcao, desfazer, amanha, corrigirAcordar }: { dia: ReturnType<typeof montarDia>; agora: number; nome: string; ritual: string[]; onAcao: (b: Bloco) => void; desfazer: () => void; amanha: React.ReactNode; corrigirAcordar: (hora: string) => void }) {
  const [corrigindo, setCorrigindo] = useState(false);
  const sit = dia.situacao;
  const detalhe = (b: Bloco) => {
    if (b.tipo === "acordar") return b.real ? "início do dia" : b.estimado ? `por volta das ${hhmm(b.ini)} (estimado). Toque para corrigir` : "abra as cortinas e deixe a luz entrar";
    if (b.tipo === "soneca") {
      if (b.emCurso) return agora - b.ini < 6e4 ? "dormiu agora mesmo" : `dormindo há ${dur((agora - b.ini) / 6e4)}`;
      if (b.real && b.fim) return `dormiu ${dur((b.fim - b.ini) / 6e4)}`;
      if (b.estado === "passou") return "sem registro, tudo bem 💙";
      return `até ${hhmm(b.fim!)}, cerca de ${dur((b.fim! - b.ini) / 6e4)}`;
    }
    if (b.tipo === "ritual") return ritual.slice(0, 4).map((p) => PASSOS_RITUAL[p]?.nome.toLowerCase()).filter(Boolean).join(", ");
    return b.real ? "boa noite" : "sonolento, ainda de olhos abertos";
  };
  const acao = (b: Bloco) => b.tipo === "acordar" ? `${nome} acordou` : b.tipo === "soneca" ? (b.emCurso ? `${nome} acordou` : "Começou a soneca") : b.tipo === "ritual" ? "Começar o ritual guiado" : `${nome} dormiu`;

  if (sit.tipo !== "dia") {
    const dormindo = sit.tipo === "noite";
    return (
      <section className="space-y-4">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#2d2660] via-[#3b3480] to-[#1c1a3d] p-6 text-[#f2efff] shadow-[0_18px_36px_-18px_rgba(40,30,120,.8)]">
          {([["right-8 top-6", 0], ["right-24 top-14", 0.8], ["left-[55%] top-5", 1.6], ["right-12 bottom-24", 1.1]] as const).map(([p, d], i) => <Estrela key={i} className={`absolute h-3 w-3 animate-brilha ${p}`} cor="#fff3c4" style={{ animationDelay: `${d}s` }} />)}
          <Emoji e={dormindo ? "🌙" : "🍼"} className="!block !h-12 !w-12" />
          <p className={`${SERIF} mt-3 text-[1.7rem] leading-tight`}>{dormindo ? "Noite de sono" : "Acordou de madrugada"}</p>
          <p className="mt-1 text-[15px] opacity-80">
            {dormindo ? (sit.desde ? `${nome} dorme desde ${hhmm(sit.desde)}${agora - sit.desde < 6e4 ? "" : `, há ${dur((agora - sit.desde) / 6e4)}`}.` : "Que seja uma noite tranquila.") : `Acordou às ${hhmm(sit.desde)}. Luz baixa, voz baixinha e poucas palavras.`}
          </p>
          {dormindo ? (
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => abrirMadrugada({ registrar: true })} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#f2efff] py-4 text-[16px] font-extrabold text-[#2a2459]"><MoonStar size={19} /> Acordou de madrugada</motion.button>
          ) : (
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => onAcao({ id: "berco", tipo: "berco", titulo: "", ini: agora, real: false, estado: "agora" })} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#f2efff] py-4 text-[16px] font-extrabold text-[#2a2459]"><Moon size={19} /> Voltou a dormir</motion.button>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={abrirSons} className="flex items-center justify-center gap-2 rounded-full bg-white/10 py-3 text-[15px] font-bold"><Music size={17} /> Sons</button>
            <button onClick={abrirLuz} className="flex items-center justify-center gap-2 rounded-full bg-white/10 py-3 text-[15px] font-bold"><Lamp size={17} /> Luz noturna</button>
          </div>
        </div>
        {amanha}
        <button onClick={desfazer} className="mx-auto flex items-center gap-1 rounded-full bg-surface px-3 py-1.5 text-[13px] font-bold text-ink-mute shadow-macia"><Undo2 size={14} /> desfazer o último registro</button>
      </section>
    );
  }

  return (
    <section>
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[1.4rem]">A rotina de hoje</h2>
        <button onClick={desfazer} className="flex items-center gap-1 rounded-full bg-surface px-3 py-1.5 text-[13px] font-bold text-ink-mute shadow-macia"><Undo2 size={14} /> desfazer</button>
      </div>
      {dia.antesDoInicio > 0 && (
        <p className="mt-3 flex items-center gap-2.5 rounded-[20px] bg-surface-2 px-4 py-3 text-[14px] text-ink-soft"><Emoji e="💤" className="!h-5 !w-5 shrink-0" />Antes de você começar ficou para trás. O plano conta a partir de agora.</p>
      )}
      <ol className="relative mt-3 space-y-2.5">
        {dia.blocos.map((b) => {
          const ativo = b.estado === "agora";
          const feito = b.estado === "feito";
          const podeCorrigir = b.tipo === "acordar" && b.estimado;
          return (
            <li key={b.id} className={cx("rounded-[24px] bg-surface p-4 transition-colors", ativo ? "shadow-[0_16px_34px_-16px_rgba(111,95,224,.55)] ring-2 ring-rosa-300" : "shadow-macia", feito && "opacity-70")}>
              <button disabled={!podeCorrigir} onClick={() => setCorrigindo((v) => !v)} className="flex w-full items-center gap-3.5 text-left disabled:cursor-default">
                <span className={cx("grid h-12 w-12 shrink-0 place-items-center rounded-2xl", b.tipo === "acordar" ? "bg-manteiga-t" : b.tipo === "soneca" ? "bg-azul-t" : b.tipo === "ritual" ? "bg-rosa-t" : "bg-lilas-t")}><Emoji e={EMO[b.tipo]} className="!h-7 !w-7" /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-[17px] font-extrabold leading-tight">{b.titulo}{feito && <Check size={16} className="text-salvia-600" strokeWidth={3} />}</span>
                  <span className="mt-0.5 block text-[14px] leading-snug text-ink-soft">{detalhe(b)}</span>
                </span>
                <span className="text-right">
                  <span className={`${SERIF} block text-[1.35rem] leading-none tabular-nums`}>{b.estimado ? "~" : ""}{hhmm(b.ini)}</span>
                  {ativo && <span className="mt-1 inline-block rounded-full bg-rosa-400 px-2 py-0.5 text-[11px] font-extrabold text-white noite:text-[#17142b]">agora</span>}
                </span>
              </button>
              {podeCorrigir && corrigindo && (
                <div className="mt-3 flex items-center gap-2 rounded-2xl bg-surface-2 p-3">
                  <span className="text-[14px] font-bold text-ink-soft">{nome} acordou às</span>
                  <div className="flex-1"><CampoHora value={hhmm(b.ini)} titulo={`${nome} acordou às`} onChange={(v) => { corrigirAcordar(v); setCorrigindo(false); }} className="py-2" /></div>
                </div>
              )}
              {ativo && (
                <motion.button whileTap={{ scale: 0.97 }} onClick={() => onAcao(b)} className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[#a79bff] to-[#7f6ff0] py-3.5 text-[16px] font-extrabold text-white shadow-[0_12px_24px_-12px_rgba(111,95,224,.8)] noite:text-[#17142b]">
                  {b.tipo === "ritual" ? <Play size={17} fill="currentColor" /> : null}{acao(b)}
                </motion.button>
              )}
            </li>
          );
        })}
      </ol>
      {dia.nota && <p className="mt-3 flex gap-3 rounded-[22px] bg-manteiga-t p-4 text-[15px] leading-snug text-ink"><Emoji e="💡" className="!h-6 !w-6 shrink-0" />{dia.nota}</p>}
      <p className="mt-3 px-1 text-[13px] leading-relaxed text-ink-mute">{dia.novinho ? "Antes dos 4 meses a rotina segue as janelas de sono da idade" : "A rotina usa as janelas de sono da idade"} e se refaz sozinha a cada sono que você registra aqui ou no botão +.</p>
    </section>
  );
}

/* ---------- Aprender ---------- */
function Aprender({ lidas, abrir, abrirExtra }: { lidas: string[]; abrir: (id: string) => void; abrirExtra: (id: string) => void }) {
  return (
    <section>
      <div className="px-1">
        <h2 className="text-[1.4rem]">O método, em nove capítulos</h2>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-gradient-to-r from-rosa-300 to-azul-400" style={{ width: `${(lidas.length / AULAS.length) * 100}%` }} /></div>
        <p className="mt-2 text-[14px] text-ink-mute">{lidas.length} de {AULAS.length} lidos. Cada um leva poucos minutos e termina com algo para fazer hoje.</p>
      </div>
      <ol className="mt-4 space-y-2.5">
        {AULAS.map((a, i) => {
          const lida = lidas.includes(a.id);
          return (
            <li key={a.id}>
              <button onClick={() => abrir(a.id)} className="grid w-full grid-cols-[44px_1fr_auto] items-start gap-3 rounded-[24px] bg-surface p-4 text-left shadow-macia">
                <span className={cx("grid h-11 w-11 place-items-center rounded-2xl font-serif text-[1.3rem]", lida ? "bg-salvia-t text-salvia-600" : "bg-lilas-t text-rosa-600")}>{lida ? <Check size={20} strokeWidth={3} /> : i + 1}</span>
                <span>
                  <span className="block text-[1.12rem] font-extrabold leading-tight">{a.titulo}</span>
                  <span className="mt-1 block text-[15px] leading-snug text-ink-soft">{a.linha}</span>
                  <span className="mt-2 block text-[13px] text-ink-mute">{a.min} minutos{lida ? ", lido" : ""}</span>
                </span>
                <ChevronRight size={18} className="mt-3 text-ink-mute" />
              </button>
            </li>
          );
        })}
      </ol>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button onClick={() => abrirExtra("problemas")} className="rounded-[24px] bg-azul-t p-4 text-left"><Emoji e="🩺" className="!h-8 !w-8" /><p className="mt-2 font-extrabold">E se acontecer…</p><p className="text-[14px] text-ink-mute">dentes, doença, viagem, regressões</p></button>
        <button onClick={() => abrirExtra("aula:seguro")} className="rounded-[24px] bg-salvia-t p-4 text-left"><Emoji e="🛏️" className="!h-8 !w-8" /><p className="mt-2 font-extrabold">Sono seguro</p><p className="text-[14px] text-ink-mute">o que a pediatria orienta</p></button>
      </div>
    </section>
  );
}

function Leitor({ aula, n, lida, marcar, ferramenta }: { aula: Aula; n: number; lida: boolean; marcar: () => void; ferramenta: (id: string) => void }) {
  return (
    <article className="pb-2">
      <p className="inline-block rounded-full bg-lilas-t px-3 py-1 text-[12px] font-extrabold text-rosa-600">Capítulo {n} de {AULAS.length}, {aula.min} minutos</p>
      <h2 className="mt-3 text-[1.9rem] leading-[1.1]">{aula.titulo}</h2>
      <p className="mt-2 text-[17px] font-semibold leading-snug text-ink-soft">{aula.linha}</p>
      <div className="mt-6 space-y-6 border-t border-linha pt-6">
        {aula.secoes.map((s) => (
          <section key={s.t}>
            <h3 className="text-[1.25rem] leading-tight">{s.t}</h3>
            {s.p.map((p, i) => <p key={i} className="mt-2.5 text-[17px] leading-[1.6] text-ink-soft">{p}</p>)}
          </section>
        ))}
      </div>
      <div className="mt-7 rounded-[24px] bg-salvia-t p-5">
        <p className="flex items-center gap-2 text-[14px] font-extrabold text-salvia-600"><Emoji e="✅" className="!h-5 !w-5" /> Para fazer hoje</p>
        <p className="mt-1.5 text-[17px] leading-relaxed">{aula.hoje}</p>
        {aula.ferramenta && <button onClick={() => ferramenta(aula.ferramenta!.id)} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-[14px] font-extrabold text-salvia-600 shadow-macia">{aula.ferramenta.rot} <ArrowRight size={15} /></button>}
      </div>
      <Botao className="mt-6 w-full" onClick={marcar}>{lida ? "Próximo capítulo" : "Li, próximo capítulo"}</Botao>
    </article>
  );
}

/* ---------- Progresso ---------- */
function Progresso({ ctx, ev, horarios, plano, abrir }: { ctx: Ctx; ev: Evento[]; horarios: Horarios; plano: NonNullable<ReturnType<typeof horaDeDormirHoje>>; abrir: (id: string) => void }) {
  const nome = ctx.bebe?.nome || "o bebê";
  const ns = noites(ev, 14);
  const cks = checkinsOrdenados();
  let seguidas = 0; for (let k = cks.length - 1; k >= 0 && cks[k][1].lat === 0; k--) seguidas++;
  const ult7 = cks.slice(-7);
  const desp = ult7.length ? ult7.reduce((a, [, c]) => a + c.desp, 0) / ult7.length : null;
  const { degraus } = useEscada(ctx);
  const [degrau] = useLocal<number>("ac_degrau", 0);

  const W = 320, H = 170, top = 18 * 60, bot = 24 * 60;
  const y = (m: number) => 14 + ((Math.min(bot, Math.max(top, m)) - top) / (bot - top)) * (H - 34);
  const pts = ns.map((x, i) => ({ x: 16 + (i * (W - 32)) / 13, m: x.t ? (() => { const d = new Date(x.t); let m = d.getHours() * 60 + d.getMinutes(); if (m < 12 * 60) m += 1440; return m; })() : null }));
  const alvoM = min(horarios.alvo);
  const comDados = pts.filter((p) => p.m !== null);
  const novinho = (idadeMeses(ctx.bebe?.nasc) ?? 6) < 4;
  const nNoites = comDados.length;
  if (nNoites < 3) {
    return (
      <section className="space-y-4">
        <div className="rounded-[28px] bg-gradient-to-br from-[#2d2660] via-[#3b3480] to-[#1c1a3d] p-6 text-center text-[#f2efff]">
          <div className="flex justify-center gap-4">
            {[0, 1, 2].map((i) => <span key={i} className={cx("transition-opacity", i < nNoites ? "opacity-100" : "opacity-25 grayscale")}><Emoji e="🌙" className="!h-12 !w-12" /></span>)}
          </div>
          <p className={`${SERIF} mt-4 text-[1.5rem] leading-tight`}>O progresso de {nome} aparece aqui em 3 noites</p>
          <p className="mt-2 text-[15px] opacity-80">{nNoites} de 3 noites registradas</p>
        </div>
        <p className="flex gap-3 rounded-[22px] bg-manteiga-t p-4 text-[15px] leading-snug"><Emoji e="💡" className="!h-6 !w-6 shrink-0" />Toque em "dormiu" quando {nome} pegar no sono à noite. Com 3 noites, o app mostra a hora de dormir e os despertares de cada noite.</p>
        {degraus && (
          <div className="rounded-[28px] bg-surface p-5 shadow-macia">
            <div className="flex items-center justify-between"><h2 className="text-[1.35rem]">A escada <Emoji e="🪜" /></h2><button onClick={() => abrir("escada")} className="rounded-full bg-lilas-t px-3.5 py-1.5 text-[14px] font-extrabold text-rosa-600">Abrir</button></div>
            <p className="mt-2 text-[1.05rem] font-extrabold leading-tight">Degrau {degrau + 1}: {degraus[degrau]?.titulo}</p>
            <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">{degraus[degrau]?.como}</p>
          </div>
        )}
      </section>
    );
  }
  return (
    <section className="space-y-4">
      <div className="rounded-[28px] bg-surface p-5 shadow-macia">
        <h2 className="text-[1.35rem]">{novinho ? "Que horas dormiu" : `Rumo às ${horarios.alvo}`} <Emoji e="🌙" /></h2>
        <p className="mt-1 text-[14px] text-ink-soft">A hora em que {nome} pegou no sono em cada noite das últimas duas semanas.</p>
        {comDados.length ? (
          <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 w-full" role="img" aria-label="Gráfico da hora de dormir nas últimas duas semanas">
            {[18, 19, 20, 21, 22, 23].map((hh) => <g key={hh}><line x1={16} x2={W - 16} y1={y(hh * 60)} y2={y(hh * 60)} stroke="var(--line)" /><text x={W - 14} y={y(hh * 60) - 3} textAnchor="end" fontSize="10" fill="var(--ink-mute)">{hh}h</text></g>)}
            {!novinho && <><line x1={16} x2={W - 16} y1={y(alvoM)} y2={y(alvoM)} stroke="var(--color-rosa-400)" strokeWidth={2} strokeDasharray="5 5" />
            <text x={16} y={y(alvoM) - 5} fontSize="10" fill="var(--color-rosa-400)" fontWeight="800">meta {horarios.alvo}</text></>}
            <polyline fill="none" stroke="var(--color-azul-400)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" points={comDados.map((p) => `${p.x},${y(p.m!)}`).join(" ")} />
            {comDados.map((p, i) => <circle key={i} cx={p.x} cy={y(p.m!)} r={4.5} fill="var(--surface)" stroke="var(--color-azul-400)" strokeWidth={2.5} />)}
            <text x={16} y={H - 4} fontSize="10" fill="var(--ink-mute)">há 14 dias</text>
            <text x={W - 16} y={H - 4} fontSize="10" fill="var(--ink-mute)" textAnchor="end">hoje</text>
          </svg>
        ) : <p className="mt-4 rounded-[20px] bg-surface-2 p-5 text-[15px] text-ink-soft">Registre quando {nome} dormir à noite. Em poucos dias o gráfico mostra a hora de dormir chegando mais cedo.</p>}
      </div>

      <div>
        <div className="flex gap-2.5 [&>*]:flex-1">
          {([["🌟", String(seguidas), "noites boas seguidas", "bg-manteiga-t"], ...(novinho ? [] : [["🪜", plano.chegou ? "0" : String(plano.faltam), "ajustes até a meta", "bg-lilas-t"]]), ...(desp === null ? [] : [["🌙", desp.toFixed(1).replace(".", ","), "despertares por noite", "bg-azul-t"]])] as string[][]).map(([e, v, r, tom]) => (
            <div key={r} className={cx("rounded-[24px] p-3.5", tom)}>
              <Emoji e={e} className="!h-6 !w-6" />
              <p className={`${SERIF} mt-1 text-[2rem] leading-none`}>{v}</p>
              <p className="mt-1.5 text-[13px] leading-tight text-ink-mute">{r}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 px-1 text-[13px] text-ink-mute">{novinho ? "" : `Hoje a hora de dormir é ${hm(min(plano.hora))}. `} Noite boa é quando ele pega no sono em até 15 minutos, marcado no check-in da manhã.</p>
      </div>

      {degraus && (
        <div className="rounded-[28px] bg-surface p-5 shadow-macia">
          <div className="flex items-center justify-between"><h2 className="text-[1.35rem]">A escada <Emoji e="🪜" /></h2><button onClick={() => abrir("escada")} className="rounded-full bg-lilas-t px-3.5 py-1.5 text-[14px] font-extrabold text-rosa-600">Abrir</button></div>
          <div className="mt-4 flex items-end gap-1.5">{degraus.map((_, i) => <div key={i} className={cx("flex-1 rounded-lg", i <= degrau ? "bg-gradient-to-t from-rosa-400 to-rosa-300" : "bg-surface-2")} style={{ height: 10 + i * 7 }} />)}</div>
          <p className="mt-4 text-[1.1rem] font-extrabold leading-tight">Degrau {degrau + 1}: {degraus[degrau]?.titulo}</p>
          <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">{degraus[degrau]?.como}</p>
        </div>
      )}

      <button onClick={() => abrir("relatorio")} className="flex w-full items-center justify-between rounded-[24px] bg-surface p-4 text-left shadow-macia">
        <span className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-salvia-t"><Emoji e="📋" className="!h-6 !w-6" /></span><span className="text-[16px] font-extrabold">Relatório completo da semana</span></span><ChevronRight size={18} className="text-ink-mute" />
      </button>
      {desp !== null && <p className="px-1 text-[13px] text-ink-mute">Despertares contados no check-in: {DESP.join(", ").toLowerCase()}.</p>}
    </section>
  );
}

/* ---------- Ferramentas ---------- */
const FERRS: { id: string; e: string; tom: string; t: string; d: string }[] = [
  { id: "colica", e: "🤗", tom: "bg-rosa-t", t: "Choro e cólica", d: "o que conferir e como acalmar" },
  { id: "escada", e: "🪜", tom: "bg-lilas-t", t: "A escada", d: "o degrau de hoje e o que fazer de madrugada" },
  { id: "ritual", e: "🛁", tom: "bg-rosa-t", t: "Ritual da noite", d: "escolha os passos e a ordem" },
  { id: "sonecas", e: "⏰", tom: "bg-azul-t", t: "Planejador de sonecas", d: "horários pela idade" },
  { id: "fome", e: "🍼", tom: "bg-manteiga-t", t: "Fome ou hábito?", d: "decida na hora, de madrugada" },
  { id: "sinais", e: "👀", tom: "bg-salvia-t", t: "Sinais de sono", d: "quando começar a soneca" },
  { id: "quarto", e: "🛏️", tom: "bg-azul-t", t: "Quarto ideal", d: "escuro, temperatura, segurança" },
  { id: "madru", e: "🌙", tom: "bg-lilas-t", t: "Ajustes da madrugada", d: "quanto esperar antes de entrar" },
  { id: "sons", e: "🎶", tom: "bg-rosa-t", t: "Sons para dormir", d: "ruído branco, shhh, útero" },
  { id: "luz", e: "💡", tom: "bg-manteiga-t", t: "Luz noturna", d: "tela quente e fraca" },
  { id: "diag", e: "📋", tom: "bg-salvia-t", t: "Refazer o diagnóstico", d: "quando algo mudar" },
];

function Ferramentas({ abrir, refazer }: { abrir: (id: string) => void; refazer: () => void }) {
  return (
    <section>
      <h2 className="px-1 text-[1.4rem]">Ferramentas</h2>
      <ul className="mt-3 grid grid-cols-2 gap-2.5">
        {FERRS.filter((f) => f.id !== "colica" || (idadeMeses(ls.get<{ nasc?: string } | null>("ac_bebe", null)?.nasc) ?? 0) < 6).map((f) => (
          <li key={f.id}>
            <button onClick={() => (f.id === "sons" ? abrirSons() : f.id === "luz" ? abrirLuz() : abrir(f.id))} className="flex h-full w-full flex-col items-start gap-2 rounded-[24px] bg-surface p-4 text-left shadow-macia">
              <span className={cx("grid h-12 w-12 place-items-center rounded-2xl", f.tom)}><Emoji e={f.e} className="!h-7 !w-7" /></span>
              <span><span className="block text-[15px] font-extrabold leading-tight">{f.t}</span><span className="mt-0.5 block text-[13px] leading-snug text-ink-mute">{f.d}</span></span>
            </button>
          </li>
        ))}
      </ul>
      <button onClick={async () => { if (await confirmar("Refazer o plano de sono? Os registros continuam guardados.", { ok: "Refazer" })) refazer(); }} className="mx-auto mt-5 flex items-center gap-2 rounded-full bg-surface px-4 py-2.5 text-[14px] font-bold text-ink-soft shadow-macia"><RotateCcw size={16} /> Refazer o plano e os horários</button>
    </section>
  );
}

function FerramentaAberta({ id, ctx, fechar }: { id: string; ctx: Ctx; fechar: () => void }) {
  const p = { ctx, concluir: fechar, feita: true };
  if (id === "colica") return <Colica nome={ctx.bebe?.nome} />;
  if (id === "escada") return <Escada {...p} />;
  if (id === "ritual") return <Ritual {...p} />;
  if (id === "sonecas") return <Sonecas {...p} />;
  if (id === "fome") return <Fome {...p} />;
  if (id === "sinais") return <Sinais {...p} />;
  if (id === "quarto") return <Quarto {...p} />;
  if (id === "madru") return <Madrugada {...p} />;
  if (id === "diag") return <Diagnostico {...p} />;
  if (id === "relatorio") return <Relatorio {...p} />;
  if (id === "problemas") {
    const lista = ((ctx.itens("sono") as { tipo?: string; lista?: { titulo: string; texto: string }[] }[]).find((x) => x.tipo === "problemas")?.lista ?? []);
    return (
      <div>
        <h2 className="text-[1.8rem] leading-[1.1]">E se acontecer… <Emoji e="🩺" /></h2>
        <p className="mt-2 text-[16px] text-ink-soft">As situações que mais tiram a rotina do lugar, e o que fazer.</p>
        <div className="mt-5 space-y-2">{lista.map((x) => <Pergunta key={x.titulo} q={x.titulo}><p>{x.texto}</p></Pergunta>)}</div>
      </div>
    );
  }
  return null;
}
