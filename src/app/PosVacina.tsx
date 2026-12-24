import { useEffect, useState } from "react";
import { Emoji } from "../lib/emoji";
import { Folha } from "../ui";

/** O que é comum depois da vacina e quando procurar atendimento. */
export const abrirPosVacina = () => window.dispatchEvent(new CustomEvent("ac-posvacina"));

const COMUM = [
  { e: "🌡️", t: "Febre baixa", d: "Costuma aparecer nas primeiras 24 a 48 horas. Em bebê com menos de 3 meses, qualquer febre de 37,8 °C ou mais deve ser avaliada pela pediatra." },
  { e: "🩹", t: "Dor, vermelhidão ou inchaço no local", d: "Normal nos primeiros dias. Compressa fria por alguns minutos alivia. Não massageie o local." },
  { e: "😢", t: "Mais choro e irritação", d: "Colo, mamada e aconchego ajudam. É passageiro." },
  { e: "😴", t: "Mais sono ou menos apetite", d: "Comum no dia da vacina. Ofereça o peito ou a mamadeira com mais frequência." },
  { e: "💩", t: "Fezes mais moles", d: "Pode acontecer depois da vacina contra rotavírus, que é dada pela boca." },
];
const PROCURAR = [
  "Febre de 39 °C ou mais, ou febre que dura mais de 48 horas",
  "Qualquer febre em bebê com menos de 3 meses",
  "Choro forte e sem parar por mais de 3 horas",
  "Moleza intensa, bebê muito difícil de acordar ou pálido",
  "Inchaço no rosto, manchas pelo corpo ou dificuldade para respirar",
  "Convulsão, vômitos repetidos ou sangue nas fezes",
];

export function PosVacina() {
  return (
    <div>
      <Emoji e="💉" className="!block !h-12 !w-12" />
      <h2 className="mt-2 text-[1.6rem] leading-[1.1]">Nas próximas 48 horas</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">Reações leves são comuns e mostram que o corpo está criando proteção. Veja o que esperar e quando procurar atendimento.</p>
      <p className="mt-4 px-1 text-[13px] font-extrabold text-ink-mute">É comum</p>
      <div className="mt-2 space-y-2">
        {COMUM.map((x) => (
          <div key={x.t} className="flex gap-3 rounded-[20px] bg-surface p-4 shadow-macia">
            <Emoji e={x.e} className="!h-7 !w-7 shrink-0" />
            <span><span className="block font-extrabold">{x.t}</span><span className="text-[14px] leading-snug text-ink-soft">{x.d}</span></span>
          </div>
        ))}
      </div>
      <p className="mt-5 px-1 text-[13px] font-extrabold text-[#e5484d]">Procure atendimento se aparecer</p>
      <div className="mt-2 space-y-2">
        {PROCURAR.map((t) => <p key={t} className="flex gap-3 rounded-[18px] bg-surface p-3.5 text-[14px] font-semibold leading-snug shadow-macia"><span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#e5484d]" />{t}</p>)}
      </div>
      <p className="mt-4 px-1 text-[13px] text-ink-mute">Antitérmico ou analgésico, só com a dose indicada pela pediatra. Em caso de dúvida, ligue para ela ou procure a unidade de saúde.</p>
    </div>
  );
}

export function PosVacinaHost() {
  const [aberto, setAberto] = useState(false);
  useEffect(() => { const h = () => setAberto(true); window.addEventListener("ac-posvacina", h); return () => window.removeEventListener("ac-posvacina", h); }, []);
  return <Folha aberta={aberto} fechar={() => setAberto(false)}>{aberto && <PosVacina />}</Folha>;
}
