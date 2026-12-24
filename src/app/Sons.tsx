import { comEmoji } from "../lib/emoji";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Lamp, Pause, Play, Square, X } from "lucide-react";
import { SONS, abrirLuz, abrirSons, estadoSom, ouvirSom, parar, tocar, type EstadoSom, type TipoSom } from "../lib/sons";
import { dur, useAgora, useLocal } from "../lib/store";
import { Folha, cx, useToast } from "../ui";

function useSom() {
  const [e, setE] = useState<EstadoSom>(estadoSom());
  useEffect(() => ouvirSom(setE), []);
  return e;
}

const TEMPOS: { m: number | null; t: string }[] = [{ m: 15, t: "15 min" }, { m: 30, t: "30 min" }, { m: 60, t: "1 hora" }, { m: null, t: "Até eu parar" }];

/** Folha com os sons para dormir. Abre de qualquer tela com abrirSons(). */
export function Sons() {
  const [aberto, setAberto] = useState(false);
  const [pref, setPref] = useLocal<{ tipo: TipoSom; min: number | null }>("ac_som", { tipo: "branco", min: null });
  const som = useSom();
  const agora = useAgora(15000);
  const toast = useToast();
  useEffect(() => { const h = () => setAberto(true); window.addEventListener("ac-sons", h); return () => window.removeEventListener("ac-sons", h); }, []);
  const iniciar = async (tipo: TipoSom, min: number | null) => {
    setPref({ tipo, min });
    try { await tocar(tipo, min); } catch { toast("Toque de novo para liberar o som"); }
  };
  return (
    <Folha aberta={aberto} fechar={() => setAberto(false)}>
      <div className="space-y-4">
        <div>
          <h2 className="text-2xl font-semibold">Sons para dormir</h2>
          <p className="text-sm text-ink-soft">Funciona sem internet. Deixe o celular longe do berço, com volume baixo, como um chuveiro ao longe.</p>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {SONS.map((s) => {
            const ativo = som.tocando && som.tipo === s.id;
            return (
              <motion.button key={s.id} whileTap={{ scale: 0.96 }} onClick={() => (ativo ? parar() : iniciar(s.id, pref.min))}
                className={cx("relative overflow-hidden rounded-[22px] p-4 text-left transition-colors", ativo ? "bg-gradient-to-br from-[#2d2660] to-[#3b3480] text-white" : "bg-surface-2")}>
                <span className="text-3xl">{comEmoji(s.emoji)}</span>
                <p className="mt-1 font-bold">{comEmoji(s.nome)}</p>
                <p className={cx("text-xs", ativo ? "opacity-80" : "text-ink-soft")}>{comEmoji(s.desc)}</p>
                {ativo && (
                  <span className="absolute right-3 top-3 flex h-5 items-end gap-0.5">
                    {[0, 1, 2].map((k) => <motion.span key={k} className="w-1 rounded-full bg-white" animate={{ height: [6, 18, 8, 14, 6] }} transition={{ repeat: Infinity, duration: 1.2, delay: k * 0.2 }} />)}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
        <div>
          <p className="mb-2 text-sm font-bold">Desligar depois de</p>
          <div className="grid grid-cols-4 gap-2">
            {TEMPOS.map((x) => (
              <button key={x.t} onClick={() => { setPref({ ...pref, min: x.m }); if (som.tocando && som.tipo) iniciar(som.tipo, x.m); }}
                className={cx("rounded-2xl border py-2.5 text-xs font-extrabold", pref.min === x.m ? "border-rosa-400 bg-rosa-t" : "border-linha bg-surface")}>{comEmoji(x.t)}</button>
            ))}
          </div>
          {som.tocando && som.fimEm && <p className="mt-2 text-center text-xs text-ink-soft">Desliga em {comEmoji(dur(Math.max(1, (som.fimEm - agora) / 6e4)))}</p>}
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <button onClick={() => (som.tocando ? parar() : iniciar(pref.tipo, pref.min))}
            className="flex items-center justify-center gap-2 rounded-full bg-btn py-4 text-lg font-extrabold text-btn-ink shadow-macia">
            {som.tocando ? <><Pause size={20} fill="currentColor" /> Parar</> : <><Play size={20} fill="currentColor" /> Tocar {comEmoji(SONS.find((s) => s.id === pref.tipo)?.nome.toLowerCase())}</>}
          </button>
          <button onClick={() => { setAberto(false); abrirLuz(); }} className="flex items-center gap-2 rounded-full bg-manteiga-t px-5 font-extrabold"><Lamp size={20} /> Luz</button>
        </div>
      </div>
    </Folha>
  );
}

/** Barrinha que aparece acima do menu enquanto um som toca. */
export function MiniPlayer() {
  const som = useSom();
  const agora = useAgora(15000);
  const s = SONS.find((x) => x.id === som.tipo);
  return createPortal(
    <AnimatePresence>
      {som.tocando && s && (
        <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
          className="fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-40 flex justify-center px-4">
          <div className="flex items-center gap-3 rounded-full bg-[#1c1a3d] py-2 pl-4 pr-2 text-sm text-white shadow-lg">
            <button onClick={abrirSons} className="flex items-center gap-2 font-bold"><span className="text-lg">{comEmoji(s.emoji)}</span>{comEmoji(s.nome)}{som.fimEm ? <span className="opacity-70">· {comEmoji(dur(Math.max(1, (som.fimEm - agora) / 6e4)))}</span> : null}</button>
            <button aria-label="Parar som" onClick={parar} className="grid h-8 w-8 place-items-center rounded-full bg-white/15"><Square size={13} fill="currentColor" /></button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

const CORES = [
  { id: "ambar", nome: "Âmbar", c: "#ff9a3c" },
  { id: "vermelho", nome: "Vermelha", c: "#ff4a26" },
  { id: "rosa", nome: "Rosada", c: "#ff8fa8" },
];

/** Luz noturna: tela quente e fraca para trocar fralda ou amamentar sem acender a luz. */
export function LuzNoturna() {
  const [aberta, setAberta] = useState(false);
  const [cfg, setCfg] = useLocal<{ cor: string; brilho: number }>("ac_luz", { cor: "ambar", brilho: 0.5 });
  const [ctrl, setCtrl] = useState(true);
  const lock = useRef<WakeLockSentinel | null>(null);
  const t = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => { const h = () => setAberta(true); window.addEventListener("ac-luz", h); return () => window.removeEventListener("ac-luz", h); }, []);
  useEffect(() => {
    if (!aberta) return;
    (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<WakeLockSentinel> } }).wakeLock?.request("screen").then((l) => (lock.current = l)).catch(() => {});
    return () => { lock.current?.release().catch(() => {}); lock.current = null; };
  }, [aberta]);
  const mostrar = () => { setCtrl(true); clearTimeout(t.current); t.current = setTimeout(() => setCtrl(false), 4000); };
  useEffect(() => { if (aberta) mostrar(); }, [aberta]);
  const cor = CORES.find((x) => x.id === cfg.cor) ?? CORES[0];
  return createPortal(
    <AnimatePresence>
      {aberta && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={mostrar}
          className="fixed inset-0 z-[80]" style={{ background: `radial-gradient(circle at 50% 45%, ${cor.c} 0%, ${cor.c}cc 45%, ${cor.c}88 100%)` }}>
          <div className="absolute inset-0 bg-black transition-opacity" style={{ opacity: 1 - cfg.brilho }} />
          <AnimatePresence>
            {ctrl && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} onClick={(e) => e.stopPropagation()}
                className="absolute inset-x-4 bottom-[calc(24px+env(safe-area-inset-bottom))] mx-auto max-w-[420px] rounded-[28px] bg-black/55 p-5 text-white backdrop-blur">
                <div className="flex items-center justify-between"><p className="font-bold">Luz noturna</p><button aria-label="Fechar luz" onClick={() => setAberta(false)} className="grid h-9 w-9 place-items-center rounded-full bg-white/15"><X size={18} /></button></div>
                <div className="mt-3 grid grid-cols-3 gap-2">{CORES.map((x) => <button key={x.id} onClick={() => setCfg({ ...cfg, cor: x.id })} className={cx("flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-bold", cfg.cor === x.id ? "border-white" : "border-white/20")}><span className="h-4 w-4 shrink-0 rounded-full" style={{ background: x.c }} />{comEmoji(x.nome)}</button>)}</div>
                <label className="mt-4 block text-sm font-bold">Brilho</label>
                <input type="range" min={0.08} max={1} step={0.02} value={cfg.brilho} onChange={(e) => setCfg({ ...cfg, brilho: +e.target.value })} className="faixa mt-3 w-full" style={{ ["--p" as string]: `${((cfg.brilho - 0.08) / 0.92) * 100}%` }} />
                <div className="mt-3 flex items-center justify-between text-xs opacity-80"><span>A tela fica acesa enquanto a luz estiver aberta.</span><button onClick={abrirSons} className="font-bold underline">Sons</button></div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
