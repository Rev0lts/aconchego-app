import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Eye } from "lucide-react";
import type { Ctx } from "./AppMae";
import { Cabecalho, useDiario } from "./comum";
import { dur, hhmm, ls, useAgora } from "../lib/store";
import { idadeMeses, idadeTexto, janelaPara } from "../lib/sono";
import { Cartao } from "../ui";

export default function Janelas({ ctx }: { ctx: Ctx }) {
  const agora = useAgora(30000);
  const bebe = ctx.bebe!;
  const { ev, dorme } = useDiario();
  const ultAcorda = ev.filter((x) => x.e === "acorda").at(-1);
  const [acordou, setAcordou] = useState(() => (ultAcorda && !dorme ? hhmm(ultAcorda.t) : ""));
  useEffect(() => { if (ultAcorda && !dorme) setAcordou(hhmm(ultAcorda.t)); }, [ultAcorda?.t, dorme]);
  const meses = idadeMeses(bebe.nasc) ?? 0;
  const f = janelaPara(meses);

  let base: number | null = null;
  if (acordou) { const [h, m] = acordou.split(":").map(Number); const d = new Date(); d.setHours(h, m, 0, 0); base = d.getTime(); }
  const ini = base ? base + f.de * 6e4 : 0, fim = base ? base + f.a * 6e4 : 0;
  // escala da régua: do despertar até o fim da janela + 30min
  const total = base ? fim + 30 * 6e4 - base : 1;
  const pos = (t: number) => `${Math.min(100, Math.max(0, ((t - (base ?? 0)) / total) * 100))}%`;
  const status = !base ? "" : agora < ini ? `Faltam ${dur((ini - agora) / 6e4)} para a janela abrir` : agora <= fim ? "A janela está aberta: hora de preparar a soneca" : "Passou da janela: comece o ritual agora";

  return (
    <>
      <Cabecalho etiqueta="Janelas de sono" titulo="Próxima soneca" />
      <div className="space-y-4 px-4">
        <Cartao className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-rosa-100 text-2xl">👶</div>
          <div className="flex-1">
            <p className="font-bold">{bebe.nome} · {idadeTexto(bebe.nasc)}</p>
            <button className="text-sm font-bold text-rosa-600 underline" onClick={() => { if (confirm("Alterar o nome ou a data de nascimento?")) ls.del("ac_bebe"); }}>alterar dados</button>
          </div>
        </Cartao>

        <Cartao tom="rosa">
          <label className="block text-sm font-bold">{bebe.nome} acordou às
            <input type="time" value={acordou} onChange={(e) => setAcordou(e.target.value)} className="mt-1.5 w-full rounded-2xl border-2 border-linha bg-surface px-4 text-xl font-bold" />
          </label>
          {base ? (
            <div className="mt-6">
              <p className="text-center text-sm text-ink-soft">Prepare a próxima soneca entre</p>
              <p className="text-center font-serif text-[2.6rem] font-semibold leading-tight text-rosa-600 noite:text-rosa-300">{hhmm(ini)} <span className="text-2xl text-ink-mute">e</span> {hhmm(fim)}</p>
              <div className="relative mt-5 h-12">
                <div className="absolute inset-x-0 top-5 h-2 rounded-full bg-surface" />
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute top-3 h-6 rounded-full bg-gradient-to-r from-salvia-200 to-salvia-400" style={{ left: pos(ini), width: `calc(${pos(fim)} - ${pos(ini)})` }} />
                <div className="absolute -top-1 h-12 w-1 -translate-x-1/2 rounded-full bg-ink" style={{ left: pos(agora) }} />
                <span className="absolute -bottom-5 -translate-x-1/2 text-[10px] font-extrabold" style={{ left: pos(agora) }}>agora</span>
              </div>
              <p className="mt-7 text-center font-bold">{status}</p>
            </div>
          ) : <p className="mt-4 text-sm text-ink-soft">Informe o horário ou registre o despertar no Diário.</p>}
        </Cartao>

        <Cartao tom="azul">
          <h3 className="text-lg font-semibold">Referência para {f.rot}</h3>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[["acordado", `${dur(f.de)}–${dur(f.a)}`], ["sonecas", f.son], ["sono total", f.tot]].map(([r, v]) => (
              <div key={r} className="rounded-2xl bg-surface p-3"><div className="font-serif text-base font-semibold leading-tight">{v}</div><div className="mt-1 text-[11px] font-bold text-ink-soft">{r}</div></div>
            ))}
          </div>
        </Cartao>

        <Cartao tom="salvia" className="flex gap-3">
          <Eye className="shrink-0 text-salvia-400" />
          <div>
            <h3 className="font-semibold">Os sinais valem mais que o relógio</h3>
            <p className="mt-1 text-sm text-ink-soft">A janela é só um guia para você não perder o ponto. Bocejo, olhar parado, esfregar os olhos ou puxar a orelha? Pode começar o ritual, mesmo antes da hora.</p>
          </div>
        </Cartao>
      </div>
    </>
  );
}
