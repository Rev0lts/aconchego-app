import { confirmar } from "../ui";
import { comEmoji, Emoji } from "../lib/emoji";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { Check, ChevronRight, CloudUpload, Download, ShieldAlert, X } from "lucide-react";
import type { Ctx } from "./AppMae";
import { useFoto } from "../lib/dados";
import { ehIphone, instalado, restaurarBackup, salvarBackup } from "../lib/backup";
import { ls, useLocal } from "../lib/store";
import { Botao, Cartao, Folha, cx, useToast } from "../ui";

/* ---------------- Instalar na tela inicial ---------------- */
let promptGuardado: { prompt: () => void; userChoice: Promise<unknown> } | null = null;
if (typeof window !== "undefined") window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); promptGuardado = e as unknown as typeof promptGuardado; });
export const abrirInstalar = () => window.dispatchEvent(new CustomEvent("ac-instalar"));

export function GuiaInstalar() {
  const [aberto, setAberto] = useState(false);
  useEffect(() => { const h = () => setAberto(true); window.addEventListener("ac-instalar", h); return () => window.removeEventListener("ac-instalar", h); }, []);
  const ua = navigator.userAgent, ios = ehIphone(), safari = ios && !/crios|fxios|edgios|instagram|fban|fbav/i.test(ua);
  return (
    <Folha aberta={aberto} fechar={() => setAberto(false)} titulo="Colocar na tela inicial">
      <div className="space-y-4">
        <p className="text-ink-soft">Assim o Aconchego abre como um app, funciona sem internet e{comEmoji(ios ? " o iPhone não apaga os seus registros e fotos." : " fica a um toque.")}</p>
        {instalado() ? <Cartao tom="salvia" className="font-bold">✓ Já está instalado neste celular.</Cartao> : ios ? (
          safari ? (
            <ol className="space-y-3">
              {["Toque no botão Compartilhar do Safari (o quadrado com a seta para cima), na barra de baixo.", "Role e toque em “Adicionar à Tela de Início”.", "Toque em “Adicionar”. Depois, abra o Aconchego pelo ícone novo."].map((t, i) => (
                <li key={i} className="flex gap-3 rounded-2xl bg-surface-2 p-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-rosa-400 font-extrabold text-white">{comEmoji(i + 1)}</span><span>{comEmoji(t)}</span></li>
              ))}
            </ol>
          ) : <Cartao tom="manteiga">No iPhone, a instalação só funciona pelo <b>Safari</b>. Copie o link do app e abra no Safari.</Cartao>
        ) : promptGuardado ? (
          <Botao className="w-full" onClick={async () => { promptGuardado!.prompt(); await promptGuardado!.userChoice; promptGuardado = null; setAberto(false); }}>Instalar o Aconchego</Botao>
        ) : (
          <ol className="space-y-3">
            {["No Chrome, toque nos três pontinhos ⋮ no canto de cima.", "Toque em “Instalar app” ou “Adicionar à tela inicial”.", "Confirme. O ícone do Aconchego aparece junto dos seus apps."].map((t, i) => (
              <li key={i} className="flex gap-3 rounded-2xl bg-surface-2 p-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-rosa-400 font-extrabold text-white">{comEmoji(i + 1)}</span><span>{comEmoji(t)}</span></li>
            ))}
          </ol>
        )}
      </div>
    </Folha>
  );
}

/* ---------------- Backup ---------------- */
export function CartaoBackup() {
  const [ult] = useLocal<number | null>("ac_ultimo_backup", null);
  const [ocupado, setOcupado] = useState(false);
  const arq = useRef<HTMLInputElement>(null);
  const toast = useToast();
  return (
    <Cartao className="space-y-3">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-azul-t text-azul-400"><CloudUpload size={22} /></span>
        <div>
          <p className="font-bold">Cópia de segurança</p>
          <p className="text-sm text-ink-soft">Seus registros e fotos ficam só neste celular. Salve uma cópia no Google Drive, no e-mail ou no WhatsApp para não perder nada se trocar de aparelho.</p>
          <p className="mt-1 text-xs font-bold text-ink-mute">{comEmoji(ult ? `Última cópia: ${new Date(ult).toLocaleDateString("pt-BR")}` : "Nenhuma cópia feita ainda")}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Botao disabled={ocupado} onClick={async () => { setOcupado(true); try { const r = await salvarBackup(); if (r !== "cancelado") toast("Cópia pronta 💾"); } catch { toast("Não deu para gerar a cópia"); } finally { setOcupado(false); } }}>{comEmoji(ocupado ? "Gerando…" : "Fazer cópia")}</Botao>
        <Botao variante="contorno" onClick={() => arq.current?.click()}><Download size={18} /> Restaurar</Botao>
      </div>
      <input ref={arq} type="file" accept="application/json,.json" className="hidden" onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
        if (!(await confirmar("Restaurar esta cópia? O que está no app agora será substituído pelo que estiver na cópia.", { ok: "Restaurar" }))) return;
        try { const r = await restaurarBackup(f); toast(`Restaurado: ${r.n} itens e ${r.f} fotos`); setTimeout(() => location.reload(), 900); }
        catch (err) { toast((err as Error).message || "Arquivo inválido"); }
      }} />
    </Cartao>
  );
}

/** Lembrete discreto quando a última cópia está velha. */
export function LembreteBackup() {
  const [ult] = useLocal<number | null>("ac_ultimo_backup", null);
  const [adiado, setAdiado] = useLocal<number>("ac_backup_adiado", 0);
  const [desde] = useLocal<number>("ac_desde", Date.now());
  useEffect(() => { if (!localStorage.getItem("ac_desde")) ls.set("ac_desde", Date.now()); }, []);
  const usoDias = (Date.now() - desde) / 864e5;
  const temDados = ls.get<unknown[]>("ac_regs", []).length + ls.get<unknown[]>("ac_diario", []).length > 0 || ls.get<unknown[]>("ac_docs", []).length > 0;
  const dias = ult ? (Date.now() - ult) / 864e5 : 999;
  if (!temDados || usoDias < 7 || dias < 14 || Date.now() - adiado < 3 * 864e5) return null;
  const nome = ls.get<{ nome?: string } | null>("ac_bebe", null)?.nome ?? "seu bebê";
  return (
    <Cartao tom="azul" className="flex items-center gap-3">
      <CloudUpload className="shrink-0 text-azul-400" />
      <p className="flex-1 text-sm">{ult ? <><b>Faz {Math.floor(dias)} dias da última cópia.</b> Salve de novo para não perder fotos e registros.</> : <><b>Você já tem {Math.floor(usoDias / 7) <= 1 ? "1 semana" : `${Math.floor(usoDias / 7)} semanas`} de memórias de {nome}.</b> Que tal guardar uma cópia? <Emoji e="💾" /></>}</p>
      <div className="flex flex-col items-end gap-1">
        <button onClick={() => salvarBackup()} className="rounded-full bg-surface px-3 py-1.5 text-xs font-extrabold">Salvar</button>
        <button onClick={() => setAdiado(Date.now())} className="text-[11px] font-bold text-ink-mute">depois</button>
      </div>
    </Cartao>
  );
}

/** Aviso forte no iPhone quando o app não está na tela inicial. */
export function AvisoIphone() {
  if (!ehIphone() || instalado()) return null;
  return (
    <button onClick={abrirInstalar} className="flex w-full items-center gap-3 rounded-[22px] border border-rosa-300 bg-rosa-t p-4 text-left">
      <ShieldAlert className="shrink-0 text-rosa-600" />
      <p className="flex-1 text-sm"><b>Coloque o app na tela inicial.</b> No iPhone, o Safari pode apagar os dados de sites que ficam dias sem uso. Instalado, isso não acontece.</p>
      <ChevronRight className="text-ink-mute" />
    </button>
  );
}

/* ---------------- Primeiros passos ---------------- */
export function PrimeirosPassos({ ctx }: { ctx: Ctx }) {
  const [ok, setOk] = useLocal("ac_passos_ok", false);
  const foto = useFoto("bebe");
  const navigate = useNavigate();
  useLocal("ac_regs", []); useLocal("ac_agenda", []); useLocal("ac_vac_sus", {}); useLocal("ac_ultimo_backup", null); useLocal("ac_sono_setup", 0); useLocal("ac_docs", []); useLocal("ac_mala", {}); useLocal("ac_vac_resposta", null);
  if (ok) return null;
  const gest = !!ctx.bebe?.gestante;
  const tem = (k: string) => { const v = ls.get<unknown>(k, null); return Array.isArray(v) ? v.length > 0 : v && typeof v === "object" ? Object.keys(v).length > 0 : !!v; };
  const passos = gest ? [
    { f: instalado(), t: "Colocar o app na tela inicial", acao: abrirInstalar },
    { f: tem("ac_agenda"), t: "Marcar a próxima consulta do pré-natal", acao: () => navigate("/app/agenda") },
    { f: tem("ac_docs"), t: "Fotografar um exame ou ultrassom", acao: () => navigate("/app/saude") },
    { f: tem("ac_mala"), t: "Começar a mala da maternidade", acao: () => navigate("/app/preparo") },
  ] : [
    { f: instalado(), t: "Colocar o app na tela inicial", acao: abrirInstalar },
    { f: !!foto, t: `Pôr uma foto de ${ctx.bebe?.nome}`, acao: () => navigate("/app/perfil") },
    ...(ctx.tem("sono") ? [{ f: ls.get<number>("ac_sono_setup", 0) >= 3, t: "Montar o plano de sono (1 min)", acao: () => navigate("/app/sono") }] : []),
    { f: tem("ac_vac_resposta") || tem("ac_vac_sus"), t: "Conferir as vacinas", acao: () => navigate("/app/saude") },
  ];
  const feitos = passos.filter((p) => p.f).length;
  if (feitos === passos.length) return null;
  return (
    <motion.div layout className="relative rounded-[28px] bg-gradient-to-br from-lilas-t to-azul-t p-5 text-ink">
      <button aria-label="Esconder" onClick={() => setOk(true)} className="absolute right-4 top-4 opacity-50"><X size={18} /></button>
      <p className="text-xs font-extrabold uppercase tracking-wider opacity-70">Primeiros passos · {comEmoji(feitos)} de {comEmoji(passos.length)}</p>
      <h3 className="mt-1 text-[1.4rem] leading-tight">Deixe o Aconchego pronto <Emoji e="✨" /></h3>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface/70"><motion.div className="h-full rounded-full bg-rosa-400" animate={{ width: `${(feitos / passos.length) * 100}%` }} /></div>
      <div className="mt-3 space-y-1.5">
        {passos.map((p) => (
          <button key={p.t} disabled={p.f} onClick={p.acao} className={cx("flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-bold", p.f ? "opacity-55" : "bg-surface/80")}>
            <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-full border-2", p.f ? "border-salvia-400 bg-salvia-400 text-white" : "border-rosa-300")}>{p.f && <Check size={13} strokeWidth={3.5} />}</span>
            <span className={cx("flex-1", p.f && "line-through")}>{comEmoji(p.t)}</span>
            {!p.f && <ChevronRight size={16} className="opacity-50" />}
          </button>
        ))}
      </div>
    </motion.div>
  );
}
