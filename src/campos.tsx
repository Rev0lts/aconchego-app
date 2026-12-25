/**
 * Seletores de data, hora e opções no visual do app. Substituem os controles nativos do navegador,
 * que no computador e em alguns Androids aparecem cinzas e fora do tema.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { Folha, cx } from "./ui";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const SEM = ["D", "S", "T", "Q", "Q", "S", "S"];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (a: number, m: number, d: number) => `${a}-${pad(m + 1)}-${pad(d)}`;
const hojeIso = () => { const d = new Date(); return iso(d.getFullYear(), d.getMonth(), d.getDate()); };

export function dataExtensa(v: string) {
  if (!v) return "";
  const [a, m, d] = v.split("-").map(Number);
  return `${d} de ${MESES[m - 1]} de ${a}`;
}

const gatilho = "flex w-full min-w-0 items-center gap-3 rounded-2xl border-2 border-linha bg-surface px-4 py-3.5 text-left text-base text-ink outline-none transition-colors focus-visible:border-rosa-300";

/* ---------------- Data ---------------- */
const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
/** "14 nov 2026": cabe inteira em telas pequenas */
const dataMedia = (v: string) => { const [a, m, d] = v.split("-").map(Number); return `${d} ${MESES_CURTOS[m - 1]} ${a}`; };

export function CampoData({ value, onChange, min, max, placeholder = "Escolher data", titulo = "Escolha a data", className, grande, curto }: {
  value: string; onChange: (v: string) => void; min?: string; max?: string; placeholder?: string; titulo?: string; className?: string; grande?: boolean; curto?: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAberto(true)} className={cx(gatilho, grande && "py-4 text-[19px] font-bold shadow-macia", className)}>
        <span className={cx("grid shrink-0 place-items-center rounded-xl bg-lilas-t text-rosa-600", curto ? "h-8 w-8" : "h-9 w-9")}><Calendar size={curto ? 16 : 18} /></span>
        <span className={cx("flex-1 truncate", !value && "text-ink-mute", curto && "font-bold tabular-nums")}>{value ? (curto ? <><span className="max-[399px]:hidden">{value.split("-").reverse().join("/")}</span><span className="min-[400px]:hidden">{value.split("-").reverse().join("/").replace(/\/(\d\d)(\d\d)$/, "/$2")}</span></> : <><span className="max-[399px]:hidden">{dataExtensa(value)}</span><span className="min-[400px]:hidden">{dataMedia(value)}</span></>) : placeholder}</span>
        {!curto && <ChevronDown size={18} className="text-ink-mute" />}
      </button>
      <Folha aberta={aberto} fechar={() => setAberto(false)} titulo={titulo}>
        <Calendario value={value} min={min} max={max} escolher={(v) => { onChange(v); setAberto(false); }} />
      </Folha>
    </>
  );
}

function Calendario({ value, min, max, escolher }: { value: string; min?: string; max?: string; escolher: (v: string) => void }) {
  const base = value || (max && hojeIso() > max ? max : min && hojeIso() < min ? min : hojeIso());
  const [ano, setAno] = useState(+base.slice(0, 4));
  const [mes, setMes] = useState(+base.slice(5, 7) - 1);
  const [modo, setModo] = useState<"dias" | "meses">("dias");
  const hoje = hojeIso();
  const fora = (v: string) => (min && v < min) || (max && v > max);
  const dias = useMemo(() => {
    const primeiro = new Date(ano, mes, 1).getDay();
    const total = new Date(ano, mes + 1, 0).getDate();
    return [...Array(primeiro).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
  }, [ano, mes]);
  const mudar = (k: number) => { const d = new Date(ano, mes + k, 1); setAno(d.getFullYear()); setMes(d.getMonth()); };
  const podeAntes = !min || iso(ano, mes, 1) > min.slice(0, 8) + "01";
  const podeDepois = !max || iso(ano, mes, 1) < max.slice(0, 8) + "01";

  return (
    <div className="select-none">
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => setModo(modo === "dias" ? "meses" : "dias")} className="flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-[16px] font-extrabold shadow-macia">
          {modo === "dias" ? `${MESES[mes][0].toUpperCase()}${MESES[mes].slice(1)} de ${ano}` : ano}<ChevronDown size={16} className={cx("text-ink-mute transition-transform", modo === "meses" && "rotate-180")} />
        </button>
        <div className="flex gap-2">
          <button type="button" aria-label="Anterior" disabled={modo === "dias" && !podeAntes} onClick={() => (modo === "dias" ? mudar(-1) : setAno(ano - 1))} className="grid h-10 w-10 place-items-center rounded-full bg-surface shadow-macia disabled:opacity-30"><ChevronLeft size={20} /></button>
          <button type="button" aria-label="Próximo" disabled={modo === "dias" && !podeDepois} onClick={() => (modo === "dias" ? mudar(1) : setAno(ano + 1))} className="grid h-10 w-10 place-items-center rounded-full bg-surface shadow-macia disabled:opacity-30"><ChevronRight size={20} /></button>
        </div>
      </div>

      {modo === "meses" ? (
        <div className="mt-4 grid grid-cols-3 gap-2">
          {MESES.map((m, i) => {
            const desab = (min && iso(ano, i + 1, 0) < min) || (max && iso(ano, i, 1) > max);
            return (
              <button type="button" key={m} disabled={!!desab} onClick={() => { setMes(i); setModo("dias"); }}
                className={cx("rounded-2xl py-3.5 text-[15px] font-bold capitalize disabled:opacity-30", i === mes ? "bg-gradient-to-br from-[#a79bff] to-[#7f6ff0] text-white" : "bg-surface shadow-macia")}>{m.slice(0, 3)}</button>
            );
          })}
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-7 text-center text-[12px] font-extrabold text-ink-mute">{SEM.map((d, i) => <span key={i} className="py-1">{d}</span>)}</div>
          <div className="mt-1 grid grid-cols-7 gap-y-1">
            {dias.map((d, i) => {
              if (!d) return <span key={i} />;
              const v = iso(ano, mes, d);
              const sel = v === value, eHoje = v === hoje, off = fora(v);
              return (
                <button type="button" key={i} disabled={!!off} onClick={() => escolher(v)}
                  className={cx("mx-auto grid h-11 w-11 place-items-center rounded-full text-[16px] font-bold tabular-nums transition-colors disabled:opacity-25",
                    sel ? "bg-gradient-to-br from-[#a79bff] to-[#7f6ff0] text-white shadow-[0_8px_16px_-8px_rgba(111,95,224,.9)] noite:text-[#17142b]" : eHoje ? "text-rosa-600 ring-2 ring-rosa-300" : "hover:bg-surface-2")}>
                  {d}
                </button>
              );
            })}
          </div>
        </>
      )}
      {!fora(hoje) && (
        <button type="button" onClick={() => escolher(hoje)} className="mt-4 w-full rounded-full bg-surface py-3 text-[15px] font-extrabold text-rosa-600 shadow-macia">Hoje</button>
      )}
    </div>
  );
}

/* ---------------- Hora ---------------- */
export function CampoHora({ value, onChange, titulo = "Escolha o horário", className }: { value: string; onChange: (v: string) => void; titulo?: string; className?: string }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAberto(true)} className={cx(gatilho, className)}>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-azul-t text-azul-400"><Clock size={18} /></span>
        <span className={cx("flex-1 font-bold tabular-nums", !value && "font-normal text-ink-mute")}>{value || "Escolher"}</span>
        <ChevronDown size={18} className="text-ink-mute" />
      </button>
      <Folha aberta={aberto} fechar={() => setAberto(false)} titulo={titulo}>
        <Relogio value={value} pronto={(v) => { onChange(v); setAberto(false); }} />
      </Folha>
    </>
  );
}

const ITEM = 44; // altura de cada linha da roda, em px

/** Uma coluna da roda, no estilo do despertador do iPhone: rola, encaixa no meio e escolhe o que ficar na faixa. */
function Roda({ valores, valor, mudar, rotulo }: { valores: number[]; valor: number; mudar: (v: number) => void; rotulo: string }) {
  const REP = 7; // repete a lista para dar a sensação de roda infinita
  const lista = useMemo(() => Array.from({ length: REP }, () => valores).flat(), [valores]);
  const ref = useRef<HTMLDivElement>(null);
  const meio = Math.floor(REP / 2) * valores.length;
  const fim = useRef<number | undefined>(undefined);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    el.scrollTop = (meio + Math.max(0, valores.indexOf(valor))) * ITEM;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [central, setCentral] = useState(meio + Math.max(0, valores.indexOf(valor)));
  const aoRolar = () => {
    const el = ref.current; if (!el) return;
    const i = Math.round(el.scrollTop / ITEM);
    setCentral(i);
    window.clearTimeout(fim.current);
    fim.current = window.setTimeout(() => {
      const v = lista[i]; if (v === undefined) return;
      mudar(v);
      // volta para o bloco do meio sem que se perceba, para nunca chegar ao fim da roda
      const alvo = meio + valores.indexOf(v);
      if (Math.abs(alvo - i) >= valores.length) el.scrollTop = alvo * ITEM, setCentral(alvo);
    }, 120);
  };
  return (
    <div className="relative h-[220px] w-[84px]" aria-label={rotulo}>
      <div ref={ref} onScroll={aoRolar} onPointerDown={(e) => e.stopPropagation()} className="sem-barra h-full snap-y snap-mandatory overflow-y-scroll overscroll-contain"
        style={{ paddingTop: ITEM * 2, paddingBottom: ITEM * 2, maskImage: "linear-gradient(to bottom, transparent, #000 32%, #000 68%, transparent)", WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 32%, #000 68%, transparent)" }}>
        {lista.map((v, i) => {
          const d = Math.abs(i - central);
          return (
            <button type="button" key={i} onClick={() => ref.current?.scrollTo({ top: i * ITEM, behavior: "smooth" })}
              className="flex w-full snap-center items-center justify-center tabular-nums transition-[transform,opacity,color] duration-150"
              style={{ height: ITEM, fontSize: 26, fontWeight: d === 0 ? 700 : 500, opacity: d === 0 ? 1 : d === 1 ? 0.55 : 0.28, transform: `scale(${d === 0 ? 1 : d === 1 ? 0.9 : 0.8})`, color: d === 0 ? "var(--ink)" : "var(--ink-soft)" }}>
              {pad(v)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const HORAS = Array.from({ length: 24 }, (_, i) => i);
const MINUTOS = Array.from({ length: 60 }, (_, i) => i);

function Relogio({ value, pronto }: { value: string; pronto: (v: string) => void }) {
  const agora = new Date();
  const [h, setH] = useState(value ? +value.slice(0, 2) : agora.getHours());
  const [m, setM] = useState(value ? +value.slice(3, 5) : agora.getMinutes());
  return (
    <div className="select-none">
      <div className="relative mx-auto flex w-fit items-center justify-center gap-1 rounded-[24px] bg-surface px-6 shadow-macia">
        {/* faixa de seleção, como no iPhone */}
        <div className="pointer-events-none absolute inset-x-3 top-1/2 h-[44px] -translate-y-1/2 rounded-xl bg-lilas-t" />
        <div className="relative"><Roda rotulo="Hora" valores={HORAS} valor={h} mudar={setH} /></div>
        <span className="relative pb-1 text-[26px] font-bold text-ink">:</span>
        <div className="relative"><Roda rotulo="Minutos" valores={MINUTOS} valor={m} mudar={setM} /></div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => { const d = new Date(); pronto(`${pad(d.getHours())}:${pad(d.getMinutes())}`); }} className="rounded-full bg-surface py-3.5 text-[15px] font-extrabold text-rosa-600 shadow-macia">Agora</button>
        <button type="button" onClick={() => pronto(`${pad(h)}:${pad(m)}`)} className="rounded-full bg-gradient-to-br from-[#a79bff] to-[#7f6ff0] py-3.5 text-[15px] font-extrabold text-white noite:text-[#17142b]">Pronto</button>
      </div>
    </div>
  );
}

/** Botão livre que abre a roda de horário (para ações como "Acordou às…"). */
export function BotaoHora({ rotulo, titulo, onChange, className, inicial = "" }: { rotulo: ReactNode; titulo: string; onChange: (v: string) => void; className?: string; inicial?: string }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAberto(true)} className={className}>{rotulo}</button>
      <Folha aberta={aberto} fechar={() => setAberto(false)} titulo={titulo}>
        <Relogio value={inicial} pronto={(v) => { onChange(v); setAberto(false); }} />
      </Folha>
    </>
  );
}

/* ---------------- Opções ---------------- */
export function Escolha<T extends string | number>({ value, onChange, opcoes, titulo, icone }: {
  value: T; onChange: (v: T) => void; opcoes: { v: T; t: string }[]; titulo: string; icone?: ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  const atual = opcoes.find((o) => o.v === value);
  return (
    <>
      <button type="button" onClick={() => setAberto(true)} className={gatilho}>
        {icone}
        <span className="flex-1 truncate font-semibold">{atual?.t ?? "Escolher"}</span>
        <ChevronDown size={18} className="text-ink-mute" />
      </button>
      <Folha aberta={aberto} fechar={() => setAberto(false)} titulo={titulo}>
        <div className="space-y-2">
          {opcoes.map((o) => (
            <button type="button" key={String(o.v)} onClick={() => { onChange(o.v); setAberto(false); }}
              className={cx("flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left text-[16px] font-bold transition-colors", o.v === value ? "bg-lilas-t text-rosa-600 ring-2 ring-rosa-300" : "bg-surface shadow-macia")}>
              {o.t}{o.v === value && <Check size={18} strokeWidth={3} />}
            </button>
          ))}
        </div>
      </Folha>
    </>
  );
}
