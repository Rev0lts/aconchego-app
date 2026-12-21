import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Baby, Cake } from "lucide-react";
import { ls, hojeISO } from "../lib/store";
import { idadeTexto } from "../lib/sono";
import { Botao, Logo } from "../ui";
import { CeuIlustrado } from "./Login";

/** Boas-vindas: personaliza o app com o nome e a idade do bebê. */
export default function Boas({ nomeMae }: { nomeMae: string }) {
  const [passo, setPasso] = useState(0);
  const [nome, setNome] = useState("");
  const [nasc, setNasc] = useState("");
  const primeiro = (nomeMae || "").split(" ")[0];

  const concluir = () => ls.set("ac_bebe", { nome: nome.trim(), nasc });

  const telas = [
    <div key="0">
      <CeuIlustrado className="mb-2" />
      <h1 className="text-[2rem] font-semibold leading-tight">{primeiro ? `Oi, ${primeiro}!` : "Oi!"} Que bom ter você aqui.</h1>
      <p className="mt-3 text-lg text-ink-soft">Em menos de um minuto, deixamos o Aconchego com a cara do seu bebê.</p>
      <Botao className="mt-8 w-full text-lg" onClick={() => setPasso(1)}>Vamos lá <ArrowRight size={20} /></Botao>
    </div>,
    <div key="1">
      <div className="mb-6 grid h-16 w-16 place-items-center rounded-3xl bg-rosa-100 text-rosa-600"><Baby size={32} /></div>
      <h1 className="text-[1.9rem] font-semibold leading-tight">Como se chama o seu bebê?</h1>
      <input
        autoFocus value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome ou apelido"
        className="mt-6 w-full rounded-2xl border-2 border-linha bg-surface px-5 py-4 text-xl outline-none focus:border-rosa-400"
      />
      <Botao className="mt-6 w-full text-lg" disabled={!nome.trim()} onClick={() => setPasso(2)}>Continuar <ArrowRight size={20} /></Botao>
    </div>,
    <div key="2">
      <div className="mb-6 grid h-16 w-16 place-items-center rounded-3xl bg-azul-200 text-azul-400"><Cake size={30} /></div>
      <h1 className="text-[1.9rem] font-semibold leading-tight">Quando {nome.trim() || "ele"} nasceu?</h1>
      <p className="mt-2 text-ink-soft">Com a idade, o app ajusta as janelas de sono e mostra a fase certa.</p>
      <input
        type="date" value={nasc} max={hojeISO()} onChange={(e) => setNasc(e.target.value)}
        className="mt-6 w-full rounded-2xl border-2 border-linha bg-surface px-5 py-3 text-xl outline-none focus:border-rosa-400"
      />
      {nasc && <p className="mt-3 font-bold text-rosa-600">{nome.trim()} tem {idadeTexto(nasc)} 💗</p>}
      <Botao className="mt-6 w-full text-lg" disabled={!nasc} onClick={concluir}>Entrar no meu Aconchego <ArrowRight size={20} /></Botao>
    </div>,
  ];

  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_90%_0%,#fbe1e5_0,transparent_55%)] bg-fundo noite:bg-[radial-gradient(ellipse_at_90%_0%,#4e3a4a_0,transparent_55%)]">
      <div className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center px-6 pb-10 pt-[calc(24px+env(safe-area-inset-top))]">
        <div className="mb-6 flex items-center justify-between">
          <Logo tamanho={40} />
          <div className="flex gap-1.5">
            {[0, 1, 2].map((i) => <div key={i} className={`h-2 rounded-full transition-all ${i <= passo ? "w-6 bg-rosa-400" : "w-2 bg-linha"}`} />)}
          </div>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={passo} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }}>
            {telas[passo]}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
