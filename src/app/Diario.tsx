import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Clock, Undo2 } from "lucide-react";
import { Cabecalho, useDiario } from "./comum";
import { abrirMadrugada } from "./metodo";
import { dur, hhmm, ls, useAgora } from "../lib/store";
import { resumo24h, sessoes, sonoEntre } from "../lib/sono";
import { Botao, Cartao, cx, useToast } from "../ui";

export default function Diario() {
  const agora = useAgora(15000);
  const toast = useToast();
  const { ev, dorme, registrar, desfazer } = useDiario();
  const [manual, setManual] = useState(false);
  const [hora, setHora] = useState("");
  const nome = ls.get<{ nome: string } | null>("ac_bebe", null)?.nome ?? "O bebê";
  const ultimo = ev.at(-1);
  const r = resumo24h(ev);

  function tocar(t?: number) {
    const tipo = registrar(t);
    toast(tipo === "dorme" ? `${nome} dormiu às ${hhmm(t ?? Date.now())} 🌙` : `${nome} acordou às ${hhmm(t ?? Date.now())} ☀️`);
  }

  // Linha do tempo de hoje (00h–24h)
  const ini = new Date(agora); ini.setHours(0, 0, 0, 0);
  const a = ini.getTime(), b = a + 864e5;
  const blocos = sessoes(ev).filter(([i, f]) => f > a && i < b).map(([i, f]) => [Math.max(i, a), Math.min(f, b)] as const);

  const semana = Array.from({ length: 7 }, (_, k) => {
    const d = new Date(agora); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - k));
    const x = d.getTime();
    return { n: k === 6 ? "hoje" : ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"][d.getDay()], v: sonoEntre(ev, x, x + 864e5), hoje: k === 6 };
  });
  const max = Math.max(60, ...semana.map((s) => s.v));
  const hojeEv = ev.filter((x) => x.t >= a).reverse();

  return (
    <>
      <Cabecalho etiqueta="Diário do sono" titulo="Um toque e pronto" />
      <div className="space-y-4 px-4">
        <motion.button
          whileTap={{ scale: 0.97 }} onClick={() => tocar()}
          className={cx(
            "relative flex aspect-[1.45] w-full flex-col items-center justify-center overflow-hidden rounded-[36px] text-ameixa shadow-macia",
            dorme ? "bg-gradient-to-br from-lilas-200 via-[#ecd8f0] to-rosa-200" : "bg-gradient-to-br from-manteiga-200 via-[#fbe2c8] to-rosa-100",
          )}
        >
          <motion.div className={cx("mb-3 grid h-24 w-24 place-items-center rounded-full bg-white/70 text-5xl", dorme && "animate-respira")}>
            {dorme ? "☀️" : "🌙"}
          </motion.div>
          <span className="font-serif text-[1.8rem] font-semibold">{dorme ? `${nome} acordou` : `${nome} dormiu`}</span>
          <span className="mt-1 text-sm font-bold opacity-70">
            {ultimo ? `${dorme ? "dormindo" : "acordado"} há ${dur((agora - ultimo.t) / 6e4)} · desde ${hhmm(ultimo.t)}` : "toque quando pegar no sono"}
          </span>
        </motion.button>

        <button onClick={abrirMadrugada} className="flex w-full items-center justify-between rounded-[24px] bg-gradient-to-br from-[#5a4d72] to-[#7a5065] px-5 py-4 text-left text-[#fbeef1]">
          <span><span className="block text-xs font-extrabold uppercase tracking-wider opacity-70">Acordou de madrugada?</span><span className="font-serif text-lg font-semibold">Abrir o modo madrugada</span></span><span className="text-2xl">🌙</span>
        </button>
        <div className="flex gap-2">
          <Botao variante="contorno" className="flex-1 !py-2.5 text-sm" onClick={() => { setManual(!manual); setHora(hhmm(Date.now())); }}><Clock size={16} /> Foi em outro horário</Botao>
          <Botao variante="contorno" className="!py-2.5 text-sm" onClick={() => { if (ev.length) { desfazer(); toast("Último registro apagado"); } }}><Undo2 size={16} /> Desfazer</Botao>
        </div>
        <AnimatePresence>
          {manual && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <Cartao tom="rosa" className="flex items-end gap-3">
                <label className="flex-1 text-sm font-bold">Que horas foi?
                  <input type="time" value={hora} onChange={(e) => setHora(e.target.value)} className="mt-1 w-full rounded-2xl border-2 border-linha bg-surface px-4 text-lg" />
                </label>
                <Botao onClick={() => {
                  if (!hora) return;
                  const [h, m] = hora.split(":").map(Number); const d = new Date(); d.setHours(h, m, 0, 0);
                  if (d.getTime() > Date.now()) d.setDate(d.getDate() - 1);
                  if (ultimo && d.getTime() <= ultimo.t) { toast("Esse horário é antes do último registro"); return; }
                  tocar(d.getTime()); setManual(false);
                }}>Salvar</Botao>
              </Cartao>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-3 gap-3">
          {[["sono em 24h", r.total ? dur(r.total) : "–", "bg-azul-t"], ["sonecas", String(r.sonecas), "bg-salvia-t"], ["despertares 20h–5h", String(r.desp), "bg-lilas-t"]].map(([rot, v, bg]) => (
            <div key={rot} className={cx("rounded-3xl p-3 text-center", bg)}>
              <div className="font-serif text-2xl font-semibold">{v}</div>
              <div className="text-[11px] font-bold leading-tight text-ink-soft">{rot}</div>
            </div>
          ))}
        </div>

        <Cartao>
          <h3 className="text-lg font-semibold">Hoje</h3>
          <div className="relative mt-4 h-10 overflow-hidden rounded-full bg-manteiga-t">
            {blocos.map(([i, f], k) => (
              <motion.div key={k} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} style={{ left: `${((i - a) / 864e5) * 100}%`, width: `${Math.max(0.8, ((f - i) / 864e5) * 100)}%`, originX: 0 }}
                className="absolute inset-y-1 rounded-full bg-gradient-to-r from-lilas-400 to-rosa-400" />
            ))}
            <div className="absolute inset-y-0 w-0.5 bg-ink" style={{ left: `${((agora - a) / 864e5) * 100}%` }} />
          </div>
          <div className="mt-1.5 flex justify-between text-[10px] font-bold text-ink-mute"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>24h</span></div>
        </Cartao>

        <Cartao>
          <h3 className="text-lg font-semibold">Últimos 7 dias</h3>
          <div className="mt-4 flex h-32 items-end gap-2">
            {semana.map((s, k) => (
              <div key={k} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] font-bold">{s.v ? dur(s.v) : ""}</span>
                <motion.div initial={{ height: 0 }} animate={{ height: `${(s.v / max) * 78}%` }} transition={{ delay: k * 0.05 }}
                  className={cx("min-h-1 w-full rounded-t-xl rounded-b-md", s.hoje ? "bg-rosa-400" : "bg-azul-200")} />
                <span className="text-[10px] font-bold text-ink-mute">{s.n}</span>
              </div>
            ))}
          </div>
        </Cartao>

        <Cartao tom="rosa">
          <h3 className="text-lg font-semibold">Registros de hoje</h3>
          <ul className="mt-2 divide-y divide-linha">
            {hojeEv.length ? hojeEv.map((x, k) => (
              <li key={k} className="flex justify-between py-2.5"><span>{x.e === "dorme" ? "🌙 Dormiu" : "☀️ Acordou"}</span><b>{hhmm(x.t)}</b></li>
            )) : <li className="py-2 text-ink-soft">Nenhum registro hoje ainda.</li>}
          </ul>
        </Cartao>
        <p className="pb-2 text-center text-xs text-ink-mute">O diário fica salvo só neste celular.</p>
      </div>
    </>
  );
}
