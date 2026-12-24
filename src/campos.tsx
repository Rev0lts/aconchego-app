/**
 * Seletores de data, hora e opções no visual do app. Substituem os controles nativos do navegador,
 * que no computador e em alguns Androids aparecem cinzas e fora do tema.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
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
export function CampoData({ value, onChange, min, max, placeholder = "Escolher data", titulo = "Escolha a data", className, grande, curto }: {
  value: string; onChange: (v: string) => void; min?: string; max?: string; placeholder?: string; titulo?: string; className?: string; grande?: boolean; curto?: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAberto(true)} className={cx(gatilho, grande && "py-4 text-[19px] font-bold shadow-macia", className)}>
        <span className={cx("grid shrink-0 place-items-center rounded-xl bg-lilas-t text-rosa-600", curto ? "h-8 w-8" : "h-9 w-9")}><Calendar size={curto ? 16 : 18} /></span>
        <span className={cx("flex-1 truncate", !value && "text-ink-mute", curto && "font-bold tabular-nums")}>{value ? (curto ? value.split("-").reverse().join("/") : dataExtensa(value)) : placeholder}</span>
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

function Relogio({ value, pronto }: { value: string; pronto: (v: string) => void }) {
  const agora = new Date();
  const [h, setH] = useState(value ? +value.slice(0, 2) : agora.getHours());
  const [m, setM] = useState(value ? +value.slice(3, 5) : Math.round(agora.getMinutes() / 5) * 5 % 60);
  const minutos = useMemo(() => { const l = Array.from({ length: 12 }, (_, i) => i * 5); return l.includes(m) ? l : [...l, m].sort((a, b) => a - b); }, [m]);
  const chip = (ativo: boolean) => cx("rounded-xl py-2.5 text-[15px] font-bold tabular-nums transition-colors", ativo ? "bg-gradient-to-br from-[#a79bff] to-[#7f6ff0] text-white shadow-[0_6px_14px_-8px_rgba(111,95,224,.9)] noite:text-[#17142b]" : "bg-surface shadow-macia");
  useEffect(() => { /* mantém a seleção ao reabrir */ }, []);
  return (
    <div className="select-none">
      <p className="text-center font-serif text-[3rem] leading-none tabular-nums">{pad(h)}:{pad(m)}</p>
      <p className="mt-4 text-[13px] font-extrabold text-ink-mute">Hora</p>
      <div className="mt-2 grid grid-cols-6 gap-1.5">{Array.from({ length: 24 }, (_, i) => <button type="button" key={i} onClick={() => setH(i)} className={chip(i === h)}>{pad(i)}</button>)}</div>
      <p className="mt-4 text-[13px] font-extrabold text-ink-mute">Minutos</p>
      <div className="mt-2 grid grid-cols-6 gap-1.5">{minutos.map((i) => <button type="button" key={i} onClick={() => setM(i)} className={chip(i === m)}>{pad(i)}</button>)}</div>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => { const d = new Date(); pronto(`${pad(d.getHours())}:${pad(d.getMinutes())}`); }} className="rounded-full bg-surface py-3.5 text-[15px] font-extrabold text-rosa-600 shadow-macia">Agora</button>
        <button type="button" onClick={() => pronto(`${pad(h)}:${pad(m)}`)} className="rounded-full bg-gradient-to-br from-[#a79bff] to-[#7f6ff0] py-3.5 text-[15px] font-extrabold text-white noite:text-[#17142b]">Pronto</button>
      </div>
    </div>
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
