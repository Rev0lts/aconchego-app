import { CampoHora } from "../campos";
import { comEmoji, Emoji } from "../lib/emoji";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown, ArrowRight, ArrowUp, Check, ChevronDown, Minus, Moon, Play, Plus, Sparkles, X } from "lucide-react";
import type { Ctx } from "./AppMae";
import { useDiario } from "./comum";
import { dur, hojeISO, hhmm, ls, useLocal } from "../lib/store";
import { idadeMeses, janelaPara, sonoEntre } from "../lib/sono";
import { montarDia } from "../lib/rotina";
import {
  DESP, LAT, PASSOS_RITUAL, PRINCIPAL, QUARTO, RITUAL_PADRAO, SINAIS, abrirMadrugada, checkinsOrdenados, horaDeDormirHoje, hm, min,
  type Assoc, type Diag, type Horarios,
} from "./metodo";
import { Anel, Botao, Confete, cx, useToast } from "../ui";

type P = { ctx: Ctx; concluir: () => void; feita: boolean };

function Opcoes({ ops, valor, onEscolher, colunas = 1 }: { ops: string[]; valor?: number; onEscolher: (i: number) => void; colunas?: number }) {
  return (
    <div className={cx("grid gap-2", colunas === 2 && "grid-cols-2")}>
      {ops.map((o, i) => (
        <motion.button key={o} whileTap={{ scale: 0.97 }} onClick={() => onEscolher(i)}
          className={cx("rounded-2xl border px-4 py-3.5 text-left font-bold transition-colors", valor === i ? "border-rosa-400 bg-rosa-t" : "border-linha bg-surface")}>
          {comEmoji(o)}
        </motion.button>
      ))}
    </div>
  );
}

const Titulo = ({ children }: { children: React.ReactNode }) => <h3 className="text-xl font-semibold leading-snug">{comEmoji(children)}</h3>;

/* ================= Dia 1: Diagnóstico ================= */
const ASSOC: { v: Assoc; t: string }[] = [
  { v: "peito", t: "Mamando (peito ou mamadeira)" },
  { v: "colo", t: "No colo, ninando" },
  { v: "movimento", t: "Em movimento (carrinho, sling, carro)" },
  { v: "nenhuma", t: "Sozinho no berço" },
];
export function Diagnostico({ ctx, concluir, feita }: P) {
  const [diag, setDiag] = useLocal<Diag | null>("ac_diag", null);
  const [r, setR] = useState<number[]>([]);
  const [refazer, setRefazer] = useState(false);
  const nome = ctx.bebe?.nome ?? "seu bebê";
  const qs = [
    { q: `Como ${nome} costuma pegar no sono à noite?`, op: ASSOC.map((a) => a.t) },
    { q: "Qual é a maior dificuldade hoje?", op: PRINCIPAL },
    { q: "Quanto tempo leva, hoje, para ele pegar no sono?", op: LAT },
    { q: "Quantas vezes ele acorda numa noite comum?", op: DESP },
  ];
  if (diag && !refazer) {
    const foco = diag.assoc !== "nenhuma" ? "a escada da autonomia e o modo madrugada" : ["o modo madrugada e a hora de dormir", "a hora de dormir e o ritual", "o planejador de sonecas", "o quarto e a hora de acordar"][diag.principal];
    return (
      <div className="space-y-3">
        <div className="rounded-3xl bg-gradient-to-br from-lilas-t to-rosa-t p-5 text-ink">
          <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider"><Sparkles size={14} /> Diagnóstico de {comEmoji(nome)}</p>
          <p className="mt-2 text-lg font-semibold">
            {comEmoji(diag.assoc === "nenhuma" ? "Já adormece sem ajuda: o foco é horário e sonecas." : `Associação de sono: ${ASSOC.find((a) => a.v === diag.assoc)!.t.toLowerCase()}.`)}
          </p>
          <ul className="mt-3 space-y-1.5 text-sm">
            <li>• Maior dificuldade: <b>{comEmoji(PRINCIPAL[diag.principal].toLowerCase())}</b></li>
            <li>• Hoje leva <b>{comEmoji(LAT[diag.lat].toLowerCase())}</b> para dormir e acorda <b>{comEmoji(DESP[diag.desp].toLowerCase())}</b></li>
            <li>• Onde vamos focar: <b>{comEmoji(foco)}</b></li>
          </ul>
        </div>
        {!feita && <Botao className="w-full" onClick={concluir}>Tudo certo, guardar diagnóstico</Botao>}
        <button className="w-full text-sm font-bold text-ink-soft underline" onClick={() => { setR([]); setRefazer(true); }}>Refazer o diagnóstico</button>
      </div>
    );
  }
  const i = r.length;
  return (
    <div>
      <div className="mb-4 flex gap-1.5">{qs.map((_, k) => <div key={k} className={cx("h-1.5 flex-1 rounded-full", k < i ? "bg-rosa-400" : "bg-linha")} />)}</div>
      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
          <Titulo>{comEmoji(qs[i].q)}</Titulo>
          <div className="mt-3">
            <Opcoes ops={qs[i].op} onEscolher={(k) => {
              const nr = [...r, k];
              if (nr.length === qs.length) {
                setDiag({ assoc: ASSOC[nr[0]].v, principal: nr[1], lat: nr[2], desp: nr[3], data: hojeISO() });
                setRefazer(false);
                if (!feita) concluir();
              } else setR(nr);
            }} />
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ================= Dia 2: Sinais ================= */
export function Sinais({ ctx, concluir, feita }: P) {
  const [sel, setSel] = useLocal<string[]>("ac_sinais", []);
  const nome = ctx.bebe?.nome ?? "o bebê";
  const meses = idadeMeses(ctx.bebe?.nasc) ?? 6;
  const j = janelaPara(meses);
  const alternar = (s: string) => setSel(sel.includes(s) ? sel.filter((x) => x !== s) : [...sel, s]);
  return (
    <div className="space-y-4">
      {(["precoces", "tardios"] as const).map((g) => (
        <div key={g}>
          <p className={cx("mb-2 text-xs font-extrabold uppercase tracking-wider", g === "precoces" ? "text-salvia-600 noite:text-salvia-200" : "text-rosa-600 noite:text-rosa-300")}>
            {comEmoji(g === "precoces" ? "Sinais precoces · hora de começar" : "Sinais tardios · já passou um pouco")}
          </p>
          <div className="flex flex-wrap gap-2">
            {SINAIS[g].map((s) => (
              <motion.button key={s} whileTap={{ scale: 0.94 }} onClick={() => alternar(s)}
                className={cx("rounded-full border px-3.5 py-2 text-sm font-bold", sel.includes(s) ? (g === "precoces" ? "border-salvia-400 bg-salvia-t" : "border-rosa-400 bg-rosa-t") : "border-linha bg-surface")}>
                {comEmoji(sel.includes(s) && "✓ ")}{comEmoji(s)}
              </motion.button>
            ))}
          </div>
        </div>
      ))}
      <div className="rounded-3xl bg-manteiga-t p-4">
        <p className="font-bold">O alarme de {comEmoji(nome)}</p>
        <p className="mt-1 text-sm text-ink-soft">Na idade dele, comece a observar entre <b>{comEmoji(dur(j.de))}</b> e <b>{comEmoji(dur(j.a))}</b> depois que acordou. Quando aparecer {comEmoji(sel.filter((s) => SINAIS.precoces.includes(s))[0]?.toLowerCase() ?? "o primeiro sinal precoce")}, comece o ritual.</p>
      </div>
      {!feita && <Botao className="w-full" disabled={!sel.length} onClick={concluir}>Guardar os sinais de {comEmoji(nome)}</Botao>}
    </div>
  );
}

/* ================= Dia 3: Quarto ================= */
export function Quarto({ concluir, feita }: P) {
  const [ok, setOk] = useLocal<Record<string, boolean>>("ac_quarto", {});
  const nota = Math.round((QUARTO.filter((q) => ok[q.id]).length / QUARTO.length) * 100);
  const grupos = [...new Set(QUARTO.map((q) => q.grupo))];
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 rounded-3xl bg-azul-t p-4">
        <Anel valor={nota / 100} tamanho={78} cor={nota >= 80 ? "#8dbd9b" : nota >= 50 ? "#f0c36b" : "#e8909f"}>
          <span className="font-serif text-xl font-semibold">{comEmoji(nota)}</span>
        </Anel>
        <div>
          <p className="font-bold">{comEmoji(nota >= 80 ? "Quarto pronto para dormir bem" : nota >= 50 ? "Quase lá" : "Bastante coisa para ajustar")}</p>
          <p className="text-sm text-ink-soft">Toque nos itens que o quarto já tem.</p>
        </div>
      </div>
      {grupos.map((g) => (
        <div key={g}>
          <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-ink-soft">{comEmoji(g)}</p>
          <div className="space-y-2">
            {QUARTO.filter((q) => q.grupo === g).map((q) => (
              <motion.button key={q.id} whileTap={{ scale: 0.98 }} onClick={() => setOk({ ...ok, [q.id]: !ok[q.id] })}
                className={cx("flex w-full items-center gap-3 rounded-2xl border p-3 text-left text-sm font-bold", ok[q.id] ? "border-transparent bg-salvia-t" : "border-linha bg-surface")}>
                <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-full border-2", ok[q.id] ? "border-salvia-400 bg-salvia-400 text-white" : "border-linha")}>{ok[q.id] && <Check size={14} strokeWidth={3.5} />}</span>
                {comEmoji(q.t)}
              </motion.button>
            ))}
          </div>
        </div>
      ))}
      {!feita && <Botao className="w-full" onClick={concluir}>Concluir a auditoria</Botao>}
    </div>
  );
}

/* ================= Dia 4: Ritual ================= */
export function Ritual({ concluir, feita }: P) {
  const [ritual, setRitual] = useLocal<string[]>("ac_ritual", RITUAL_PADRAO);
  const [tocando, setTocando] = useState(false);
  const total = ritual.reduce((a, id) => a + PASSOS_RITUAL[id].min, 0);
  const fora = Object.keys(PASSOS_RITUAL).filter((id) => !ritual.includes(id));
  const mover = (i: number, d: number) => {
    const n = [...ritual]; const j = i + d;
    if (j < 0 || j >= n.length) return;
    [n[i], n[j]] = [n[j], n[i]]; setRitual(n);
  };
  return (
    <div className="space-y-4">
      <div className={cx("flex items-center justify-between rounded-3xl p-4", total >= 20 && total <= 40 ? "bg-salvia-t" : "bg-manteiga-t")}>
        <div>
          <p className="font-bold">Seu ritual tem {comEmoji(total)} minutos</p>
          <p className="text-sm text-ink-soft">{comEmoji(total < 20 ? "Um pouco curto: inclua mais um passo calmo." : total > 40 ? "Longo demais: tire um passo." : "Ótima duração: o ideal é de 20 a 40 minutos.")}</p>
        </div>
        <span className="font-serif text-3xl font-semibold">{comEmoji(total)}′</span>
      </div>
      <div className="space-y-2">
        {ritual.map((id, i) => (
          <motion.div layout key={id} className="flex items-center gap-3 rounded-2xl border border-linha bg-surface p-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-rosa-t text-sm font-extrabold">{comEmoji(i + 1)}</span>
            <span className="text-xl">{comEmoji(PASSOS_RITUAL[id].emoji)}</span>
            <span className="flex-1 text-sm font-bold">{comEmoji(PASSOS_RITUAL[id].nome)}<span className="block text-xs font-semibold text-ink-mute">{comEmoji(PASSOS_RITUAL[id].min)} min</span></span>
            <button aria-label="Subir" onClick={() => mover(i, -1)} className="p-1 text-ink-mute"><ArrowUp size={18} /></button>
            <button aria-label="Descer" onClick={() => mover(i, 1)} className="p-1 text-ink-mute"><ArrowDown size={18} /></button>
            <button aria-label="Tirar" onClick={() => setRitual(ritual.filter((x) => x !== id))} className="p-1 text-ink-mute"><X size={18} /></button>
          </motion.div>
        ))}
      </div>
      {fora.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {fora.map((id) => (
            <button key={id} onClick={() => setRitual([...ritual.filter((x) => x !== "berco"), id, ...(ritual.includes("berco") ? ["berco"] : [])])}
              className="flex items-center gap-1 rounded-full border-2 border-dashed border-linha px-3 py-1.5 text-sm font-bold text-ink-soft">
              <Plus size={14} /> {comEmoji(PASSOS_RITUAL[id].emoji)} {comEmoji(PASSOS_RITUAL[id].nome)}
            </button>
          ))}
        </div>
      )}
      {ritual.includes("mamada") && ritual.indexOf("mamada") > ritual.length - 3 && (
        <p className="rounded-2xl bg-manteiga-t p-3 text-sm"><Emoji e="💡" /> A mamada está perto do fim. Leve para o começo, para ele não adormecer mamando.</p>
      )}
      <Botao className="w-full" onClick={() => setTocando(true)}><Play size={18} /> Começar o ritual agora</Botao>
      {!feita && <Botao variante="contorno" className="w-full" onClick={concluir}>Guardar meu ritual</Botao>}
      <AnimatePresence>{tocando && <TocadorRitual passos={ritual} fechar={() => { setTocando(false); if (!feita) concluir(); }} />}</AnimatePresence>
    </div>
  );
}

export function TocadorRitual({ passos, fechar }: { passos: string[]; fechar: () => void }) {
  const [i, setI] = useState(0);
  const [seg, setSeg] = useState(0);
  const p = PASSOS_RITUAL[passos[i]];
  useEffect(() => { setSeg(0); const t = setInterval(() => setSeg((s) => s + 1), 1000); return () => clearInterval(t); }, [i]);
  const fim = i >= passos.length - 1;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex flex-col bg-gradient-to-b from-[#2b264b] to-[#17142b] px-6 pb-[calc(24px+env(safe-area-inset-bottom))] pt-[calc(20px+env(safe-area-inset-top))] text-[#f2efff]">
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold opacity-70">Ritual · passo {comEmoji(i + 1)} de {comEmoji(passos.length)}</span>
        <button onClick={fechar} aria-label="Fechar"><X /></button>
      </div>
      <div className="mt-3 flex gap-1">{passos.map((_, k) => <div key={k} className={cx("h-1.5 flex-1 rounded-full", k <= i ? "bg-rosa-300" : "bg-white/15")} />)}</div>
      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="grid h-32 w-32 animate-respira place-items-center rounded-full bg-white/10 text-6xl">{comEmoji(p.emoji)}</div>
          <h2 className="mt-6 text-3xl font-semibold">{comEmoji(p.nome)}</h2>
          <p className="mt-3 max-w-xs text-lg opacity-80">{comEmoji(p.dica)}</p>
          <p className="mt-6 font-serif text-4xl font-semibold tabular-nums">{comEmoji(Math.floor(seg / 60))}:{comEmoji(String(seg % 60).padStart(2, "0"))}<span className="text-lg opacity-60"> / {comEmoji(p.min)} min</span></p>
        </motion.div>
      </AnimatePresence>
      <button onClick={() => (fim ? fechar() : setI(i + 1))} className="rounded-full bg-rosa-300 py-4 text-lg font-extrabold text-[#2a2459]">
        {comEmoji(fim ? "Boa noite 💗" : "Próximo passo")}
      </button>
    </motion.div>
  );
}

/* ================= Dia 5: Horários (ajuste gradual) ================= */
export function HoraDormir({ ctx, concluir, feita }: P) {
  const [h, setH] = useLocal<Horarios | null>("ac_horarios", null);
  const meses = idadeMeses(ctx.bebe?.nasc) ?? 6;
  const [acordar, setAcordar] = useState(h?.acordar ?? "07:00");
  const [real, setReal] = useState(h?.dormeReal ?? "21:00");
  const alvoSug = meses < 4 ? "21:00" : meses < 12 ? "19:30" : "20:00";
  const [alvo, setAlvo] = useState(h?.alvo ?? alvoSug);
  const hoje = horaDeDormirHoje(h);
  const nome = ctx.bebe?.nome ?? "o bebê";

  if (h && hoje) {
    const passos = Math.max(0, Math.round(((min(h.dormeReal) - min(h.alvo) + 1440) % 1440) / 15));
    return (
      <div className="space-y-4">
        <div className="rounded-3xl bg-gradient-to-br from-lilas-t to-azul-t p-5 text-center text-ink">
          <p className="text-sm font-bold opacity-80">Hora de dormir de hoje</p>
          <p className="font-serif text-5xl font-semibold">{comEmoji(hoje.hora)}</p>
          <p className="mt-1 text-sm font-bold opacity-80">Ritual começa às {comEmoji(hm(min(hoje.hora) - 25))} · acordar às {comEmoji(h.acordar)}</p>
        </div>
        <div className="rounded-3xl bg-surface-2 p-4">
          <p className="mb-3 font-bold">Caminho até {comEmoji(h.alvo)}</p>
          <div className="flex items-center gap-1">
            {comEmoji(Array.from({ length: passos + 1 }, (_, k) => (
              <div key={k} className={cx("h-3 flex-1 rounded-full", k <= passos - hoje.faltam ? "bg-salvia-400" : "bg-linha")} />
            )))}
          </div>
          <p className="mt-3 text-sm text-ink-soft">
            {comEmoji(hoje.chegou ? `Chegou ao horário ideal. Agora é manter ${h.alvo}.` : `Faltam ${hoje.faltam} ${hoje.faltam === 1 ? "ajuste" : "ajustes"} de 15 minutos. Cada 2 noites em que ${nome} dormir em até 15 minutos, o app antecipa automaticamente. Noites boas até agora: ${hoje.boas}.`)}
          </p>
        </div>
        {!feita && <Botao className="w-full" onClick={concluir}>Entendi o meu horário</Botao>}
        <button className="w-full text-sm font-bold text-ink-soft underline" onClick={() => setH(null)}>Refazer os horários</button>
      </div>
    );
  }
  const campo = (rot: string, v: string, set: (s: string) => void, ajuda: string) => (
    <label className="block">
      <span className="text-sm font-bold">{comEmoji(rot)}</span>
      <div className="mt-1"><CampoHora value={v} onChange={set} /></div>
      <span className="mt-1 block text-xs text-ink-mute">{comEmoji(ajuda)}</span>
    </label>
  );
  return (
    <div className="space-y-4">
      {comEmoji(campo("Horário de acordar", acordar, setAcordar, "O mesmo todos os dias, com até 30 minutos de diferença."))}
      {comEmoji(campo(`Que horas ${nome} realmente pega no sono hoje?`, real, setReal, "Não a hora que você coloca no berço: a hora que ele dorme."))}
      {comEmoji(campo("Horário ideal de dormir", alvo, setAlvo, `Sugestão para a idade: ${alvoSug}.`))}
      <Botao className="w-full" onClick={() => setH({ acordar, dormeReal: real, alvo, inicio: hojeISO() })}>Calcular a hora de dormir <ArrowRight size={18} /></Botao>
    </div>
  );
}

/* ================= Dia 6: Escada ================= */
export function useEscada(ctx: Ctx) {
  const diag = ls.get<Diag | null>("ac_diag", null);
  const escada = ctx.itens("sono").find((x) => x.tipo === "escada");
  const assoc: Assoc = diag?.assoc ?? "colo";
  const degraus = assoc === "nenhuma" ? null : (escada?.trilhas?.[assoc] as { titulo: string; como: string; madrugada: string }[] | undefined) ?? null;
  return { escada, assoc, degraus, diag };
}

export const ICONES: Record<string, string[]> = {
  peito: ["🤱", "🍼", "🤗", "✋", "🗣️", "🚪", "🌙"],
  colo: ["🤗", "🤗", "😌", "✋", "🗣️", "🚪", "🌙"],
  movimento: ["🚼", "😌", "🤗", "✋", "🗣️", "🚪", "🌙"],
};

/** Noites boas seguidas (dormiu em até 15 min) desde que entrou no degrau atual. */
export function noitesBoasSeguidas(desde: string) {
  const cs = checkinsOrdenados().filter(([d]) => d > desde);
  let n = 0;
  for (let i = cs.length - 1; i >= 0 && cs[i][1].lat === 0; i--) n++;
  return n;
}

export function Escada({ ctx, concluir, feita }: P) {
  const { escada, assoc, degraus, diag } = useEscada(ctx);
  const [degrau, setDegrau] = useLocal<number>("ac_degrau", 0);
  const [desde, setDesde] = useLocal<string>("ac_degrau_desde", "");
  const [verTodos, setVerTodos] = useState(false);
  const [festa, setFesta] = useState(false);
  const toast = useToast();
  const nome = ctx.bebe?.nome ?? "o bebê";
  // O quiz do programa já perguntou como ele pega no sono: a escada começa daí, sem repetir a pergunta
  useEffect(() => {
    if (!desde && diag && degraus) { setDegrau(0); setDesde(diag.data || hojeISO()); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!degraus)
    return (
      <div className="space-y-3">
        <div className="rounded-3xl bg-salvia-t p-5">
          <p className="text-3xl"><Emoji e="🌙" /></p>
          <p className="mt-2 font-semibold">{comEmoji(escada?.sem_associacao)}</p>
        </div>
        {!diag && <p className="text-sm text-ink-soft">Faça o diagnóstico para montar a escada certa.</p>}
        {!feita && <Botao className="w-full" onClick={concluir}>Entendi</Botao>}
      </div>
    );

  const icones = ICONES[assoc] ?? ICONES.colo;
  const total = degraus.length;
  const ir = (k: number) => { setDegrau(k); setDesde(hojeISO()); };

  // Primeira vez: pergunta como ele pega no sono hoje para definir o ponto de partida.
  const pequeno = (idadeMeses(ctx.bebe?.nasc) ?? 6) < 4;
  if (!desde)
    return (
      <div>
        {pequeno && (
          <div className="mb-4 rounded-3xl bg-manteiga-t p-4 text-sm">
            <p className="font-bold">Sem pressa antes dos 4 meses</p>
            <p className="mt-1 text-ink-soft">Até lá, ajudar {comEmoji(nome)} a dormir no colo ou mamando é o que ele precisa. Os degraus de verdade começam por volta dos 4 meses.</p>
          </div>
        )}
        <h3 className="text-xl font-semibold leading-snug">Hoje, como {comEmoji(nome)} pega no sono?</h3>
        <p className="mt-1 text-sm text-ink-soft">Escolha o que mais parece com a noite de vocês. É daqui que a escada começa.</p>
        <div className="mt-4 grid gap-2">
          {degraus.slice(0, 4).map((d, k) => (
            <motion.button key={k} whileTap={{ scale: 0.97 }} onClick={() => { ir(k); if (!feita) concluir(); }}
              className="flex items-center gap-3 rounded-2xl border border-linha bg-surface p-4 text-left font-bold">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-rosa-t text-2xl">{comEmoji(icones[k])}</span>{comEmoji(d.titulo)}
            </motion.button>
          ))}
        </div>
      </div>
    );

  const novinho = (idadeMeses(ctx.bebe?.nasc) ?? 6) < 4;
  const d = degraus[Math.min(degrau, total - 1)];
  const prox = degraus[degrau + 1];
  const boas = Math.min(2, noitesBoasSeguidas(desde));
  const pronta = boas >= 2 && !!prox;

  return (
    <div className="space-y-4">
      <Confete ativo={festa} />
      {novinho && (
        <div className="rounded-3xl bg-manteiga-t p-4 text-sm">
          <p className="font-bold">Sem pressa antes dos 4 meses</p>
          <p className="mt-1 text-ink-soft">Até lá, ajudar {comEmoji(nome)} a dormir no colo ou mamando é o que ele precisa. Use a escada só como ideia de hábito, sem tirar ajuda. Os degraus de verdade começam por volta dos 4 meses.</p>
        </div>
      )}
      {/* Progresso na escada */}
      <div>
        <div className="flex items-end justify-between">
          <p className="text-sm font-extrabold text-ink-soft">Degrau {comEmoji(degrau + 1)} de {comEmoji(total)}</p>
          <button onClick={() => setVerTodos(!verTodos)} className="text-xs font-bold text-ink-mute underline">{comEmoji(verTodos ? "fechar" : "ver a escada")}</button>
        </div>
        <div className="mt-2 flex items-end gap-1.5">
          {degraus.map((_, k) => (
            <motion.div key={k} initial={false} animate={{ height: 10 + k * 5 }}
              className={cx("flex-1 rounded-t-lg rounded-b-sm", k < degrau ? "bg-salvia-400" : k === degrau ? "bg-rosa-400" : "bg-linha")} />
          ))}
        </div>
        <AnimatePresence>
          {verTodos && (
            <motion.ol initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mt-3 space-y-1.5 overflow-hidden">
              {degraus.map((x, k) => (
                <li key={k} className={cx("flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm", k === degrau ? "bg-rosa-t font-extrabold" : k < degrau ? "text-ink-mute line-through" : "text-ink-soft")}>
                  <span>{comEmoji(icones[k])}</span>{comEmoji(x.titulo)}
                </li>
              ))}
            </motion.ol>
          )}
        </AnimatePresence>
      </div>

      {/* Degrau de hoje */}
      <AnimatePresence mode="wait">
        <motion.div key={degrau} initial={{ opacity: 0, y: 20, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -20 }}
          className="overflow-hidden rounded-[28px] bg-gradient-to-br from-rosa-t via-lilas-t to-azul-t text-ink">
          <div className="flex items-center gap-4 p-5 pb-4">
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-3xl bg-surface/80 text-4xl shadow-sm">{comEmoji(icones[degrau])}</div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider opacity-60">Hoje à noite</p>
              <p className="font-serif text-[1.35rem] font-semibold leading-tight">{comEmoji(d.titulo)}</p>
            </div>
          </div>
          <div className="space-y-2 px-4 pb-4">
            <div className="rounded-2xl bg-surface/75 p-4">
              <p className="text-xs font-extrabold uppercase tracking-wider text-rosa-600"><Emoji e="🌙" /> Na hora de dormir</p>
              <p className="mt-1">{comEmoji(d.como)}</p>
            </div>
            <div className="rounded-2xl bg-surface/75 p-4">
              <p className="text-xs font-extrabold uppercase tracking-wider text-lilas-400"><Emoji e="⭐" /> Se acordar de madrugada</p>
              <p className="mt-1">{comEmoji(d.madrugada)}</p>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Conquista do degrau */}
      {prox ? (
        <div className={cx("rounded-[28px] p-5 transition-colors", pronta ? "bg-salvia-t" : "bg-surface-2")}>
          <div className="flex items-center gap-4">
            <div className="flex gap-2">
              {[0, 1].map((k) => (
                <motion.div key={k} initial={false} animate={{ scale: k < boas ? [1, 1.25, 1] : 1 }}
                  className={cx("grid h-12 w-12 place-items-center rounded-full text-2xl", k < boas ? "bg-manteiga-t" : "border-2 border-dashed border-linha opacity-60")}>
                  {comEmoji(k < boas ? "🌙" : "")}
                </motion.div>
              ))}
            </div>
            <div className="flex-1">
              <p className="font-bold">{comEmoji(pronta ? `${nome} conquistou este degrau!` : `${boas} de 2 noites boas`)}</p>
              <p className="text-sm text-ink-soft">{comEmoji(pronta ? `Próximo: ${prox.titulo.toLowerCase()}.` : "Uma noite boa é dormir em até 15 minutos. O check-in da manhã conta automaticamente.")}</p>
            </div>
          </div>
          {pronta ? (
            <Botao className="mt-4 w-full" onClick={() => { ir(degrau + 1); setFesta(true); setTimeout(() => setFesta(false), 2400); toast("Novo degrau 🪜"); }}>
              Subir para o degrau {comEmoji(degrau + 2)} <ArrowRight size={18} />
            </Botao>
          ) : (
            <p className="mt-3 rounded-2xl bg-surface px-4 py-3 text-sm"><span className="font-bold">Próximo degrau:</span> {comEmoji(icones[degrau + 1])} {comEmoji(prox.titulo)}</p>
          )}
        </div>
      ) : (
        <div className="rounded-[28px] bg-salvia-t p-5 text-center">
          <p className="text-3xl"><Emoji e="🏆" /></p>
          <p className="mt-1 font-semibold">Último degrau! {comEmoji(nome)} já adormece com muito pouca ajuda.</p>
        </div>
      )}

      {degrau > 0 && (
        <button className="w-full text-center text-sm font-bold text-ink-mute" onClick={() => { ir(degrau - 1); toast("Voltou um degrau. Tudo bem, faz parte."); }}>
          Noites difíceis (dente, doença)? Voltar um degrau
        </button>
      )}
      {!feita && <Botao variante="contorno" className="w-full" onClick={concluir}>Combinado, começo hoje</Botao>}
    </div>
  );
}

/* ================= Dia 7: Modo madrugada ================= */
export function Madrugada({ ctx, concluir, feita }: P) {
  const [cfg, setCfg] = useLocal<{ espera: number }>("ac_madru", { espera: 3 });
  const novinho = (idadeMeses(ctx.bebe?.nasc) ?? 6) < 4;
  return (
    <div className="space-y-4">
      {novinho ? (
        <div className="rounded-3xl bg-manteiga-t p-5">
          <p className="font-bold">Antes dos 4 meses, atenda sempre, sem esperar.</p>
          <p className="mt-1 text-sm text-ink-soft">Acordar de madrugada é esperado nessa idade: quase sempre é fome, fralda ou vontade de colo. A pausa de alguns minutos antes de entrar só passa a valer depois dos 4 meses, e o app libera essa opção sozinho.</p>
        </div>
      ) : <div>
        <p className="mb-2 font-bold">Quanto tempo ouvir antes de entrar?</p>
        <div className="grid grid-cols-3 gap-2">
          {[2, 3, 5].map((m) => (
            <button key={m} onClick={() => setCfg({ espera: m })} className={cx("rounded-2xl border py-3 font-extrabold", cfg.espera === m ? "border-rosa-400 bg-rosa-t" : "border-linha bg-surface")}>{comEmoji(m)} min</button>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-mute">Choro forte, você entra na hora. A pausa é para resmungos.</p>
      </div>}
      <button onClick={() => { abrirMadrugada(); if (!feita) concluir(); }}
        className="flex w-full items-center justify-between rounded-3xl bg-gradient-to-br from-[#2d2660] to-[#3b3480] p-5 text-left text-[#f2efff]">
        <div><p className="text-xs font-extrabold uppercase tracking-wider opacity-70">Testar agora</p><p className="font-serif text-2xl font-semibold">Abrir o modo madrugada</p></div>
        <Moon size={32} />
      </button>
    </div>
  );
}

/* ================= Dia 8: Fome ou hábito ================= */
export function Fome({ ctx, concluir, feita }: P) {
  const meses = idadeMeses(ctx.bebe?.nasc) ?? 6;
  const [r, setR] = useState<number[]>([]);
  const qs = [
    { q: "Quanto tempo faz desde a última mamada?", op: ["Menos de 2 horas", "2 a 3 horas", "Mais de 3 horas"] },
    { q: "Quando você oferece, como ele mama?", op: ["Com vontade, por vários minutos", "Uns poucos goles e já apaga", "Ainda não ofereci"] },
    { q: "Ele comeu e mamou bem durante o dia?", op: ["Sim", "Menos que o normal"] },
  ];
  const fim = r.length === qs.length;
  let pts = 0;
  if (fim) { pts += [0, 1, 2][r[0]]; pts += [2, -1, 0][r[1]]; pts += [0, 2][r[2]]; }
  const fome = meses < 6 || pts >= 2;
  return (
    <div className="space-y-3">
      {meses < 6 && <p className="rounded-2xl bg-manteiga-t p-3 text-sm">Com menos de 6 meses, mamadas noturnas são esperadas. Na dúvida, ofereça sempre.</p>}
      {!fim ? (
        <AnimatePresence mode="wait">
          <motion.div key={r.length} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <Titulo>{comEmoji(qs[r.length].q)}</Titulo>
            <div className="mt-3"><Opcoes ops={qs[r.length].op} onEscolher={(k) => setR([...r, k])} /></div>
          </motion.div>
        </AnimatePresence>
      ) : (
        <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={cx("rounded-3xl p-5", fome ? "bg-manteiga-t" : "bg-lilas-t")}>
          <p className="text-2xl">{comEmoji(fome ? "🍼" : "🌙")}</p>
          <p className="mt-1 text-lg font-semibold">{comEmoji(fome ? "Pode ser fome: ofereça" : "Parece mais hábito")}</p>
          <p className="mt-1 text-sm">{comEmoji(fome ? "Mamada com luz baixa e sem conversa. Termine antes de ele apagar e volte para o berço sonolento." : "Tente primeiro a ajuda do seu degrau por alguns minutos. Se ele continuar chamando ou o choro aumentar, ofereça a mamada.")}</p>
          <button className="mt-3 text-sm font-bold underline" onClick={() => setR([])}>Responder de novo</button>
        </motion.div>
      )}
      <p className="text-xs text-ink-mute">Quem orienta quando reduzir as mamadas noturnas é o pediatra.</p>
      {fim && !feita && <Botao className="w-full" onClick={concluir}>Entendi</Botao>}
    </div>
  );
}

/* ================= Dia 9: Planejador de sonecas ================= */
export function Sonecas({ ctx, concluir, feita }: P) {
  const meses = idadeMeses(ctx.bebe?.nasc) ?? 6;
  const j = janelaPara(meses);
  const { ev } = useDiario();
  const ultAcorda = (() => { const d0 = new Date(); d0.setHours(0, 0, 0, 0); const a = d0.getTime() + 4 * 36e5, b = d0.getTime() + 11 * 36e5; return [...ev].reverse().find((x) => x.e === "acorda" && x.t >= a && x.t <= b); })();
  const horarios = ls.get<Horarios | null>("ac_horarios", null);
  const [acordou, setAcordou] = useState(ultAcorda ? hhmm(ultAcorda.t) : horarios?.acordar ?? "07:00");
  // Mesmo cálculo da rotina do plano: o planejador nunca contradiz a tela de Sono
  const dormir = horaDeDormirHoje(horarios)?.hora ?? (meses < 4 ? "20:00" : meses < 12 ? "20:00" : "20:30");
  const dia = useMemo(() => {
    const amanha = new Date(); amanha.setHours(0, 0, 0, 0); amanha.setDate(amanha.getDate() + 1);
    return montarDia({ agora: amanha.getTime() + 60000, meses, ev: [], acordarPlanejado: acordou, dormirPlanejado: dormir, ritualMin: 25 });
  }, [acordou, dormir, meses]);
  const blocos = dia.blocos.filter((b) => b.tipo === "soneca" || b.tipo === "berco");
  return (
    <div className="space-y-4">
      <div className="block text-sm font-bold">Acordou às
        <div className="mt-1"><CampoHora value={acordou} onChange={setAcordou} /></div>
      </div>
      <div className="relative space-y-2 pl-6">
        <div className="absolute bottom-3 left-[11px] top-3 w-0.5 bg-linha" />
        <div className="relative flex items-center gap-3"><span className="absolute -left-6 h-3 w-3 rounded-full bg-manteiga-400" /><b className="w-14 tabular-nums">{comEmoji(acordou)}</b><span className="text-sm">Acordou <Emoji e="☀️" /></span></div>
        {blocos.map((p) => (
          <div key={p.id} className="relative flex items-center gap-3">
            <span className={cx("absolute -left-6 h-3 w-3 rounded-full", p.tipo === "soneca" ? "bg-azul-400" : "bg-lilas-400")} />
            <b className="w-14 tabular-nums">{comEmoji(hhmm(p.ini))}</b>
            <span className={cx("flex-1 rounded-2xl p-3 text-sm font-bold", p.tipo === "soneca" ? "bg-azul-t" : "bg-lilas-t")}>
              {comEmoji(p.tipo === "soneca" ? `${p.titulo} · até ${hhmm(p.fim!)}` : dia.novinho ? "Começo da noite 🌙" : horarios ? "Hora de dormir do seu plano 🌙" : "Hora de dormir 🌙")}
            </span>
          </div>
        ))}
      </div>
      <p className="text-xs text-ink-mute">
        {dia.novinho
          ? `Antes dos 4 meses, isto é só uma referência: o tempo acordado é de no máximo ${dur(j.a)}, e os sinais de sono valem mais que o relógio.`
          : `Um guia para a idade (${j.rot}), com a mesma hora de dormir da rotina do plano. Os sinais de sono continuam valendo mais que o relógio.`}
      </p>
      {!feita && <Botao className="w-full" onClick={concluir}>Usar este planejamento</Botao>}
    </div>
  );
}

/* ================= Dia 10: Relatório ================= */
export function Relatorio({ ctx, concluir, feita }: P) {
  const cs = checkinsOrdenados();
  const { ev } = useDiario();
  const diag = ls.get<Diag | null>("ac_diag", null);
  const media = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
  const ini = cs.slice(0, 2).map(([, c]) => c), fim = cs.slice(-2).map(([, c]) => c);
  const latA = media(ini.map((c) => c.lat)) ?? diag?.lat ?? null, latB = media(fim.map((c) => c.lat));
  const despA = media(ini.map((c) => c.desp)) ?? diag?.desp ?? null, despB = media(fim.map((c) => c.desp));
  const dias = Array.from({ length: 14 }, (_, k) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (13 - k)); return sonoEntre(ev, d.getTime(), d.getTime() + 864e5); }).filter((v) => v > 0);
  const sonoA = media(dias.slice(0, 3)), sonoB = media(dias.slice(-3));
  const problemas = ctx.itens("sono").find((x) => x.tipo === "problemas")?.lista ?? [];
  const [aberto, setAberto] = useState<number | null>(null);
  const linha = (rot: string, a: string, b: string, melhor: boolean | null) => (
    <div className="flex items-center gap-2 rounded-2xl bg-surface p-3">
      <span className="flex-1 text-sm font-bold">{comEmoji(rot)}</span>
      <span className="text-sm text-ink-mute">{comEmoji(a)}</span><ArrowRight size={14} className="text-ink-mute" />
      <span className={cx("text-sm font-extrabold", melhor === true && "text-salvia-600 noite:text-salvia-200", melhor === false && "text-rosa-600")}>{comEmoji(b)}</span>
    </div>
  );
  return (
    <div className="space-y-4">
      <div className="space-y-2 rounded-3xl bg-gradient-to-br from-rosa-t to-lilas-t p-4 text-ink [--surface:#fff]">
        <p className="font-bold">Primeiros dias → agora</p>
        {latA !== null && latB !== null ? linha("Tempo para dormir", LAT[Math.round(latA)], LAT[Math.round(latB)], latB < latA ? true : latB > latA ? false : null) : <p className="text-sm">Faça check-ins para ver o tempo para dormir.</p>}
        {comEmoji(despA !== null && despB !== null && linha("Despertares por noite", despA.toFixed(1), despB.toFixed(1), despB < despA ? true : despB > despA ? false : null))}
        {comEmoji(sonoA && sonoB && dias.length >= 4 ? linha("Sono em 24h (diário)", dur(sonoA), dur(sonoB), sonoB > sonoA ? true : null) : null)}
      </div>
      {cs.length > 1 && (
        <div className="rounded-3xl bg-surface-2 p-4">
          <p className="mb-3 text-sm font-bold">Despertares noite a noite</p>
          <div className="flex h-24 items-end gap-1.5">
            {cs.slice(-14).map(([d, c]) => (
              <div key={d} className="flex flex-1 flex-col items-center gap-1">
                <motion.div initial={{ height: 0 }} animate={{ height: `${Math.max(6, (c.desp / 4) * 100)}%` }} className="w-full rounded-t-lg bg-lilas-400" />
                <span className="text-[9px] font-bold text-ink-mute">{comEmoji(d.slice(8))}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div>
        <p className="mb-2 font-bold">Problemas comuns: o que fazer</p>
        <div className="space-y-2">
          {problemas.map((p: { titulo: string; texto: string }, k: number) => (
            <div key={k} className="rounded-2xl border border-linha bg-surface">
              <button onClick={() => setAberto(aberto === k ? null : k)} className="flex w-full items-center justify-between gap-2 p-3 text-left text-sm font-bold">
                {comEmoji(p.titulo)}<ChevronDown size={16} className={cx("shrink-0 text-ink-mute transition-transform", aberto === k && "rotate-180")} />
              </button>
              <AnimatePresence>
                {aberto === k && (
                  <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden px-3 pb-3 text-sm text-ink-soft">{comEmoji(p.texto)}</motion.p>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
      {!feita && <Botao className="w-full" onClick={concluir}>Concluir o plano <Emoji e="🎉" /></Botao>}
    </div>
  );
}

export const FERRAMENTAS: Record<string, { nome: string; C: (p: P) => JSX.Element }> = {
  diagnostico: { nome: "Diagnóstico", C: Diagnostico },
  sinais: { nome: "Os sinais do seu bebê", C: Sinais },
  quarto: { nome: "Auditoria do quarto", C: Quarto },
  ritual: { nome: "Construtor de ritual", C: Ritual },
  horarios: { nome: "Calculadora da hora de dormir", C: HoraDormir },
  escada: { nome: "Sua escada da autonomia", C: Escada },
  madrugada: { nome: "Modo madrugada", C: Madrugada },
  fome: { nome: "Decisor fome ou hábito", C: Fome },
  sonecas: { nome: "Planejador de sonecas", C: Sonecas },
  relatorio: { nome: "Seu relatório", C: Relatorio },
};

/* ================= Check-in da manhã ================= */
export function CheckinManha({ nome, compacto = false }: { nome: string; compacto?: boolean }) {
  const [cs, setCs] = useLocal<Record<string, { lat: number; desp: number; mae: number }>>("ac_checkins", {});
  const [r, setR] = useState<{ lat?: number; desp?: number }>({});
  const [corrigir, setCorrigir] = useState(false);
  const toast = useToast();
  const hoje = hojeISO();
  // Despertares que a mãe já registrou nesta noite: não pergunta de novo o que o app já sabe
  const registrados = (() => {
    const ev = [...ls.get<{ t: number; e: "dorme" | "acorda" }[]>("ac_diario", [])].sort((a, b) => a.t - b.t);
    const d0 = new Date(); d0.setHours(0, 0, 0, 0);
    const ini = d0.getTime() - 6 * 36e5, fimManha = d0.getTime() + 11 * 36e5;
    const noite = ev.find((x) => x.e === "dorme" && x.t >= ini && x.t < d0.getTime() + 4 * 36e5);
    if (!noite) return null;
    const acordou = ev.filter((x) => x.e === "acorda" && x.t > noite.t && x.t <= fimManha);
    // o último "acorda" seguido de dia acordado é o despertar da manhã, não conta
    const manha = acordou.find((x) => { const volta = ev.find((y) => y.t > x.t && y.e === "dorme"); return x.t >= d0.getTime() + 4 * 36e5 && (!volta || volta.t - x.t >= 45 * 6e4); });
    return acordou.filter((x) => !manha || x.t < manha.t).length;
  })();
  if (cs[hoje]) return compacto ? null : (
    <div className="rounded-3xl bg-salvia-t p-4 text-sm font-bold">✓ Check-in de hoje feito: {comEmoji(LAT[cs[hoje].lat].toLowerCase())} para dormir, {comEmoji(DESP[cs[hoje].desp].toLowerCase())} acordou.</div>
  );
  return (
    <motion.div layout className="rounded-[28px] bg-gradient-to-br from-manteiga-t to-rosa-t p-5 text-ink">
      <p className="text-xs font-extrabold uppercase tracking-wider opacity-70">Check-in da manhã</p>
      <h3 className="text-xl font-semibold">Como foi a noite de {comEmoji(nome)}?</h3>
      {r.lat === undefined ? (
        <>
          <p className="mt-3 text-sm font-bold">Quanto tempo levou para pegar no sono?</p>
          <div className="mt-2 grid grid-cols-2 gap-2">{LAT.map((l, k) => <button key={l} onClick={() => setR({ lat: k })} className="rounded-2xl bg-surface/80 py-2.5 text-sm font-bold">{comEmoji(l)}</button>)}</div>
        </>
      ) : r.desp === undefined ? (
        <>
          {registrados !== null && !corrigir ? (
            <>
              <p className="mt-3 text-sm font-bold">Pelos seus registros, {comEmoji(nome)} acordou {registrados === 0 ? "nenhuma vez" : registrados === 1 ? "1 vez" : `${registrados} vezes`} à noite.</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button onClick={() => setR({ ...r, desp: Math.min(4, registrados) })} className="rounded-2xl bg-surface py-2.5 text-sm font-extrabold shadow-macia">Isso mesmo</button>
                <button onClick={() => setCorrigir(true)} className="rounded-2xl bg-surface/60 py-2.5 text-sm font-bold">Foram mais vezes</button>
              </div>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm font-bold">Quantas vezes acordou à noite?</p>
              <div className="mt-2 grid grid-cols-5 gap-1.5">{["0", "1", "2", "3", "4+"].map((l, k) => <button key={l} onClick={() => setR({ ...r, desp: k })} className="rounded-2xl bg-surface/80 py-2.5 font-extrabold">{comEmoji(l)}</button>)}</div>
            </>
          )}
        </>
      ) : (
        <>
          <p className="mt-3 text-sm font-bold">E você, como acordou?</p>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {["😩", "😐", "🙂", "😊"].map((e, k) => (
              <button key={e} onClick={() => { setCs({ ...cs, [hoje]: { lat: r.lat!, desp: r.desp!, mae: k } }); toast("Check-in guardado 💗"); }} className="rounded-2xl bg-surface/80 py-2 text-2xl">{comEmoji(e)}</button>
            ))}
          </div>
        </>
      )}
      <div className="mt-3 flex gap-1">{[0, 1, 2].map((k) => <div key={k} className={cx("h-1 flex-1 rounded-full", k < (r.lat === undefined ? 0 : r.desp === undefined ? 1 : 2) ? "bg-rosa-400" : "bg-surface/70")} />)}</div>
      {r.lat !== undefined && <button className="mt-2 text-xs font-bold underline opacity-70" onClick={() => { setR({}); setCorrigir(false); }}><Minus size={10} className="inline" /> recomeçar</button>}
    </motion.div>
  );
}
