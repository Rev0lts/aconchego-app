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
import { DESP, PASSOS_RITUAL, PRINCIPAL, RITUAL_PADRAO, abrirMadrugada, checkinsOrdenados, horaDeDormirHoje, hm, min, type Assoc, type Diag, type Horarios } from "./metodo";
import { AULAS, type Aula } from "../lib/aulas";
import { montarDia, noites, type Bloco } from "../lib/rotina";
import { abrirLuz, abrirSons } from "../lib/sons";
import { dur, hhmm, hojeISO, ls, useAgora, useLocal } from "../lib/store";
import { idadeMeses, type Evento } from "../lib/sono";
import { Botao, Folha, Pergunta, cx, useToast } from "../ui";

const SERIF = "font-serif";

/* =============================== Entrada =============================== */
export default function Sono({ ctx }: { ctx: Ctx }) {
  const [setup] = useLocal<number>("ac_sono_setup", 0);
  const [horarios] = useLocal<Horarios | null>("ac_horarios", null);
  const nome = ctx.bebe?.nome || "o bebê";
  if (ctx.bebe?.gestante) {
    return (
      <Pagina>
        <p className="text-[13px] text-ink-mute">Sono</p>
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
  const total = 5;
  const voltar = () => setPasso((p) => Math.max(0, p - 1));

  const comecar = () => {
    ls.set("ac_horarios", { acordar, dormeReal: dorme, alvo, inicio: hojeISO() } satisfies Horarios);
    ls.set("ac_diag", { assoc: assoc ?? "colo", principal: principal ?? 0, lat: 1, desp: 2, data: hojeISO() } satisfies Diag);
    if (!localStorage.getItem("ac_ritual")) ls.set("ac_ritual", RITUAL_PADRAO);
    ls.set("ac_sono_aba", "Rotina");
    ls.set("ac_sono_setup", 3);
  };

  const opcoes = (itens: string[], valor: string, set: (v: string) => void) => (
    <div className="mt-8 grid grid-cols-3 gap-2">
      {itens.map((x) => (
        <button key={x} onClick={() => { set(x); setTimeout(() => setPasso((p) => p + 1), 180); }}
          className={cx("rounded-xl border py-4 text-[19px] tabular-nums transition-colors", valor === x ? "border-ink bg-ink text-fundo" : "border-linha bg-surface")}>{x}</button>
      ))}
    </div>
  );
  const lista = <T,>(itens: { id: T; t: string; d?: string }[], valor: T | null, set: (v: T) => void) => (
    <div className="mt-8 divide-y divide-linha border-y border-linha">
      {itens.map((a) => (
        <button key={String(a.id)} onClick={() => { set(a.id); setTimeout(() => setPasso((p) => p + 1), 180); }} className="flex w-full items-center gap-4 py-4 text-left">
          <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-full border", valor === a.id ? "border-ink bg-ink text-fundo" : "border-ink-mute/50")}>{valor === a.id && <Check size={14} />}</span>
          <span><span className="block text-[18px] font-medium">{a.t}</span>{a.d && <span className="text-[15px] text-ink-mute">{a.d}</span>}</span>
        </button>
      ))}
    </div>
  );

  return (
    <Pagina>
      <div className="flex items-center gap-3">
        {passo > 0 && <button onClick={voltar} className="text-[14px] font-medium text-ink-soft">Voltar</button>}
        <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-linha"><motion.div className="h-full bg-luz" animate={{ width: `${(passo / total) * 100}%` }} /></div>
        <span className="text-[13px] tabular-nums text-ink-mute">{Math.min(passo, total)}/{total}</span>
      </div>
      <AnimatePresence mode="wait">
        <motion.section key={passo} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }} className="pt-10">
          {passo === 0 && (
            <>
              <p className="text-[13px] text-ink-mute">Programa de sono</p>
              <h1 className="mt-2 text-[3.1rem] leading-[0.98]">Vamos montar a rotina de {nome}.</h1>
              <p className="mt-5 max-w-[34ch] text-[17px] leading-relaxed text-ink-soft">Quatro perguntas, um minuto. Depois o app calcula o dia inteiro de {nome}: hora de acordar, sonecas, ritual e uma hora de dormir mais cedo, ajustada noite após noite.</p>
              <ul className="mt-8 divide-y divide-linha border-y border-linha">
                {["A rotina de hoje, que se refaz a cada sono registrado", "Nove capítulos curtos para entender o método", "Uma escada para ele dormir sem depender de você, sem choro sozinho"].map((t) => (
                  <li key={t} className="flex items-start gap-3 py-3.5 text-[16px]"><Check size={18} className="mt-0.5 shrink-0 text-luz" />{t}</li>
                ))}
              </ul>
              <Botao className="mt-8 w-full text-[17px]" onClick={() => setPasso(1)}>Começar <ArrowRight size={18} /></Botao>
            </>
          )}
          {passo === 1 && (<><Titulo k="Pergunta 1" t={`A que horas ${nome} costuma acordar de manhã?`} d="Escolha o horário mais comum. É ele que vai ancorar o dia." />{opcoes(ACORDAR, acordar, setAcordar)}</>)}
          {passo === 2 && (<><Titulo k="Pergunta 2" t={`E a que horas ${nome} pega no sono à noite, hoje?`} d="A hora em que ele realmente dorme, não a hora em que você começa a tentar." />{opcoes(DORME, dorme, setDorme)}</>)}
          {passo === 3 && (<><Titulo k="Pergunta 3" t={`Como ${nome} pega no sono hoje?`} d="Sem certo ou errado. Isso define o primeiro degrau da escada." />{lista(ASSOC, assoc, setAssoc)}</>)}
          {passo === 4 && (<><Titulo k="Pergunta 4" t="O que mais cansa vocês hoje?" d="Vamos começar por aí." />{lista(PRINCIPAL.map((t, i) => ({ id: i, t })), principal, setPrincipal)}</>)}
          {passo === 5 && (
            <>
              <p className="text-[13px] text-ink-mute">O plano de {nome}</p>
              <h1 className="mt-2 text-[3rem] leading-[0.98]">{alvoIdade ? `${nome} vai dormir às ${alvo}.` : `${nome} dorme às ${dorme}, e tudo bem.`}</h1>
              <p className="mt-5 text-[17px] leading-relaxed text-ink-soft">
                {!alvoIdade ? "Antes dos 4 meses o relógio do bebê ainda está se formando. O plano foca em janelas de sono, ritual e sono seguro, sem forçar horário."
                  : ajustes === 0 ? `${nome} já dorme num ótimo horário. O plano vai manter esse ritmo e organizar as sonecas.`
                  : `Hoje começamos às ${dorme}. A cada 2 noites em que ${nome} pegar no sono em até 15 minutos, o app antecipa 15 minutos. São ${ajustes} ajustes até ${alvo}.`}
              </p>
              <PrevisaoDia meses={meses} acordar={acordar} dormir={dorme} />
              <Botao className="mt-8 w-full text-[17px]" onClick={comecar}>Começar o plano hoje</Botao>
            </>
          )}
        </motion.section>
      </AnimatePresence>
    </Pagina>
  );
}

function Titulo({ k, t, d }: { k: string; t: string; d: string }) {
  return (<><p className="text-[13px] text-ink-mute">{k}</p><h1 className="mt-2 text-[2.5rem] leading-[1.02]">{t}</h1><p className="mt-3 text-[16px] leading-relaxed text-ink-soft">{d}</p></>);
}

function PrevisaoDia({ meses, acordar, dormir }: { meses: number; acordar: string; dormir: string }) {
  const amanha = new Date(); amanha.setHours(0, 0, 0, 0); amanha.setDate(amanha.getDate() + 1);
  const { blocos } = montarDia({ agora: amanha.getTime() + 60000, meses, ev: [], acordarPlanejado: acordar, dormirPlanejado: dormir, ritualMin: 25 });
  return (
    <div className="mt-8 border-t border-ink pt-4">
      <p className="text-[13px] text-ink-mute">O primeiro dia do plano</p>
      <div className="mt-2 divide-y divide-linha">
        {blocos.map((b) => (
          <div key={b.id} className="flex items-baseline gap-4 py-2.5">
            <span className={`${SERIF} w-16 text-[1.5rem] tabular-nums`}>{hhmm(b.ini)}</span>
            <span className="text-[16px]">{b.titulo}{b.tipo === "soneca" && b.fim ? <span className="text-ink-mute">, até {hhmm(b.fim)}</span> : null}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =============================== Programa =============================== */
const ABAS = ["Rotina", "Aprender", "Progresso", "Ferramentas"] as const;

function Programa({ ctx }: { ctx: Ctx }) {
  const nome = ctx.bebe?.nome || "o bebê";
  const meses = idadeMeses(ctx.bebe?.nasc) ?? 6;
  const agora = useAgora(30000);
  const [aba, setAba] = useLocal<(typeof ABAS)[number]>("ac_sono_aba", "Rotina");
  const [horarios] = useLocal<Horarios>("ac_horarios", { acordar: "07:00", dormeReal: "21:00", alvo: "19:30", inicio: hojeISO() });
  const [ritual] = useLocal<string[]>("ac_ritual", RITUAL_PADRAO);
  const [ev, setEv] = useLocal<Evento[]>("ac_diario", []);
  const [lidas, setLidas] = useLocal<string[]>("ac_aulas", []);
  const [aberta, setAberta] = useState<string | null>(null);
  const [tocando, setTocando] = useState(false);
  const toast = useToast();
  const plano = horaDeDormirHoje(horarios)!;
  const ritualMin = Math.max(15, Math.min(40, ritual.reduce((a, p) => a + (PASSOS_RITUAL[p]?.min ?? 4), 0)));
  const dia = montarDia({ agora, meses, ev, acordarPlanejado: horarios.acordar, dormirPlanejado: plano.hora, ritualMin });
  const semana = Math.max(1, Math.floor((new Date(hojeISO()).getTime() - new Date(horarios.inicio).getTime()) / (7 * 864e5)) + 1);
  const proxAula = AULAS.find((a) => !lidas.includes(a.id));
  const h = new Date(agora).getHours();
  const abaAtual = (ABAS as readonly string[]).includes(aba) ? aba : "Rotina";

  const add = (e: "dorme" | "acorda", msg: string) => { setEv([...ls.get<Evento[]>("ac_diario", []), { t: Date.now(), e }]); toast(msg); };
  const desfazer = () => { const l = [...ls.get<Evento[]>("ac_diario", [])].sort((a, b) => a.t - b.t); if (!l.length) return; setEv(l.slice(0, -1)); toast("Último registro desfeito"); };

  const dek = plano.chegou
    ? `${nome} chegou ao horário ideal. Agora o trabalho é manter.`
    : `Semana ${semana} do plano. ${plano.faltam} ${plano.faltam === 1 ? "ajuste" : "ajustes"} de 15 minutos até ${horarios.alvo}, com ${plano.boas} ${plano.boas === 1 ? "noite boa" : "noites boas"} até agora.`;

  return (
    <div className="pb-8">
      <header className="px-5 pt-[calc(22px+env(safe-area-inset-top))]">
        <p className="text-[13px] text-ink-mute">Programa de sono</p>
        <h1 className="mt-1 text-[2.9rem] leading-[0.98]">{nome} dorme às {hhmm(dia.berco)} hoje.</h1>
        <p className="mt-3 text-[16px] leading-relaxed text-ink-soft">{dek}</p>
      </header>

      <nav className="sticky top-0 z-20 mt-5 border-b border-linha bg-fundo/95 px-5 backdrop-blur">
        <div className="sem-barra flex justify-between gap-4 overflow-x-auto">
          {ABAS.map((a) => (
            <button key={a} onClick={() => setAba(a)} className={cx("relative shrink-0 py-3.5 text-[15px] transition-colors", abaAtual === a ? "font-semibold text-ink" : "text-ink-mute")}>
              {a}
              {abaAtual === a && <motion.span layoutId="aba-sono" className="absolute inset-x-0 -bottom-px h-[2px] bg-ink" />}
            </button>
          ))}
        </div>
      </nav>

      <AnimatePresence mode="wait">
        <motion.div key={abaAtual} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="px-5 pt-6">
          {abaAtual === "Rotina" && (
            <div className="space-y-10">
              <Rotina dia={dia} agora={agora} nome={nome} ritual={ritual} desfazer={desfazer} onAcao={(b) => {
                if (b.tipo === "acordar") add("acorda", `Bom dia! A rotina de ${nome} foi recalculada.`);
                else if (b.tipo === "soneca") b.emCurso ? add("acorda", "Acordou da soneca. A próxima já foi calculada.") : add("dorme", "Soneca registrada. Bom descanso!");
                else if (b.tipo === "ritual") setTocando(true);
                else add("dorme", `Boa noite, ${nome}!`);
              }} />

              {(h >= 18 || h < 6) && (
                <section className="rounded-[14px] border border-transparent bg-[#181713] p-6 text-[#f1ede4] noite:border-linha">
                  <p className="text-[13px] opacity-60">Esta noite</p>
                  <p className={`${SERIF} mt-1 text-[2rem] leading-tight`}>Se {nome} acordar, toque aqui primeiro.</p>
                  <button onClick={abrirMadrugada} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#f1ede4] py-4 text-[16px] font-semibold text-[#181713]"><MoonStar size={19} /> {nome} acordou</button>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button onClick={abrirSons} className="flex items-center justify-center gap-2 rounded-full border border-white/20 py-3 text-[15px]"><Music size={17} /> Sons</button>
                    <button onClick={abrirLuz} className="flex items-center justify-center gap-2 rounded-full border border-white/20 py-3 text-[15px]"><Lamp size={17} /> Luz noturna</button>
                  </div>
                </section>
              )}

              {h >= 5 && h < 12 && <CheckinManha nome={nome} />}

              {proxAula && (
                <section className="border-t border-ink pt-4">
                  <p className="text-[13px] text-ink-mute">Leitura de hoje, {proxAula.min} minutos</p>
                  <button onClick={() => setAberta(`aula:${proxAula.id}`)} className="mt-2 block w-full text-left">
                    <h2 className="text-[2rem] leading-[1.05]">{proxAula.titulo}</h2>
                    <p className={`${SERIF} mt-2 text-[1.2rem] italic leading-snug text-ink-soft`}>{proxAula.linha}</p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-semibold">Ler o capítulo <ArrowRight size={16} /></span>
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
function Rotina({ dia, agora, nome, ritual, onAcao, desfazer }: { dia: ReturnType<typeof montarDia>; agora: number; nome: string; ritual: string[]; onAcao: (b: Bloco) => void; desfazer: () => void }) {
  const detalhe = (b: Bloco) => {
    if (b.tipo === "acordar") return b.real ? "início do dia" : "abra as cortinas e deixe a luz entrar";
    if (b.tipo === "soneca") {
      if (b.emCurso) return `dormindo há ${dur((agora - b.ini) / 6e4)}`;
      if (b.real && b.fim) return `dormiu ${dur((b.fim - b.ini) / 6e4)}`;
      if (b.estado === "passou") return "não registrada";
      return `até ${hhmm(b.fim!)}, cerca de ${dur((b.fim! - b.ini) / 6e4)}`;
    }
    if (b.tipo === "ritual") return ritual.slice(0, 4).map((p) => PASSOS_RITUAL[p]?.nome.toLowerCase()).filter(Boolean).join(", ");
    return b.real ? "boa noite" : "sonolento, ainda de olhos abertos";
  };
  const acao = (b: Bloco) => b.tipo === "acordar" ? `${nome} acordou` : b.tipo === "soneca" ? (b.emCurso ? "Acordou da soneca" : "Começou a soneca") : b.tipo === "ritual" ? "Começar o ritual guiado" : `${nome} dormiu`;
  const icone = (b: Bloco): LucideIcon => b.tipo === "acordar" ? Sun : b.tipo === "soneca" ? Moon : b.tipo === "ritual" ? Sparkles : MoonStar;
  return (
    <section>
      <div className="flex items-end justify-between border-b border-ink pb-2">
        <h2 className="text-[1.9rem] leading-none">A rotina de hoje</h2>
        <button onClick={desfazer} className="flex items-center gap-1 text-[13px] text-ink-mute"><Undo2 size={14} /> desfazer</button>
      </div>
      <ol>
        {dia.blocos.map((b) => {
          const I = icone(b);
          const ativo = b.estado === "agora";
          return (
            <li key={b.id} className={cx("grid grid-cols-[64px_1fr] gap-4 border-b border-linha py-4", (b.estado === "feito" || b.estado === "passou") && "opacity-55")}>
              <span className={`${SERIF} pt-0.5 text-[1.6rem] leading-none tabular-nums`}>{hhmm(b.ini)}</span>
              <div className={cx(ativo && "-my-1 rounded-[12px] bg-salvia-t px-4 py-3")}>
                <p className="flex items-center gap-2 text-[17px] font-semibold">
                  <I size={17} className={ativo ? "text-luz" : "text-ink-mute"} />{b.titulo}
                  {b.estado === "feito" && <Check size={16} className="text-luz" />}
                  {ativo && <span className="ml-auto rounded-full bg-luz px-2.5 py-0.5 text-[12px] font-semibold text-fundo">agora</span>}
                </p>
                <p className="mt-0.5 text-[15px] text-ink-soft">{detalhe(b)}</p>
                {ativo && (
                  <button onClick={() => onAcao(b)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-btn py-3.5 text-[16px] font-semibold text-btn-ink">
                    {b.tipo === "ritual" ? <Play size={17} fill="currentColor" /> : null}{acao(b)}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {dia.nota && <p className={`${SERIF} mt-5 border-l-2 border-luz pl-4 text-[1.2rem] italic leading-snug text-ink-soft`}>{dia.nota}</p>}
      <p className="mt-4 text-[14px] leading-relaxed text-ink-mute">A rotina usa as janelas de sono da idade e se refaz sozinha a cada sono que você registra aqui ou no botão +.</p>
    </section>
  );
}

/* ---------- Aprender ---------- */
function Aprender({ lidas, abrir, abrirExtra }: { lidas: string[]; abrir: (id: string) => void; abrirExtra: (id: string) => void }) {
  return (
    <section>
      <div className="border-b border-ink pb-2">
        <h2 className="text-[1.9rem] leading-none">O método, em nove capítulos</h2>
        <p className="mt-2 text-[15px] text-ink-mute">{lidas.length} de {AULAS.length} lidos. Cada um leva poucos minutos e termina com algo para fazer hoje.</p>
      </div>
      <ol>
        {AULAS.map((a, i) => {
          const lida = lidas.includes(a.id);
          return (
            <li key={a.id} className="border-b border-linha">
              <button onClick={() => abrir(a.id)} className="grid w-full grid-cols-[44px_1fr_auto] items-start gap-3 py-5 text-left">
                <span className={`${SERIF} text-[2.2rem] leading-none text-ink-mute`}>{i + 1}</span>
                <span>
                  <span className={`${SERIF} block text-[1.45rem] leading-tight`}>{a.titulo}</span>
                  <span className="mt-1 block text-[15px] leading-snug text-ink-soft">{a.linha}</span>
                  <span className="mt-2 block text-[13px] text-ink-mute">{a.min} minutos{lida ? ", lido" : ""}</span>
                </span>
                {lida ? <Check size={18} className="mt-1 text-luz" /> : <ChevronRight size={18} className="mt-1 text-ink-mute" />}
              </button>
            </li>
          );
        })}
      </ol>
      <div className="mt-8 grid grid-cols-2 gap-3">
        <button onClick={() => abrirExtra("problemas")} className="rounded-[14px] bg-surface-2 p-4 text-left"><Stethoscope size={20} className="text-luz" /><p className="mt-3 font-semibold">E se acontecer…</p><p className="text-[14px] text-ink-mute">dentes, doença, viagem, regressões</p></button>
        <button onClick={() => abrirExtra("aula:seguro")} className="rounded-[14px] bg-surface-2 p-4 text-left"><ShieldCheck size={20} className="text-luz" /><p className="mt-3 font-semibold">Sono seguro</p><p className="text-[14px] text-ink-mute">o que a pediatria orienta</p></button>
      </div>
    </section>
  );
}

function Leitor({ aula, n, lida, marcar, ferramenta }: { aula: Aula; n: number; lida: boolean; marcar: () => void; ferramenta: (id: string) => void }) {
  return (
    <article className="pb-2">
      <p className="text-[13px] text-ink-mute">Capítulo {n} de {AULAS.length}, {aula.min} minutos</p>
      <h2 className="mt-2 text-[2.5rem] leading-[1.02]">{aula.titulo}</h2>
      <p className={`${SERIF} mt-3 text-[1.35rem] italic leading-snug text-ink-soft`}>{aula.linha}</p>
      <div className="mt-6 space-y-6 border-t border-linha pt-6">
        {aula.secoes.map((s) => (
          <section key={s.t}>
            <h3 className="text-[1.45rem] leading-tight">{s.t}</h3>
            {s.p.map((p, i) => <p key={i} className="mt-2.5 text-[17px] leading-[1.6] text-ink-soft">{p}</p>)}
          </section>
        ))}
      </div>
      <div className="mt-7 rounded-[14px] border-l-2 border-luz bg-salvia-t p-5">
        <p className="text-[13px] font-semibold text-luz">Para fazer hoje</p>
        <p className="mt-1.5 text-[17px] leading-relaxed">{aula.hoje}</p>
        {aula.ferramenta && <button onClick={() => ferramenta(aula.ferramenta!.id)} className="mt-3 inline-flex items-center gap-1.5 text-[15px] font-semibold">{aula.ferramenta.rot} <ArrowRight size={15} /></button>}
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
  return (
    <section className="space-y-10">
      <div>
        <div className="border-b border-ink pb-2"><h2 className="text-[1.9rem] leading-none">Rumo às {horarios.alvo}</h2></div>
        <p className="mt-3 text-[15px] text-ink-soft">A hora em que {nome} pegou no sono em cada noite das últimas duas semanas.</p>
        {comDados.length ? (
          <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 w-full" role="img" aria-label="Gráfico da hora de dormir nas últimas duas semanas">
            {[18, 19, 20, 21, 22, 23].map((hh) => <g key={hh}><line x1={16} x2={W - 16} y1={y(hh * 60)} y2={y(hh * 60)} stroke="var(--line)" /><text x={W - 14} y={y(hh * 60) - 3} textAnchor="end" fontSize="10" fill="var(--ink-mute)">{hh}h</text></g>)}
            <line x1={16} x2={W - 16} y1={y(alvoM)} y2={y(alvoM)} stroke="var(--luz)" strokeWidth={1.5} strokeDasharray="4 4" />
            <text x={16} y={y(alvoM) - 5} fontSize="10" fill="var(--luz)" fontWeight="600">meta {horarios.alvo}</text>
            <polyline fill="none" stroke="var(--ink)" strokeWidth={1.5} points={comDados.map((p) => `${p.x},${y(p.m!)}`).join(" ")} />
            {comDados.map((p, i) => <circle key={i} cx={p.x} cy={y(p.m!)} r={3.5} fill="var(--bg)" stroke="var(--ink)" strokeWidth={1.5} />)}
            <text x={16} y={H - 4} fontSize="10" fill="var(--ink-mute)">há 14 dias</text>
            <text x={W - 16} y={H - 4} fontSize="10" fill="var(--ink-mute)" textAnchor="end">hoje</text>
          </svg>
        ) : <p className="mt-4 rounded-[14px] bg-surface-2 p-5 text-[15px] text-ink-soft">Registre quando {nome} dormir à noite. Em poucos dias o gráfico mostra a hora de dormir chegando mais cedo.</p>}
      </div>

      <div>
        <div className="grid grid-cols-3 border-y border-ink">
          {[[String(seguidas), "noites boas seguidas"], [plano.chegou ? "0" : String(plano.faltam), "ajustes até a meta"], [desp === null ? "–" : desp.toFixed(1).replace(".", ","), "despertares por noite"]].map(([v, r], i) => (
            <div key={r} className={cx("py-4 pr-2", i > 0 && "border-l border-linha pl-3")}>
              <p className={`${SERIF} text-[2.4rem] leading-none`}>{v}</p>
              <p className="mt-1.5 text-[13px] leading-tight text-ink-mute">{r}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[14px] text-ink-mute">Hoje a hora de dormir é {hm(min(plano.hora))}. Noite boa é quando ele pega no sono em até 15 minutos, marcado no check-in da manhã.</p>
      </div>

      {degraus && (
        <div>
          <div className="flex items-end justify-between border-b border-ink pb-2"><h2 className="text-[1.9rem] leading-none">A escada</h2><button onClick={() => abrir("escada")} className="text-[14px] font-semibold">Abrir</button></div>
          <div className="mt-4 flex items-end gap-1.5">{degraus.map((_, i) => <div key={i} className={cx("flex-1 rounded-sm", i <= degrau ? "bg-luz" : "bg-linha")} style={{ height: 10 + i * 7 }} />)}</div>
          <p className={`${SERIF} mt-4 text-[1.5rem] leading-tight`}>Degrau {degrau + 1}: {degraus[degrau]?.titulo}</p>
          <p className="mt-1.5 text-[16px] leading-relaxed text-ink-soft">{degraus[degrau]?.como}</p>
        </div>
      )}

      <button onClick={() => abrir("relatorio")} className="flex w-full items-center justify-between border-y border-linha py-4 text-left">
        <span className="flex items-center gap-3"><BarChart3 size={19} className="text-luz" /><span className="text-[17px] font-medium">Relatório completo da semana</span></span><ChevronRight size={18} className="text-ink-mute" />
      </button>
      {desp !== null && <p className="text-[13px] text-ink-mute">Despertares contados no check-in: {DESP.join(", ").toLowerCase()}.</p>}
    </section>
  );
}

/* ---------- Ferramentas ---------- */
const FERRS: { id: string; Ic: LucideIcon; t: string; d: string }[] = [
  { id: "escada", Ic: Footprints, t: "A escada", d: "o degrau de hoje e o que fazer de madrugada" },
  { id: "ritual", Ic: Sparkles, t: "Ritual da noite", d: "escolha os passos e a ordem" },
  { id: "sonecas", Ic: Clock, t: "Planejador de sonecas", d: "horários pela idade" },
  { id: "fome", Ic: Milk, t: "Fome ou hábito?", d: "decida na hora, de madrugada" },
  { id: "sinais", Ic: Eye, t: "Sinais de sono", d: "quando começar a soneca" },
  { id: "quarto", Ic: Casa, t: "Quarto ideal", d: "escuro, temperatura, segurança" },
  { id: "madru", Ic: MoonStar, t: "Ajustes da madrugada", d: "quanto esperar antes de entrar" },
  { id: "sons", Ic: Music, t: "Sons para dormir", d: "ruído branco, shhh, útero" },
  { id: "luz", Ic: Lamp, t: "Luz noturna", d: "tela quente e fraca" },
  { id: "diag", Ic: BookOpen, t: "Refazer o diagnóstico", d: "quando algo mudar" },
];

function Ferramentas({ abrir, refazer }: { abrir: (id: string) => void; refazer: () => void }) {
  return (
    <section>
      <div className="border-b border-ink pb-2"><h2 className="text-[1.9rem] leading-none">Ferramentas</h2></div>
      <ul>
        {FERRS.map((f) => (
          <li key={f.id} className="border-b border-linha">
            <button onClick={() => (f.id === "sons" ? abrirSons() : f.id === "luz" ? abrirLuz() : abrir(f.id))} className="flex w-full items-center gap-4 py-4 text-left">
              <f.Ic size={20} className="shrink-0 text-luz" strokeWidth={1.8} />
              <span className="flex-1"><span className="block text-[17px] font-medium">{f.t}</span><span className="text-[14px] text-ink-mute">{f.d}</span></span>
              <ChevronRight size={18} className="text-ink-mute" />
            </button>
          </li>
        ))}
      </ul>
      <button onClick={() => { if (confirm("Refazer o plano de sono? Os registros continuam guardados.")) refazer(); }} className="mt-6 flex items-center gap-2 text-[15px] font-medium text-ink-soft"><RotateCcw size={16} /> Refazer o plano e os horários</button>
    </section>
  );
}

function FerramentaAberta({ id, ctx, fechar }: { id: string; ctx: Ctx; fechar: () => void }) {
  const p = { ctx, concluir: fechar, feita: true };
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
        <h2 className="text-[2.4rem] leading-[1.02]">E se acontecer…</h2>
        <p className="mt-2 text-[16px] text-ink-soft">As situações que mais tiram a rotina do lugar, e o que fazer.</p>
        <div className="mt-5 space-y-2">{lista.map((x) => <Pergunta key={x.titulo} q={x.titulo}><p>{x.texto}</p></Pergunta>)}</div>
      </div>
    );
  }
  return null;
}
