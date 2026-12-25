import { confirmar } from "../ui";
import { CampoData } from "../campos";
import { SexoEscolha } from "./Boas";
import type { Sexo } from "../lib/genero";
import { comEmoji, Emoji } from "../lib/emoji";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Baby, CalendarDays, Check, ChevronLeft, ChevronRight, Play, Plus, Square, Trash2 } from "lucide-react";
import type { Ctx } from "./AppMae";
import { Cabecalho } from "./comum";
import { Documentos, Remedios } from "./Saude";
import { PrimeirosPassos } from "./Passos";
import { TIPOS_EVENTO, dataBonita, isoDe, ocorreEm, uid, useAgenda } from "../lib/dados";
import { VACINAS_GESTANTE, FONTE_VACINAS } from "../lib/vacinas";
import { semanaDe, examesDaFase, SINAIS_ALERTA } from "../lib/semanas";
import { dur, hhmm, hojeISO, ls, useAgora, useLocal } from "../lib/store";
import { Botao, Campo, Cartao, Confete, Folha, Lua, Nuvem, cx, inputCls, useToast } from "../ui";

/* ---------------- Contas da gestação ---------------- */
export function gestacao(dpp: string) {
  const faltam = Math.ceil((new Date(dpp + "T12:00:00").getTime() - new Date(hojeISO() + "T12:00:00").getTime()) / 864e5);
  const dias = Math.max(0, 280 - faltam);
  const sem = Math.floor(dias / 7), d = dias % 7;
  const tri = sem < 14 ? 1 : sem < 28 ? 2 : 3;
  return { faltam, dias, sem, d, tri, texto: `${sem} semana${sem === 1 ? "" : "s"}${d ? ` e ${d} dia${d === 1 ? "" : "s"}` : ""}` };
}

/** O que costuma acontecer em cada fase (informação geral; o obstetra acompanha o seu caso). */
const FASES: { ate: number; bebe: string; voce: string }[] = [
  { ate: 8, bebe: "O coraçãozinho começa a bater e os órgãos principais estão se formando.", voce: "Enjoo e cansaço são comuns. Comece o pré-natal o quanto antes e pergunte sobre o ácido fólico." },
  { ate: 13, bebe: "Já tem braços, pernas e dedinhos. No fim desta fase, quase todos os órgãos estão formados.", voce: "É a época do ultrassom morfológico do 1º trimestre. Anote suas dúvidas para a consulta." },
  { ate: 18, bebe: "Começa a se mexer, mas você talvez ainda não sinta. Os ossos ficam mais firmes.", voce: "Muitas mulheres sentem mais disposição agora. Bom momento para planejar o enxoval." },
  { ate: 22, bebe: "Você pode começar a sentir os primeiros movimentos, como bolhinhas. Ele já ouve sons.", voce: "Época do ultrassom morfológico do 2º trimestre. A partir da 20ª semana, vacina dTpa." },
  { ate: 27, bebe: "Ganha peso e os pulmões continuam se desenvolvendo. Reage à sua voz.", voce: "Hora de pensar no plano de parto e conhecer a maternidade." },
  { ate: 31, bebe: "Abre os olhos e tem períodos de sono e de agitação. Os chutes ficam fortes.", voce: "A partir da 28ª semana, vacina contra o VSR. As consultas ficam mais frequentes." },
  { ate: 35, bebe: "Engorda bastante e vai se posicionando para o parto.", voce: "Deixe a mala da maternidade pronta até a 36ª semana." },
  { ate: 38, bebe: "Está quase pronto. A partir da 37ª semana, o bebê é considerado a termo.", voce: "Consultas semanais. Aprenda a cronometrar as contrações e saiba a hora de ir à maternidade." },
  { ate: 45, bebe: "Pronto para nascer! Cada bebê escolhe o seu dia.", voce: "Descanse, fique perto da mala e siga as orientações do seu obstetra." },
];
const fase = (sem: number) => FASES.find((f) => sem <= f.ate) ?? FASES[FASES.length - 1];

/* ---------------- Semana a semana ---------------- */
function SemanaCard({ sem, nome }: { sem: number; nome: string }) {
  const atual = Math.min(42, Math.max(4, sem));
  const [ver, setVer] = useState(atual);
  const [alerta, setAlerta] = useState(false);
  const w = semanaDe(ver);
  const exames = examesDaFase(ver);
  return (
    <Cartao className="!p-0 overflow-hidden">
      <div className="flex items-center gap-3 bg-gradient-to-r from-salvia-t to-manteiga-t p-4">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-surface shadow-macia"><Emoji e={w.emoji} className="!h-11 !w-11" /></div>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-extrabold text-ink-soft">{ver === atual ? `Semana ${ver} · agora` : `Semana ${ver}`}</p>
          <p className="font-serif text-[1.15rem] font-semibold leading-tight">Do tamanho de {w.fruta}</p>
          <p className="text-[13px] text-ink-soft">cerca de {w.cm}{w.g ? ` e ${w.g}` : ""}</p>
        </div>
        <div className="flex shrink-0 flex-col gap-1">
          <button aria-label="Semana anterior" disabled={ver <= 4} onClick={() => setVer(ver - 1)} className="grid h-8 w-8 place-items-center rounded-full bg-surface text-ink-soft disabled:opacity-30"><ChevronLeft size={18} /></button>
          <button aria-label="Próxima semana" disabled={ver >= 42} onClick={() => setVer(ver + 1)} className="grid h-8 w-8 place-items-center rounded-full bg-surface text-ink-soft disabled:opacity-30"><ChevronRight size={18} /></button>
        </div>
      </div>
      <div className="space-y-2.5 p-4 pt-3">
        <p><b><Emoji e="👶" /> {comEmoji(nome || "O bebê")}:</b> {w.bebe}</p>
        <p><b><Emoji e="🤰" /> Você:</b> {w.voce}</p>
        {w.dica && <p className="rounded-2xl bg-lilas-t p-3 text-[14px]"><Emoji e="💡" /> {w.dica}</p>}
        {exames.length > 0 && (
          <div className="rounded-2xl bg-azul-t p-3">
            <p className="text-[13px] font-extrabold"><Emoji e="🔬" /> Exames desta fase</p>
            {exames.map((e) => <p key={e.t} className="mt-1 text-[13px]"><b>{e.t}</b> <span className="text-ink-soft">({e.de} a {e.ate} semanas)</span>: {e.d}</p>)}
          </div>
        )}
        <button onClick={() => setAlerta(!alerta)} className="flex w-full items-center justify-between rounded-2xl bg-rosa-t px-3 py-2.5 text-left text-[14px] font-extrabold text-rosa-600">
          <span><Emoji e="🚨" /> Sinais de alerta: quando não esperar a consulta</span><ChevronRight size={18} className={cx("transition-transform", alerta && "rotate-90")} />
        </button>
        {alerta && (
          <ul className="space-y-1 rounded-2xl bg-rosa-t/60 p-3 text-[14px]">
            {SINAIS_ALERTA.map((x) => <li key={x} className="flex gap-2"><span className="text-rosa-600">•</span>{x}</li>)}
            <li className="pt-1 font-bold">Nesses casos, vá para a maternidade ou ligue para o seu obstetra.</li>
          </ul>
        )}
        <p className="text-[11px] text-ink-mute">Medidas médias: cada bebê cresce no seu ritmo. Informação geral, seu obstetra acompanha o seu caso.</p>
      </div>
    </Cartao>
  );
}

/* ---------------- Hoje (gestante) ---------------- */
export function HojeGestante({ ctx }: { ctx: Ctx }) {
  const bebe = ctx.bebe!;
  const g = gestacao(bebe.nasc);
  const mae = (ctx.sessao.nome || "").split(" ")[0];
  const { eventos } = useAgenda();
  const [vac] = useLocal<Record<string, { data: string }>>("ac_vac_gest", {});
  const [mala] = useLocal<Record<string, boolean>>("ac_mala", {});
  const [nasceu, setNasceu] = useState(false);
  const proximos = (() => {
    const out: { e: (typeof eventos)[number]; dia: string }[] = [];
    for (let k = 0; k <= 45 && out.length < 3; k++) { const d = new Date(); d.setDate(d.getDate() + k); const iso = isoDe(d); for (const e of eventos) if (ocorreEm(e, iso) && out.length < 3) out.push({ e, dia: iso }); }
    return out;
  })();
  const vacPend = VACINAS_GESTANTE.filter((v) => !vac[v.id] && (v.semana === null || g.sem >= v.semana - 2));
  const totalMala = ITENS_MALA.reduce((a, s) => a + s.itens.length, 0), feitosMala = Object.values(mala).filter(Boolean).length;
  const nome = bebe.nome || "o bebê";
  return (
    <div className="space-y-4 px-4 pt-[calc(12px+env(safe-area-inset-top))]">
      <section className="relative overflow-hidden rounded-[34px] bg-gradient-to-br from-rosa-t via-lilas-t to-azul-t p-5 pb-6 text-ink">
        <Lua className="absolute right-5 top-4 h-11 w-11 opacity-80" />
        <p className="relative text-sm font-bold opacity-80">Oi{comEmoji(mae ? `, ${mae}` : "")} <Emoji e="💗" /></p>
        <h1 className="relative mt-1 font-serif text-[2rem] font-semibold leading-tight">{comEmoji(g.texto)}</h1>
        <p className="relative mt-2 text-sm font-bold opacity-75">{comEmoji(g.tri)}º trimestre · {comEmoji(g.faltam > 0 ? `faltam ${g.faltam} dias para a data prevista` : g.faltam === 0 ? "a data prevista é hoje!" : `${-g.faltam} dias depois da data prevista`)}</p>
        <div className="relative mt-4 h-3 overflow-hidden rounded-full bg-surface/60">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-rosa-300 to-lilas-400" initial={{ width: 0 }} animate={{ width: `${Math.min(100, (g.dias / 280) * 100)}%` }} transition={{ duration: 1 }} />
        </div>
        <div className="relative mt-1 flex justify-between text-[10px] font-extrabold opacity-60"><span>1º tri</span><span>2º tri</span><span>3º tri</span><span>40 sem</span></div>
      </section>

      <SemanaCard sem={g.sem} nome={bebe.nome} />

      <div className="grid grid-cols-2 gap-2.5">
        {(() => {
          const atalhos = [
            { to: "/app/contracoes", e: "⏱️", t: "Contrações", d: "Cronômetro" },
            { to: "/app/preparo", e: "🧳", t: "Mala", d: `${feitosMala} de ${totalMala} itens` },
            { to: "/app/saude", e: "🔬", t: "Exames", d: "Fotos e vacinas" },
            { to: "/app/agenda", e: "🩺", t: "Pré-natal", d: "Consultas e dúvidas" },
          ];
          // no 1º e no 2º trimestre, o que importa primeiro são os exames e as consultas
          return g.sem >= 28 ? atalhos : [atalhos[2], atalhos[3], atalhos[1], atalhos[0]];
        })().map((x) => (
          <Link key={x.to} to={x.to}><motion.div whileTap={{ scale: 0.96 }} className="rounded-[22px] bg-surface p-4 shadow-macia"><span className="text-2xl">{comEmoji(x.e)}</span><p className="mt-1 font-bold">{comEmoji(x.t)}</p><p className="text-xs text-ink-soft">{comEmoji(x.d)}</p></motion.div></Link>
        ))}
      </div>

      <PrimeirosPassos ctx={ctx} />

      {vacPend.length > 0 && (
        <Link to="/app/saude" className="block">
          <Cartao tom="salvia" className="flex items-center gap-3">
            <span className="text-2xl"><Emoji e="💉" /></span>
            <div className="flex-1 text-sm"><p className="font-bold">Vacinas da gestação</p><p className="text-ink-soft">{comEmoji(vacPend.map((v) => v.nome.split(" (")[0]).join(", "))}</p></div>
            <ChevronRight className="text-ink-mute" />
          </Cartao>
        </Link>
      )}

      <Link to="/app/agenda" className="block">
        <Cartao tom="azul">
          <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-lg font-semibold"><CalendarDays size={20} /> Próximas consultas</h2><ChevronRight className="text-ink-mute" /></div>
          {proximos.length ? (
            <div className="mt-3 space-y-2">{proximos.map(({ e, dia }, k) => (
              <div key={k} className="flex items-center gap-3 rounded-2xl bg-surface p-3"><span className="text-xl">{comEmoji(TIPOS_EVENTO[e.tipo].emoji)}</span><div className="min-w-0 flex-1"><p className="truncate font-bold">{comEmoji(e.titulo)}</p><p className="text-xs text-ink-soft">{comEmoji(dataBonita(dia))} · {comEmoji(e.hora)}</p></div></div>
            ))}</div>
          ) : <p className="mt-1 text-sm text-ink-soft">Marque as consultas do pré-natal e os ultrassons com lembrete no celular.</p>}
          <p className="mt-3 text-xs text-ink-soft">No pré-natal do SUS, o costume é: consultas mensais até a 28ª semana, a cada 15 dias até a 36ª, e semanais depois disso. Siga o que sua equipe combinar.</p>
        </Cartao>
      </Link>

      <motion.button whileTap={{ scale: 0.97 }} onClick={() => setNasceu(true)} className="flex w-full items-center gap-4 rounded-[28px] bg-gradient-to-br from-rosa-300 to-rosa-400 p-5 text-left text-white shadow-macia">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/25"><Baby size={30} /></span>
        <div><p className="font-serif text-xl font-semibold">{comEmoji(nome === "o bebê" ? "O bebê nasceu!" : `${bebe.nome} nasceu!`)}</p><p className="text-sm opacity-90">Toque aqui no grande dia: o app vira o app do bebê.</p></div>
      </motion.button>
      <Nasceu aberta={nasceu} fechar={() => setNasceu(false)} nomeAtual={bebe.nome} dpp={bebe.nasc} />
      <p className="px-6 pb-2 text-center text-xs text-ink-mute">O Aconchego não substitui o acompanhamento pré-natal.</p>
    </div>
  );
}

function Nasceu({ aberta, fechar, nomeAtual, dpp }: { aberta: boolean; fechar: () => void; nomeAtual: string; dpp: string }) {
  const [nome, setNome] = useState(nomeAtual);
  const [sexoN, setSexoN] = useState<Sexo | undefined>(ls.get<{ sexo?: Sexo } | null>("ac_bebe", null)?.sexo);
  const [data, setData] = useState(hojeISO() < dpp ? hojeISO() : hojeISO());
  const [festa, setFesta] = useState(false);
  return (
    <Folha aberta={aberta} fechar={fechar}>
      <div className="space-y-4 text-center">
        <Confete ativo={festa} />
        <p className="text-5xl"><Emoji e="🎉" /></p>
        <h2 className="text-2xl font-semibold">Parabéns! {sexoN === "menina" ? "Bem-vinda" : "Bem-vindo"} ao mundo{comEmoji(nome ? `, ${nome}` : "")}!</h2>
        <p className="text-ink-soft">Agora o Aconchego vira o app do bebê: registro de mamadas, sono, vacinas e memórias. Suas consultas, fotos e anotações continuam aqui.</p>
        <div className="space-y-3 text-left">
          <Campo rot="Nome do bebê"><input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome ou apelido" className={inputCls} /></Campo>
          <Campo rot="Data de nascimento"><CampoData max={hojeISO()} value={data} onChange={setData} /></Campo>
          <div><p className="mb-1.5 text-sm font-bold text-ink-soft">É menina ou menino?</p><SexoEscolha valor={sexoN} mudar={setSexoN} /></div>
        </div>
        <Botao className="w-full text-lg" disabled={!nome.trim() || !data || !sexoN} onClick={() => {
          setFesta(true);
          const mem = ls.get<Record<string, unknown>>("ac_memorias", {});
          ls.set("ac_memorias", { ...mem, nasceu: { data, nota: undefined } });
          ls.set("ac_gestacao_fim", { dpp, nasceu: data });
          setTimeout(() => { ls.set("ac_bebe", { nome: nome.trim(), nasc: data, sexo: sexoN }); location.href = "/app"; }, 1400);
        }}>Começar o app do bebê</Botao>
      </div>
    </Folha>
  );
}

/* ---------------- Mala da maternidade ---------------- */
export const ITENS_MALA: { sec: string; e: string; itens: string[] }[] = [
  { sec: "Documentos", e: "📄", itens: ["Documento com foto e CPF", "Cartão do SUS ou do plano de saúde", "Caderneta da gestante e exames do pré-natal", "Ultrassons mais recentes", "Plano de parto, se tiver"] },
  { sec: "Para o bebê", e: "👶", itens: ["Bodies (6 a 8)", "Macacões ou mijões com pezinho (6)", "Meias e luvinhas", "Touca ou gorro", "Mantas (2)", "Fraldas RN (1 pacote)", "Lenços umedecidos ou algodão", "Roupa da saída da maternidade", "Bebê conforto para o carro"] },
  { sec: "Para a mamãe", e: "🤱", itens: ["Camisolas ou pijamas com abertura na frente (3)", "Sutiãs de amamentação (2)", "Calcinhas confortáveis (6)", "Absorventes pós-parto", "Chinelo", "Roupão", "Itens de higiene", "Roupa confortável para a saída", "Carregador do celular"] },
  { sec: "Para o acompanhante", e: "🧑", itens: ["Muda de roupa", "Lanches e garrafa de água", "Escova de dente", "Documento"] },
];

export function Preparo({ ctx }: { ctx: Ctx }) {
  const [mala, setMala] = useLocal<Record<string, boolean>>("ac_mala", {});
  const [extras, setExtras] = useLocal<string[]>("ac_mala_extra", []);
  const [novo, setNovo] = useState("");
  const total = ITENS_MALA.reduce((a, s) => a + s.itens.length, 0) + extras.length;
  const feitos = Object.entries(mala).filter(([, v]) => v).length;
  const g = gestacao(ctx.bebe!.nasc);
  const Item = ({ t }: { t: string }) => (
    <button onClick={() => setMala({ ...mala, [t]: !mala[t] })} className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-left">
      <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-full border transition-colors", mala[t] ? "border-salvia-400 bg-salvia-400 text-white" : "border-linha")}>{mala[t] && <Check size={14} strokeWidth={3.5} />}</span>
      <span className={cx("text-sm", mala[t] && "text-ink-mute line-through")}>{comEmoji(t)}</span>
    </button>
  );
  return (
    <>
      <Cabecalho etiqueta="Preparo" titulo="A mala da maternidade" />
      <div className="space-y-4 px-4">
        <Cartao tom="manteiga">
          <div className="flex items-center justify-between"><p className="font-bold">{comEmoji(feitos)} de {comEmoji(total)} itens prontos</p><p className="text-sm font-bold text-ink-soft">{comEmoji(Math.round((feitos / total) * 100))}%</p></div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface"><motion.div className="h-full rounded-full bg-salvia-400" animate={{ width: `${(feitos / total) * 100}%` }} /></div>
          <p className="mt-2 text-sm text-ink-soft">{comEmoji(g.sem < 36 ? "Deixe tudo pronto até a 36ª semana. Confira com a maternidade o que eles pedem." : "Já está na reta final: deixe a mala perto da porta 💗")}</p>
        </Cartao>
        {ITENS_MALA.map((s) => (
          <Cartao key={s.sec} className="!p-3">
            <p className="px-2 pt-1 font-semibold">{comEmoji(s.e)} {comEmoji(s.sec)}</p>
            {s.itens.map((t) => <Item key={t} t={t} />)}
          </Cartao>
        ))}
        <Cartao className="!p-3">
          <p className="px-2 pt-1 font-semibold"><Emoji e="⭐" /> Meus itens</p>
          {extras.map((t) => (
            <div key={t} className="flex items-center"><div className="flex-1"><Item t={t} /></div><button aria-label="Remover" onClick={() => setExtras(extras.filter((x) => x !== t))} className="p-2 text-ink-mute"><Trash2 size={15} /></button></div>
          ))}
          <div className="mt-1 flex gap-2 p-1">
            <input value={novo} onChange={(e) => setNovo(e.target.value)} placeholder="Adicionar item" className={inputCls} />
            <Botao className="!px-4" disabled={!novo.trim()} onClick={() => { setExtras([...extras, novo.trim()]); setNovo(""); }}><Plus size={20} /></Botao>
          </div>
        </Cartao>
        <Link to="/app/contracoes" className="block"><Cartao tom="lilas" className="flex items-center gap-3"><span className="text-2xl"><Emoji e="⏱️" /></span><div className="flex-1"><p className="font-bold">Cronômetro de contrações</p><p className="text-sm text-ink-soft">Para saber a hora de ir à maternidade</p></div><ChevronRight className="text-ink-mute" /></Cartao></Link>
      </div>
    </>
  );
}

/* ---------------- Contrações ---------------- */
type Contr = { id: string; ini: number; fim?: number };
export function Contracoes() {
  const [cs, setCs] = useLocal<Contr[]>("ac_contracoes", []);
  const agora = useAgora(1000);
  const toast = useToast();
  const atual = cs.find((c) => !c.fim);
  const prontas = cs.filter((c) => c.fim).sort((a, b) => b.ini - a.ini);
  const ultHora = prontas.filter((c) => c.ini > agora - 36e5);
  const durMedia = ultHora.length ? ultHora.reduce((a, c) => a + (c.fim! - c.ini), 0) / ultHora.length / 1000 : 0;
  const intervalos = prontas.slice(0, -1).map((c, k) => c.ini - prontas[k + 1].ini).filter((_, k) => prontas[k].ini > agora - 36e5);
  const intMedio = intervalos.length ? intervalos.reduce((a, b) => a + b, 0) / intervalos.length / 6e4 : 0;
  const seg = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const navigate = useNavigate();
  return (
    <>
      <Cabecalho etiqueta="Contrações" titulo="Cronômetro de contrações" />
      <div className="space-y-4 px-4">
        <motion.button whileTap={{ scale: 0.96 }} onClick={() => {
          if (atual) setCs(cs.map((c) => (c.id === atual.id ? { ...c, fim: Date.now() } : c)));
          else { setCs([...cs, { id: uid(), ini: Date.now() }]); }
        }} className={cx("mx-auto grid aspect-square w-64 place-items-center rounded-full text-center shadow-macia transition-colors", atual ? "bg-gradient-to-br from-rosa-300 to-rosa-400 text-white" : "bg-gradient-to-br from-lilas-t to-rosa-t text-ink")}>
          <div>
            {atual ? <Square size={36} className="mx-auto" fill="currentColor" /> : <Play size={40} className="mx-auto" fill="currentColor" />}
            <p className="mt-2 font-serif text-4xl font-semibold tabular-nums">{comEmoji(atual ? seg((agora - atual.ini) / 1000) : "Começou")}</p>
            <p className="text-sm font-bold opacity-80">{comEmoji(atual ? "toque quando passar" : "toque no início da contração")}</p>
          </div>
        </motion.button>
        <div className="grid grid-cols-3 gap-2.5 text-center">
          {[[String(ultHora.length), "na última hora"], [durMedia ? seg(durMedia) : "–", "duração média"], [intMedio ? `${Math.round(intMedio)} min` : "–", "intervalo médio"]].map(([v, r]) => (
            <div key={r} className="rounded-[20px] bg-surface p-3 shadow-macia"><p className="font-serif text-xl font-semibold">{comEmoji(v)}</p><p className="text-[11px] font-bold text-ink-soft">{comEmoji(r)}</p></div>
          ))}
        </div>
        <Cartao tom="manteiga" className="text-sm">
          <p className="font-bold">Quando ir para a maternidade</p>
          <p className="mt-1">Siga o que o seu obstetra combinou. Uma referência comum para o primeiro filho é contrações a cada 5 minutos, durando cerca de 1 minuto, por 1 hora.</p>
          <p className="mt-2 font-bold text-rosa-600">Vá na hora se a bolsa romper, se houver sangramento, se o bebê mexer bem menos que o normal ou se a dor for muito forte e contínua.</p>
        </Cartao>
        <AnimatePresence initial={false}>
          {prontas.slice(0, 15).map((c, k) => (
            <motion.div key={c.id} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between rounded-2xl bg-surface p-3 text-sm shadow-macia">
              <span className="font-bold">{comEmoji(hhmm(c.ini))}</span>
              <span>duração <b>{comEmoji(seg((c.fim! - c.ini) / 1000))}</b></span>
              <span className="text-ink-soft">{comEmoji(prontas[k + 1] ? `intervalo ${dur((c.ini - prontas[k + 1].ini) / 6e4)}` : "primeira")}</span>
            </motion.div>
          ))}
        </AnimatePresence>
        {prontas.length > 0 && (
          <div className="flex justify-between px-1 pb-2">
            <button className="text-sm font-bold text-ink-soft underline" onClick={() => { setCs(cs.slice(0, -1)); toast("Última desfeita"); }}>Desfazer a última</button>
            <button className="text-sm font-bold text-rosa-600" onClick={async () => { if (await confirmar("Apagar todas as contrações?")) setCs([]); }}>Limpar tudo</button>
          </div>
        )}
        <button onClick={() => navigate(-1)} className="w-full pb-4 text-center text-sm font-bold text-ink-soft">Voltar</button>
      </div>
    </>
  );
}

/* ---------------- Saúde (gestante) ---------------- */
export function SaudeGestante({ ctx }: { ctx: Ctx }) {
  const g = gestacao(ctx.bebe!.nasc);
  const [vac, setVac] = useLocal<Record<string, { data: string }>>("ac_vac_gest", {});
  const toast = useToast();
  return (
    <>
      <Cabecalho etiqueta="Saúde" titulo="Minha pasta do pré-natal" />
      <div className="space-y-8 px-4 pt-4">
        <Documentos tipoPadrao="exame" />
        <section>
          <h2 className="mb-2.5 flex items-center gap-2 px-1 text-xl font-semibold"><span><Emoji e="💉" /></span>Vacinas da gestação</h2>
          <div className="space-y-2">
            {VACINAS_GESTANTE.map((v) => {
              const ok = vac[v.id], cedo = v.semana !== null && g.sem < v.semana;
              return (
                <button key={v.id} onClick={() => {
                  if (ok) { const { [v.id]: _, ...r } = vac; setVac(r); } else { setVac({ ...vac, [v.id]: { data: hojeISO() } }); toast("Vacina marcada 💉"); }
                }} className={cx("flex w-full items-center gap-3 rounded-[20px] p-3.5 text-left", ok ? "bg-salvia-t" : "bg-surface shadow-macia")}>
                  <span className={cx("grid h-7 w-7 shrink-0 place-items-center rounded-full border-2", ok ? "border-salvia-400 bg-salvia-400 text-white" : "border-linha")}>{ok && <Check size={15} strokeWidth={3} />}</span>
                  <div className="min-w-0 flex-1"><p className="font-bold leading-tight">{comEmoji(v.nome)}</p><p className="text-xs text-ink-soft">{comEmoji(ok ? `Marcada em ${new Date(ok.data + "T12:00:00").toLocaleDateString("pt-BR")}` : cedo ? `${v.quando} (faltam ${v.semana! - g.sem} semanas)` : v.quando)}</p></div>
                </button>
              );
            })}
          </div>
          <p className="mt-2 px-1 text-xs text-ink-mute">Baseado no {comEmoji(FONTE_VACINAS)}. Confirme no posto e na caderneta da gestante.</p>
        </section>
        <Remedios nome="você" />
        <p className="pb-2 text-center text-xs text-ink-mute"><Emoji e="🔒" /> Fotos e dados de saúde ficam guardados só neste celular.</p>
      </div>
    </>
  );
}
