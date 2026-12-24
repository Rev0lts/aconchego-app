import { comEmoji } from "./lib/emoji";
import { createPortal } from "react-dom";
import { createContext, useEffect, useCallback, useContext, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------- Ilustrações ---------- */
export function Nuvem({ className = "", cor = "#ffffff" }: { className?: string; cor?: string }) {
  return (
    <svg viewBox="0 0 120 64" className={className} aria-hidden="true">
      <path d="M22 58h70a20 20 0 0 0 2-40 28 28 0 0 0-52-6 20 20 0 0 0-26 20A14 14 0 0 0 22 58z" fill={cor} />
    </svg>
  );
}

export function Lua({ className = "", cor = "#f6d08a" }: { className?: string; cor?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M40 6a28 28 0 1 0 18 44A24 24 0 0 1 40 6z" fill={cor} />
    </svg>
  );
}

export function Estrela({ className = "", cor = "#fff", style }: { className?: string; cor?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden="true">
      <path d="M12 1.5c.6 5.4 4.1 9 9.5 10.5-5.4 1.5-8.9 5.1-9.5 10.5C11.4 17.1 7.9 13.5 2.5 12 7.9 10.5 11.4 6.9 12 1.5z" fill={cor} />
    </svg>
  );
}

/** Logo do Aconchego (nuvem + lua). */
export function Logo({ tamanho = 40 }: { tamanho?: number }) {
  return <img src="/icone-192.png" alt="" width={tamanho} height={tamanho} className="rounded-[30%] shadow-macia" />;
}

/* ---------- Básicos ---------- */
export function Botao({
  children, onClick, href, variante = "rosa", className = "", type = "button", disabled, alvo,
}: {
  children: ReactNode; onClick?: () => void; href?: string; variante?: "rosa" | "claro" | "contorno";
  className?: string; type?: "button" | "submit"; disabled?: boolean; alvo?: string;
}) {
  const base = "inline-flex items-center justify-center gap-2 rounded-full font-extrabold transition-all active:scale-[.97] disabled:opacity-60";
  const v = {
    rosa: "bg-gradient-to-br from-[#a79bff] to-[#7f6ff0] text-white shadow-[0_14px_28px_-14px_rgba(111,95,224,.8)] hover:-translate-y-0.5 px-6 py-4 noite:from-[#b9adff] noite:to-[#9688ff] noite:text-[#17142b]",
    claro: "bg-surface text-ink shadow-macia px-5 py-3",
    contorno: "border border-linha text-ink bg-surface px-5 py-3",
  }[variante];
  if (href)
    return (
      <a href={href} target={alvo} rel={alvo ? "noopener" : undefined} className={cx(base, v, className)} onClick={onClick}>
        {comEmoji(children)}
      </a>
    );
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={cx(base, v, className)}>
      {comEmoji(children)}
    </button>
  );
}

export function Cartao({ children, className = "", tom }: { children: ReactNode; className?: string; tom?: "rosa" | "azul" | "salvia" | "manteiga" | "lilas" }) {
  const bg = tom ? { rosa: "bg-rosa-t", azul: "bg-azul-t", salvia: "bg-salvia-t", manteiga: "bg-manteiga-t", lilas: "bg-lilas-t" }[tom] : "bg-surface shadow-macia";
  return <div className={cx("rounded-[22px] p-5", bg, className)}>{comEmoji(children)}</div>;
}

export function Etiqueta({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={cx("inline-block text-[11px] font-extrabold uppercase tracking-[.08em] text-rosa-600 noite:text-rosa-300", className)}>{comEmoji(children)}</span>;
}

/** Anel de progresso. */
export function Anel({ valor, tamanho = 76, traco = 8, children, cor = "#e8909f" }: { valor: number; tamanho?: number; traco?: number; children?: ReactNode; cor?: string }) {
  const r = (tamanho - traco) / 2, c = 2 * Math.PI * r;
  return (
    <div className="relative grid place-items-center" style={{ width: tamanho, height: tamanho }}>
      <svg width={tamanho} height={tamanho} className="-rotate-90">
        <circle cx={tamanho / 2} cy={tamanho / 2} r={r} stroke="var(--line)" strokeWidth={traco} fill="none" />
        <motion.circle
          cx={tamanho / 2} cy={tamanho / 2} r={r} stroke={cor} strokeWidth={traco} fill="none" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.min(1, valor)) }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{comEmoji(children)}</div>
    </div>
  );
}

/* ---------- Confete ---------- */
const CORES = ["#f4b6c0", "#cfe4f2", "#d5e8da", "#fdeec4", "#e6defa", "#e8909f"];
export function Confete({ ativo }: { ativo: boolean }) {
  return (
    <AnimatePresence>
      {ativo && (
        <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
          {comEmoji(Array.from({ length: 36 }, (_, i) => {
            const x = (i * 37) % 100, rot = (i * 53) % 360, delay = (i % 9) * 0.04;
            return (
              <motion.span
                key={i}
                className="absolute top-[-20px] h-3 w-2 rounded-sm"
                style={{ left: `${x}%`, background: CORES[i % CORES.length] }}
                initial={{ y: -20, rotate: 0, opacity: 1 }}
                animate={{ y: "105vh", rotate: rot + 360, opacity: [1, 1, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 2.2 + (i % 5) * 0.2, delay, ease: "easeIn" }}
              />
            );
          }))}
        </div>
      )}
    </AnimatePresence>
  );
}

/* ---------- Avisos rápidos ---------- */
const ToastCtx = createContext<(m: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
/* ---------- Confirmação no visual do app (no lugar do confirm() do navegador) ---------- */
type Pedido = { msg: string; ok: string; perigo: boolean; resolver: (v: boolean) => void; titulo?: string; itens?: string[]; emoji?: string; cancelar?: string };
export function confirmar(msg: string, opts: { ok?: string; perigo?: boolean; titulo?: string; itens?: string[]; emoji?: string; cancelar?: string } = {}) {
  return new Promise<boolean>((resolver) => window.dispatchEvent(new CustomEvent("ac-confirmar", { detail: { ...opts, msg, ok: opts.ok ?? (/apagar|excluir/i.test(msg) ? "Apagar" : "Confirmar"), perigo: opts.perigo ?? /apagar|excluir/i.test(msg), resolver } })));
}
function ConfirmarHost() {
  const [p, setP] = useState<Pedido | null>(null);
  useEffect(() => { const h = (e: Event) => setP((e as CustomEvent<Pedido>).detail); window.addEventListener("ac-confirmar", h); return () => window.removeEventListener("ac-confirmar", h); }, []);
  const fim = (v: boolean) => { p?.resolver(v); setP(null); };
  return createPortal(
    <AnimatePresence>
      {p && (
        <motion.div className="fixed inset-0 z-[70] grid place-items-center bg-[#17142b]/50 p-6 backdrop-blur-[3px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => fim(false)}>
          <motion.div onClick={(e) => e.stopPropagation()} initial={{ scale: 0.92, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }}
            className={cx("w-full rounded-[28px] bg-fundo p-6 shadow-2xl", p.titulo ? "max-w-[380px] text-left" : "max-w-[340px] text-center")}>
            {p.emoji && <span className="mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-lilas-t text-[28px]">{comEmoji(p.emoji)}</span>}
            {p.titulo && <h2 className="mb-2 text-[1.35rem] leading-tight">{p.titulo}</h2>}
            <p className={cx("leading-snug text-ink", p.titulo ? "text-[15px] text-ink-soft" : "text-[17px] font-bold")}>{p.msg}</p>
            {p.itens && (
              <ul className="mt-3 space-y-2">
                {p.itens.map((t) => <li key={t} className="flex gap-2.5 rounded-2xl bg-surface p-3 text-[14px] leading-snug text-ink shadow-macia"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-salvia-t text-[11px] font-extrabold text-salvia-600">✓</span>{t}</li>)}
              </ul>
            )}
            <div className={cx("mt-5 grid gap-2", p.titulo ? "grid-cols-1" : "grid-cols-2")}>
              {p.titulo && <button onClick={() => fim(true)} className="order-first rounded-full bg-gradient-to-br from-[#a79bff] to-[#7f6ff0] py-3.5 text-[15px] font-extrabold text-white">{p.ok}</button>}
              <button onClick={() => fim(false)} className="rounded-full bg-surface py-3.5 text-[15px] font-extrabold text-ink-soft shadow-macia">{p.cancelar ?? "Cancelar"}</button>
              {!p.titulo && <button onClick={() => fim(true)} className={cx("rounded-full py-3.5 text-[15px] font-extrabold", p.perigo ? "bg-[#e5484d] text-white" : "bg-gradient-to-br from-[#a79bff] to-[#7f6ff0] text-white")}>{p.ok}</button>}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  , document.body);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<{ id: number; t: string } | null>(null);
  const mostrar = useCallback((t: string) => {
    const id = Date.now();
    setMsg({ id, t });
    setTimeout(() => setMsg((m) => (m?.id === id ? null : m)), 2000);
  }, []);
  return (
    <ToastCtx.Provider value={mostrar}>
      {comEmoji(children)}
      <ConfirmarHost />
      <AnimatePresence>
        {msg && (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: -24, x: "-50%" }} animate={{ opacity: 1, y: 0, x: "-50%" }} exit={{ opacity: 0, y: -16, x: "-50%" }}
            className="pointer-events-none fixed left-1/2 top-[calc(10px+env(safe-area-inset-top))] z-[60] flex max-w-[92vw] items-center gap-1.5 whitespace-nowrap rounded-full bg-surface px-4 py-2 text-[13px] font-extrabold text-ink shadow-[0_12px_30px_-10px_rgba(108,92,231,.55)] ring-1 ring-linha"
          >
            {comEmoji("💗")} {comEmoji(msg.t)}
          </motion.div>
        )}
      </AnimatePresence>
    </ToastCtx.Provider>
  );
}

/** Acordeão animado. */
export function Pergunta({ q, children }: { q: string; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="rounded-3xl border border-linha bg-surface">
      <button onClick={() => setAberto(!aberto)} className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-extrabold">
        {comEmoji(q)}
        <motion.span animate={{ rotate: aberto ? 45 : 0 }} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-rosa-100 text-xl text-rosa-600">+</motion.span>
      </button>
      <AnimatePresence initial={false}>
        {aberto && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="px-6 pb-5 text-ink-soft">{comEmoji(children)}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Folha que sobe de baixo (bottom sheet). */
export function Folha({ aberta, fechar, titulo, children }: { aberta: boolean; fechar: () => void; titulo?: string; children: ReactNode }) {
  return createPortal(
    <AnimatePresence>
      {aberta && (
        <>
          <motion.div className="fixed inset-0 z-[55] bg-[#17142b]/45 backdrop-blur-[3px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={fechar} />
          <motion.div
            className="fixed inset-x-0 bottom-0 z-[56] mx-auto max-h-[92dvh] max-w-[560px] overflow-y-auto rounded-t-[30px] bg-fundo px-5 pb-[calc(24px+env(safe-area-inset-bottom))] pt-3 shadow-2xl"
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 30, stiffness: 300 }}
            drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }} onDragEnd={(_, i) => { if (i.offset.y > 120) fechar(); }}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink-mute/35" />
            {titulo && <h2 className="mb-4 text-[1.6rem] leading-tight">{comEmoji(titulo)}</h2>}
            {comEmoji(children)}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  , document.body);
}

/** Campo de formulário padrão. */
export function Campo({ rot, children }: { rot: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-bold text-ink-soft">{comEmoji(rot)}</span>
      {comEmoji(children)}
    </label>
  );
}
export const inputCls = "w-full rounded-2xl border-2 border-linha bg-surface px-4 py-3.5 text-base text-ink outline-none transition-colors focus:border-rosa-300";
