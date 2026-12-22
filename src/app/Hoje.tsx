import { comEmoji, Emoji } from "../lib/emoji";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { CalendarDays, ChevronRight, FileText, Lamp, Moon, Music } from "lucide-react";
import type { Ctx } from "./AppMae";
import { useDiario } from "./comum";
import { AvisoIphone, LembreteBackup, PrimeirosPassos } from "./Passos";
import { MARCOS, diaMesversario, useMemorias } from "./Memorias";
import { abrirLuz, abrirSons } from "../lib/sons";
import { compartilharResumo } from "../lib/resumo";
import { VACINAS_CRIANCA, dataSugerida } from "../lib/vacinas";
import { CheckinManha } from "./ferramentas";
import { abrirMadrugada, horaDeDormirHoje, type Horarios } from "./metodo";
import { abrirRegistro } from "./Registrar";
import { FotoBebe } from "./Perfil";
import { TIPOS_EVENTO, dataBonita, isoDe, ocorreEm, useAgenda, useRegistros, type Registro } from "../lib/dados";
import { dur, hhmm, hojeISO, useAgora, useLocal } from "../lib/store";
import { idadeMeses, idadeTexto, janelaPara, sessoes } from "../lib/sono";
import { Cartao, Estrela, Lua, Nuvem, cx, useToast } from "../ui";

function saudacao(h: number) {
  if (h >= 5 && h < 12) return { txt: "Bom dia", ceu: "from-manteiga-200 via-rosa-100 to-azul-100", noite: false };
  if (h >= 12 && h < 18) return { txt: "Boa tarde", ceu: "from-azul-200 via-azul-100 to-rosa-100", noite: false };
  return { txt: "Boa noite", ceu: "from-[#5a4d72] via-[#7a5065] to-[#3b3040]", noite: true };
}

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

export default function Hoje({ ctx, tema }: { ctx: Ctx; tema: { noite: boolean; alternar: () => void } }) {
  const agora = useAgora(20000);
  const h = new Date(agora).getHours();
  const s = saudacao(h);
  const escuro = s.noite || tema.noite;
  const bebe = ctx.bebe!;
  const mae = (ctx.sessao.nome || "").split(" ")[0];
  const { ev, dorme } = useDiario();
  const { regs } = useRegistros();
  const { eventos } = useAgenda();
  const [horarios] = useLocal<Horarios | null>("ac_horarios", null);
  const meses = idadeMeses(bebe.nasc) ?? 6;
  const j = janelaPara(meses);
  const ult = ev.at(-1);
  const hoje = hojeISO();
  const ini = new Date(agora); ini.setHours(0, 0, 0, 0);
  const a = ini.getTime();

  // Próxima soneca (se acordado) e hora de dormir
  const proxIni = !dorme && ult ? ult.t + j.de * 6e4 : null;
  const proxFim = !dorme && ult ? ult.t + j.a * 6e4 : null;
  const dormir = horaDeDormirHoje(horarios)?.hora;

  // Resumo do dia
  const sonoHoje = sessoes(ev).reduce((acc, [i, f]) => acc + Math.max(0, Math.min(f, a + 864e5) - Math.max(i, a)), 0) / 6e4;
  const regsHoje = regs.filter((r) => r.t >= a);
  const mamadas = regsHoje.filter((r) => r.tipo === "mamada").length;
  const fraldas = regsHoje.filter((r) => r.tipo === "fralda").length;

  // Linha do tempo de hoje
  type Item = { t: number; e: string; titulo: string; sub?: string; previsto?: boolean; cor: string };
  const itens: Item[] = [];
  for (const [i, f, aberto] of sessoes(ev)) {
    if (f < a) continue;
    itens.push({ t: i, e: "🌙", titulo: aberto ? "Dormindo agora" : "Sono", sub: aberto ? `há ${dur((agora - i) / 6e4)}` : `${hhmm(i)} – ${hhmm(f)} · ${dur((f - i) / 6e4)}`, cor: "bg-lilas-t" });
  }
  for (const r of regsHoje) { const d = descReg(r); itens.push({ t: r.t, e: d.e, titulo: d.t, sub: d.s, cor: "bg-surface" }); }
  for (const e of eventos.filter((x) => ocorreEm(x, hoje))) {
    const [hh, mm] = (e.hora || "09:00").split(":").map(Number); const t = new Date(a); t.setHours(hh, mm);
    itens.push({ t: t.getTime(), e: TIPOS_EVENTO[e.tipo].emoji, titulo: e.titulo, sub: e.local || TIPOS_EVENTO[e.tipo].nome, cor: TIPOS_EVENTO[e.tipo].cor });
  }
  if (proxIni && proxIni > agora - 30 * 6e4) itens.push({ t: proxIni, e: "✨", titulo: "Próxima soneca", sub: `entre ${hhmm(proxIni)} e ${hhmm(proxFim!)}`, previsto: true, cor: "bg-salvia-t" });
  if (dormir) { const [hh, mm] = dormir.split(":").map(Number); const t = new Date(a); t.setHours(hh, mm); if (t.getTime() > agora) itens.push({ t: t.getTime(), e: "🛏️", titulo: "Hora de dormir", sub: "ritual 25 min antes", previsto: true, cor: "bg-salvia-t" }); }
  itens.sort((x, y) => x.t - y.t);

  const proximos = (() => {
    const out: { e: (typeof eventos)[number]; dia: string }[] = [];
    for (let k = 1; k <= 30 && out.length < 3; k++) {
      const d = new Date(); d.setDate(d.getDate() + k); const iso = isoDe(d);
      for (const e of eventos) if (ocorreEm(e, iso) && e.tipo !== "remedio" && out.length < 3) out.push({ e, dia: iso });
    }
    return out;
  })();

  // Última mamada
  const ultMam = [...regs].filter((r) => r.tipo === "mamada").sort((x, y) => y.t - x.t)[0];
  const ultPeito = [...regs].filter((r) => r.tipo === "mamada" && r.dados.modo === "peito").sort((x, y) => y.t - x.t)[0];
  const descMam = ultMam ? (ultMam.dados.modo === "peito" ? `peito ${ultMam.dados.lado}` : ultMam.dados.modo === "mamadeira" ? `mamadeira ${ultMam.dados.ml} ml` : "comida") : "";

  // Mesversário e memórias
  const { regs: mem } = useMemorias();
  const nMes = (() => { for (let n = 1; n <= 24; n++) { const d = diaMesversario(bebe.nasc, n); const dif = Math.round((new Date(isoDe(d) + "T12:00:00").getTime() - new Date(hoje + "T12:00:00").getTime()) / 864e5); if (dif >= -2 && dif <= 3) return { n, dif }; if (dif > 3) return null; } return null; })();
  const qtdMem = Object.keys(mem).length;
  const marcoAgora = MARCOS.find((m) => !mem[m.id] && (m.ate ?? 99) > meses && (m.ate ?? 99) - meses < 4);

  // Consulta próxima e vacina chegando
  const consulta = (() => { for (let k = 0; k <= 2; k++) { const d = new Date(); d.setDate(d.getDate() + k); const iso = isoDe(d); const e = eventos.find((x) => x.tipo === "consulta" && ocorreEm(x, iso)); if (e) return { e, k }; } return null; })();
  const [vacSus] = useLocal<Record<string, { data: string }>>("ac_vac_sus", {});
  const vacProx = VACINAS_CRIANCA.filter((v) => !vacSus[v.id]).map((v) => ({ v, d: dataSugerida(bebe.nasc, v.meses) })).filter(({ d }) => { const dif = (d.getTime() - agora) / 864e5; return dif > -1 && dif < 14; });
  const toast = useToast();

  const pct = proxIni && proxFim ? Math.min(1, Math.max(0, (agora - ult!.t) / (proxFim - ult!.t))) : 0;

  return (
    <div className="space-y-4 px-4 pt-[calc(12px+env(safe-area-inset-top))]">
      {/* Céu com o bebê */}
      <section className={cx("relative overflow-hidden rounded-[34px] bg-gradient-to-br p-5 pb-6", escuro ? "from-[#5a4d72] via-[#7a5065] to-[#3b3040] text-[#fbeef1]" : `${s.ceu} text-ameixa`)}>
        {escuro ? (
          <>
            <Lua className="absolute right-5 top-4 h-12 w-12 opacity-90" />
            {[[20, 25], [58, 14], [84, 55], [45, 62]].map(([x, y], i) => <Estrela key={i} className="absolute h-3 w-3 animate-brilha" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.7}s` }} />)}
          </>
        ) : <div className="absolute right-5 top-4 h-12 w-12 rounded-full bg-manteiga-200 shadow-[0_0_40px_10px_rgba(253,238,196,.85)]" />}
        <Nuvem className="absolute -bottom-3 -left-4 w-40 opacity-80" cor={escuro ? "#4e3a4a" : "#fff"} />
        <div className="relative flex items-center gap-4">
          <Link to="/app/perfil"><FotoBebe tamanho={76} /></Link>
          <div className="min-w-0">
            <p className="text-sm font-bold opacity-80">{comEmoji(s.txt)}{comEmoji(mae ? `, ${mae}` : "")}</p>
            <h1 className="truncate text-[1.7rem] font-semibold leading-tight">{comEmoji(bebe.nome)}</h1>
            <p className="text-sm font-bold opacity-75">{comEmoji(idadeTexto(bebe.nasc))}</p>
          </div>
        </div>
        {/* Agora */}
        <motion.button whileTap={{ scale: 0.98 }} onClick={() => abrirRegistro("sono")}
          className="relative mt-5 w-full rounded-[24px] bg-white/75 p-4 text-left text-ameixa backdrop-blur">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider opacity-60">{comEmoji(dorme ? "Dormindo agora" : ult ? "Acordado" : "Agora")}</p>
              <p className="font-serif text-2xl font-semibold">{comEmoji(ult ? `há ${dur((agora - ult.t) / 6e4)}` : "Registre o primeiro sono")}</p>
              {!dorme && proxIni && <p className="text-sm font-bold opacity-70">{comEmoji(agora < proxIni ? `Próxima soneca em ${dur((proxIni - agora) / 6e4)}` : agora <= proxFim! ? "Hora da soneca: comece o ritual" : "Passou da janela: hora de dormir")}</p>}
              {dorme && <p className="text-sm font-bold opacity-70">desde {comEmoji(hhmm(ult!.t))} · toque quando acordar</p>}
            </div>
            <div className={cx("grid h-14 w-14 place-items-center rounded-full text-2xl", dorme ? "animate-respira bg-lilas-200" : "bg-manteiga-200")}>{comEmoji(dorme ? "☀️" : "🌙")}</div>
          </div>
          {!dorme && proxIni && (
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/10">
              <motion.div className={cx("h-full rounded-full", pct >= 1 ? "bg-rosa-400" : pct >= (j.de / j.a) ? "bg-salvia-400" : "bg-azul-400")} animate={{ width: `${pct * 100}%` }} />
            </div>
          )}
        </motion.button>
      </section>

      {/* Atalhos */}
      <div className="grid grid-cols-5 gap-2">
        {ATALHOS.map((x) => (
          <motion.button key={x.id} whileTap={{ scale: 0.9 }} onClick={() => abrirRegistro(x.id)} className="flex flex-col items-center gap-1 rounded-[22px] bg-surface py-3 shadow-macia">
            <span className="text-2xl">{comEmoji(x.e)}</span><span className="text-[11px] font-extrabold text-ink-soft">{comEmoji(x.n)}</span>
          </motion.button>
        ))}
      </div>

      {ultMam && (
        <motion.button whileTap={{ scale: 0.98 }} onClick={() => abrirRegistro("mamada")} className="flex w-full items-center gap-3 rounded-[22px] bg-manteiga-t p-4 text-left">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface text-2xl">{comEmoji(ultMam.dados.modo === "peito" ? "🤱" : "🍼")}</span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold uppercase tracking-wider text-ink-soft">Última mamada</p>
            <p className="font-bold leading-tight">{comEmoji(descMam)}, há {comEmoji(dur((agora - ultMam.t) / 6e4))}</p>
            {ultPeito && <p className="text-sm text-ink-soft">Próximo peito: <b>{comEmoji(ultPeito.dados.lado === "esquerdo" ? "direito ▶" : "◀ esquerdo")}</b></p>}
          </div>
          <span className="text-xs font-extrabold text-ink-soft">{comEmoji(hhmm(ultMam.t))}</span>
        </motion.button>
      )}

      <PrimeirosPassos ctx={ctx} />
      <AvisoIphone />

      {nMes && (
        <Link to="/app/memorias" className="block">
          <motion.div initial={{ scale: 0.97, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex items-center gap-4 rounded-[28px] bg-gradient-to-br from-rosa-200 via-rosa-100 to-manteiga-100 p-5 text-ameixa">
            <span className="text-4xl"><Emoji e="🎂" /></span>
            <div className="flex-1"><p className="font-serif text-xl font-semibold leading-tight">{comEmoji(nMes.dif === 0 ? `Hoje ${bebe.nome} faz ${nMes.n} ${nMes.n === 1 ? "mês" : "meses"}!` : nMes.dif > 0 ? `Faltam ${nMes.dif} dia${nMes.dif > 1 ? "s" : ""} para os ${nMes.n} meses` : `${bebe.nome} fez ${nMes.n} ${nMes.n === 1 ? "mês" : "meses"}!`)}</p><p className="text-sm opacity-80">Tire a foto e monte o card do mesversário.</p></div>
            <ChevronRight className="opacity-50" />
          </motion.div>
        </Link>
      )}

      {consulta && (
        <motion.button whileTap={{ scale: 0.98 }} onClick={async () => { try { await compartilharResumo(); } catch { toast("Não deu para gerar o PDF"); } }}
          className="flex w-full items-center gap-3 rounded-[24px] bg-azul-t p-4 text-left">
          <FileText className="shrink-0 text-azul-400" size={26} />
          <div className="flex-1"><p className="font-bold leading-tight">{comEmoji(consulta.e.titulo)} {comEmoji(consulta.k === 0 ? "hoje" : consulta.k === 1 ? "amanhã" : "depois de amanhã")}, {comEmoji(consulta.e.hora)}</p><p className="text-sm text-ink-soft">Toque para gerar o resumo em PDF e mostrar na consulta.</p></div>
        </motion.button>
      )}

      {ctx.tem("sono") && ls_temConfig() && h >= 5 && h < 12 && <CheckinManha nome={bebe.nome} compacto />}

      {(h >= 19 || h < 7) && ctx.tem("sono") && (
        <motion.button whileTap={{ scale: 0.97 }} onClick={abrirMadrugada}
          className="flex w-full items-center justify-between rounded-[28px] bg-gradient-to-br from-[#5a4d72] to-[#7a5065] p-5 text-left text-[#fbeef1]">
          <div><p className="text-xs font-extrabold uppercase tracking-wider opacity-70">Modo madrugada</p><p className="font-serif text-xl font-semibold">{comEmoji(bebe.nome)} acordou?</p><p className="text-sm opacity-75">O app guia você, passo a passo.</p></div>
          <Moon size={30} />
        </motion.button>
      )}
      {(h >= 18 || h < 7) && (
        <div className="grid grid-cols-2 gap-2.5">
          <motion.button whileTap={{ scale: 0.96 }} onClick={abrirSons} className="flex items-center gap-3 rounded-[22px] bg-lilas-t p-4 text-left"><Music className="text-lilas-400" /><span className="font-bold leading-tight">Ruído branco</span></motion.button>
          <motion.button whileTap={{ scale: 0.96 }} onClick={abrirLuz} className="flex items-center gap-3 rounded-[22px] bg-manteiga-t p-4 text-left"><Lamp className="text-manteiga-400" /><span className="font-bold leading-tight">Luz noturna</span></motion.button>
        </div>
      )}

      {/* Resumo */}
      <div className="grid grid-cols-3 gap-2.5">
        {[["😴", sonoHoje ? dur(sonoHoje) : "–", "sono hoje", "bg-lilas-t"], ["🍼", String(mamadas), "mamadas", "bg-manteiga-t"], ["🧷", String(fraldas), "fraldas", "bg-azul-t"]].map(([e, v, r, bg]) => (
          <div key={r} className={cx("rounded-[22px] p-3 text-center", bg)}>
            <div className="text-lg">{comEmoji(e)}</div><div className="font-serif text-xl font-semibold leading-tight">{comEmoji(v)}</div><div className="text-[11px] font-bold text-ink-soft">{comEmoji(r)}</div>
          </div>
        ))}
      </div>

      {/* Linha do tempo */}
      <Cartao>
        <h2 className="text-xl font-semibold">O dia de {comEmoji(bebe.nome)}</h2>
        {itens.length ? (
          <div className="relative mt-4 space-y-2.5 pl-5">
            <div className="absolute bottom-2 left-[7px] top-2 w-0.5 rounded-full bg-linha" />
            {itens.map((it, k) => {
              const passou = it.t <= agora;
              return (
                <motion.div key={k} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: k * 0.03 }} className="relative flex items-center gap-3">
                  <span className={cx("absolute -left-5 h-3.5 w-3.5 rounded-full border-2 border-surface", it.previsto ? "bg-salvia-400" : passou ? "bg-rosa-400" : "bg-azul-400")} />
                  <span className="w-11 shrink-0 text-sm font-extrabold tabular-nums text-ink-soft">{comEmoji(hhmm(it.t))}</span>
                  <div className={cx("flex flex-1 items-center gap-2.5 rounded-2xl px-3 py-2.5", it.cor, it.previsto && "border-2 border-dashed border-salvia-400/60", it.cor === "bg-surface" && "border border-linha")}>
                    <span className="text-xl">{comEmoji(it.e)}</span>
                    <div className="min-w-0"><p className="truncate font-bold leading-tight">{comEmoji(it.titulo)}</p>{it.sub && <p className="truncate text-xs text-ink-soft">{comEmoji(it.sub)}</p>}</div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : <p className="mt-2 text-ink-soft">Nada registrado ainda hoje. Use o botão <b>+</b> lá embaixo para registrar sono, mamadas e fraldas.</p>}
      </Cartao>

      {/* Próximos compromissos */}
      <Link to="/app/agenda" className="block">
        <Cartao tom="azul">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><CalendarDays size={20} /> Próximos compromissos</h2>
            <ChevronRight className="text-ink-mute" />
          </div>
          {proximos.length ? (
            <div className="mt-3 space-y-2">
              {proximos.map(({ e, dia }, k) => (
                <div key={k} className="flex items-center gap-3 rounded-2xl bg-surface p-3">
                  <span className="text-xl">{comEmoji(TIPOS_EVENTO[e.tipo].emoji)}</span>
                  <div className="min-w-0 flex-1"><p className="truncate font-bold">{comEmoji(e.titulo)}</p><p className="text-xs text-ink-soft">{comEmoji(dataBonita(dia))} · {comEmoji(e.hora)}</p></div>
                </div>
              ))}
            </div>
          ) : <p className="mt-1 text-sm text-ink-soft">Nenhuma consulta ou vacina marcada. Toque para adicionar.</p>}
        </Cartao>
      </Link>
      {vacProx.length > 0 && (
        <Link to="/app/saude" className="block">
          <Cartao tom="salvia" className="flex items-center gap-3">
            <span className="text-2xl"><Emoji e="💉" /></span>
            <div className="min-w-0 flex-1 text-sm"><p className="font-bold">Vacinas dos {comEmoji(vacProx[0].v.meses)} meses chegando</p><p className="truncate text-ink-soft">{comEmoji([...new Set(vacProx.map((x) => x.v.nome.split(" (")[0]))].join(", "))} · a partir de {comEmoji(vacProx[0].d.toLocaleDateString("pt-BR"))}</p></div>
            <ChevronRight className="text-ink-mute" />
          </Cartao>
        </Link>
      )}
      <Link to="/app/memorias" className="block">
        <Cartao tom="rosa" className="flex items-center gap-3">
          <span className="text-2xl"><Emoji e="📸" /></span>
          <div className="flex-1 text-sm"><p className="font-bold">Memórias de {comEmoji(bebe.nome)}</p><p className="text-ink-soft">{comEmoji(marcoAgora ? `Já ${marcoAgora.frase}? Guarde o momento.` : qtdMem ? `${qtdMem} momento${qtdMem > 1 ? "s" : ""} guardado${qtdMem > 1 ? "s" : ""}` : "Mesversários, marcos e primeiras vezes")}</p></div>
          <ChevronRight className="text-ink-mute" />
        </Cartao>
      </Link>
      <LembreteBackup />

      <p className="px-6 pb-2 pt-2 text-center text-xs text-ink-mute">O Aconchego não substitui o acompanhamento do pediatra.</p>
    </div>
  );
}

function ls_temConfig() {
  try { return !!localStorage.getItem("ac_diag"); } catch { return false; }
}
