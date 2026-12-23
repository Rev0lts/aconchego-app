import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ChevronRight, Lamp, Moon, MoonStar, Music, Sun } from "lucide-react";
import type { Ctx } from "./AppMae";
import { useDiario } from "./comum";
import { AvisoIphone, LembreteBackup, PrimeirosPassos } from "./Passos";
import { MARCOS, diaMesversario, useMemorias } from "./Memorias";
import { CheckinManha } from "./ferramentas";
import { abrirMadrugada, horaDeDormirHoje, type Horarios } from "./metodo";
import { abrirRegistro } from "./Registrar";
import { FotoBebe } from "./Perfil";
import { TIPOS_EVENTO, dataBonita, isoDe, ocorreEm, useAgenda, useRegistros, useRemedios, type Registro } from "../lib/dados";
import { abrirLuz, abrirSons } from "../lib/sons";
import { compartilharResumo } from "../lib/resumo";
import { VACINAS_CRIANCA, dataSugerida } from "../lib/vacinas";
import { dur, hhmm, hojeISO, useAgora, useLocal } from "../lib/store";
import { idadeMeses, idadeTexto, janelaPara, sessoes } from "../lib/sono";
import { Emoji, comEmoji } from "../lib/emoji";
import { cx, useToast } from "../ui";

const ATALHOS = [
  { id: "sono", e: "😴", n: "Sono" }, { id: "mamada", e: "🍼", n: "Mamada" }, { id: "fralda", e: "🧷", n: "Fralda" },
  { id: "remedio", e: "💊", n: "Remédio" }, { id: "nota", e: "📝", n: "Nota" },
];

function descReg(r: Registro) {
  const d = r.dados;
  switch (r.tipo) {
    case "mamada": return d.modo === "peito" ? { e: "🤱", t: `Peito ${d.lado}`, s: `${d.min} min` } : d.modo === "mamadeira" ? { e: "🍼", t: "Mamadeira", s: `${d.ml} ml` } : { e: "🥣", t: "Comida", s: d.txt };
    case "fralda": return { e: d.tipo === "xixi" ? "💧" : "💩", t: "Fralda", s: ({ xixi: "xixi", coco: "cocô", ambos: "xixi e cocô" } as Record<string, string>)[d.tipo] };
    case "remedio": return { e: "💊", t: d.nome, s: d.dose };
    case "temp": return { e: "🌡️", t: `${Number(d.c).toFixed(1).replace(".", ",")} °C`, s: d.c >= 37.8 ? "febre" : "" };
    default: return { e: "📝", t: "Nota", s: "" };
  }
}

/* ---------------- Relógio de 24 horas ---------------- */
const R = 104, C = 150, TRACO = 16;
/** Ângulo no relógio: meia-noite embaixo, meio-dia em cima, sentido horário. */
const ang = (t: number) => { const d = new Date(t); return ((d.getHours() + d.getMinutes() / 60) / 24) * 360 + 180; };
const ponto = (a: number, r = R) => { const rad = ((a - 90) * Math.PI) / 180; return [C + r * Math.cos(rad), C + r * Math.sin(rad)] as const; };
function arco(a1: number, a2: number, r = R) {
  let d = a2 - a1; if (d <= 0) d += 360; if (d >= 359.9) d = 359.9;
  const [x1, y1] = ponto(a1, r), [x2, y2] = ponto(a1 + d, r);
  return `M ${x1} ${y1} A ${r} ${r} 0 ${d > 180 ? 1 : 0} 1 ${x2} ${y2}`;
}

function Relogio({ agora, sonos, janela, deitar, dorme, centro }: {
  agora: number; sonos: [number, number][]; janela: [number, number] | null; deitar: number | null; dorme: boolean;
  centro: { rot: string; grande: string; sub: string };
}) {
  const [nx, ny] = ponto(ang(agora));
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[330px]">
      <div className="absolute inset-[14%] rounded-full bg-luz/20 blur-3xl" aria-hidden />
      <svg viewBox="0 0 300 300" className="relative h-full w-full" role="img" aria-label="Relógio do dia do bebê: sonos das últimas 24 horas e a próxima soneca">
        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--line)" strokeWidth={TRACO} />
        {[0, 3, 6, 9, 12, 15, 18, 21].map((hr) => {
          const a = (hr / 24) * 360 + 180, [x1, y1] = ponto(a, R + 13), [x2, y2] = ponto(a, R + (hr % 6 ? 17 : 20));
          return <line key={hr} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--ink-mute)" strokeOpacity={hr % 6 ? 0.35 : 0.7} strokeWidth={1.5} strokeLinecap="round" />;
        })}
        {([[12, "12h"], [18, "18h"], [0, "0h"], [6, "6h"]] as const).map(([hr, t]) => {
          const [x, y] = ponto((hr / 24) * 360 + 180, R + 32);
          return <text key={t} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="11" fontWeight="600" fill="var(--ink-mute)">{t}</text>;
        })}
        {janela && <motion.path d={arco(ang(janela[0]), ang(janela[1]))} fill="none" stroke="var(--luz)" strokeWidth={TRACO} strokeLinecap="round" opacity={0.85}
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8 }} />}
        {sonos.map(([i, f], k) => (
          <motion.path key={k} d={arco(ang(i), ang(f))} fill="none" stroke="var(--sono)" strokeWidth={TRACO} strokeLinecap="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, delay: k * 0.05 }} />
        ))}
        {deitar && (() => { const [x, y] = ponto(ang(deitar)); return <g><circle cx={x} cy={y} r={11} fill="var(--surface)" stroke="var(--line)" /><text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="middle" fontSize="11">🌙</text></g>; })()}
        <circle cx={nx} cy={ny} r={12} fill="var(--bg)" />
        <circle cx={nx} cy={ny} r={7.5} fill={dorme ? "var(--sono)" : "var(--ink)"} />
        <circle cx={nx} cy={ny} r={12} fill="none" stroke={dorme ? "var(--sono)" : "var(--ink)"} strokeOpacity={0.35} strokeWidth={2}>
          <animate attributeName="r" values="10;15;10" dur="2.4s" repeatCount="indefinite" />
        </circle>
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="text-[15px] font-semibold text-ink-mute">{centro.rot}</p>
          <p className="font-serif text-[3.4rem] font-semibold leading-none tracking-tight">{centro.grande}</p>
          <p className="mx-auto mt-1.5 max-w-[150px] text-[14px] leading-snug text-ink-soft">{centro.sub}</p>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Linha de lista ---------------- */
function Linha({ e, tom, t, s, dir, to, onClick }: { e: string; tom: string; t: string; s?: string; dir?: string; to?: string; onClick?: () => void }) {
  const corpo = (
    <>
      <span className={cx("grid h-11 w-11 shrink-0 place-items-center rounded-full", tom)}><Emoji e={e} className="!h-6 !w-6" /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold leading-tight">{comEmoji(t)}</span>
        {s && <span className="block truncate text-[14px] text-ink-mute">{comEmoji(s)}</span>}
      </span>
      {dir && <span className="shrink-0 text-right text-[14px] font-semibold text-ink-soft">{dir}</span>}
      <ChevronRight size={18} className="shrink-0 text-ink-mute/70" />
    </>
  );
  const cls = "flex w-full items-center gap-3.5 px-4 py-3.5 text-left active:bg-surface-2";
  return to ? <Link to={to} className={cls}>{corpo}</Link> : <button onClick={onClick} className={cls}>{corpo}</button>;
}

export default function Hoje({ ctx, tema }: { ctx: Ctx; tema: { noite: boolean; alternar: () => void } }) {
  const agora = useAgora(20000);
  const d0 = new Date(agora), h = d0.getHours();
  const bebe = ctx.bebe!;
  const mae = (ctx.sessao.nome || "").split(" ")[0];
  const saud = h >= 5 && h < 12 ? "Bom dia" : h >= 12 && h < 18 ? "Boa tarde" : "Boa noite";
  const { ev, dorme } = useDiario();
  const { regs } = useRegistros();
  const { eventos } = useAgenda();
  const [rems] = useRemedios();
  const [horarios] = useLocal<Horarios | null>("ac_horarios", null);
  const [vacSus] = useLocal<Record<string, { data: string }>>("ac_vac_sus", {});
  const { regs: mem } = useMemorias();
  const toast = useToast();
  const meses = idadeMeses(bebe.nasc) ?? 6;
  const j = janelaPara(meses);
  const ult = ev.at(-1);
  const hoje = hojeISO();
  const ini = new Date(agora); ini.setHours(0, 0, 0, 0);
  const a = ini.getTime();

  // Relógio
  const ses = sessoes(ev);
  const sonos = ses.filter(([, f]) => f > agora - 864e5).map(([i, f]) => [Math.max(i, agora - 864e5 + 6e4), Math.min(f, agora)] as [number, number]).filter(([i, f]) => f - i > 2 * 6e4);
  const proxIni = !dorme && ult ? ult.t + j.de * 6e4 : null;
  const proxFim = !dorme && ult ? ult.t + j.a * 6e4 : null;
  const dormir = horaDeDormirHoje(horarios)?.hora;
  const deitarT = (() => { if (!dormir) return null; const [hh, mm] = dormir.split(":").map(Number); const t = new Date(a); t.setHours(hh, mm); return t.getTime(); })();
  const centro = !ult ? { rot: bebe.nome, grande: "Olá", sub: "toque no + para registrar o primeiro sono" }
    : dorme ? { rot: "Dormindo há", grande: dur((agora - ult.t) / 6e4), sub: `desde ${hhmm(ult.t)}` }
    : { rot: "Acordado há", grande: dur((agora - ult.t) / 6e4), sub: proxIni! > agora ? `soneca perto das ${hhmm(proxIni!)}` : agora <= proxFim! ? "hora da soneca agora" : "já passou da janela" };

  // Números de hoje
  const sonoHoje = ses.reduce((acc, [i, f]) => acc + Math.max(0, Math.min(f, agora) - Math.max(i, a)), 0) / 6e4;
  const regsHoje = regs.filter((r) => r.t >= a);
  const mamHoje = regsHoje.filter((r) => r.tipo === "mamada").length;
  const fraHoje = regsHoje.filter((r) => r.tipo === "fralda").length;

  // Para ficar de olho
  const ultMam = [...regs].filter((r) => r.tipo === "mamada").sort((x, y) => y.t - x.t)[0];
  const ultPeito = [...regs].filter((r) => r.tipo === "mamada" && r.dados.modo === "peito").sort((x, y) => y.t - x.t)[0];
  const descMam = ultMam ? (ultMam.dados.modo === "peito" ? `Peito ${ultMam.dados.lado}` : ultMam.dados.modo === "mamadeira" ? `Mamadeira de ${ultMam.dados.ml} ml` : "Comida") : "";
  const remAtivos = rems.filter((r) => r.ativo && (!r.ate || r.ate >= hoje));
  const proxDose = remAtivos.map((r) => { const u = regs.filter((x) => x.tipo === "remedio" && x.dados.nome === r.nome).sort((x, y) => y.t - x.t)[0]; return { r, t: u ? u.t + r.intervaloH * 36e5 : null }; }).sort((x, y) => (x.t ?? 0) - (y.t ?? 0))[0];
  const proximo = (() => { for (let k = 0; k <= 30; k++) { const d = new Date(); d.setDate(d.getDate() + k); const iso = isoDe(d); const e = eventos.filter((x) => x.tipo !== "remedio" && ocorreEm(x, iso)).sort((x, y) => x.hora.localeCompare(y.hora)).find((x) => k > 0 || x.hora >= hhmm(agora)); if (e) return { e, dia: iso, k }; } return null; })();
  const vacProx = VACINAS_CRIANCA.filter((v) => !vacSus[v.id]).map((v) => ({ v, d: dataSugerida(bebe.nasc, v.meses) })).filter(({ d }) => { const dif = (d.getTime() - agora) / 864e5; return dif > -1 && dif < 14; });
  const nMes = (() => { for (let n = 1; n <= 24; n++) { const d = diaMesversario(bebe.nasc, n); const dif = Math.round((new Date(isoDe(d) + "T12:00:00").getTime() - new Date(hoje + "T12:00:00").getTime()) / 864e5); if (dif >= -2 && dif <= 3) return { n, dif }; if (dif > 3) return null; } return null; })();
  const marcoAgora = MARCOS.find((m) => !mem[m.id] && (m.ate ?? 99) > meses && (m.ate ?? 99) - meses < 4);
  const noite = h >= 18 || h < 7;
  const quando = (k: number, iso: string) => (k === 0 ? "hoje" : k === 1 ? "amanhã" : dataBonita(iso).split(",")[0]);

  // Linha do tempo
  type Item = { t: number; e: string; titulo: string; sub?: string; previsto?: boolean };
  const itens: Item[] = [];
  for (const [i, f, aberto] of ses) { if (f < a) continue; itens.push({ t: i, e: "🌙", titulo: aberto ? "Dormindo agora" : "Sono", sub: aberto ? `há ${dur((agora - i) / 6e4)}` : `até ${hhmm(f)}, ${dur((f - i) / 6e4)}` }); }
  for (const r of regsHoje) { const d = descReg(r); itens.push({ t: r.t, e: d.e, titulo: d.t, sub: d.s }); }
  for (const e of eventos.filter((x) => ocorreEm(x, hoje))) { const [hh, mm] = (e.hora || "09:00").split(":").map(Number); const t = new Date(a); t.setHours(hh, mm); itens.push({ t: t.getTime(), e: TIPOS_EVENTO[e.tipo].emoji, titulo: e.titulo, sub: e.local || TIPOS_EVENTO[e.tipo].nome }); }
  if (proxIni && proxIni > agora - 30 * 6e4) itens.push({ t: proxIni, e: "✨", titulo: "Próxima soneca", sub: `entre ${hhmm(proxIni)} e ${hhmm(proxFim!)}`, previsto: true });
  if (deitarT && deitarT > agora) itens.push({ t: deitarT, e: "🛏️", titulo: "Hora de dormir", sub: "comece o ritual um pouco antes", previsto: true });
  itens.sort((x, y) => x.t - y.t);

  return (
    <div className="px-4 pb-6 pt-[calc(14px+env(safe-area-inset-top))]">
      {/* Topo */}
      <header className="flex items-center gap-3">
        <Link to="/app/perfil" aria-label="Perfil do bebê"><FotoBebe tamanho={48} className="!bg-surface-2 !ring-0" /></Link>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] text-ink-mute">{saud}{mae ? `, ${mae}` : ""}</p>
          <p className="truncate"><span className="font-serif text-[1.6rem] font-semibold leading-tight">{bebe.nome}</span><span className="ml-2 text-[15px] text-ink-mute">{idadeTexto(bebe.nasc)}</span></p>
        </div>
        <button aria-label={tema.noite ? "Usar tema claro" : "Usar tema escuro"} onClick={tema.alternar} className="grid h-11 w-11 place-items-center rounded-full bg-surface-2 text-ink-soft">
          {tema.noite ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </header>

      {/* Relógio */}
      <motion.button whileTap={{ scale: 0.985 }} onClick={() => abrirRegistro("sono")} className="mt-3 block w-full" aria-label={dorme ? "Registrar que acordou" : "Registrar sono"}>
        <Relogio agora={agora} sonos={sonos} janela={proxIni && proxFim && proxFim > agora ? [Math.max(proxIni, agora), proxFim] : null} deitar={deitarT} dorme={dorme} centro={centro} />
      </motion.button>
      <div className="mt-1 flex justify-center gap-5 text-[13px] text-ink-mute">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-sono" />sono</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-luz" />próxima soneca</span>
        {dormir && <span>deitar às {dormir}</span>}
      </div>

      {/* Números de hoje */}
      <div className="mt-5 grid grid-cols-3 divide-x divide-linha rounded-[22px] bg-surface py-4 shadow-macia">
        {[["Sono hoje", sonoHoje ? dur(sonoHoje) : "0"], ["Mamadas", String(mamHoje)], ["Fraldas", String(fraHoje)]].map(([r, v]) => (
          <div key={r} className="text-center">
            <p className="font-serif text-[1.55rem] font-semibold leading-none">{v}</p>
            <p className="mt-1 text-[13px] text-ink-mute">{r}</p>
          </div>
        ))}
      </div>

      {/* Registrar */}
      <div className="mt-5 flex justify-between px-1">
        {ATALHOS.map((x) => (
          <motion.button key={x.id} whileTap={{ scale: 0.9 }} onClick={() => abrirRegistro(x.id)} className="flex w-[18%] flex-col items-center gap-1.5">
            <span className="grid aspect-square w-full max-w-[60px] place-items-center rounded-full bg-surface shadow-macia"><Emoji e={x.e} className="!h-7 !w-7" /></span>
            <span className="text-[13px] font-semibold text-ink-soft">{x.n}</span>
          </motion.button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {noite && ctx.tem("sono") && (
          <section className="rounded-[26px] bg-gradient-to-br from-[#2b3170] via-[#3d3f8f] to-[#1a1d45] p-5 text-[#eef0ff]">
            <p className="text-[14px] opacity-75">Esta noite</p>
            <p className="mt-0.5 font-serif text-[1.45rem] font-semibold leading-tight">{dormir ? `${bebe.nome} no berço às ${dormir}` : `Se ${bebe.nome} acordar, estamos aqui`}</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[{ Ic: MoonStar, t: "Acordou", f: abrirMadrugada }, { Ic: Music, t: "Sons", f: abrirSons }, { Ic: Lamp, t: "Luz", f: abrirLuz }].map(({ Ic, t, f }) => (
                <button key={t} onClick={f} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white/10 py-3 text-[14px] font-semibold"><Ic size={21} />{t}</button>
              ))}
            </div>
          </section>
        )}

        {ctx.tem("sono") && h >= 5 && h < 12 && localStorage.getItem("ac_diag") && <CheckinManha nome={bebe.nome} compacto />}
        <PrimeirosPassos ctx={ctx} />
        <AvisoIphone />

        <section>
          <h2 className="mb-2 px-1 text-[1.2rem] font-semibold">Para ficar de olho</h2>
          <div className="divide-y divide-linha overflow-hidden rounded-[22px] bg-surface shadow-macia">
            {ultMam && <Linha e={ultMam.dados.modo === "peito" ? "🤱" : "🍼"} tom="bg-manteiga-t" t={`${descMam}, há ${dur((agora - ultMam.t) / 6e4)}`} s={ultPeito ? `próxima mamada no peito ${ultPeito.dados.lado === "esquerdo" ? "direito" : "esquerdo"}` : "última mamada"} onClick={() => abrirRegistro("mamada")} />}
            {proxDose && <Linha e="💊" tom="bg-rosa-t" t={proxDose.r.nome} s={proxDose.t ? (proxDose.t < agora ? "a dose já passou do horário" : `próxima dose às ${hhmm(proxDose.t)}`) : "registre a primeira dose"} to="/app/saude" />}
            {proximo && (proximo.k <= 2 && proximo.e.tipo === "consulta"
              ? <Linha e="🩺" tom="bg-azul-t" t={proximo.e.titulo} s={`${quando(proximo.k, proximo.dia)} às ${proximo.e.hora}. Toque para gerar o resumo`} onClick={async () => { try { await compartilharResumo(); } catch { toast("Não deu para gerar o PDF"); } }} />
              : <Linha e={TIPOS_EVENTO[proximo.e.tipo].emoji} tom="bg-azul-t" t={proximo.e.titulo} s={`${quando(proximo.k, proximo.dia)} às ${proximo.e.hora}`} to="/app/agenda" />)}
            {vacProx.length > 0 && <Linha e="💉" tom="bg-salvia-t" t={`Vacinas dos ${vacProx[0].v.meses} meses`} s={`a partir de ${vacProx[0].d.toLocaleDateString("pt-BR")}`} to="/app/saude" />}
            {nMes
              ? <Linha e="🎂" tom="bg-rosa-t" t={nMes.dif === 0 ? `Hoje ${bebe.nome} faz ${nMes.n} ${nMes.n === 1 ? "mês" : "meses"}` : nMes.dif > 0 ? `Mesversário em ${nMes.dif} dia${nMes.dif > 1 ? "s" : ""}` : `${bebe.nome} fez ${nMes.n} ${nMes.n === 1 ? "mês" : "meses"}`} s="tire a foto e monte o card" to="/app/memorias" />
              : <Linha e="📸" tom="bg-lilas-t" t="Memórias" s={marcoAgora ? `Já ${marcoAgora.frase}? Guarde o momento` : "marcos e mesversários"} to="/app/memorias" />}
            {!proximo && <Linha e="🗓️" tom="bg-azul-t" t="Agenda" s="marque a próxima consulta ou vacina" to="/app/agenda" />}
          </div>
        </section>

        <section>
          <h2 className="mb-2 px-1 text-[1.2rem] font-semibold">O dia de {bebe.nome}</h2>
          <div className="rounded-[22px] bg-surface px-4 py-2 shadow-macia">
            {itens.length ? itens.map((it, k) => (
              <div key={k} className={cx("flex items-center gap-3.5 py-2.5", k > 0 && "border-t border-linha", it.previsto && "opacity-70")}>
                <span className="w-11 shrink-0 text-[14px] font-semibold tabular-nums text-ink-mute">{hhmm(it.t)}</span>
                <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-full", it.previsto ? "border border-dashed border-luz" : "bg-surface-2")}><Emoji e={it.e} className="!h-5 !w-5" /></span>
                <div className="min-w-0"><p className="truncate font-semibold leading-tight">{comEmoji(it.titulo)}</p>{it.sub && <p className="truncate text-[14px] text-ink-mute">{comEmoji(it.sub)}</p>}</div>
              </div>
            )) : <p className="py-3 text-ink-soft">Nada registrado hoje. O botão + registra sono, mamada e fralda em um toque.</p>}
          </div>
        </section>

        <LembreteBackup />
        <p className="px-6 text-center text-[13px] text-ink-mute">O Aconchego não substitui o acompanhamento do pediatra.</p>
      </div>
    </div>
  );
}
