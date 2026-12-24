import { motion } from "motion/react";
import { ls, hojeISO, hhmm } from "../lib/store";
import { noites } from "../lib/rotina";
import { comEmoji, Emoji } from "../lib/emoji";
import { useToast } from "../ui";
import { horaDeDormirHoje, min, hm, type Horarios } from "./metodo";
import { useDiario } from "./comum";
import { useState } from "react";

/** O bebê dormiu ontem bem antes do plano, sozinho: o app oferece começar o plano desse novo horário,
 *  em vez de continuar adiantando de 15 em 15 minutos a partir de uma hora que ele já deixou para trás. */
export function SaltoPlano({ nome }: { nome: string }) {
  const { ev } = useDiario();
  const toast = useToast();
  const [visto, setVisto] = useState(() => ls.get<string>("ac_salto_visto", "") === hojeISO());
  const h = ls.get<Horarios | null>("ac_horarios", null);
  const plano = horaDeDormirHoje(h);
  const agora = new Date();
  if (!h || !plano || visto || plano.chegou || agora.getHours() < 5 || agora.getHours() >= 18) return null;
  const ontem = noites(ev, 2, agora.getTime())[0]?.t;
  if (!ontem) return null;
  const tOntem = new Date(ontem).getHours() * 60 + new Date(ontem).getMinutes();
  if (tOntem < 17 * 60) return null;
  const hojePlano = min(plano.hora), alvo = min(h.alvo);
  if (tOntem > hojePlano - 30) return null;
  const novo = hm(Math.max(alvo, Math.round(tOntem / 15) * 15));
  if (min(novo) >= hojePlano) return null;
  const aceitar = () => {
    ls.set("ac_horarios", { ...h, dormeReal: novo, ajuste: hojeISO() });
    ls.set("ac_salto_visto", hojeISO()); setVisto(true);
    toast(`Combinado: hoje ${nome} dorme às ${novo}`);
  };
  const recusar = () => { ls.set("ac_salto_visto", hojeISO()); setVisto(true); };
  return (
    <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="relative mt-4 rounded-[24px] bg-gradient-to-br from-salvia-t to-azul-t p-4 ring-2 ring-salvia-400/40">
      <p className="flex items-center gap-2 font-extrabold"><Emoji e="🎉" className="!h-6 !w-6" />{comEmoji(`Ontem ${nome} dormiu às ${hhmm(ontem)}`)}</p>
      <p className="mt-1 text-[14px] text-ink-soft">Bem antes do plano ({plano.hora}). Se a noite foi boa, dá para pular etapas e começar hoje desse horário, em vez de ir de 15 em 15 minutos.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={recusar} className="rounded-full bg-surface py-3 text-sm font-extrabold text-ink-soft">Manter {plano.hora}</button>
        <button onClick={aceitar} className="rounded-full bg-gradient-to-r from-rosa-400 to-azul-400 py-3 text-sm font-extrabold text-white">Dormir às {novo}</button>
      </div>
    </motion.section>
  );
}
