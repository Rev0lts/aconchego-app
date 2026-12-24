import { comEmoji, Emoji } from "../lib/emoji";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Botao, Confete, Logo, cx } from "../ui";

export default function Obrigado() {
  const [so, setSo] = useState<"ios" | "and">(/android/i.test(navigator.userAgent) ? "and" : "ios");
  const [festa, setFesta] = useState(true);
  useEffect(() => {
    document.documentElement.classList.remove("noite");
    document.documentElement.classList.add("tema-app");
    const t = setTimeout(() => setFesta(false), 2600);
    return () => clearTimeout(t);
  }, []);
  const passos = {
    ios: ["Abra o app pelo Safari.", "Toque em Compartilhar (quadrado com seta para cima).", "Toque em Adicionar à Tela de Início e depois em Adicionar."],
    and: ["Abra o app pelo Chrome.", "Toque nos três pontinhos ⋮ no canto de cima.", "Toque em Instalar app ou Adicionar à tela inicial."],
  }[so];
  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_80%_0%,#eeeaff_0,transparent_55%)] bg-creme text-ameixa">
      <Confete ativo={festa} />
      <div className="mx-auto max-w-[520px] px-5 py-12">
        <Logo tamanho={64} />
        <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 text-4xl font-semibold">Compra aprovada! <Emoji e="💗" /></motion.h1>
        <p className="mt-2 text-lg text-ameixa-soft">Seu acesso ao Aconchego já está liberado. No cartão e no Pix costuma ser na hora; às vezes leva até 2 minutos.</p>
        {[
          <div key="1"><h2 className="text-xl font-semibold">1. Abra o app</h2><p className="mt-1 text-ameixa-soft">Entre com o <b>mesmo e-mail</b> que você usou na compra.</p><Botao href="/app" className="mt-4 w-full text-lg">Abrir o Aconchego <ArrowRight size={20} /></Botao></div>,
          <div key="2">
            <h2 className="text-xl font-semibold">2. Coloque na tela inicial</h2>
            <p className="mt-1 text-ameixa-soft">Assim ele abre como um aplicativo, até sem internet.</p>
            <div className="mt-4 flex gap-2">
              {(["ios", "and"] as const).map((s) => (
                <button key={s} onClick={() => setSo(s)} className={cx("flex-1 rounded-full border-2 py-2 font-extrabold", so === s ? "border-rosa-400 bg-rosa-50" : "border-[#ebe6f7]")}>{comEmoji(s === "ios" ? "iPhone" : "Android")}</button>
              ))}
            </div>
            <ol className="mt-4 space-y-2">{passos.map((p, i) => <li key={i} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-rosa-100 text-sm font-extrabold text-rosa-600">{comEmoji(i + 1)}</span>{comEmoji(p)}</li>)}</ol>
          </div>,
          <div key="3"><h2 className="text-xl font-semibold">3. Monte o plano de sono</h2><p className="mt-1 text-ameixa-soft">Na aba Sono, responda 4 perguntas rápidas e o app monta o plano do seu bebê. Depois é só registrar o dia no botão +.</p></div>,
        ].map((c, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 * i + 0.2 }}
            className="mt-5 rounded-[28px] bg-white p-6 shadow-[0_20px_40px_-28px_rgba(108,92,231,0.44)]">{comEmoji(c)}</motion.div>
        ))}
        <p className="mt-6 text-sm text-ameixa-soft">Guarde o link <b>/app</b>. Se o app disser que não encontrou sua compra, confira se digitou o mesmo e-mail e aguarde alguns minutos.</p>
      </div>
    </div>
  );
}
