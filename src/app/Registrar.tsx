import { CampoHora } from "../campos";
import { semanaGestacao } from "../lib/semanas";
import { comEmoji, Emoji } from "../lib/emoji";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useDiario } from "./comum";
import { useNotas, useRegistros, useRemedios } from "../lib/dados";
import { fotoPendente } from "./Saude";
import { dur, hhmm, ls, useAgora, useLocal } from "../lib/store";
import { idadeMeses } from "../lib/sono";
import { Botao, Campo, Folha, cx, inputCls, useToast } from "../ui";

export const abrirRegistro = (tipo?: string) => window.dispatchEvent(new CustomEvent("ac-registrar", { detail: tipo ?? null }));

const OPCOES = [
  { id: "sono", emoji: "😴", nome: "Sono", cor: "from-lilas-t to-rosa-t" },
  { id: "mamada", emoji: "🍼", nome: "Mamada", cor: "from-manteiga-t to-rosa-t" },
  { id: "fralda", emoji: "🧷", nome: "Fralda", cor: "from-azul-t to-salvia-t" },
  { id: "remedio", emoji: "💊", nome: "Remédio", cor: "from-rosa-t to-lilas-t" },
  { id: "temp", emoji: "🌡️", nome: "Temperatura", cor: "from-[#e5ddff] to-manteiga-t" },
  { id: "nota", emoji: "📝", nome: "Anotação", cor: "from-salvia-t to-azul-t" },
];

const OPCOES_GEST = [
  { id: "contracao", emoji: "⏱️", nome: "Contração", cor: "from-rosa-t to-lilas-t", ir: "/app/contracoes" },
  { id: "consulta", emoji: "🩺", nome: "Consulta", cor: "from-azul-t to-salvia-t", ir: "/app/agenda?novo=1" },
  { id: "exame", emoji: "🔬", nome: "Exame", cor: "from-lilas-t to-azul-t", ir: "/app/saude" },
  { id: "nota", emoji: "📝", nome: "Anotação", cor: "from-salvia-t to-azul-t" },
  { id: "remedio", emoji: "💊", nome: "Remédio", cor: "from-rosa-t to-lilas-t" },
  { id: "mala", emoji: "🧳", nome: "Mala", cor: "from-manteiga-t to-rosa-t", ir: "/app/preparo" },
];

/** Hora escolhida (padrão: agora) → timestamp de hoje (ou de ontem, se ficar no futuro). */
function quando(h: string) {
  const [a, b] = h.split(":").map(Number); const d = new Date(); d.setHours(a, b, 0, 0);
  if (d.getTime() > Date.now() + 60000) d.setDate(d.getDate() - 1);
  return d.getTime();
}

export default function Registrar({ nome, nasc, gestante = false }: { nome: string; nasc: string; gestante?: boolean }) {
  const navigate = useNavigate();
  const [aberto, setAberto] = useState(false);
  const [tipo, setTipo] = useState<string | null>(null);
  useEffect(() => {
    const h = (e: Event) => { setTipo((e as CustomEvent).detail); setAberto(true); };
    window.addEventListener("ac-registrar", h);
    return () => window.removeEventListener("ac-registrar", h);
  }, []);
  const fechar = () => { setAberto(false); setTimeout(() => setTipo(null), 300); };
  // Antes do 3º trimestre, contração e mala vão para o fim: primeiro vêm consulta e exame
  const semG = gestante ? semanaGestacao(nasc) : 0;
  const lista: { id: string; emoji: string; nome: string; cor: string; ir?: string }[] = gestante
    ? (semG >= 28 ? OPCOES_GEST : [...OPCOES_GEST.filter((o) => o.id !== "contracao" && o.id !== "mala"), ...OPCOES_GEST.filter((o) => o.id === "mala" || o.id === "contracao")])
    : OPCOES;
  const op = lista.find((o) => o.id === tipo);
  return (
    <Folha aberta={aberto} fechar={fechar}>
      <AnimatePresence mode="wait">
        {!tipo ? (
          <motion.div key="menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <h2 className="mb-1 text-2xl font-semibold">{comEmoji(gestante ? "Adicionar" : "Registrar")}</h2>
            <p className="mb-4 text-sm text-ink-soft">{comEmoji(gestante ? "O que você quer guardar?" : `O que aconteceu com ${nome}?`)}</p>
            <div className="grid grid-cols-3 gap-3">
              {lista.map((o) => (
                <motion.button key={o.id} whileTap={{ scale: 0.93 }} onClick={() => { if (o.ir) { fechar(); navigate(o.ir); } else setTipo(o.id); }}
                  className={cx("flex aspect-square flex-col items-center justify-center gap-1.5 rounded-[26px] bg-gradient-to-br text-ink", o.cor)}>
                  <span className="text-4xl">{comEmoji(o.emoji)}</span><span className="text-sm font-extrabold">{comEmoji(o.nome)}</span>
                </motion.button>
              ))}
            </div>
            <label className="mt-3 flex cursor-pointer items-center gap-3 rounded-[22px] bg-gradient-to-br from-azul-t to-salvia-t p-4">
              <Emoji e="📸" className="!h-9 !w-9" />
              <span className="flex-1"><span className="block font-extrabold">{gestante ? "Exame ou ultrassom" : "Receita ou exame"}</span><span className="text-[13px] text-ink-soft">Foto ou PDF, fica guardado na pasta de saúde</span></span>
              <input type="file" accept="image/*,application/pdf" className="hidden" onChange={async (e) => {
                const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
                fotoPendente.blob = f; fechar(); navigate("/app/saude");
              }} />
            </label>
          </motion.div>
        ) : (
          <motion.div key={tipo} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <button onClick={() => setTipo(null)} className="mb-2 flex items-center gap-1 text-sm font-bold text-ink-soft"><ArrowLeft size={16} /> Voltar</button>
            <h2 className="mb-4 flex items-center gap-2 text-2xl font-semibold"><span>{comEmoji(op?.emoji)}</span>{comEmoji(op?.nome)}</h2>
            {tipo === "sono" && <FormSono nome={nome} pronto={fechar} />}
            {tipo === "mamada" && <FormMamada pronto={fechar} />}
            {tipo === "fralda" && <FormFralda pronto={fechar} />}
            {tipo === "remedio" && <FormRemedio pronto={fechar} />}
            {tipo === "temp" && <FormTemp nasc={nasc} pronto={fechar} />}
            {tipo === "nota" && <FormNota pronto={fechar} quem={gestante ? "obstetra" : "pediatra"} />}
          </motion.div>
        )}
      </AnimatePresence>
    </Folha>
  );
}

function Hora({ v, set }: { v: string; set: (s: string) => void }) {
  return <Campo rot="Horário"><CampoHora value={v} onChange={set} /></Campo>;
}

function FormSono({ nome, pronto }: { nome: string; pronto: () => void }) {
  const { dorme, ev, registrar } = useDiario();
  const agora = useAgora(15000);
  const [h, setH] = useState(hhmm(Date.now()));
  const toast = useToast();
  const ult = ev.at(-1);
  return (
    <div className="space-y-4">
      <div className={cx("rounded-[26px] p-5 text-center text-ink", dorme ? "bg-gradient-to-br from-lilas-t to-rosa-t" : "bg-gradient-to-br from-manteiga-t to-rosa-t")}>
        <p className="text-sm font-bold opacity-70">{comEmoji(dorme ? "Dormindo há" : "Acordado há")}</p>
        <p className="font-serif text-4xl font-semibold">{comEmoji(ult ? dur((agora - ult.t) / 6e4) : "—")}</p>
        {ult && <p className="text-sm font-bold opacity-70">desde {comEmoji(hhmm(ult.t))}</p>}
      </div>
      <Hora v={h} set={setH} />
      <Botao className="w-full text-lg" onClick={() => {
        const t = quando(h);
        if (ult && t <= ult.t) { toast("Esse horário é antes do último registro"); return; }
        registrar(t); toast(dorme ? `${nome} acordou ☀️` : `${nome} dormiu 🌙`); pronto();
      }}>{comEmoji(dorme ? "☀️ Acordou" : "🌙 Dormiu")}</Botao>
    </div>
  );
}

function FormMamada({ pronto }: { pronto: () => void }) {
  const { add, regs } = useRegistros();
  const toast = useToast();
  const [atual, setAtual] = useLocal<{ lado: string; ini: number; primeiro?: string } | null>("ac_mamada_atual", null);
  const sugerido = ladoSugerido(regs);
  const agora = useAgora(1000);
  const [modo, setModo] = useState<"peito" | "mamadeira" | "comida">("peito");
  const [ml, setMl] = useState(120);
  const [h, setH] = useState(hhmm(Date.now()));
  const [txt, setTxt] = useState("");
  if (atual) {
    const s = Math.floor((agora - atual.ini) / 1000);
    return (
      <div className="space-y-4 text-center">
        <div className="rounded-[26px] bg-gradient-to-br from-manteiga-t to-rosa-t p-6 text-ink">
          <p className="font-bold opacity-70">Mamando no peito {atual.lado}</p>
          <p className="font-serif text-6xl font-semibold tabular-nums">{Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}</p>
          {atual.primeiro && atual.primeiro !== atual.lado && <p className="mt-1 text-[13px] font-bold opacity-60">começou pelo {atual.primeiro}</p>}
        </div>
        <button onClick={() => setAtual({ ...atual, primeiro: atual.primeiro ?? atual.lado, lado: atual.lado === "esquerdo" ? "direito" : "esquerdo" })} className="w-full rounded-full bg-surface py-3.5 text-[16px] font-extrabold shadow-macia">Trocar para o {atual.lado === "esquerdo" ? "direito" : "esquerdo"}</button>
        <Botao className="w-full text-lg" onClick={() => {
          add({ t: atual.ini, tipo: "mamada", dados: { modo: "peito", lado: atual.primeiro ?? atual.lado, fim: atual.lado, min: Math.max(1, Math.round(s / 60)) } });
          setAtual(null); toast("Mamada registrada 🍼"); pronto();
        }}>Terminar mamada</Botao>
        <button className="text-sm font-bold text-ink-mute underline" onClick={() => setAtual(null)}>Cancelar</button>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {(["peito", "mamadeira", "comida"] as const).map((m) => (
          <button key={m} onClick={() => setModo(m)} className={cx("rounded-2xl border py-3 font-extrabold capitalize", modo === m ? "border-rosa-400 bg-rosa-t" : "border-linha bg-surface")}>
            {comEmoji({ peito: "🤱 Peito", mamadeira: "🍼 Mamadeira", comida: "🥣 Comida" }[m])}
          </button>
        ))}
      </div>
      {modo === "peito" && (
        <>
          <p className="text-sm text-ink-soft">Toque no lado para começar o cronômetro.</p>
          <div className="grid grid-cols-2 gap-3">
            {["esquerdo", "direito"].map((l) => (
              <motion.button key={l} whileTap={{ scale: 0.95 }} onClick={() => setAtual({ lado: l, ini: Date.now() })}
                className={cx("relative flex flex-col items-center gap-1 rounded-[26px] pb-6 pt-7 text-ink", l === "esquerdo" ? "bg-gradient-to-br from-rosa-t to-manteiga-t" : "bg-gradient-to-br from-lilas-t to-azul-t", sugerido === l && "ring-2 ring-rosa-300")}>
                {sugerido === l && <span className="absolute -top-2.5 rounded-full bg-rosa-400 px-2.5 py-0.5 text-[11px] font-extrabold text-white noite:text-[#17142b]">⭐ comece por aqui</span>}
                <Emoji e="🤱" className="!h-9 !w-9" />
                <span className="font-serif text-[1.5rem] leading-none">{l === "esquerdo" ? "Esquerdo" : "Direito"}</span>
              </motion.button>
            ))}
          </div>
        </>
      )}
      {modo === "mamadeira" && (
        <>
          <Campo rot="Quantidade">
            <div className="flex items-center gap-3">
              <button onClick={() => setMl(Math.max(10, ml - 10))} className="h-12 w-12 rounded-full bg-surface text-2xl font-bold shadow-macia">−</button>
              <span className="flex-1 text-center font-serif text-4xl font-semibold">{comEmoji(ml)} ml</span>
              <button onClick={() => setMl(ml + 10)} className="h-12 w-12 rounded-full bg-surface text-2xl font-bold shadow-macia">+</button>
            </div>
          </Campo>
          <Hora v={h} set={setH} />
          <Botao className="w-full" onClick={() => { add({ t: quando(h), tipo: "mamada", dados: { modo: "mamadeira", ml } }); toast("Mamadeira registrada 🍼"); pronto(); }}>Salvar</Botao>
        </>
      )}
      {modo === "comida" && (
        <>
          <Campo rot="O que comeu?"><input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="Ex.: papinha de abóbora" className={inputCls} /></Campo>
          <Hora v={h} set={setH} />
          <Botao className="w-full" disabled={!txt.trim()} onClick={() => { add({ t: quando(h), tipo: "mamada", dados: { modo: "comida", txt } }); toast("Refeição registrada 🥣"); pronto(); }}>Salvar</Botao>
        </>
      )}
    </div>
  );
}

function FormFralda({ pronto }: { pronto: () => void }) {
  const { add } = useRegistros();
  const toast = useToast();
  const [h, setH] = useState(hhmm(Date.now()));
  return (
    <div className="space-y-4">
      <Hora v={h} set={setH} />
      <div className="grid grid-cols-3 gap-3">
        {[["xixi", "💧", "Xixi"], ["coco", "💩", "Cocô"], ["ambos", "💧💩", "Os dois"]].map(([v, e, n]) => (
          <motion.button key={v} whileTap={{ scale: 0.93 }} onClick={() => { add({ t: quando(h), tipo: "fralda", dados: { tipo: v } }); toast("Fralda registrada 🧷"); pronto(); }}
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-[26px] bg-gradient-to-br from-azul-t to-salvia-t text-ink">
            <span className="text-3xl">{comEmoji(e)}</span><span className="font-extrabold">{comEmoji(n)}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

function FormRemedio({ pronto }: { pronto: () => void }) {
  const { add } = useRegistros();
  const [rems] = useRemedios();
  const ativos = rems.filter((r) => r.ativo);
  const toast = useToast();
  const [nomeR, setNomeR] = useState(ativos[0]?.nome ?? "");
  const [dose, setDose] = useState(ativos[0]?.dose ?? "");
  const [h, setH] = useState(hhmm(Date.now()));
  return (
    <div className="space-y-4">
      {ativos.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {ativos.map((r) => (
            <button key={r.id} onClick={() => { setNomeR(r.nome); setDose(r.dose); }} className={cx("rounded-full border px-4 py-2 text-sm font-bold", nomeR === r.nome ? "border-rosa-400 bg-rosa-t" : "border-linha bg-surface")}><Emoji e="💊" /> {comEmoji(r.nome)}</button>
          ))}
        </div>
      )}
      <Campo rot="Remédio"><input value={nomeR} onChange={(e) => setNomeR(e.target.value)} placeholder="Nome do remédio" className={inputCls} /></Campo>
      <Campo rot="Dose"><input value={dose} onChange={(e) => setDose(e.target.value)} placeholder="Ex.: 3 gotas, 2,5 ml" className={inputCls} /></Campo>
      <Hora v={h} set={setH} />
      <p className="text-xs text-ink-mute">Siga sempre a dose da receita do pediatra.</p>
      <Botao className="w-full" disabled={!nomeR.trim()} onClick={() => { add({ t: quando(h), tipo: "remedio", dados: { nome: nomeR, dose } }); toast("Dose registrada 💊"); pronto(); }}>Registrar dose</Botao>
    </div>
  );
}

function FormTemp({ nasc, pronto }: { nasc: string; pronto: () => void }) {
  const { add } = useRegistros();
  const toast = useToast();
  const [c, setC] = useState(36.5);
  const [h, setH] = useState(hhmm(Date.now()));
  const meses = idadeMeses(nasc) ?? 12;
  const febre = c >= 37.8;
  return (
    <div className="space-y-4">
      <div className={cx("rounded-[26px] p-6 text-center text-ink", febre ? "bg-gradient-to-br from-[#ddd6ff] to-rosa-t" : "bg-gradient-to-br from-salvia-t to-azul-t")}>
        <div className="flex items-center justify-center gap-4">
          <button onClick={() => setC(+(c - 0.1).toFixed(1))} className="h-12 w-12 rounded-full bg-surface/80 text-2xl font-bold">−</button>
          <span className="font-serif text-5xl font-semibold tabular-nums">{comEmoji(c.toFixed(1).replace(".", ","))}°</span>
          <button onClick={() => setC(+(c + 0.1).toFixed(1))} className="h-12 w-12 rounded-full bg-surface/80 text-2xl font-bold">+</button>
        </div>
        <p className="mt-2 text-sm font-bold">{comEmoji(febre ? "Febre" : c >= 37.3 ? "Temperatura um pouco alta" : "Temperatura normal")}</p>
      </div>
      {febre && (
        <p className="rounded-2xl bg-manteiga-t p-4 text-sm">
          {meses < 3 ? <><b>Bebê com menos de 3 meses com febre: procure atendimento médico agora.</b></> : <>Siga a orientação do pediatra. Procure atendimento se a febre vier com prostração, dificuldade para respirar, manchas na pele ou se não baixar.</>}
        </p>
      )}
      <Hora v={h} set={setH} />
      <Botao className="w-full" onClick={() => { add({ t: quando(h), tipo: "temp", dados: { c } }); toast("Temperatura registrada 🌡️"); pronto(); }}>Salvar</Botao>
    </div>
  );
}

function FormNota({ pronto, quem = "pediatra" }: { pronto: () => void; quem?: string }) {
  const { add } = useNotas();
  const toast = useToast();
  const [txt, setTxt] = useState("");
  const [pergunta, setPergunta] = useState(false);
  return (
    <div className="space-y-4">
      <textarea autoFocus value={txt} onChange={(e) => setTxt(e.target.value)} rows={5} placeholder="Escreva aqui…" className={cx(inputCls, "resize-none")} />
      <button onClick={() => setPergunta(!pergunta)} className={cx("flex w-full items-center gap-3 rounded-2xl border p-4 text-left", pergunta ? "border-rosa-400 bg-rosa-t" : "border-linha bg-surface")}>
        <span className="text-2xl"><Emoji e="🩺" /></span>
        <span><span className="block font-bold">É uma dúvida para o {comEmoji(quem)}</span><span className="text-sm text-ink-soft">Fica na lista para levar à próxima consulta.</span></span>
      </button>
      <Botao className="w-full" disabled={!txt.trim()} onClick={() => { add({ texto: txt.trim(), pergunta }); ls.set("ac_ultima_nota", Date.now()); toast(pergunta ? "Dúvida guardada para a consulta 🩺" : "Anotação salva 📝"); pronto(); }}>Salvar</Botao>
    </div>
  );
}

/** Por qual peito começar: o lado em que terminou, se trocou; senão, o outro lado da última mamada. */
export function ladoSugerido(regs: { t: number; tipo: string; dados: Record<string, any> }[]): string | null {
  const u = [...regs].filter((r) => r.tipo === "mamada" && r.dados.modo === "peito").sort((a, b) => b.t - a.t)[0];
  if (!u) return null;
  const outro = (l: string) => (l === "esquerdo" ? "direito" : "esquerdo");
  return u.dados.fim && u.dados.fim !== u.dados.lado ? u.dados.fim : outro(u.dados.lado);
}
