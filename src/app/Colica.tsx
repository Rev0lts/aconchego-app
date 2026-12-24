import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Check, ChevronRight } from "lucide-react";
import { Emoji, comEmoji } from "../lib/emoji";
import { abrirSons } from "../lib/sons";
import { Folha, cx } from "../ui";

/** Choro e cólica: o que conferir primeiro, como acalmar e quando chamar a pediatra. */
const CONFERIR = [
  { e: "🍼", t: "Fome", d: "Mãozinha na boca, procura o peito, estala a língua. Ofereça a mamada." },
  { e: "🧷", t: "Fralda", d: "Fralda cheia ou assadura incomodam. Troque e confira a pele." },
  { e: "😴", t: "Sono passado do ponto", d: "Bebê muito cansado chora mais. Veja há quanto tempo está acordado na tela Início." },
  { e: "🌡️", t: "Frio ou calor", d: "Toque a nuca: suada é calor, gelada é frio. Mãos e pés frios são normais." },
  { e: "💨", t: "Gases ou desconforto", d: "Barriga dura, pernas encolhidas, rosto vermelho. Tente as técnicas abaixo." },
];

const ACALMAR = [
  { e: "🌯", t: "Enrolar no cueiro", d: "Braços junto ao corpo, quadril e pernas soltos. Pare de enrolar quando começar a tentar rolar." },
  { e: "🤫", t: "Som de shhh", d: "Um shhh contínuo, perto do ouvido, mais alto que o choro. O app tem esse som pronto.", sons: true },
  { e: "🫶", t: "Colo de barriga para baixo", d: "Só no colo e acordado: barriga apoiada no seu antebraço, a famosa posição do tigrinho. Para dormir, sempre de barriga para cima." },
  { e: "🎈", t: "Balanço suave", d: "Embalar devagar, andar pela casa, bola de pilates. Movimentos pequenos e ritmados." },
  { e: "🍼", t: "Sucção", d: "Peito ou chupeta acalmam muito, mesmo sem fome." },
  { e: "🔄", t: "Massagem e bicicletinha", d: "Massagem em círculos na barriga, no sentido do relógio, e as perninhas pedalando. Ajuda a soltar os gases." },
  { e: "🛁", t: "Banho morno", d: "Água morna e luz baixa costumam relaxar no fim da tarde." },
];

const ALERTA = [
  "Febre de 37,8 °C ou mais em bebê com menos de 3 meses",
  "Choro muito fraco, gemido ou choro agudo diferente do habitual",
  "Moleza, dificuldade para acordar ou para mamar",
  "Vômitos em jato, vômito verde ou sangue nas fezes",
  "Dificuldade para respirar, lábios arroxeados",
  "Moleira estufada ou choro que não para de jeito nenhum por mais de 3 horas",
];

export function Colica({ nome = "o bebê" }: { nome?: string }) {
  const [feito, setFeito] = useState<Record<string, boolean>>({});
  const [aba, setAba] = useState<"conferir" | "acalmar" | "alerta">("conferir");
  return (
    <div>
      <Emoji e="🤗" className="!block !h-12 !w-12" />
      <h2 className="mt-2 text-[1.7rem] leading-[1.1]">Choro e cólica</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
        Choro no fim da tarde é muito comum nos primeiros meses. Costuma piorar por volta de 6 semanas e melhorar entre 3 e 4 meses. Respire: você não está fazendo nada errado.
      </p>

      <div className="mt-4 flex gap-1 rounded-full bg-surface p-1 shadow-macia">
        {([["conferir", "1. Conferir"], ["acalmar", "2. Acalmar"], ["alerta", "3. Alerta"]] as const).map(([id, t]) => (
          <button key={id} type="button" onClick={() => setAba(id)} className={cx("relative flex-1 rounded-full py-2.5 text-[13px] font-extrabold", aba === id ? "text-white" : "text-ink-mute")}>
            {aba === id && <motion.span layoutId="aba-colica" className={cx("absolute inset-0 rounded-full", id === "alerta" ? "bg-[#e5484d]" : "bg-gradient-to-br from-[#a79bff] to-[#7f6ff0]")} />}
            <span className="relative">{t}</span>
          </button>
        ))}
      </div>

      {aba === "conferir" && (
        <div className="mt-4 space-y-2">
          <p className="px-1 text-[14px] font-bold text-ink-soft">Antes de tudo, descarte o básico. Toque no que já conferiu:</p>
          {CONFERIR.map((x) => (
            <button key={x.t} type="button" onClick={() => setFeito({ ...feito, [x.t]: !feito[x.t] })}
              className={cx("flex w-full items-start gap-3 rounded-[20px] p-4 text-left transition-colors", feito[x.t] ? "bg-salvia-t" : "bg-surface shadow-macia")}>
              <Emoji e={x.e} className="!h-7 !w-7 shrink-0" />
              <span className="flex-1"><span className="block font-extrabold">{x.t}</span><span className="text-[14px] leading-snug text-ink-soft">{x.d}</span></span>
              <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-full border-2", feito[x.t] ? "border-salvia-400 bg-salvia-400 text-white" : "border-linha")}>{feito[x.t] && <Check size={13} strokeWidth={3.5} />}</span>
            </button>
          ))}
          <button type="button" onClick={() => setAba("acalmar")} className="mt-2 flex w-full items-center justify-center gap-1 rounded-full bg-gradient-to-br from-[#a79bff] to-[#7f6ff0] py-3.5 text-[15px] font-extrabold text-white">
            Conferi, {nome} continua chorando <ChevronRight size={18} />
          </button>
        </div>
      )}

      {aba === "acalmar" && (
        <div className="mt-4 space-y-2">
          <p className="px-1 text-[14px] font-bold text-ink-soft">Tente uma de cada vez, por alguns minutos. Muitas vezes funciona juntar duas, como colo com shhh.</p>
          {ACALMAR.map((x) => (
            <div key={x.t} className="rounded-[20px] bg-surface p-4 shadow-macia">
              <p className="flex items-center gap-2 font-extrabold"><Emoji e={x.e} className="!h-6 !w-6" />{x.t}</p>
              <p className="mt-1 text-[14px] leading-snug text-ink-soft">{comEmoji(x.d)}</p>
              {x.sons && <button type="button" onClick={abrirSons} className="mt-2 rounded-full bg-lilas-t px-4 py-2 text-[13px] font-extrabold text-rosa-600">Tocar o shhh</button>}
            </div>
          ))}
          <div className="rounded-[20px] bg-manteiga-t p-4 text-[14px] leading-snug">
            <p className="font-extrabold">E você?</p>
            Se sentir que vai perder a paciência, coloque {nome} no berço, de barriga para cima, e saia do quarto por alguns minutos para respirar. Peça ajuda a alguém se puder. Nunca sacuda o bebê.
          </div>
        </div>
      )}

      {aba === "alerta" && (
        <div className="mt-4 space-y-2">
          <p className="px-1 text-[14px] font-bold text-ink-soft">Ligue para a pediatra ou procure atendimento se aparecer:</p>
          {ALERTA.map((t) => (
            <p key={t} className="flex gap-3 rounded-[18px] bg-surface p-3.5 text-[14px] font-semibold leading-snug shadow-macia"><span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#e5484d]" />{t}</p>
          ))}
          <p className="px-1 pt-1 text-[13px] text-ink-mute">Na dúvida, ligue. Este guia não substitui a avaliação da pediatra. Remédio para cólica, só com orientação dela.</p>
        </div>
      )}
    </div>
  );
}

export const abrirColica = () => window.dispatchEvent(new CustomEvent("ac-colica"));

/** Abre o guia de choro e cólica de qualquer tela. */
export function ColicaHost({ nome }: { nome: string }) {
  const [aberto, setAberto] = useState(false);
  useEffect(() => { const h = () => setAberto(true); window.addEventListener("ac-colica", h); return () => window.removeEventListener("ac-colica", h); }, []);
  return <Folha aberta={aberto} fechar={() => setAberto(false)}>{aberto && <Colica nome={nome} />}</Folha>;
}
