import { confirmar } from "../ui";
import { CampoData } from "../campos";
import { comEmoji } from "../lib/emoji";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Camera, Check, Lock, Plus, Share2, Trash2 } from "lucide-react";
import type { Ctx } from "./AppMae";
import { Cabecalho } from "./comum";
import { apagarFoto, avisarFoto, comprimir, salvarFoto, uid, useFoto, useMedidas, type Medida } from "../lib/dados";
import { compartilharCard, desenharCard, type DadosCard } from "../lib/card";
import { hojeISO, useLocal } from "../lib/store";
import { Botao, Campo, Folha, cx, inputCls, useToast } from "../ui";

export type Marco = { id: string; emoji: string; titulo: string; frase: string; faixa?: string; ate?: number };
export const MARCOS: Marco[] = [
  { id: "sorriso", emoji: "😊", titulo: "Primeiro sorriso", frase: "sorriu pra gente", faixa: "por volta de 1 a 2 meses", ate: 3 },
  { id: "cabeca", emoji: "💪", titulo: "Firmou a cabeça", frase: "firmou a cabecinha", faixa: "por volta de 2 a 4 meses", ate: 5 },
  { id: "risada", emoji: "😆", titulo: "Primeira gargalhada", frase: "deu a primeira gargalhada", faixa: "por volta de 3 a 4 meses", ate: 6 },
  { id: "pegou", emoji: "🧸", titulo: "Pegou um brinquedo", frase: "pegou o brinquedo sozinho", faixa: "por volta de 3 a 5 meses", ate: 6 },
  { id: "rolou", emoji: "🔄", titulo: "Rolou sozinho", frase: "rolou sozinho", faixa: "por volta de 4 a 6 meses", ate: 8 },
  { id: "papinha", emoji: "🥕", titulo: "Primeira papinha", frase: "provou a primeira papinha", faixa: "por volta de 6 meses", ate: 8 },
  { id: "sentou", emoji: "🪑", titulo: "Sentou sem apoio", frase: "sentou sem apoio", faixa: "por volta de 6 a 8 meses", ate: 10 },
  { id: "dente", emoji: "🦷", titulo: "Primeiro dentinho", frase: "ganhou o primeiro dentinho", faixa: "por volta de 6 a 10 meses", ate: 14 },
  { id: "engatinhou", emoji: "🐾", titulo: "Engatinhou", frase: "engatinhou", faixa: "por volta de 7 a 10 meses", ate: 13 },
  { id: "empe", emoji: "🧍", titulo: "Ficou em pé com apoio", frase: "ficou em pé segurando", faixa: "por volta de 8 a 10 meses", ate: 13 },
  { id: "tchau", emoji: "👋", titulo: "Deu tchauzinho", frase: "deu tchauzinho", faixa: "por volta de 9 a 12 meses", ate: 15 },
  { id: "palavra", emoji: "🗣️", titulo: "Primeira palavra", frase: "falou a primeira palavra", faixa: "por volta de 10 a 14 meses", ate: 18 },
  { id: "passos", emoji: "👣", titulo: "Primeiros passos", frase: "deu os primeiros passos", faixa: "por volta de 9 a 15 meses", ate: 18 },
];
export const PRIMEIRAS: Marco[] = [
  { id: "casa", emoji: "🏡", titulo: "Chegada em casa", frase: "chegou em casa" },
  { id: "banho", emoji: "🛁", titulo: "Primeiro banho", frase: "tomou o primeiro banho" },
  { id: "passeio", emoji: "🌳", titulo: "Primeiro passeio", frase: "fez o primeiro passeio" },
  { id: "avos", emoji: "👵", titulo: "Conheceu os avós", frase: "conheceu os avós" },
  { id: "praia", emoji: "🏖️", titulo: "Primeira vez na praia", frase: "conheceu o mar" },
  { id: "viagem", emoji: "🧳", titulo: "Primeira viagem", frase: "fez a primeira viagem" },
  { id: "cabelo", emoji: "✂️", titulo: "Primeiro corte de cabelo", frase: "cortou o cabelo pela primeira vez" },
  { id: "natal", emoji: "🎄", titulo: "Primeiro Natal", frase: "viveu o primeiro Natal" },
  { id: "niver", emoji: "🎂", titulo: "Primeiro aniversário", frase: "fez 1 aninho" },
];

type Registro = { data: string; nota?: string; foto?: boolean };
const meses = (nasc: string, data = hojeISO()) => {
  const a = new Date(nasc + "T12:00:00"), b = new Date(data + "T12:00:00");
  let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
  if (b.getDate() < a.getDate()) m--;
  return Math.max(0, m);
};
const idadeEm = (nasc: string, data: string) => {
  const m = meses(nasc, data);
  if (m >= 1) return m === 1 ? "com 1 mês" : `aos ${m} meses`;
  const d = Math.round((new Date(data + "T12:00:00").getTime() - new Date(nasc + "T12:00:00").getTime()) / 864e5);
  return d <= 0 ? "no dia em que nasceu" : d < 14 ? `com ${d} dia${d === 1 ? "" : "s"}` : `com ${Math.floor(d / 7)} semanas`;
};
const dataLonga = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
/** Dia do mesversário n (n meses depois do nascimento). */
export const diaMesversario = (nasc: string, n: number) => { const d = new Date(nasc + "T12:00:00"); d.setMonth(d.getMonth() + n); return d; };

export function useMemorias() {
  const [regs, setRegs] = useLocal<Record<string, Registro>>("ac_memorias", {});
  const [extras, setExtras] = useLocal<Marco[]>("ac_memorias_extra", []);
  return { regs, setRegs, extras, setExtras };
}

const ABAS = ["Mesversários", "Marcos", "Primeiras vezes"] as const;

export default function Memorias({ ctx }: { ctx: Ctx }) {
  const bebe = ctx.bebe!;
  const [aba, setAba] = useState<(typeof ABAS)[number]>("Mesversários");
  const { regs, extras, setExtras } = useMemorias();
  const [aberto, setAberto] = useState<{ tipo: "marco" | "mes"; m?: Marco; n?: number } | null>(null);
  const [novo, setNovo] = useState(false);
  const [novoTit, setNovoTit] = useState("");
  const idadeM = meses(bebe.nasc);
  const feitos = Object.keys(regs).filter((k) => !k.startsWith("mes-")).length;
  return (
    <>
      <Cabecalho etiqueta="Memórias" titulo={`As memórias de ${bebe.nome}`}>
        <p className="mt-1 text-sm text-ink-soft">{comEmoji(feitos)} momento{comEmoji(feitos === 1 ? "" : "s")} guardado{comEmoji(feitos === 1 ? "" : "s")}. Cada um vira um card bonito para compartilhar.</p>
      </Cabecalho>
      <div className="px-4">
        <div className="mb-4 flex rounded-full bg-surface-2 p-1">
          {ABAS.map((a) => (
            <button key={a} onClick={() => setAba(a)} className="relative flex-1 rounded-full py-2.5 text-sm font-extrabold">
              {aba === a && <motion.span layoutId="aba-mem" className="absolute inset-0 rounded-full bg-surface shadow-macia" />}
              <span className={cx("relative", aba === a ? "text-ink" : "text-ink-mute")}>{comEmoji(a)}</span>
            </button>
          ))}
        </div>

        {aba === "Mesversários" && (
          <div className="grid grid-cols-3 gap-2.5">
            {Array.from({ length: Math.max(12, Math.min(24, idadeM + 1)) }, (_, k) => k + 1).map((n) => {
              const liberado = n <= idadeM, reg = regs[`mes-${n}`];
              return (
                <motion.button key={n} whileTap={liberado ? { scale: 0.95 } : undefined} disabled={!liberado} onClick={() => setAberto({ tipo: "mes", n })}
                  className={cx("relative aspect-square overflow-hidden rounded-[22px] text-left", liberado ? "bg-gradient-to-br from-rosa-t to-lilas-t shadow-macia" : "bg-surface-2 opacity-60")}>
                  {reg?.foto && <MiniFoto id={`mes-${n}`} />}
                  <div className={cx("absolute inset-0 flex flex-col justify-end p-3", reg?.foto ? "bg-gradient-to-t from-black/60 to-transparent text-white" : "text-ink")}>
                    <p className="font-serif text-3xl font-semibold leading-none">{comEmoji(n)}</p>
                    <p className="text-xs font-bold">{comEmoji(n === 1 ? "mês" : "meses")}</p>
                  </div>
                  {!liberado && <Lock size={14} className="absolute right-3 top-3 text-ink-mute" />}
                  {liberado && !reg?.foto && <Camera size={16} className="absolute right-3 top-3 text-rosa-600" />}
                </motion.button>
              );
            })}
          </div>
        )}

        {(aba === "Marcos" || aba === "Primeiras vezes") && (
          <div className="space-y-2.5">
            {(aba === "Marcos" ? MARCOS : [...PRIMEIRAS, ...extras]).map((m) => {
              const r = regs[m.id];
              return (
                <motion.button key={m.id} whileTap={{ scale: 0.98 }} onClick={() => setAberto({ tipo: "marco", m })}
                  className={cx("flex w-full items-center gap-3 rounded-[22px] p-3 text-left", r ? "bg-salvia-t" : "bg-surface shadow-macia")}>
                  <span className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-surface-2 text-2xl">
                    {r?.foto ? <MiniFoto id={m.id} /> : m.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold leading-tight">{comEmoji(m.titulo)}</p>
                    <p className="text-xs text-ink-soft">{comEmoji(r ? `${dataLonga(r.data)} · ${idadeEm(bebe.nasc, r.data)}` : m.faixa ?? "Toque para guardar")}</p>
                  </div>
                  {r ? <span className="grid h-7 w-7 place-items-center rounded-full bg-salvia-400 text-white"><Check size={15} strokeWidth={3} /></span> : <Plus size={18} className="text-ink-mute" />}
                </motion.button>
              );
            })}
            {aba === "Marcos" && <p className="px-2 pt-1 text-xs text-ink-mute">As idades são aproximadas: cada bebê tem seu ritmo. Se algo preocupar, converse com o pediatra.</p>}
            {aba === "Primeiras vezes" && (
              <button onClick={() => setNovo(true)} className="flex w-full items-center justify-center gap-2 rounded-[22px] border-2 border-dashed border-linha p-4 font-bold text-rosa-600"><Plus size={18} /> Outra primeira vez</button>
            )}
          </div>
        )}
      </div>

      <Folha aberta={!!aberto} fechar={() => setAberto(null)}>
        {aberto && <Detalhe key={aberto.m?.id ?? aberto.n} ctx={ctx} alvo={aberto} fechar={() => setAberto(null)} />}
      </Folha>
      <Folha aberta={novo} fechar={() => setNovo(false)} titulo="Nova primeira vez">
        <div className="space-y-4">
          <Campo rot="O que aconteceu?"><input autoFocus value={novoTit} onChange={(e) => setNovoTit(e.target.value)} placeholder="Ex.: Primeira vez no zoológico" className={inputCls} /></Campo>
          <Botao className="w-full" disabled={!novoTit.trim()} onClick={() => {
            const m: Marco = { id: uid(), emoji: "⭐", titulo: novoTit.trim(), frase: novoTit.trim().replace(/^primeir[oa]s?\s/i, "") };
            setExtras([...extras, m]); setNovo(false); setNovoTit(""); setAberto({ tipo: "marco", m });
          }}>Continuar</Botao>
        </div>
      </Folha>
    </>
  );
}

function MiniFoto({ id }: { id: string }) {
  const u = useFoto(id);
  return u ? <img src={u} alt="" className="absolute inset-0 h-full w-full object-cover" /> : null;
}

function Detalhe({ ctx, alvo, fechar }: { ctx: Ctx; alvo: { tipo: "marco" | "mes"; m?: Marco; n?: number }; fechar: () => void }) {
  const bebe = ctx.bebe!;
  const { regs, setRegs, extras, setExtras } = useMemorias();
  const [medidas] = useMedidas();
  const chave = alvo.tipo === "mes" ? `mes-${alvo.n}` : alvo.m!.id;
  const r = regs[chave];
  const padrao = alvo.tipo === "mes" ? diaMesversario(bebe.nasc, alvo.n!).toISOString().slice(0, 10) : hojeISO();
  const [data, setData] = useState(r?.data ?? (padrao > hojeISO() ? hojeISO() : padrao));
  const [nota, setNota] = useState(r?.nota ?? "");
  const [preview, setPreview] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [gerando, setGerando] = useState(false);
  const arq = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const dadosCard = (): DadosCard => {
    if (alvo.tipo === "mes") {
      const n = alvo.n!;
      const ate = diaMesversario(bebe.nasc, n).toISOString().slice(0, 10);
      const med = [...medidas].filter((x: Medida) => x.data <= ate).sort((a, b) => a.data.localeCompare(b.data)).at(-1);
      const conq = MARCOS.filter((m) => regs[m.id] && regs[m.id].data <= ate && regs[m.id].data > diaMesversario(bebe.nasc, n - 1).toISOString().slice(0, 10)).map((m) => m.titulo.toLowerCase());
      return {
        fotoId: r?.foto ? chave : undefined, emoji: "🎂", kicker: "Mesversário", grande: { n: String(n), rot: n === 1 ? "mês" : "meses" },
        titulo: n === 12 ? `${bebe.nome} fez 1 aninho!` : `${bebe.nome} fez ${n} ${n === 1 ? "mês" : "meses"}`,
        sub: dataLonga(ate), nota: nota.trim() || (conq.length ? `Este mês: ${conq.join(", ")}` : undefined),
        extras: med ? [med.peso ? `${String(med.peso).replace(".", ",")} kg` : "", med.altura ? `${med.altura} cm` : ""].filter(Boolean) : undefined,
      };
    }
    const m = alvo.m!;
    return { fotoId: r?.foto ? chave : undefined, emoji: m.emoji, kicker: m.titulo, titulo: `${bebe.nome} ${m.frase}`, sub: `${idadeEm(bebe.nasc, data)} · ${dataLonga(data)}`, nota: nota.trim() || undefined };
  };

  useEffect(() => {
    if (!r) { setPreview(null); return; }
    let vivo = true, u = "";
    setGerando(true);
    desenharCard(dadosCard()).then((b) => { if (!vivo) return; u = URL.createObjectURL(b); setBlob(b); setPreview(u); }).finally(() => vivo && setGerando(false));
    return () => { vivo = false; if (u) URL.revokeObjectURL(u); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r?.data, r?.nota, r?.foto, chave]);

  const salvar = (extra: Partial<Registro> = {}) => setRegs({ ...regs, [chave]: { ...(r ?? {}), data, nota: nota.trim() || undefined, ...extra } });
  const titulo = alvo.tipo === "mes" ? `${alvo.n} ${alvo.n === 1 ? "mês" : "meses"}` : alvo.m!.titulo;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-rosa-t text-2xl">{comEmoji(alvo.tipo === "mes" ? "🎂" : alvo.m!.emoji)}</span>
        <div><p className="text-xs font-extrabold uppercase tracking-wider text-ink-soft">{comEmoji(alvo.tipo === "mes" ? "Mesversário" : r ? "Guardado" : "Novo momento")}</p><h2 className="text-2xl font-semibold leading-tight">{comEmoji(titulo)}</h2></div>
      </div>

      {r && (
        <div className="overflow-hidden rounded-[24px] bg-surface-2">
          {preview ? <img src={preview} alt="Card" className="w-full" /> : <div className="grid aspect-[4/5] place-items-center text-sm text-ink-soft">{comEmoji(gerando ? "Montando o card…" : "")}</div>}
        </div>
      )}

      <input ref={arq} type="file" accept="image/*" className="hidden" onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
        await salvarFoto(chave, await comprimir(f, 1400)); avisarFoto(chave); salvar({ foto: true }); toast("Foto guardada 📸");
      }} />
      {alvo.tipo === "marco" && <Campo rot="Quando foi?"><CampoData max={hojeISO()} min={bebe.nasc} value={data} onChange={setData} /></Campo>}
      <Campo rot="Uma frase para lembrar (opcional)"><input value={nota} onChange={(e) => setNota(e.target.value)} placeholder={alvo.tipo === "mes" ? "Ex.: Já dá risada com o cachorro" : "Ex.: Foi no colo da vovó"} className={inputCls} /></Campo>

      <div className="grid grid-cols-2 gap-2">
        <Botao variante="claro" onClick={() => arq.current?.click()}><Camera size={18} /> {comEmoji(r?.foto ? "Trocar foto" : "Pôr foto")}</Botao>
        <Botao variante={r ? "contorno" : "rosa"} onClick={() => { salvar(); toast(r ? "Atualizado 💗" : "Momento guardado 💗"); }}>{comEmoji(r ? "Atualizar" : "Guardar")}</Botao>
      </div>
      {r && blob && <Botao className="w-full text-lg" onClick={() => compartilharCard(blob, `${bebe.nome} ${titulo}`)}><Share2 size={20} /> Compartilhar card</Botao>}
      {r && (
        <button className="flex w-full items-center justify-center gap-1.5 text-sm font-bold text-rosa-600" onClick={async () => {
          if (!(await confirmar("Apagar este momento e a foto?"))) return;
          const { [chave]: _, ...resto } = regs; setRegs(resto); await apagarFoto(chave); avisarFoto(chave);
          if (alvo.tipo === "marco" && extras.some((x) => x.id === chave)) setExtras(extras.filter((x) => x.id !== chave));
          fechar();
        }}><Trash2 size={15} /> Apagar</button>
      )}
    </div>
  );
}
