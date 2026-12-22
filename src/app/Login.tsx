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
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_80%_0%,#fbe1e5_0,transparent_55%),radial-gradient(ellipse_at_0%_100%,#e3f0f8_0,transparent_50%)] bg-fundo noite:bg-[radial-gradient(ellipse_at_80%_0%,#4e3a4a_0,transparent_55%),radial-gradient(ellipse_at_0%_100%,#36404f_0,transparent_50%)]">
      <div className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center px-6 pb-10 pt-[calc(24px+env(safe-area-inset-top))]">
        <div className="mb-4 flex items-center gap-3">
          <Logo tamanho={44} />
          <span className="font-serif text-2xl font-semibold">Aconchego</span>
        </div>
        <CeuIlustrado />
        <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-[2rem] font-semibold leading-tight">
          Bem-vinda, mamãe <Emoji e="💗" />
        </motion.h1>
        <p className="mb-6 mt-2 text-ink-soft">Digite o e-mail que você usou na compra para entrar no seu cantinho.</p>
        <form onSubmit={enviar} className="space-y-3">
          <label className="flex items-center gap-3 rounded-2xl border-2 border-linha bg-surface px-4 focus-within:border-rosa-400">
            <Mail className="text-ink-mute" size={20} />
            <input
              type="email" required inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="seuemail@exemplo.com" className="w-full bg-transparent py-4 text-lg outline-none placeholder:text-ink-mute"
            />
          </label>
          <Botao type="submit" disabled={carregando} className="w-full text-lg">{comEmoji(carregando ? "Entrando…" : "Entrar")}</Botao>
          {erro && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl bg-rosa-50 p-3 text-sm text-rosa-600">{comEmoji(erro)}</motion.p>}
        </form>
        <p className="mt-8 text-sm text-ink-mute">Acabou de comprar? O acesso é liberado em até 2 minutos depois da aprovação do pagamento. No Pix, costuma ser na hora.</p>
      </div>
    </div>
  );
}
