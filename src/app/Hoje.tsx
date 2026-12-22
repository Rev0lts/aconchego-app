import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { CalendarDays, ChevronRight, FileText, Lamp, Moon, MoonStar, Music, Pill, Sparkles, Sun } from "lucide-react";
import type { Ctx } from "./AppMae";
import { useDiario } from "./comum";
import { CheckinManha } from "./ferramentas";
import { abrirMadrugada, horaDeDormirHoje, min as minDe, type Horarios } from "./metodo";
import { abrirRegistro } from "./Registrar";
import { FotoBebe } from "./Perfil";
import { AvisoIphone, LembreteBackup, PrimeirosPassos } from "./Passos";
import { MARCOS, diaMesversario, useMemorias } from "./Memorias";
import { TIPOS_EVENTO, dataBonita, isoDe, ocorreEm, useAgenda, useRegistros, useRemedios, type Registro } from "../lib/dados";
import { abrirLuz, abrirSons } from "../lib/sons";
import { compartilharResumo } from "../lib/resumo";
import { VACINAS_CRIANCA, dataSugerida } from "../lib/vacinas";
import { dur, hhmm, hojeISO, useAgora, useLocal } from "../lib/store";
import { idadeMeses, idadeTexto, janelaPara, sessoes } from "../lib/sono";
import { Emoji, comEmoji } from "../lib/emoji";
import { Anel, cx, useToast } from "../ui";

const ATALHOS = [
  { id: "sono", e: "😴", n: "Sono" }, { id: "mamada", e: "🍼", n: "Mamada" }, { id: "fralda", e: "🧷", n: "Fralda" },
  { id: "remedio", e: "💊", n: "Remédio" }, { id: "nota", e: "📝", n: "Nota" },
];

function descReg(r: Registro) {
  const d = r.dados;
  switch (r.tipo) {
    case "mamada": return d.modo === "peito" ? { e: "🤱", t: `Peito ${d.lado}`, s: `${d.min} min` } : d.modo === "mamadeira" ? { e: "🍼", t: "Mamadeira", s: `${d.ml} ml` } : { e: "🥣", t: "Comida", s: d.txt };
    case "fralda": return { e: d.tipo === "xixi" ? "💧" : "💩", t: "Fralda", s: { xixi: "xixi", coco: "cocô", ambos: "xixi e cocô" }[d.tipo as string] };
    case "remedio": return { e: "💊", t: d.nome, s: d.dose };
    case "temp": return { e: "🌡️", t: `${Number(d.c).toFixed(1).replace(".", ",")} °C`, s: d.c >= 37.8 ? "febre" : "" };
    default: return { e: "📝", t: "Nota", s: "" };
  }
}

const PERIODOS = ["Hoje", "Ontem", "7 dias"] as const;
const DIAS_SEMANA = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

/** Faixa de sono em 24 h por idade (já usada no app): "14 a 17 horas" → [14, 17]. */
const faixa = (t: string) => { const m = t.match(/(\d+)\s*a\s*(\d+)/); return m ? [+m[1], +m[2]] : [12, 16]; };

export default function Hoje({ ctx, tema }: { ctx: Ctx; tema: { noite: boolean; alternar: () => void } }) {
  const agora = useAgora(20000);
  const d0 = new Date(agora), h = d0.getHours();
  const bebe = ctx.bebe!;
  const mae = (ctx.sessao.nome || "").split(" ")[0];
  const saud = h >= 5 && h < 12 ? "Bom dia" : h < 18 && h >= 12 ? "Boa tarde" : "Boa noite";
  const { ev, dorme } = useDiario();
  const { regs } = useRegistros();
  const { eventos } = useAgenda();
  const [rems] = useRemedios();
  const [horarios] = useLocal<Horarios | null>("ac_horarios", null);
  const [vacSus] = useLocal<Record<string, { data: string }>>("ac_vac_sus", {});
  const { regs: mem } = useMemorias();
  const [periodo, setPeriodo] = useState<(typeof PERIODOS)[number]>("Hoje");
  const toast = useToast();
  const meses = idadeMeses(bebe.nasc) ?? 6;
  const j = janelaPara(meses);
  const ult = ev.at(-1);
  const hoje = hojeISO();
  const ini = new Date(agora); ini.setHours(0, 0, 0, 0);
  const a = ini.getTime();

  // Agora
  const proxIni = !dorme && ult ? ult.t + j.de * 6e4 : null;
  const proxFim = !dorme && ult ? ult.t + j.a * 6e4 : null;
  const pct = proxIni && proxFim ? Math.min(1, Math.max(0, (agora - ult!.t) / (proxFim - ult!.t))) : 0;
  const dormir = horaDeDormirHoje(horarios)?.hora;

  // Período escolhido
  const [pi, pf, nd] = periodo === "Hoje" ? [a, agora, 1] : periodo === "Ontem" ? [a - 864e5, a, 1] : [a - 6 * 864e5, agora, 7];
  const sonoEm = (x: number, y: number) => sessoes(ev).reduce((acc, [i, f]) => acc + Math.max(0, Math.min(f, y) - Math.max(i, x)), 0) / 6e4;
  const sonoP = sonoEm(pi, pf) / nd;
  const regsP = regs.filter((r) => r.t >= pi && r.t < pf);
  const mamP = regsP.filter((r) => r.tipo === "mamada").length / nd;
  const fraP = regsP.filter((r) => r.tipo === "fralda").length / nd;
  const fmt = (v: number) => (nd > 1 ? v.toFixed(1).replace(".", ",") : String(Math.round(v)));

  // Última mamada
  const ultMam = [...regs].filter((r) => r.tipo === "mamada").sort((x, y) => y.t - x.t)[0];
  const ultPeito = [...regs].filter((r) => r.tipo === "mamada" && r.dados.modo === "peito").sort((x, y) => y.t - x.t)[0];
  const descMam = ultMam ? (ultMam.dados.modo === "peito" ? `Peito ${ultMam.dados.lado === "esquerdo" ? "esq." : "dir."}` : ultMam.dados.modo === "mamadeira" ? `${ultMam.dados.ml} ml` : "Comida") : "—";
  const proxPeito = ultPeito ? (ultPeito.dados.lado === "esquerdo" ? "direito" : "esquerdo") : null;

  // Anéis
  const [fMin, fMax] = faixa(j.tot);
  const sono24 = sonoEm(agora - 864e5, agora);
  const acordar = horarios ? minDe(horarios.acordar) : 7 * 60, deitar = dormir ? minDe(dormir) : 20 * 60;
  const agoraMin = h * 60 + d0.getMinutes();
  const diaPct = Math.min(1, Math.max(0, (agoraMin - acordar) / Math.max(60, deitar - acordar)));
  const faltaDeitar = deitar - agoraMin;

  // Contexto
  const nMes = (() => { for (let n = 1; n <= 24; n++) { const d = diaMesversario(bebe.nasc, n); const dif = Math.round((new Date(isoDe(d) + "T12:00:00").getTime() - new Date(hoje + "T12:00:00").getTime()) / 864e5); if (dif >= -2 && dif <= 3) return { n, dif }; if (dif > 3) return null; } return null; })();
  const marcoAgora = MARCOS.find((m) => !mem[m.id] && (m.ate ?? 99) > meses && (m.ate ?? 99) - meses < 4);
  const consulta = (() => { for (let k = 0; k <= 2; k++) { const d = new Date(); d.setDate(d.getDate() + k); const e = eventos.find((x) => x.tipo === "consulta" && ocorreEm(x, isoDe(d))); if (e) return { e, k }; } return null; })();
  const vacProx = VACINAS_CRIANCA.filter((v) => !vacSus[v.id]).map((v) => ({ v, d: dataSugerida(bebe.nasc, v.meses) })).filter(({ d }) => { const dif = (d.getTime() - agora) / 864e5; return dif > -1 && dif < 14; });
  const proximo = (() => { for (let k = 0; k <= 30; k++) { const d = new Date(); d.setDate(d.getDate() + k); const iso = isoDe(d); const e = eventos.filter((x) => x.tipo !== "remedio" && ocorreEm(x, iso)).sort((x, y) => x.hora.localeCompare(y.hora)).find((x) => k > 0 || x.hora >= hhmm(agora)); if (e) return { e, dia: iso }; } return null; })();
  const remAtivos = rems.filter((r) => r.ativo && (!r.ate || r.ate >= hoje));
  const proxDose = remAtivos.map((r) => { const u = regs.filter((x) => x.tipo === "remedio" && x.dados.nome === r.nome).sort((x, y) => y.t - x.t)[0]; return { r, t: u ? u.t + r.intervaloH * 36e5 : null }; }).sort((x, y) => (x.t ?? 0) - (y.t ?? 0))[0];
  const noite = h >= 18 || h < 7;

  // Linha do tempo de hoje
  type Item = { t: number; e: string; titulo: string; sub?: string; previsto?: boolean };
  const itens: Item[] = [];
  for (const [i, f, aberto] of sessoes(ev)) { if (f < a) continue; itens.push({ t: i, e: "🌙", titulo: aberto ? "Dormindo agora" : "Sono", sub: aberto ? `há ${dur((agora - i) / 6e4)}` : `${hhmm(i)} – ${hhmm(f)} · ${dur((f - i) / 6e4)}` }); }
  for (const r of regs.filter((r) => r.t >= a)) { const d = descReg(r); itens.push({ t: r.t, e: d.e, titulo: d.t, sub: d.s }); }
  for (const e of eventos.filter((x) => ocorreEm(x, hoje))) { const [hh, mm] = (e.hora || "09:00").split(":").map(Number); const t = new Date(a); t.setHours(hh, mm); itens.push({ t: t.getTime(), e: TIPOS_EVENTO[e.tipo].emoji, titulo: e.titulo, sub: e.local || TIPOS_EVENTO[e.tipo].nome }); }
  if (proxIni && proxIni > agora - 30 * 6e4) itens.push({ t: proxIni, e: "✨", titulo: "Próxima soneca", sub: `entre ${hhmm(proxIni)} e ${hhmm(proxFim!)}`, previsto: true });
  if (dormir) { const [hh, mm] = dormir.split(":").map(Number); const t = new Date(a); t.setHours(hh, mm); if (t.getTime() > agora) itens.push({ t: t.getTime(), e: "🛏️", titulo: "Hora de dormir", sub: "comece o ritual antes", previsto: true }); }
  itens.sort((x, y) => x.t - y.t);

  const dica = dorme ? `${bebe.nome} está dormindo. Quando acordar, toque no cartão acima para registrar.`
    : proxIni && agora < proxIni ? `Comece o ritual da soneca perto das ${hhmm(proxIni - 10 * 6e4)}, antes de ${bebe.nome} passar do ponto.`
    : proxIni && agora <= proxFim! ? `Hora da soneca: observe os sinais de sono e comece o ritual agora.`
    : !ult ? `Registre o primeiro sono no botão + para o app prever a próxima soneca.`
    : `Passou da janela acordado. Ofereça a soneca agora, com o ritual curto.`;

  return (
    <div className="space-y-4 px-4 pb-4 pt-[calc(16px+env(safe-area-inset-top))]">
      {/* Saudação */}
      <header className="flex items-start justify-between gap-3 px-1">
        <div className="min-w-0">
          <h1 className="truncate text-[1.7rem] font-bold leading-tight">{saud}{mae ? `, ${mae}` : ""}</h1>
          <p className="text-[15px] text-ink-soft">{DIAS_SEMANA[d0.getDay()]}, {d0.getDate()} de {d0.toLocaleDateString("pt-BR", { month: "long" })}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button aria-label={tema.noite ? "Modo dia" : "Modo noite"} onClick={tema.alternar} className="grid h-11 w-11 place-items-center rounded-2xl border border-linha bg-surface text-ink-soft">
            {tema.noite ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <Link to="/app/perfil" aria-label="Perfil"><FotoBebe tamanho={44} className="!ring-2 !ring-linha" /></Link>
        </div>
      </header>

      {/* Período */}
      <div className="sem-barra -mx-4 flex gap-2 overflow-x-auto px-4">
        {PERIODOS.map((p) => (
          <button key={p} onClick={() => setPeriodo(p)} className={cx("shrink-0 rounded-full border px-5 py-2.5 text-[15px] font-semibold transition-colors", periodo === p ? "border-transparent bg-ink text-fundo" : "border-linha bg-surface text-ink-soft")}>{p}</button>
        ))}
      </div>

      {/* Cartão principal */}
      <section className="relative overflow-hidden rounded-[26px] border border-linha bg-surface p-5 shadow-macia">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-linha" />
        <div className="pointer-events-none absolute -right-6 -top-6 h-36 w-36 rounded-full border border-linha opacity-60" />
        <button onClick={() => abrirRegistro("sono")} className="relative block w-full text-left">
          <p className="flex items-center gap-2 text-[14px] font-semibold text-ink-soft">
            {dorme ? <MoonStar size={17} className="text-lilas-400" /> : <Sun size={17} className="text-manteiga-400" />}
            {bebe.nome} · {idadeTexto(bebe.nasc)}
          </p>
          <p className="mt-1 text-[2.3rem] font-bold leading-none tracking-tight">{ult ? `${dorme ? "Dormindo" : "Acordado"} há ${dur((agora - ult.t) / 6e4)}` : "Toque para registrar"}</p>
          <p className="mt-1.5 text-[14px] text-ink-soft">{dorme ? `desde ${hhmm(ult!.t)} · toque quando acordar` : proxIni ? (agora < proxIni ? `Próxima soneca em ${dur((proxIni - agora) / 6e4)}` : agora <= proxFim! ? "Na janela da soneca agora" : "Passou da janela acordado") : "o primeiro sono do dia"}</p>
          <div className="mt-4 flex h-2 gap-1 overflow-hidden rounded-full">
            <motion.div className={cx("h-full rounded-full", pct >= 1 ? "bg-acento" : "bg-[#f39a54]")} initial={{ width: 0 }} animate={{ width: `${Math.max(2, pct * 100)}%` }} />
            <div className="h-full flex-1 rounded-full bg-salvia-400" />
          </div>
        </button>
        <div className="relative mt-4 grid grid-cols-3 gap-2">
          {[["bg-lilas-400", "Sono", sonoP ? dur(sonoP) : "–"], ["bg-[#f39a54]", "Mamadas", fmt(mamP)], ["bg-azul-400", "Fraldas", fmt(fraP)]].map(([c, r, v]) => (
            <div key={r}>
              <p className="flex items-center gap-1.5 text-[13px] text-ink-soft"><span className={cx("h-2 w-2 rounded-full", c)} />{r}{nd > 1 ? "/dia" : ""}</p>
              <p className="mt-0.5 text-[1.25rem] font-bold">{v}</p>
            </div>
          ))}
        </div>
        <div className="relative mt-4 grid grid-cols-2 gap-3 border-t border-linha pt-4">
          <button onClick={() => abrirRegistro("mamada")} className="text-left">
            <p className="text-[13px] text-ink-soft">Última mamada</p>
            <p className="mt-0.5 text-[1.1rem] font-bold">{ultMam ? `${descMam} · ${dur((agora - ultMam.t) / 6e4)}` : "—"}</p>
          </button>
          <div>
            <p className="text-[13px] text-ink-soft">{proxPeito ? "Próximo peito" : "Hora de dormir"}</p>
            <p className="mt-0.5 text-[1.1rem] font-bold capitalize">{proxPeito ?? dormir ?? "—"}</p>
          </div>
        </div>
      </section>

      {/* Ritmo do dia */}
      <section className="rounded-[26px] border border-linha bg-surface p-5 shadow-macia">
        <div className="flex items-center justify-between">
          <h2 className="text-[1.15rem] font-bold">Ritmo do dia</h2>
          <Link to="/app/sono" className="flex items-center gap-0.5 text-[15px] font-semibold text-acento">Sono <ChevronRight size={17} /></Link>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[
            { v: sono24 / 60 / fMin, cor: "#a797dc", meio: sono24 ? `${Math.round((sono24 / 60 / fMin) * 100)}%` : "–", rot: "Sono 24h", val: sono24 ? dur(sono24) : "–", sub: `ideal ${fMin} a ${fMax}h` },
            { v: dorme ? 0 : pct, cor: "#f39a54", meio: dorme ? "zzz" : ult ? `${Math.round(pct * 100)}%` : "–", rot: "Janela", val: dorme ? "dormindo" : ult ? dur((agora - ult.t) / 6e4) : "–", sub: `de ${dur(j.de)} a ${dur(j.a)}` },
            { v: diaPct, cor: "#8dbd9b", meio: `${Math.round(diaPct * 100)}%`, rot: "Até dormir", val: faltaDeitar > 0 ? dur(faltaDeitar) : "agora", sub: `deitar ${dormir ?? "20:00"}` },
          ].map((x) => (
            <div key={x.rot} className="flex flex-col items-center">
              <Anel valor={Math.min(1, x.v)} tamanho={88} traco={9} cor={x.cor}><span className="text-[1.05rem] font-bold">{x.meio}</span></Anel>
              <p className="mt-2 text-[11px] font-bold uppercase tracking-[.12em] text-ink-mute">{x.rot}</p>
              <p className="text-[1.05rem] font-bold">{x.val}</p>
              <p className="text-[12px] text-ink-mute">{x.sub}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-2.5 rounded-2xl border border-linha bg-surface-2 p-3.5 text-[14px] text-ink-soft">
          <Sparkles size={18} className="mt-0.5 shrink-0 text-acento" /><p>{dica}</p>
        </div>
      </section>

      {/* Registrar */}
      <div className="grid grid-cols-5 gap-2">
        {ATALHOS.map((x) => (
          <motion.button key={x.id} whileTap={{ scale: 0.92 }} onClick={() => abrirRegistro(x.id)} className="flex flex-col items-center gap-1.5 rounded-[20px] border border-linha bg-surface py-3">
            <Emoji e={x.e} className="!h-8 !w-8" /><span className="text-[12px] font-semibold text-ink-soft">{x.n}</span>
          </motion.button>
        ))}
      </div>

      <PrimeirosPassos ctx={ctx} />
      <AvisoIphone />

      {noite && ctx.tem("sono") && (
        <section className="overflow-hidden rounded-[26px] bg-gradient-to-br from-[#3b2f52] via-[#4a3350] to-[#2a2233] p-5 text-white">
          <p className="text-[12px] font-bold uppercase tracking-[.12em] opacity-70">Esta noite</p>
          <p className="mt-1 text-[1.5rem] font-bold">{dormir ? `${bebe.nome} no berço às ${dormir}` : `${bebe.nome} acordou?`}</p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[{ Ic: MoonStar, t: "Acordou", f: abrirMadrugada }, { Ic: Music, t: "Sons", f: abrirSons }, { Ic: Lamp, t: "Luz", f: abrirLuz }].map(({ Ic, t, f }) => (
              <button key={t} onClick={f} className="flex flex-col items-center gap-1 rounded-2xl bg-white/12 py-3 text-[13px] font-semibold backdrop-blur"><Ic size={21} />{t}</button>
            ))}
          </div>
        </section>
      )}

      {ctx.tem("sono") && h >= 5 && h < 12 && localStorage.getItem("ac_diag") && <CheckinManha nome={bebe.nome} compacto />}

      {nMes && (
        <Link to="/app/memorias" className="flex items-center gap-4 rounded-[26px] border border-linha bg-gradient-to-br from-rosa-t to-manteiga-t p-5">
          <Emoji e="🎂" className="!h-11 !w-11" />
          <div className="flex-1"><p className="text-[1.1rem] font-bold leading-tight">{nMes.dif === 0 ? `Hoje ${bebe.nome} faz ${nMes.n} ${nMes.n === 1 ? "mês" : "meses"}!` : nMes.dif > 0 ? `Faltam ${nMes.dif} dia${nMes.dif > 1 ? "s" : ""} para os ${nMes.n} meses` : `${bebe.nome} fez ${nMes.n} ${nMes.n === 1 ? "mês" : "meses"}!`}</p><p className="text-[14px] text-ink-soft">Tire a foto e monte o card do mesversário.</p></div>
          <ChevronRight className="text-ink-mute" />
        </Link>
      )}

      {consulta && (
        <button onClick={async () => { try { await compartilharResumo(); } catch { toast("Não deu para gerar o PDF"); } }} className="flex w-full items-center gap-3 rounded-[22px] border border-linha bg-azul-t p-4 text-left">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface text-azul-400"><FileText size={22} /></span>
          <div className="flex-1"><p className="font-bold leading-tight">{comEmoji(consulta.e.titulo)} {consulta.k === 0 ? "hoje" : consulta.k === 1 ? "amanhã" : "depois de amanhã"}, {consulta.e.hora}</p><p className="text-[14px] text-ink-soft">Gerar o resumo em PDF para mostrar na consulta</p></div>
        </button>
      )}

      {/* Cartões menores */}
      <div className="grid grid-cols-2 gap-3">
        <Link to="/app/agenda" className="rounded-[22px] border border-linha bg-surface p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-azul-t text-azul-400"><CalendarDays size={20} /></span>
          <p className="mt-3 text-[13px] text-ink-soft">Agenda</p>
          <p className="mt-0.5 line-clamp-2 font-bold leading-snug">{proximo ? comEmoji(proximo.e.titulo) : "Nada marcado"}</p>
          <p className="text-[13px] text-ink-mute">{proximo ? `${proximo.dia === hoje ? "hoje" : dataBonita(proximo.dia).split(",")[0]} · ${proximo.e.hora}` : "toque para marcar"}</p>
        </Link>
        <Link to="/app/saude" className="rounded-[22px] border border-linha bg-surface p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-rosa-t text-acento"><Pill size={20} /></span>
          <p className="mt-3 text-[13px] text-ink-soft">Remédios</p>
          <p className="mt-0.5 line-clamp-2 font-bold leading-snug">{proxDose ? proxDose.r.nome : "Nenhum em uso"}</p>
          <p className="text-[13px] text-ink-mute">{proxDose ? (proxDose.t ? (proxDose.t < agora ? "dose atrasada" : `próxima às ${hhmm(proxDose.t)}`) : "registre a 1ª dose") : "receitas e vacinas"}</p>
        </Link>
        <Link to="/app/saude" className="rounded-[22px] border border-linha bg-surface p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-salvia-t"><Emoji e="💉" /></span>
          <p className="mt-3 text-[13px] text-ink-soft">Vacinas</p>
          <p className="mt-0.5 font-bold leading-snug">{vacProx.length ? `${vacProx[0].v.meses} meses chegando` : "Em dia no app"}</p>
          <p className="text-[13px] text-ink-mute">{vacProx.length ? `a partir de ${vacProx[0].d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}` : "calendário do SUS"}</p>
        </Link>
        <Link to="/app/memorias" className="rounded-[22px] border border-linha bg-surface p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-manteiga-t"><Emoji e="📸" /></span>
          <p className="mt-3 text-[13px] text-ink-soft">Memórias</p>
          <p className="mt-0.5 line-clamp-2 font-bold leading-snug">{marcoAgora ? `Já ${marcoAgora.frase}?` : `${Object.keys(mem).length} guardadas`}</p>
          <p className="text-[13px] text-ink-mute">marcos e mesversários</p>
        </Link>
      </div>

      {/* Linha do tempo */}
      <section className="rounded-[26px] border border-linha bg-surface p-5 shadow-macia">
        <h2 className="text-[1.15rem] font-bold">O dia de {bebe.nome}</h2>
        {itens.length ? (
          <div className="relative mt-4 space-y-1">
            <div className="absolute bottom-3 left-[58px] top-3 w-px bg-linha" />
            {itens.map((it, k) => (
              <div key={k} className={cx("relative flex items-center gap-3 rounded-2xl py-2", it.previsto && "opacity-80")}>
                <span className="w-11 shrink-0 text-right text-[13px] font-semibold tabular-nums text-ink-mute">{hhmm(it.t)}</span>
                <span className={cx("relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-linha", it.previsto ? "border-dashed bg-salvia-t" : "bg-surface-2")}><Emoji e={it.e} /></span>
                <div className="min-w-0"><p className="truncate font-semibold leading-tight">{comEmoji(it.titulo)}</p>{it.sub && <p className="truncate text-[13px] text-ink-mute">{comEmoji(it.sub)}</p>}</div>
              </div>
            ))}
          </div>
        ) : <p className="mt-2 text-ink-soft">Nada registrado ainda hoje. Use o botão <b>+</b> para registrar sono, mamadas e fraldas.</p>}
      </section>

      <LembreteBackup />
      <p className="px-6 pt-1 text-center text-[12px] text-ink-mute">O Aconchego não substitui o acompanhamento do pediatra.</p>
    </div>
  );
}
