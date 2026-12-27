import { comEmoji, Emoji } from "../lib/emoji";
import { trocarDono } from "../lib/conta";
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
        <Estrela key={i} className={`absolute h-4 w-4 animate-brilha ${p}`} cor={["#ffab8f", "#63b3f5", "#5fc79e", "#9b8cff"][i]} style={{ animationDelay: `${d}s` }} />
      ))}
      <Nuvem className="absolute bottom-2 left-4 w-56 animate-flutua drop-shadow-[0_12px_20px_rgba(108,92,231,.25)]" cor="#ffffff" />
      <Nuvem className="absolute bottom-10 right-0 w-24 animate-flutua [animation-delay:1.5s]" cor="#dcebff" />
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
    // Corrige o que o teclado costuma fazer: acento, espaço e letra maiúscula
    const limpo = email.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "").toLowerCase();
    if (limpo !== email) setEmail(limpo);
    if (!/^[^@]+@[^@]+\.[a-z]{2,}$/.test(limpo)) { setErro("Confira o e-mail: ele precisa ter @ e terminar com algo como .com ou .com.br."); return; }
    setCarregando(true);
    try {
      const r = await entrar(limpo);
      if (r.token) {
        await trocarDono(limpo);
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
    <div className="relative min-h-dvh overflow-hidden bg-fundo">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[55%] bg-gradient-to-b from-[#b4a8ff] via-[#a9c4ff] to-transparent noite:from-[#3b3480] noite:via-[#2b3a7a]" />
      <div className="relative mx-auto flex min-h-dvh max-w-[460px] flex-col px-5 pb-8 pt-[calc(28px+env(safe-area-inset-top))]">
        <div className="flex items-center gap-2.5 text-white">
          <Logo tamanho={40} />
          <span className="font-serif text-[1.5rem] leading-none">Aconchego</span>
        </div>
        <CeuIlustrado className="mx-auto mt-6 w-full max-w-[340px]" />
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative -mt-4 rounded-[32px] bg-surface p-6 shadow-[0_24px_50px_-24px_rgba(108,92,231,.55)]">
          <h1 className="text-[2rem] leading-[1.1]">A rotina do seu bebê, num lugar só <Emoji e="💗" /></h1>
          <p className="mt-2 text-[16px] leading-relaxed text-ink-soft">Entre com o e-mail que você usou na compra.</p>
          <form onSubmit={enviar} className="mt-5 space-y-3">
            <label className="flex items-center gap-3 rounded-2xl border-2 border-linha bg-surface-2 px-4 focus-within:border-rosa-300">
              <Mail className="text-ink-mute" size={20} strokeWidth={2} />
              <input
                type="text" required inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="seuemail@exemplo.com" className="w-full bg-transparent py-3.5 text-[17px] outline-none placeholder:text-ink-mute"
              />
            </label>
            <Botao type="submit" disabled={carregando} className="w-full text-[17px]">{carregando ? "Entrando…" : "Entrar"}</Botao>
            {erro && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl bg-rosa-t px-4 py-3 text-[15px] text-ink-soft">{erro}</motion.p>}
          </form>
        </motion.div>
        <p className="mt-auto flex gap-2 px-2 pt-6 text-[14px] leading-relaxed text-ink-mute"><Emoji e="⏱️" className="shrink-0" />Acabou de comprar? O acesso é liberado em até 2 minutos depois da aprovação do pagamento. No Pix, costuma ser na hora.</p>
      </div>
    </div>
  );
}
