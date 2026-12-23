import { useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Baby, CalendarDays, Camera, ChevronRight, Lamp, Milk, Moon, MoonStar, Music, NotebookPen, Pill, Stethoscope, Sun, Syringe, type LucideIcon } from "lucide-react";
import type { Ctx } from "./AppMae";
import { useDiario } from "./comum";
import { AvisoIphone, LembreteBackup, PrimeirosPassos } from "./Passos";
import { MARCOS, diaMesversario, useMemorias } from "./Memorias";
import { CheckinManha } from "./ferramentas";
import { PASSOS_RITUAL, RITUAL_PADRAO, abrirMadrugada, horaDeDormirHoje, type Horarios } from "./metodo";
import { abrirRegistro } from "./Registrar";
import { TIPOS_EVENTO, avisarFoto, comprimir, dataBonita, isoDe, ocorreEm, salvarFoto, useAgenda, useFoto, useRegistros, useRemedios, type Registro } from "../lib/dados";
import { abrirLuz, abrirSons } from "../lib/sons";
import { compartilharResumo } from "../lib/resumo";
import { montarDia } from "../lib/rotina";
import { VACINAS_CRIANCA, dataSugerida } from "../lib/vacinas";
import { dur, hhmm, hojeISO, useAgora, useLocal } from "../lib/store";
import { idadeMeses, idadeTexto, janelaPara, sessoes } from "../lib/sono";
import { cx, useToast } from "../ui";

const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

function descReg(r: Registro) {
  const d = r.dados;
  switch (r.tipo) {
    case "mamada": return d.modo === "peito" ? { t: `Mamou no peito ${d.lado}`, s: `${d.min} min` } : d.modo === "mamadeira" ? { t: "Mamadeira", s: `${d.ml} ml` } : { t: "Comeu", s: d.txt };
    case "fralda": return { t: "Fralda", s: ({ xixi: "xixi", coco: "cocô", ambos: "xixi e cocô" } as Record<string, string>)[d.tipo] };
    case "remedio": return { t: d.nome, s: d.dose };
    case "temp": return { t: `Temperatura ${Number(d.c).toFixed(1).replace(".", ",")} °C`, s: d.c >= 37.8 ? "febre" : "" };
    default: return { t: "Anotação", s: d.txt ?? "" };
  }
}

function Linha({ Ic, t, s, to, onClick }: { Ic: LucideIcon; t: string; s?: string; to?: string; onClick?: () => void }) {
  const corpo = (
    <>
      <Ic size={20} strokeWidth={1.7} className="shrink-0 text-luz" />
      <span className="min-w-0 flex-1"><span className="block truncate text-[17px] font-medium leading-tight">{t}</span>{s && <span className="block truncate text-[14px] text-ink-mute">{s}</span>}</span>
      <ChevronRight size={18} className="shrink-0 text-ink-mute" />
    </>
  );
  const cls = "flex w-full items-center gap-4 border-b border-linha py-4 text-left";
  return to ? <Link to={to} className={cls}>{corpo}</Link> : <button onClick={onClick} className={cls}>{corpo}</button>;
}

export default function Hoje({ ctx, tema }: { ctx: Ctx; tema: { noite: boolean; alternar: () => void } }) {
  const agora = useAgora(20000);
  const d0 = new Date(agora), h = d0.getHours();
  const bebe = ctx.bebe!;
  const { ev, dorme, registrar } = useDiario();
  const { regs } = useRegistros();
  const { eventos } = useAgenda();
  const [rems] = useRemedios();
  const [horarios] = useLocal<Horarios | null>("ac_horarios", null);
  const [setup] = useLocal<number>("ac_sono_setup", 0);
  const [ritual] = useLocal<string[]>("ac_ritual", RITUAL_PADRAO);
  const [vacSus] = useLocal<Record<string, { data: string }>>("ac_vac_sus", {});
  const { regs: mem } = useMemorias();
  const foto = useFoto("bebe");
  const arq = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const meses = idadeMeses(bebe.nasc) ?? 6;
  const j = janelaPara(meses);
  const ult = ev.at(-1);
  const hoje = hojeISO();
  const ini = new Date(agora); ini.setHours(0, 0, 0, 0);
  const a = ini.getTime();

  // Rotina do dia (programa de sono) ou, sem programa, a janela da idade
  const plano = horaDeDormirHoje(horarios);
  const ritualMin = Math.max(15, Math.min(40, ritual.reduce((s, p) => s + (PASSOS_RITUAL[p]?.min ?? 4), 0)));
  const dia = horarios && plano && setup >= 3 ? montarDia({ agora, meses, ev, acordarPlanejado: horarios.acordar, dormirPlanejado: plano.hora, ritualMin }) : null;
  const proxSoneca = dia ? dia.blocos.find((b) => b.tipo === "soneca" && !b.real && b.estado !== "passou") : null;
  const proxJanela = !dorme && ult ? ult.t + j.de * 6e4 : null;
  const berco = dia ? hhmm(dia.berco) : plano?.hora ?? null;

  const frase = (() => {
    if (!ult) return `Comece registrando quando ${bebe.nome} dormir ou acordar. O app monta o resto.`;
    const estado = dorme ? `Dormindo desde ${hhmm(ult.t)}.` : `Acordado há ${dur((agora - ult.t) / 6e4)}.`;
    const prox = !dorme && proxSoneca ? ` Próxima soneca perto das ${hhmm(proxSoneca.ini)}.` : !dorme && proxJanela && proxJanela > agora ? ` Próxima soneca perto das ${hhmm(proxJanela)}.` : "";
    const noite = berco ? ` Hoje ele dorme às ${berco}.` : "";
    return estado + prox + noite;
  })();

  // Números de hoje
  const ses = sessoes(ev);
  const sonoHoje = ses.reduce((acc, [i, f]) => acc + Math.max(0, Math.min(f, agora) - Math.max(i, a)), 0) / 6e4;
  const regsHoje = regs.filter((r) => r.t >= a);
  const mamHoje = regsHoje.filter((r) => r.tipo === "mamada").length;
  const fraHoje = regsHoje.filter((r) => r.tipo === "fralda").length;

  // Para ficar de olho
  const ultMam = [...regs].filter((r) => r.tipo === "mamada").sort((x, y) => y.t - x.t)[0];
  const ultPeito = [...regs].filter((r) => r.tipo === "mamada" && r.dados.modo === "peito").sort((x, y) => y.t - x.t)[0];
  const remAtivos = rems.filter((r) => r.ativo && (!r.ate || r.ate >= hoje));
  const proxDose = remAtivos.map((r) => { const u = regs.filter((x) => x.tipo === "remedio" && x.dados.nome === r.nome).sort((x, y) => y.t - x.t)[0]; return { r, t: u ? u.t + r.intervaloH * 36e5 : null }; }).sort((x, y) => (x.t ?? 0) - (y.t ?? 0))[0];
  const proximo = (() => { for (let k = 0; k <= 30; k++) { const d = new Date(); d.setDate(d.getDate() + k); const iso = isoDe(d); const e = eventos.filter((x) => x.tipo !== "remedio" && ocorreEm(x, iso)).sort((x, y) => x.hora.localeCompare(y.hora)).find((x) => k > 0 || x.hora >= hhmm(agora)); if (e) return { e, dia: iso, k }; } return null; })();
  const vacProx = VACINAS_CRIANCA.filter((v) => !vacSus[v.id]).map((v) => ({ v, d: dataSugerida(bebe.nasc, v.meses) })).filter(({ d }) => { const dif = (d.getTime() - agora) / 864e5; return dif > -1 && dif < 14; });
  const nMes = (() => { for (let n = 1; n <= 24; n++) { const d = diaMesversario(bebe.nasc, n); const dif = Math.round((new Date(isoDe(d) + "T12:00:00").getTime() - new Date(hoje + "T12:00:00").getTime()) / 864e5); if (dif >= -2 && dif <= 3) return { n, dif }; if (dif > 3) return null; } return null; })();
  const marcoAgora = MARCOS.find((m) => !mem[m.id] && (m.ate ?? 99) > meses && (m.ate ?? 99) - meses < 4);
  const quando = (k: number, iso: string) => (k === 0 ? "hoje" : k === 1 ? "amanhã" : dataBonita(iso).split(",")[0].toLowerCase());
  const noite = h >= 18 || h < 6;

  // Linha do tempo
  type Item = { t: number; titulo: string; sub?: string };
  const itens: Item[] = [];
  for (const [i, f, aberto] of ses) { if (f < a) continue; itens.push({ t: i, titulo: aberto ? "Dormindo agora" : "Dormiu", sub: aberto ? `há ${dur((agora - i) / 6e4)}` : `até ${hhmm(f)}, ${dur((f - i) / 6e4)}` }); }
  for (const r of regsHoje) { const d = descReg(r); itens.push({ t: r.t, titulo: d.t, sub: d.s }); }
  for (const e of eventos.filter((x) => ocorreEm(x, hoje))) { const [hh, mm] = (e.hora || "09:00").split(":").map(Number); const t = new Date(a); t.setHours(hh, mm); itens.push({ t: t.getTime(), titulo: e.titulo, sub: e.local || TIPOS_EVENTO[e.tipo].nome }); }
  itens.sort((x, y) => x.t - y.t);

  const ATALHOS: { id: string; Ic: LucideIcon; n: string }[] = [
    { id: "mamada", Ic: Milk, n: "Mamada" }, { id: "fralda", Ic: Baby, n: "Fralda" }, { id: "remedio", Ic: Pill, n: "Remédio" }, { id: "nota", Ic: NotebookPen, n: "Nota" },
  ];
  const idadeCurta = idadeTexto(bebe.nasc).split(" e ")[0];

  return (
    <div className="px-5 pb-8 pt-[calc(14px+env(safe-area-inset-top))]">
      <header className="flex items-center justify-between border-b border-ink pb-3">
        <span className="font-serif text-[1.55rem] leading-none">Aconchego</span>
        <div className="flex items-center gap-3">
          <span className="text-[14px] text-ink-mute">{DIAS[d0.getDay()]}, {d0.getDate()} de {d0.toLocaleDateString("pt-BR", { month: "long" })}</span>
          <button aria-label={tema.noite ? "Usar tema claro" : "Usar tema escuro"} onClick={tema.alternar} className="grid h-9 w-9 place-items-center rounded-full border border-linha text-ink-soft">
            {tema.noite ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      <input ref={arq} type="file" accept="image/*" className="hidden" onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
        await salvarFoto("bebe", await comprimir(f, 1400)); avisarFoto("bebe"); toast("Foto guardada");
      }} />
      <div className="mt-5">
        {foto ? (
          <button onClick={() => arq.current?.click()} className="block w-full overflow-hidden rounded-[14px]" aria-label="Trocar a foto">
            <img src={foto} alt={bebe.nome} className="aspect-[4/3.4] w-full object-cover" />
          </button>
        ) : (
          <button onClick={() => arq.current?.click()} className="relative grid aspect-[4/3.4] w-full place-items-center overflow-hidden rounded-[14px] bg-surface-2">
            <span className="font-serif text-[11rem] leading-none text-areia/60">{bebe.nome.charAt(0)}</span>
            <span className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-fundo px-4 py-2 text-[14px] font-medium"><Camera size={16} /> Pôr uma foto de {bebe.nome}</span>
          </button>
        )}
      </div>

      <h1 className="mt-5 text-[3.2rem] leading-[0.95]">{bebe.nome}, {idadeCurta}.</h1>
      <p className="mt-3 text-[18px] leading-relaxed text-ink-soft">{frase}</p>

      <button onClick={() => { const t = registrar(); toast(t === "dorme" ? `${bebe.nome} dormiu. Bom descanso.` : `${bebe.nome} acordou.`); }}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-btn py-4 text-[17px] font-semibold text-btn-ink">
        {dorme ? <Sun size={19} /> : <MoonStar size={19} />}{dorme ? `${bebe.nome} acordou` : `${bebe.nome} dormiu`}
      </button>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {ATALHOS.map((x) => (
          <button key={x.id} onClick={() => abrirRegistro(x.id)} className="flex flex-col items-center gap-1 rounded-full border border-linha py-2.5 text-[13px] font-medium">
            <x.Ic size={18} strokeWidth={1.7} />{x.n}
          </button>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-3 border-y border-ink">
        {[[sonoHoje ? dur(sonoHoje) : "0", "de sono hoje"], [String(mamHoje), mamHoje === 1 ? "mamada" : "mamadas"], [String(fraHoje), fraHoje === 1 ? "fralda" : "fraldas"]].map(([v, r], i) => (
          <div key={r} className={cx("py-4", i > 0 && "border-l border-linha pl-4")}>
            <p className="font-serif text-[2.5rem] leading-none tabular-nums">{v}</p>
            <p className="mt-1 text-[14px] text-ink-mute">{r}</p>
          </div>
        ))}
      </div>

      {ctx.tem("sono") && (
        <section className="mt-10">
          <div className="flex items-end justify-between border-b border-ink pb-2">
            <h2 className="text-[2rem] leading-none">A rotina de hoje</h2>
            <Link to="/app/sono" className="flex items-center gap-1 text-[14px] font-semibold">Ver tudo <ArrowRight size={15} /></Link>
          </div>
          {dia ? (
            <ol>
              {dia.blocos.filter((b) => b.estado === "agora" || b.estado === "proximo").slice(0, 4).map((b) => (
                <li key={b.id}>
                  <Link to="/app/sono" className="grid grid-cols-[64px_1fr] items-baseline gap-4 border-b border-linha py-3.5">
                    <span className="font-serif text-[1.6rem] leading-none tabular-nums">{hhmm(b.ini)}</span>
                    <span className="flex items-center gap-2 text-[17px]">{b.titulo}{b.estado === "agora" && <span className="rounded-full bg-luz px-2 py-0.5 text-[12px] font-semibold text-fundo">agora</span>}</span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <Link to="/app/sono" className="mt-4 block rounded-[14px] bg-surface-2 p-5">
              <p className="font-serif text-[1.7rem] leading-tight">Monte a rotina de {bebe.nome} em um minuto.</p>
              <p className="mt-1.5 text-[15px] text-ink-soft">Quatro perguntas e o app calcula sonecas, ritual e uma hora de dormir mais cedo.</p>
              <span className="mt-3 inline-flex items-center gap-1.5 text-[15px] font-semibold">Começar <ArrowRight size={15} /></span>
            </Link>
          )}
        </section>
      )}

      {noite && ctx.tem("sono") && (
        <section className="mt-8 rounded-[14px] border border-transparent bg-[#181713] p-6 text-[#f1ede4] noite:border-linha">
          <p className="text-[13px] opacity-60">Esta noite</p>
          <p className="mt-1 font-serif text-[2rem] leading-tight">Se {bebe.nome} acordar, toque aqui primeiro.</p>
          <button onClick={abrirMadrugada} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#f1ede4] py-4 text-[16px] font-semibold text-[#181713]"><MoonStar size={19} /> {bebe.nome} acordou</button>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={abrirSons} className="flex items-center justify-center gap-2 rounded-full border border-white/20 py-3 text-[15px]"><Music size={17} /> Sons</button>
            <button onClick={abrirLuz} className="flex items-center justify-center gap-2 rounded-full border border-white/20 py-3 text-[15px]"><Lamp size={17} /> Luz noturna</button>
          </div>
        </section>
      )}

      <div className="mt-8 space-y-4">
        {ctx.tem("sono") && h >= 5 && h < 12 && localStorage.getItem("ac_diag") && <CheckinManha nome={bebe.nome} compacto />}
        <PrimeirosPassos ctx={ctx} />
        <AvisoIphone />
      </div>

      <section className="mt-10">
        <div className="border-b border-ink pb-2"><h2 className="text-[2rem] leading-none">Para ficar de olho</h2></div>
        {ultMam && <Linha Ic={Milk} t={`Última mamada há ${dur((agora - ultMam.t) / 6e4)}`} s={ultPeito ? `a próxima começa pelo peito ${ultPeito.dados.lado === "esquerdo" ? "direito" : "esquerdo"}` : ultMam.dados.modo === "mamadeira" ? `mamadeira de ${ultMam.dados.ml} ml` : undefined} onClick={() => abrirRegistro("mamada")} />}
        {proxDose && <Linha Ic={Pill} t={proxDose.r.nome} s={proxDose.t ? (proxDose.t < agora ? "a dose já passou do horário" : `próxima dose às ${hhmm(proxDose.t)}`) : "registre a primeira dose"} to="/app/saude" />}
        {proximo && (proximo.k <= 2 && proximo.e.tipo === "consulta"
          ? <Linha Ic={Stethoscope} t={proximo.e.titulo} s={`${quando(proximo.k, proximo.dia)} às ${proximo.e.hora}. Toque para gerar o resumo em PDF`} onClick={async () => { try { await compartilharResumo(); } catch { toast("Não deu para gerar o PDF"); } }} />
          : <Linha Ic={CalendarDays} t={proximo.e.titulo} s={`${quando(proximo.k, proximo.dia)} às ${proximo.e.hora}`} to="/app/agenda" />)}
        {!proximo && <Linha Ic={CalendarDays} t="Nada marcado na agenda" s="consultas, vacinas e exames com lembrete" to="/app/agenda" />}
        {vacProx.length > 0 && <Linha Ic={Syringe} t={`Vacinas dos ${vacProx[0].v.meses} meses`} s={`a partir de ${vacProx[0].d.toLocaleDateString("pt-BR")}`} to="/app/saude" />}
        <Linha Ic={Camera} t={nMes ? (nMes.dif === 0 ? `Hoje ${bebe.nome} faz ${nMes.n} ${nMes.n === 1 ? "mês" : "meses"}` : nMes.dif > 0 ? `Mesversário em ${nMes.dif} dia${nMes.dif > 1 ? "s" : ""}` : `${bebe.nome} fez ${nMes.n} ${nMes.n === 1 ? "mês" : "meses"}`) : "Memórias"} s={nMes ? "tire a foto e monte o card" : marcoAgora ? `Já ${marcoAgora.frase}? Guarde o momento` : "marcos e mesversários"} to="/app/memorias" />
      </section>

      <section className="mt-10">
        <div className="border-b border-ink pb-2"><h2 className="text-[2rem] leading-none">O dia de {bebe.nome}</h2></div>
        {itens.length ? (
          <ol>
            {itens.map((it, k) => (
              <li key={k} className="grid grid-cols-[56px_1fr] items-baseline gap-4 border-b border-linha py-3">
                <span className="text-[15px] font-medium tabular-nums text-ink-mute">{hhmm(it.t)}</span>
                <span><span className="text-[17px]">{it.titulo}</span>{it.sub && <span className="text-[15px] text-ink-mute">, {it.sub}</span>}</span>
              </li>
            ))}
          </ol>
        ) : <p className="py-4 text-[16px] text-ink-soft">Nada registrado hoje ainda.</p>}
      </section>

      <div className="mt-8"><LembreteBackup /></div>
      <p className="mt-8 text-center text-[13px] text-ink-mute">O Aconchego não substitui o acompanhamento do pediatra.</p>
    </div>
  );
}
