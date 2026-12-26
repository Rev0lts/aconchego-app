import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { motion } from "motion/react";
import { ChevronRight, Moon, Sun } from "lucide-react";
import type { Ctx } from "./AppMae";
import { useDiario } from "./comum";
import { AvisoIphone, LembreteBackup, PrimeirosPassos } from "./Passos";
import { MARCOS, diaMesversario, useMemorias } from "./Memorias";
import { CheckinManha } from "./ferramentas";
import { SaltoPlano } from "./Salto";
import { PASSOS_RITUAL, RITUAL_PADRAO, abrirMadrugada, horaDeDormirHoje, bercoHojeAjustado, type Horarios } from "./metodo";
import { abrirRegistro, ladoSugerido } from "./Registrar";
import { FotoBebe } from "./Perfil";
import { SexoEscolha } from "./Boas";
import { abrirColica } from "./Colica";
import { BotaoHora, CampoHora } from "../campos";
import { abrirPosVacina } from "./PosVacina";
import { TIPOS_EVENTO, dataBonita, isoDe, ocorreEm, useAgenda, useRegistros, useRemedios, type Registro } from "../lib/dados";
import { abrirLuz, abrirSons } from "../lib/sons";
import { compartilharResumo } from "../lib/resumo";
import { montarDia, type Bloco } from "../lib/rotina";
import { VACINAS_CRIANCA, dataSugerida } from "../lib/vacinas";
import { dur, hhmm, hojeISO, ls, useAgora, useLocal } from "../lib/store";
import { idadeMeses, idadeTexto, janelaPara, sessoes } from "../lib/sono";
import { Emoji, comEmoji } from "../lib/emoji";
import { Estrela, Folha, Lua, Nuvem, confirmar, cx, useToast, Botao } from "../ui";

function descReg(r: Registro) {
  const d = r.dados;
  switch (r.tipo) {
    case "mamada": return d.modo === "peito" ? { e: "🤱", t: `Peito ${d.lado}`, s: `${d.min} min` } : d.modo === "mamadeira" ? { e: "🍼", t: "Mamadeira", s: `${d.ml} ml` } : { e: "🥣", t: "Comidinha", s: d.txt };
    case "fralda": return { e: d.tipo === "xixi" ? "💧" : "💩", t: "Fralda", s: ({ xixi: "xixi", coco: "cocô", ambos: "xixi e cocô" } as Record<string, string>)[d.tipo] };
    case "remedio": return { e: "💊", t: d.nome, s: d.dose };
    case "temp": return { e: "🌡️", t: `${Number(d.c).toFixed(1).replace(".", ",")} °C`, s: d.c >= 37.8 ? "febre" : "" };
    default: return { e: "📝", t: "Anotação", s: d.txt ?? "" };
  }
}
const EMO_BLOCO: Record<Bloco["tipo"], string> = { acordar: "☀️", soneca: "😴", ritual: "🛁", berco: "🌙" };

function Linha({ e, tom, t, s, to, onClick }: { e: string; tom: string; t: string; s?: string; to?: string; onClick?: () => void }) {
  const corpo = (
    <>
      <span className={cx("grid h-12 w-12 shrink-0 place-items-center rounded-2xl", tom)}><Emoji e={e} className="!h-7 !w-7" /></span>
      <span className="min-w-0 flex-1"><span className="block truncate font-bold leading-tight">{t}</span>{s && <span className="block truncate text-[14px] text-ink-mute">{s}</span>}</span>
      <ChevronRight size={18} className="shrink-0 text-ink-mute" />
    </>
  );
  const cls = "flex w-full items-center gap-3.5 px-4 py-3 text-left active:bg-surface-2";
  return to ? <Link to={to} className={cls}>{corpo}</Link> : <button onClick={onClick} className={cls}>{corpo}</button>;
}

export default function Hoje({ ctx, tema }: { ctx: Ctx; tema: { noite: boolean; alternar: () => void } }) {
  const agora = useAgora(20000);
  const d0 = new Date(agora), h = d0.getHours();
  const bebe = ctx.bebe!;
  const mae = (ctx.sessao.nome || "").split(" ")[0];
  const saud = h >= 5 && h < 12 ? "Bom dia" : h >= 12 && h < 18 ? "Boa tarde" : "Boa noite";
  const { ev, dorme, registrar } = useDiario();
  const { regs } = useRegistros();
  const navigate = useNavigate();
  const [editando, setEditando] = useState<{ t: number; titulo: string; e: string; reg?: Registro; sono?: [number, number, boolean] } | null>(null);
  const { eventos } = useAgenda();
  const [rems] = useRemedios();
  const [horarios] = useLocal<Horarios | null>("ac_horarios", null);
  // assinatura: quando a mãe adianta a noite de hoje, a rotina se refaz
  const [, setBercoHoje] = useLocal<{ data: string; hora: string } | null>("ac_berco_hoje", null);
  const [setup] = useLocal<number>("ac_sono_setup", 0);
  const [ritual] = useLocal<string[]>("ac_ritual", RITUAL_PADRAO);
  const [vacSus] = useLocal<Record<string, { data: string }>>("ac_vac_sus", {});
  const { regs: mem } = useMemorias();
  const toast = useToast();
  const meses = idadeMeses(bebe.nasc) ?? 6;
  const j = janelaPara(meses);
  const ult = ev.at(-1);
  const hoje = hojeISO();
  const ini = new Date(agora); ini.setHours(0, 0, 0, 0);
  const a = ini.getTime();
  const noite = h >= 18 || h < 6;

  const plano = horaDeDormirHoje(horarios);
  const ritualMin = Math.max(15, Math.min(40, ritual.reduce((s, p) => s + (PASSOS_RITUAL[p]?.min ?? 4), 0)));
  const dia = horarios && plano && setup >= 3 ? montarDia({ agora, meses, ev, acordarPlanejado: horarios.acordar, dormirPlanejado: plano.hora, ritualMin, inicioT: horarios.inicioT, fixo: !!bercoHojeAjustado() }) : null;
  const proxSoneca = dia ? dia.blocos.find((b) => b.tipo === "soneca" && !b.real && b.estado !== "passou") : null;
  const proxJanela = !dorme && ult ? ult.t + j.de * 6e4 : null;
  const soneca = proxSoneca ? proxSoneca.ini : proxJanela && proxJanela > agora ? proxJanela : null;
  const berco = dia ? hhmm(dia.berco) : plano?.hora ?? null;

  const ses = sessoes(ev);
  const sonoHoje = ses.reduce((acc, [i, f]) => acc + Math.max(0, Math.min(f, agora) - Math.max(i, a)), 0) / 6e4;
  const regsHoje = regs.filter((r) => r.t >= a);
  const ehComida = (r: { tipo: string; dados: { modo?: string } }) => r.tipo === "mamada" && r.dados.modo === "comida";
  const mamHoje = regsHoje.filter((r) => r.tipo === "mamada" && !ehComida(r)).length;
  const comHoje = regsHoje.filter(ehComida).length;
  const fraHoje = regsHoje.filter((r) => r.tipo === "fralda").length;

  const ultMam = [...regs].filter((r) => r.tipo === "mamada" && !ehComida(r)).sort((x, y) => y.t - x.t)[0];
  const ultPeito = [...regs].filter((r) => r.tipo === "mamada" && r.dados.modo === "peito").sort((x, y) => y.t - x.t)[0];
  const remAtivos = rems.filter((r) => r.ativo && (!r.ate || r.ate >= hoje));
  const proxDose = remAtivos.map((r) => { const u = regs.filter((x) => x.tipo === "remedio" && x.dados.nome === r.nome).sort((x, y) => y.t - x.t)[0]; return { r, t: u ? u.t + r.intervaloH * 36e5 : null }; }).sort((x, y) => (x.t ?? 0) - (y.t ?? 0))[0];
  const proximo = (() => { for (let k = 0; k <= 30; k++) { const d = new Date(); d.setDate(d.getDate() + k); const iso = isoDe(d); const e = eventos.filter((x) => x.tipo !== "remedio" && ocorreEm(x, iso)).sort((x, y) => x.hora.localeCompare(y.hora)).find((x) => k > 0 || x.hora >= hhmm(agora)); if (e) return { e, dia: iso, k }; } return null; })();
  const vacProx = VACINAS_CRIANCA.filter((v) => !vacSus[v.id]).map((v) => ({ v, d: dataSugerida(bebe.nasc, v.meses) })).filter(({ d }) => { const dif = (d.getTime() - agora) / 864e5; return dif > -1 && dif < 14; });
  const nMes = (() => { for (let n = 1; n <= 24; n++) { const d = diaMesversario(bebe.nasc, n); const dif = Math.round((new Date(isoDe(d) + "T12:00:00").getTime() - new Date(hoje + "T12:00:00").getTime()) / 864e5); if (dif >= -2 && dif <= 3) return { n, dif }; if (dif > 3) return null; } return null; })();
  const marcoAgora = MARCOS.find((m) => !mem[m.id] && (m.ate ?? 99) > meses && (m.ate ?? 99) - meses < 4);
  const quando = (k: number, iso: string) => (k === 0 ? "hoje" : k === 1 ? "amanhã" : dataBonita(iso).split(",")[0].toLowerCase());

  // Sem nenhum sono registrado: usa o despertar estimado do plano ou o último registro, em vez de um "Olá!" parado
  const ha = (ms: number) => (ms < 6e4 ? "agora mesmo" : `há ${dur(ms / 6e4)}`);
  const acordarEst = dia && dia.blocos[0]?.tipo === "acordar" && dia.blocos[0].estimado && agora >= dia.blocos[0].ini ? dia.blocos[0].ini : null;
  const ultReg = [...regs].sort((x, y) => y.t - x.t)[0];
  // Sem nenhum sono registrado, o tempo acordado é só um palpite: se o palpite fica grande demais
  // (mais que o dobro da janela da idade), o destaque mostra a última mamada, e não "acordado há 12h"
  const palpiteRazoavel = acordarEst && agora - acordarEst <= janelaPara(meses).a * 2 * 6e4;
  const heroSemSono = palpiteRazoavel
    ? { rot: "Acordado há", v: dur((agora - acordarEst) / 6e4), chip: `desde ~${hhmm(acordarEst)}` }
    : ultReg ? { rot: `${ehComida(ultReg) ? "Última refeição" : ultReg.tipo === "mamada" ? "Última mamada" : "Último registro"}${agora - ultReg.t < 6e4 ? "" : " há"}`, v: agora - ultReg.t < 6e4 ? "agora" : dur((agora - ultReg.t) / 6e4), chip: agora - ultReg.t < 6e4 ? "" : `às ${hhmm(ultReg.t)}` }
    : null;

  // Soneca longa demais: provavelmente esqueceram de tocar em "acordou"
  const [conferido, setConferido] = useLocal<number>("ac_sono_conferido", 0);
  const maxSoneca = (meses < 4 ? 150 : meses < 9 ? 150 : 180) * 6e4;
  const horaDormiu = ult ? new Date(ult.t).getHours() : 0;
  const sonoLongo = dorme && ult && conferido !== ult.t && agora - ult.t > maxSoneca && horaDormiu >= 6 && horaDormiu < 18 && h >= 6 && h < 22;
  // Noite sem o "acordou" da manhã: já é dia e o último registro ainda é o sono da noite
  // De noite, com o bebê dormindo, o botão grande abre o guia da madrugada (é nele que a mãe toca no reflexo)
  // sem plano de sono, vale o relógio: dormindo entre 19h e 5h é noite
  const madrugadaAgora = !!dorme && (dia ? dia.situacao.tipo === "noite" : !!ult && (new Date(ult.t).getHours() >= 18 || new Date(ult.t).getHours() < 5)) && (h >= 19 || h < 5);
  const noiteEsquecida = !sonoLongo && dorme && ult && conferido !== ult.t && (horaDormiu >= 18 || horaDormiu < 6) && h >= 9 && h < 22 && agora - ult.t > 10 * 36e5;
  // Vacina tomada nas últimas 48 horas
  const vacRecente = (() => {
    const lim = hoje; const d2 = new Date(agora - 2 * 864e5); const ini2 = isoDe(d2);
    const ids = Object.entries(vacSus).filter(([, v]) => !(v as { lote?: boolean }).lote && v.data >= ini2 && v.data <= lim).map(([id]) => VACINAS_CRIANCA.find((x) => x.id === id)).filter(Boolean);
    return ids.length ? ids : null;
  })();

  type Item = { t: number; e: string; titulo: string; sub?: string; reg?: Registro; sono?: [number, number, boolean]; evento?: boolean };
  const itens: Item[] = [];
  for (const [i, f, aberto] of ses) { if (f < a) continue; itens.push({ t: i, e: "😴", titulo: aberto ? "Dormindo agora" : "Soninho", sub: aberto ? (agora - i < 6e4 ? "agora mesmo" : `há ${dur((agora - i) / 6e4)}`) : `até ${hhmm(f)}, ${dur((f - i) / 6e4)}`, sono: [i, f, aberto] }); }
  for (const r of regsHoje) { const d = descReg(r); itens.push({ t: r.t, e: d.e, titulo: d.t, sub: d.s, reg: r }); }
  for (const e of eventos.filter((x) => ocorreEm(x, hoje))) { const [hh, mm] = (e.hora || "09:00").split(":").map(Number); const t = new Date(a); t.setHours(hh, mm); itens.push({ t: t.getTime(), e: TIPOS_EVENTO[e.tipo].emoji, titulo: e.titulo, sub: e.local || TIPOS_EVENTO[e.tipo].nome, evento: true }); }
  itens.sort((x, y) => x.t - y.t);

  const ATALHOS = [
    { id: "mamada", e: "🍼", n: "Mamada", tom: "bg-manteiga-t" }, { id: "fralda", e: "🧷", n: "Fralda", tom: "bg-azul-t" },
    { id: "remedio", e: "💊", n: "Remédio", tom: "bg-rosa-t" }, { id: "nota", e: "📝", n: "Nota", tom: "bg-salvia-t" },
  ];
  const card = "rounded-[28px] bg-surface shadow-macia";

  return (
    <div className="relative overflow-hidden px-4 pb-8 pt-[calc(16px+env(safe-area-inset-top))]">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-azul-t via-lilas-t/70 to-transparent" />
      <Nuvem className="pointer-events-none absolute -right-8 top-20 w-40 opacity-80 noite:opacity-10" />
      <Nuvem className="pointer-events-none absolute -left-10 top-44 w-28 opacity-60 noite:opacity-10" />
      {([["left-[58%] top-6", 0], ["left-[30%] top-16", 1.2], ["right-6 top-48", 2]] as const).map(([p, d], i) => (
        <Estrela key={i} className={`pointer-events-none absolute h-3.5 w-3.5 animate-brilha ${p}`} cor={["#ffd877", "#b9adff", "#ffb59c"][i]} style={{ animationDelay: `${d}s` }} />
      ))}

      <header className="relative flex items-center gap-3">
        <Link to="/app/perfil" aria-label="Perfil do bebê" className="rounded-full ring-4 ring-surface shadow-macia"><FotoBebe tamanho={58} /></Link>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-bold text-ink-soft">{saud}{mae ? `, ${mae}` : ""} <Emoji e={noite ? "🌙" : "☀️"} /></p>
          <p className="flex flex-wrap items-baseline gap-x-2"><span className="font-serif text-[1.9rem] leading-tight">{bebe.nome}</span><span className="whitespace-nowrap rounded-full bg-surface px-2.5 py-0.5 text-[12px] font-extrabold text-rosa-600 shadow-macia">{idadeTexto(bebe.nasc)}</span></p>
        </div>
        <button aria-label={tema.noite ? "Usar tema claro" : "Usar tema escuro"} onClick={tema.alternar} className="grid h-11 w-11 place-items-center rounded-full bg-surface text-ink-soft shadow-macia">
          {tema.noite ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </header>

      <SaltoPlano nome={bebe.nome} />
      {dia?.cansado && !dorme && (
        <section className="relative mt-4 rounded-[24px] bg-surface p-4 shadow-macia ring-2 ring-manteiga-400/60">
          <p className="flex items-center gap-2 font-extrabold"><Emoji e="🥱" className="!h-6 !w-6" />{bebe.nome} está acordado há {dur((agora - dia.cansado.desde) / 6e4)}</p>
          <p className="mt-1 text-[14px] text-ink-soft">
            O ideal para a idade é até {dur(dia.cansado.maxMin)} acordado.{" "}
            {dia.cansado.sonecaAgora
              ? `Uma soneca curtinha agora, de 20 a 30 minutos, ajuda a chegar bem na noite. Se não pegar, adiante a noite para ${hhmm(dia.cansado.bercoCedo)}.`
              : `Hoje vale adiantar a noite para ${hhmm(dia.cansado.bercoCedo)}: cansado demais, o sono fica mais agitado.`}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={() => { registrar(); toast(`${bebe.nome} dormiu. Bom soninho!`); }} className="rounded-full bg-surface-2 py-3 text-sm font-extrabold text-ink-soft">{comEmoji(`😴 ${bebe.nome} dormiu`)}</button>
            <button onClick={() => { setBercoHoje({ data: hojeISO(), hora: hhmm(dia.cansado!.bercoCedo) }); toast(`Combinado: hoje ${bebe.nome} dorme às ${hhmm(dia.cansado!.bercoCedo)}`); }} className="rounded-full bg-gradient-to-r from-rosa-400 to-azul-400 py-3 text-sm font-extrabold text-white">Noite às {hhmm(dia.cansado.bercoCedo)}</button>
          </div>
        </section>
      )}
      {(sonoLongo || noiteEsquecida) && ult && (
        <section className="relative mt-4 rounded-[24px] bg-surface p-4 shadow-macia ring-2 ring-rosa-300">
          {noiteEsquecida ? (<>
            <p className="font-extrabold">{bebe.nome} acordou de manhã?</p>
            <p className="text-[14px] text-ink-soft">O último registro é da noite: dormiu {new Date(ult.t).getDate() === new Date(agora).getDate() ? "" : "ontem "}às {hhmm(ult.t)}. Se acordou e ficou sem marcar, diga a hora e o dia de hoje se arruma.</p>
          </>) : (<>
            <p className="font-extrabold">{bebe.nome} ainda está dormindo?</p>
            <p className="text-[14px] text-ink-soft">Faz {dur((agora - ult.t) / 6e4)} que {bebe.nome} dormiu, às {hhmm(ult.t)}. Se acordou e o registro ficou para trás, é só corrigir.</p>
          </>)}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={() => setConferido(ult.t)} className="rounded-full bg-surface-2 py-3 text-[14px] font-extrabold">Sim, ainda dorme</button>
            <BotaoHora rotulo="Acordou às…" titulo={`${bebe.nome} acordou às`} inicial={noiteEsquecida ? horarios?.acordar ?? "07:00" : ""} className="rounded-full bg-gradient-to-br from-[#a79bff] to-[#7f6ff0] py-3 text-[14px] font-extrabold text-white noite:text-[#17142b]"
              onChange={(v) => {
                const [hh, mm] = v.split(":").map(Number); const d = new Date(agora); d.setHours(hh, mm, 0, 0);
                const t = Math.min(Math.max(d.getTime(), ult.t + 6e4), agora);
                ls.set("ac_diario", [...ls.get<{ t: number; e: string }[]>("ac_diario", []), { t, e: "acorda" }].sort((a, b) => a.t - b.t));
                toast(`Anotado: ${bebe.nome} acordou às ${hhmm(t)}`);
              }} />
          </div>
        </section>
      )}

      {meses < 4 && h >= 16 && h < 23 && !dorme && (
        <button onClick={abrirColica} className="relative mt-4 flex w-full items-center gap-3 rounded-[24px] bg-gradient-to-br from-rosa-t to-lilas-t p-4 text-left">
          <Emoji e="🤗" className="!h-10 !w-10 shrink-0" />
          <span className="flex-1"><span className="block font-extrabold">Choro no fim da tarde?</span><span className="text-[14px] text-ink-soft">O que conferir, como acalmar e quando ligar para a pediatra</span></span>
          <ChevronRight className="text-ink-mute" size={18} />
        </button>
      )}

      {!bebe.sexo && (
        <section className="relative mt-4 rounded-[24px] bg-surface p-4 shadow-macia">
          <p className="font-extrabold">{bebe.nome} é menina ou menino?</p>
          <SexoEscolha valor={undefined} mudar={(sx) => { if (sx) { ls.set("ac_bebe", { ...bebe, sexo: sx }); toast("Anotado!"); } }} />
        </section>
      )}

      <motion.section initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        className="relative mt-5 overflow-hidden rounded-[32px] bg-gradient-to-br from-[#b4a8ff] via-[#9fb2ff] to-[#8fd0ff] p-6 text-white shadow-[0_20px_40px_-20px_rgba(111,95,224,.7)] noite:from-[#3b3480] noite:via-[#3a3f8f] noite:to-[#24497e]">
        <Nuvem className="pointer-events-none absolute -bottom-6 -right-6 w-44 opacity-25" />
        <Lua className="pointer-events-none absolute right-5 top-5 h-12 w-12 opacity-90" cor="#fff3c4" />
        <p className="relative text-[14px] font-extrabold opacity-90">{ult ? (agora - ult.t < 6e4 ? (dorme ? "Dormiu" : dia?.situacao.tipo === "madrugada" || (!dia && h < 5) ? "Acordou de madrugada" : "Acordou") : dorme ? "Dormindo há" : dia?.situacao.tipo === "madrugada" || (!dia && h < 5) ? "Acordou de madrugada há" : "Acordado há") : heroSemSono ? heroSemSono.rot : "Vamos começar?"}</p>
        <p className="relative font-serif text-[3rem] leading-none">{ult ? (agora - ult.t < 6e4 ? "agora" : dur((agora - ult.t) / 6e4)) : heroSemSono ? heroSemSono.v : "Olá!"}</p>
        <div className="relative mt-3 flex flex-wrap gap-2 text-[13px] font-extrabold">
          {!dorme && soneca && h >= 6 && h < 20 && <span className="rounded-full bg-white/25 px-3 py-1.5 backdrop-blur">💤 soneca às {hhmm(soneca)}</span>}
          {dorme && ult && <span className="rounded-full bg-white/25 px-3 py-1.5 backdrop-blur">desde {hhmm(ult.t)}</span>}
          {!ult && heroSemSono?.chip && <span className="rounded-full bg-white/25 px-3 py-1.5 backdrop-blur">{heroSemSono.chip}</span>}
          {berco && !(dia && dia.situacao.tipo !== "dia") && <span className="rounded-full bg-white/25 px-3 py-1.5 backdrop-blur">🌙 {dia?.novinho ? "noite por volta das" : "dorme às"} {berco}</span>}
        </div>
        <motion.button whileTap={{ scale: 0.97 }} onClick={() => { if (madrugadaAgora) { abrirMadrugada({ registrar: true }); return; } const t = registrar(); toast(t === "dorme" ? `${bebe.nome} dormiu. Bom soninho!` : `${bebe.nome} acordou!`); }}
          className="relative mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-white py-4 text-[17px] font-extrabold text-[#5a4bd6] shadow-[0_10px_24px_-12px_rgba(40,30,120,.6)] noite:bg-[#f2efff] noite:text-[#2a2459]">
          <Emoji e={madrugadaAgora ? "🌙" : dorme ? "☀️" : "😴"} className="!h-6 !w-6" />{madrugadaAgora ? "Acordou de madrugada" : dorme ? `${bebe.nome} acordou` : `${bebe.nome} dormiu`}
        </motion.button>
      </motion.section>

      <div className="relative mt-4 grid grid-cols-4 gap-2.5">
        {ATALHOS.map((x) => (
          <motion.button key={x.id} whileTap={{ scale: 0.92 }} onClick={() => abrirRegistro(x.id)} className={cx("flex flex-col items-center gap-1.5 rounded-[22px] py-3.5", x.tom)}>
            <Emoji e={x.e} className="!h-8 !w-8" /><span className="text-[13px] font-extrabold text-ink-soft">{x.n}</span>
          </motion.button>
        ))}
      </div>

      {ev.length === 0 && regs.length === 0 ? (
        <section className="relative mt-4 overflow-hidden rounded-[28px] bg-gradient-to-br from-manteiga-t to-rosa-t p-5">
          <Emoji e="✨" className="absolute right-4 top-4 !h-10 !w-10" />
          <h2 className="pr-12 text-[1.35rem] leading-tight">O dia de {bebe.nome} começa aqui</h2>
          <p className="mt-1.5 text-[15px] leading-snug text-ink-soft">Registre a primeira mamada, fralda ou soninho e eu monto o resumo do dia pra você.</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button onClick={() => abrirRegistro("mamada")} className="flex items-center justify-center gap-2 rounded-full bg-surface py-3 text-[15px] font-extrabold shadow-macia"><Emoji e="🍼" /> Mamada</button>
            <button onClick={() => abrirRegistro("sono")} className="flex items-center justify-center gap-2 rounded-full bg-surface py-3 text-[15px] font-extrabold shadow-macia"><Emoji e="😴" /> Soninho</button>
          </div>
        </section>
      ) : (
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {[["😴", sonoHoje ? dur(sonoHoje) : "0", "de sono"], (comHoje && !mamHoje ? ["🥣", String(comHoje), comHoje === 1 ? "refeição" : "refeições"] : ["🍼", String(mamHoje), mamHoje === 1 ? "mamada" : "mamadas"]), ["🧷", String(fraHoje), fraHoje === 1 ? "fralda" : "fraldas"]].map(([e, v, r]) => (
          <div key={r} className={cx(card, "px-3 py-4 text-center")}>
            <Emoji e={e} className="!h-6 !w-6" />
            <p className="mt-1 font-serif text-[1.6rem] leading-none">{v}</p>
            <p className="mt-1 text-[12px] font-bold text-ink-mute">{r} hoje</p>
          </div>
        ))}
      </div>
      )}

      {ctx.tem("sono") && (
        <section className={cx(card, "mt-4 p-5")}>
          <div className="flex items-center justify-between">
            <h2 className="text-[1.3rem]">A rotina de hoje</h2>
            <Link to="/app/sono" className="flex items-center gap-0.5 text-[14px] font-extrabold text-rosa-600">Ver tudo <ChevronRight size={16} /></Link>
          </div>
          {dia && dia.situacao.tipo !== "dia" ? (
            <Link to="/app/sono" className="mt-3 flex items-center gap-3 rounded-[20px] bg-lilas-t p-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface"><Emoji e="🌙" className="!h-6 !w-6" /></span>
              <span className="flex-1"><span className="block font-bold">{dia.situacao.tipo === "noite" ? "Noite de sono" : "Acordou de madrugada"}</span>{dia.situacao.desde && <span className="text-[14px] text-ink-soft">desde {hhmm(dia.situacao.desde)}</span>}</span>
              <ChevronRight className="text-ink-mute" size={18} />
            </Link>
          ) : dia ? (
            <div className="mt-3 space-y-1.5">
              {dia.blocos.filter((b) => b.estado === "agora" || b.estado === "proximo").slice(0, 4).map((b) => (
                <Link key={b.id} to="/app/sono" className={cx("flex items-center gap-3 rounded-[20px] p-2.5", b.estado === "agora" ? "bg-lilas-t" : "")}>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface-2"><Emoji e={EMO_BLOCO[b.tipo]} className="!h-6 !w-6" /></span>
                  <span className="flex-1 font-bold">{b.titulo}</span>
                  {b.estado === "agora" && <span className="rounded-full bg-rosa-400 px-2.5 py-0.5 text-[12px] font-extrabold text-white noite:text-[#17142b]">agora</span>}
                  <span className="font-serif text-[1.15rem] tabular-nums text-ink-soft">{hhmm(b.ini)}</span>
                </Link>
              ))}
            </div>
          ) : (
            <Link to="/app/sono" className="mt-3 flex items-center gap-3 rounded-[20px] bg-lilas-t p-4">
              <Emoji e="🌙" className="!h-9 !w-9" />
              <span className="flex-1"><span className="block font-bold">Monte a rotina de {bebe.nome}</span><span className="text-[14px] text-ink-soft">4 perguntas e o app calcula as sonecas e a hora de dormir</span></span>
              <ChevronRight className="text-ink-mute" />
            </Link>
          )}
        </section>
      )}

      {noite && ctx.tem("sono") && (
        <section className="relative mt-4 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#2d2660] via-[#3b3480] to-[#1c1a3d] p-5 text-[#f2efff]">
          {([["right-8 top-5", 0], ["right-20 top-12", 0.8], ["left-[60%] top-4", 1.6]] as const).map(([p, d], i) => <Estrela key={i} className={`absolute h-3 w-3 animate-brilha ${p}`} cor="#fff3c4" style={{ animationDelay: `${d}s` }} />)}
          <p className="text-[13px] font-extrabold opacity-70">Esta noite</p>
          <p className="mt-0.5 font-serif text-[1.45rem] leading-tight">Se {bebe.nome} acordar, toque aqui primeiro</p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[{ e: "🌙", t: "Acordou", f: () => abrirMadrugada({ registrar: true }) }, { e: "🎶", t: "Sons", f: abrirSons }, { e: "💡", t: "Luz", f: abrirLuz }].map(({ e, t, f }) => (
              <button key={t} onClick={() => f()} className="flex flex-col items-center gap-1 rounded-2xl bg-white/10 py-3 text-[14px] font-extrabold"><Emoji e={e} className="!h-7 !w-7" />{t}</button>
            ))}
          </div>
        </section>
      )}

      <div className="mt-4 space-y-4 empty:hidden">
        {ctx.tem("sono") && h >= 5 && h < 12 && localStorage.getItem("ac_diag") && horarios?.inicio !== hoje && <CheckinManha nome={bebe.nome} compacto />}
        <PrimeirosPassos ctx={ctx} />
        <AvisoIphone />
      </div>

      <section className={cx(card, "mt-4 overflow-hidden py-2")}>
        <h2 className="px-5 pb-1 pt-3 text-[1.3rem]">Para ficar de olho</h2>
        {ultMam && <Linha e={ultMam.dados.modo === "peito" ? "🤱" : "🍼"} tom="bg-manteiga-t" t={`Última mamada ${ha(agora - ultMam.t)}`} s={ultPeito ? `a próxima começa pelo peito ${ladoSugerido(regs)}` : ultMam.dados.modo === "mamadeira" ? `mamadeira de ${ultMam.dados.ml} ml` : undefined} onClick={() => abrirRegistro("mamada")} />}
        {proxDose && <Linha e="💊" tom="bg-rosa-t" t={proxDose.r.nome} s={proxDose.t ? (proxDose.t < agora ? "a dose já passou do horário" : `próxima dose às ${hhmm(proxDose.t)}`) : "registre a primeira dose"} to="/app/saude" />}
        {proximo && (proximo.k <= 2 && proximo.e.tipo === "consulta"
          ? <Linha e="🩺" tom="bg-azul-t" t={proximo.e.titulo} s={`${quando(proximo.k, proximo.dia)} às ${proximo.e.hora}. Toque para gerar o resumo`} onClick={async () => { try { await compartilharResumo(); } catch { toast("Não deu para gerar o PDF"); } }} />
          : <Linha e={TIPOS_EVENTO[proximo.e.tipo].emoji} tom="bg-azul-t" t={proximo.e.titulo} s={`${quando(proximo.k, proximo.dia)} às ${proximo.e.hora}`} to="/app/agenda" />)}
        {!proximo && <Linha e="🗓️" tom="bg-azul-t" t="Agenda" s="marque a próxima consulta ou vacina" to="/app/agenda" />}
        {vacRecente && <Linha e="💉" tom="bg-salvia-t" t={`Tomou vacina${vacRecente.length > 1 ? "s" : ""} há pouco`} s="o que é normal nas próximas 48 horas" onClick={abrirPosVacina} />}
        {vacProx.length > 0 && !eventos.some((x) => x.tipo === "vacina" && x.data >= hoje) && <Linha e="💉" tom="bg-salvia-t" t={vacProx[0].v.meses === 0 ? "Vacinas do nascimento" : `Vacinas dos ${vacProx[0].v.meses} meses`} s={`a partir de ${vacProx[0].d.toLocaleDateString("pt-BR")}`} to="/app/saude" />}
        <Linha e={nMes ? "🎂" : "📸"} tom="bg-lilas-t" t={nMes ? (nMes.dif === 0 ? `Hoje ${bebe.nome} faz ${nMes.n} ${nMes.n === 1 ? "mês" : "meses"}!` : nMes.dif > 0 ? `Mesversário em ${nMes.dif} dia${nMes.dif > 1 ? "s" : ""}` : `${bebe.nome} fez ${nMes.n} ${nMes.n === 1 ? "mês" : "meses"}!`) : "Memórias"} s={nMes ? "tire a foto e monte o card" : marcoAgora ? `Já ${marcoAgora.frase}? Guarde o momento` : "marcos e mesversários"} to="/app/memorias" />
      </section>

      <section className={cx(card, "mt-4 p-5")}>
        <h2 className="text-[1.3rem]">O dia de {bebe.nome}</h2>
        {itens.length ? (
          <div className="relative mt-3">
            <div className="absolute bottom-4 left-[78px] top-4 w-0.5 rounded-full bg-linha" />
            {itens.map((it, k) => (
              <button key={k} onClick={() => (it.evento ? navigate("/app/agenda") : setEditando(it))} className="relative flex w-full items-center gap-3 py-2 text-left">
                <span className="w-12 shrink-0 text-right text-[13px] font-extrabold tabular-nums text-ink-mute">{hhmm(it.t)}</span>
                <span className="relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface-2 ring-4 ring-surface"><Emoji e={it.e} className="!h-5 !w-5" /></span>
                <div className="min-w-0 flex-1"><p className="truncate font-bold leading-tight">{it.titulo}</p>{it.sub && <p className="truncate text-[13px] text-ink-mute">{it.sub}</p>}</div>
                <ChevronRight size={16} className="shrink-0 text-ink-mute" />
              </button>
            ))}
          </div>
        ) : <p className="mt-2 text-ink-soft">Nada registrado hoje ainda. Os botões acima registram tudo em um toque.</p>}
        {itens.length > 0 && <p className="mt-2 text-[12px] text-ink-mute">Registrou errado? Toque no item para mudar o horário ou apagar.</p>}
        <EditarItem item={editando} fechar={() => setEditando(null)} />
      </section>

      <div className="mt-4"><LembreteBackup /></div>
      <p className="mt-6 px-6 text-center text-[12px] text-ink-mute">O Aconchego não substitui o acompanhamento do pediatra.</p>
    </div>
  );
}


/** Corrige um item do dia: muda o horário ou apaga (mamada, fralda, remédio, nota, sono). */
function EditarItem({ item, fechar }: { item: { t: number; titulo: string; e: string; reg?: Registro; sono?: [number, number, boolean] } | null; fechar: () => void }) {
  const toast = useToast();
  const [, setRegs] = useLocal<Registro[]>("ac_regs", []);
  const [, setEv] = useLocal<{ t: number; e: "dorme" | "acorda" }[]>("ac_diario", []);
  const comHora = (base: number, v: string) => { const d = new Date(base); const [h, m] = v.split(":").map(Number); d.setHours(h, m, 0, 0); return d.getTime(); };
  if (!item) return <Folha aberta={false} fechar={fechar}>{null}</Folha>;
  const { reg, sono } = item;
  const mudarInicio = (v: string) => {
    const t = Math.min(comHora(item.t, v), Date.now());
    if (reg) setRegs((p) => p.map((x) => (x.id === reg.id ? { ...x, t } : x)));
    if (sono) setEv((p) => p.map((x) => (x.t === sono[0] && x.e === "dorme" ? { ...x, t: Math.min(t, sono[2] ? Date.now() : sono[1] - 60000) } : x)));
    toast("Horário corrigido"); fechar();
  };
  const mudarFim = (v: string) => {
    if (!sono || sono[2]) return;
    const t = Math.min(Math.max(comHora(sono[1], v), sono[0] + 60000), Date.now());
    setEv((p) => p.map((x) => (x.t === sono[1] && x.e === "acorda" ? { ...x, t } : x)));
    toast("Horário corrigido"); fechar();
  };
  const apagar = async () => {
    if (!(await confirmar(`Apagar "${item.titulo}" das ${hhmm(item.t)}?`, { ok: "Apagar", perigo: true }))) return;
    if (reg) setRegs((p) => p.filter((x) => x.id !== reg.id));
    if (sono) setEv((p) => p.filter((x) => !(x.t === sono[0] && x.e === "dorme") && !(!sono[2] && x.t === sono[1] && x.e === "acorda")));
    toast("Apagado"); fechar();
  };
  return (
    <Folha aberta fechar={fechar} titulo={item.titulo}>
      <div className="space-y-4">
        <div className="block text-sm font-bold">{sono ? "Dormiu às" : "Horário"}
          <div className="mt-1"><CampoHora value={hhmm(item.t)} onChange={mudarInicio} /></div>
        </div>
        {sono && !sono[2] && (
          <div className="block text-sm font-bold">Acordou às
            <div className="mt-1"><CampoHora value={hhmm(sono[1])} onChange={mudarFim} /></div>
          </div>
        )}
        <Botao variante="contorno" className="w-full text-rosa-600" onClick={apagar}>Apagar este registro</Botao>
      </div>
    </Folha>
  );
}
