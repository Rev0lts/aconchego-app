import { comEmoji, Emoji } from "../lib/emoji";
import { useState } from "react";
import { motion } from "motion/react";
import { Mail } from "lucide-react";
import { entrar } from "../lib/api";
import { Botao, Estrela, Logo, Lua, Nuvem } from "../ui";

export function CeuIlustrado({ className = "" }: { className?: string }) {
  return (
    <div className={`relative mx-auto h-44 w-full max-w-[300px] ${className}`}>
      <motion.div className="absolute right-10 top-2" animate={{ rotate: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 6 }}>
        <Lua className="h-20 w-20" />
      </motion.div>
      {[["left-6 top-6", 0], ["left-28 top-0", 0.8], ["right-2 top-24", 1.6], ["left-2 top-28", 2.2]].map(([p, d], i) => (
        <Estrela key={i} className={`absolute h-4 w-4 animate-brilha ${p}`} cor={["#e8909f", "#7fb0d1", "#8dbd9b", "#a797dc"][i]} style={{ animationDelay: `${d}s` }} />
      ))}
      <Nuvem className="absolute bottom-2 left-4 w-56 animate-flutua drop-shadow-[0_12px_20px_rgba(232,144,159,.25)]" cor="#fbe1e5" />
      <Nuvem className="absolute bottom-10 right-0 w-24 animate-flutua [animation-delay:1.5s]" cor="#e3f0f8" />
    </div>
  );
}

export default function Login({ aoEntrar }: { aoEntrar: (t: string) => void }) {
  const [email, setEmail] = useState(() => new URLSearchParams(location.search).get("email") ?? "");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setCarregando(true);
    try {
      const r = await entrar(email);
      if (r.token) {
        localStorage.setItem("ac_mae", JSON.stringify(r.nome || ""));
        aoEntrar(r.token);
        return;
      }
      setErro(
        r.erro === "sem_compra"
          ? "Não encontramos uma compra com esse e-mail. Confira se é o mesmo da compra. Se acabou de comprar, aguarde 2 minutos e tente de novo."
          : "Confira o e-mail digitado.",
      );
    } catch {
      setErro("Sem conexão. Verifique a internet e tente de novo.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="min-h-dvh bg-fundo">
      <div className="mx-auto flex min-h-dvh max-w-[460px] flex-col px-6 pb-10 pt-[calc(28px+env(safe-area-inset-top))]">
        <div className="flex items-center justify-between border-b border-ink pb-3">
          <span className="font-serif text-[1.7rem] leading-none">Aconchego</span>
          <span className="text-[13px] text-ink-mute">o app do bebê</span>
        </div>
        <div className="flex flex-1 flex-col justify-center py-10">
          <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-[3.4rem] leading-[0.95]">
            A rotina do seu bebê, num lugar só.
          </motion.h1>
          <p className="mt-5 text-[17px] leading-relaxed text-ink-soft">Entre com o e-mail que você usou na compra.</p>
          <form onSubmit={enviar} className="mt-8 space-y-3">
            <label className="flex items-center gap-3 border-b border-ink pb-1 focus-within:border-luz">
              <Mail className="text-ink-mute" size={20} strokeWidth={1.7} />
              <input
                type="email" required inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="seuemail@exemplo.com" className="w-full bg-transparent py-3 text-[19px] outline-none placeholder:text-ink-mute"
              />
            </label>
            <Botao type="submit" disabled={carregando} className="!mt-6 w-full text-[17px]">{carregando ? "Entrando…" : "Entrar"}</Botao>
            {erro && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-l-2 border-luz pl-3 text-[15px] text-ink-soft">{erro}</motion.p>}
          </form>
        </div>
        <p className="border-t border-linha pt-4 text-[14px] leading-relaxed text-ink-mute">Acabou de comprar? O acesso é liberado em até 2 minutos depois da aprovação do pagamento. No Pix, costuma ser na hora.</p>
      </div>
    </div>
  );
}
