import { CampoData } from "../campos";
import { restaurarBackup } from "../lib/backup";
import { comEmoji, Emoji } from "../lib/emoji";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Baby, Cake } from "lucide-react";
import { ls, hojeISO } from "../lib/store";
import { idadeTexto } from "../lib/sono";
import { Botao, Logo, useToast } from "../ui";
import { gestacao } from "./Gestante";
import { CeuIlustrado } from "./Login";
import type { Sexo } from "../lib/genero";
import { cx } from "../ui";

/** Boas-vindas: personaliza o app com o nome e a idade do bebê. */
export default function Boas({ nomeMae }: { nomeMae: string }) {
  const toast = useToast();
  const [passo, setPasso] = useState(0);
  const [gest, setGest] = useState(false);
  const [nome, setNome] = useState("");
  const [sexo, setSexo] = useState<Sexo | undefined>(undefined);
  const [nasc, setNasc] = useState("");
  const [usarDum, setUsarDum] = useState(false);
  const primeiro = (nomeMae || "").split(" ")[0];
  const hoje = hojeISO();
  const somaDias = (iso: string, d: number) => { const x = new Date(iso + "T12:00:00"); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); };

  const concluir = () => ls.set("ac_bebe", gest ? { nome: nome.trim(), nasc, gestante: true, sexo } : { nome: nome.trim(), nasc, sexo });

  const telas = [
    <div key="0">
      <CeuIlustrado className="mx-auto mb-4 w-full max-w-[300px]" />
      <h1 className="text-[2.2rem] leading-[1.1]">{comEmoji(primeiro ? `Oi, ${primeiro}!` : "Oi!")} Que bom ter você aqui.</h1>
      <p className="mt-3 text-lg text-ink-soft">Em menos de um minuto, deixamos o Aconchego com a sua cara.</p>
      <div className="mt-8 grid gap-3">
        <Botao className="w-full text-lg" onClick={() => { setGest(false); setPasso(1); }}><Emoji e="👶" /> Meu bebê já nasceu</Botao>
        <Botao variante="claro" className="w-full text-lg" onClick={() => { setGest(true); setPasso(1); }}><Emoji e="🤰" /> Estou grávida</Botao>
      </div>
      <label className="mt-8 block cursor-pointer text-center text-[15px] font-bold text-rosa-600 underline underline-offset-4">
        Trocou de celular? Restaurar uma cópia de segurança
        <input type="file" accept="application/json,.json" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
          try { await restaurarBackup(f); window.location.reload(); }
          catch (err) { toast((err as Error).message || "Não foi possível ler esse arquivo."); }
        }} />
      </label>
    </div>,
    <div key="1">
      <h1 className="text-[2rem] leading-[1.12]">{comEmoji(gest ? "O bebê já tem nome?" : "Como se chama o seu bebê?")}</h1>
      {gest && <p className="mt-2 text-ink-soft">Se ainda não decidiram, pode deixar em branco.</p>}
      <input
        autoFocus value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome ou apelido"
        className="mt-6 w-full rounded-2xl border-2 border-linha bg-surface px-4 py-4 text-[20px] font-bold shadow-macia outline-none focus:border-rosa-300"
      />
      <p className="mt-6 font-bold">{gest ? "Já sabe se é menina ou menino?" : "É menina ou menino?"}</p>
      <SexoEscolha valor={sexo} mudar={setSexo} gest={gest} />
      <Botao className="mt-6 w-full text-lg" disabled={!gest && (!nome.trim() || !sexo)} onClick={() => setPasso(2)}>Continuar <ArrowRight size={20} /></Botao>
    </div>,
    gest ? (
      <div key="2g">
        <h1 className="text-[2rem] leading-[1.12]">{comEmoji(usarDum ? "Qual foi o 1º dia da sua última menstruação?" : "Qual é a data prevista do parto?")}</h1>
        <p className="mt-2 text-ink-soft">{comEmoji(usarDum ? "O app calcula a data prevista somando 40 semanas." : "Está no ultrassom ou na caderneta da gestante.")}</p>
        <div className="mt-6"><CampoData grande min={usarDum ? somaDias(hoje, -300) : somaDias(hoje, -21)} max={usarDum ? hoje : somaDias(hoje, 300)}
          value={usarDum ? (nasc ? somaDias(nasc, -280) : "") : nasc}
          onChange={(v) => setNasc(v ? (usarDum ? somaDias(v, 280) : v) : "")} /></div>
        <button onClick={() => { setUsarDum(!usarDum); setNasc(""); }} className="mt-3 text-sm font-bold text-rosa-600 underline">{comEmoji(usarDum ? "Sei a data prevista do parto" : "Não sei a data prevista")}</button>
        {nasc && <p className="mt-3 font-bold text-rosa-600">Você está com {comEmoji(gestacao(nasc).texto)} <Emoji e="💗" /></p>}
        <Botao className="mt-6 w-full text-lg" disabled={!nasc || gestacao(nasc).faltam < -21 || gestacao(nasc).faltam > 290} onClick={concluir}>Entrar no meu Aconchego <ArrowRight size={20} /></Botao>
      </div>
    ) : (
      <div key="2">
        <h1 className="text-[2rem] leading-[1.12]">Quando {comEmoji(nome.trim() || (sexo === "menina" ? "ela" : "ele"))} nasceu?</h1>
        <p className="mt-2 text-ink-soft">Com a idade, o app ajusta as janelas de sono, as vacinas e a fase certa.</p>
        <div className="mt-6"><CampoData grande value={nasc} max={hoje} min={somaDias(hoje, -1100)} onChange={setNasc} titulo="Data de nascimento" /></div>
        {nasc && <p className="mt-3 font-bold text-rosa-600">{comEmoji(idadeTexto(nasc).startsWith("nasceu") ? `${nome.trim()} nasceu hoje! 💗` : `${nome.trim()} tem ${idadeTexto(nasc)} 💗`)}</p>}
        <Botao className="mt-6 w-full text-lg" disabled={!nasc || nasc > hoje} onClick={concluir}>Entrar no meu Aconchego <ArrowRight size={20} /></Botao>
      </div>
    ),
  ];

  return (
    <div className="min-h-dvh bg-fundo">
      <div className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center px-6 pb-10 pt-[calc(24px+env(safe-area-inset-top))]">
        <div className="mb-6 flex items-center justify-between">
          <Logo tamanho={40} />
          <div className="flex items-center gap-1.5">
            {passo > 0 && <button onClick={() => setPasso(passo - 1)} className="mr-auto ml-3 text-sm font-bold text-ink-soft">Voltar</button>}
            {[0, 1, 2].map((i) => <div key={i} className={`h-2 rounded-full transition-all ${i <= passo ? "w-6 bg-rosa-400" : "w-2 bg-linha"}`} />)}
          </div>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={passo} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }}>
            {comEmoji(telas[passo])}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Menina, menino e, na gestação, "ainda não sei". */
export function SexoEscolha({ valor, mudar, gest }: { valor?: Sexo; mudar: (s: Sexo | undefined) => void; gest?: boolean }) {
  const ops: [Sexo | undefined, string, string][] = [["menina", "👧", "Menina"], ["menino", "👦", "Menino"], ...(gest ? [[undefined, "🤍", "Ainda não sei"] as [undefined, string, string]] : [])];
  return (
    <div className={cx("mt-3 grid gap-2", gest ? "grid-cols-3" : "grid-cols-2")}>
      {ops.map(([v, e, t]) => (
        <button key={t} type="button" onClick={() => mudar(v)}
          className={cx("flex flex-col items-center gap-1 rounded-[20px] py-3.5 text-[15px] font-extrabold shadow-macia transition-colors", valor === v && (v || gest) ? "bg-lilas-t ring-2 ring-rosa-300" : "bg-surface")}>
          <Emoji e={e} className="!h-8 !w-8" />{t}
        </button>
      ))}
    </div>
  );
}
