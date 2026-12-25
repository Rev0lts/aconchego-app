import { confirmar } from "../ui";
import { CampoData, CampoHora, Escolha } from "../campos";
import { comEmoji, Emoji } from "../lib/emoji";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BellRing, CalendarPlus, Check, ChevronLeft, ChevronRight, MapPin, Plus, Share2, Trash2 } from "lucide-react";
import type { Ctx } from "./AppMae";
import { Cabecalho } from "./comum";
import { DIAS_SEM, MESES, TIPOS_EVENTO, dataBonita, isoDe, ocorreEm, uid, useAgenda, useNotas, type Evento, type TipoEvento } from "../lib/dados";
import { baixarICS, linkGoogle } from "../lib/ics";
import { hojeISO } from "../lib/store";
import { Botao, Campo, Cartao, Folha, cx, inputCls, useToast } from "../ui";
import { BotaoResumo } from "./Saude";

const ABAS = ["Calendário", "Anotações", "Dúvidas"] as const;

const isoLocal = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function Agenda({ ctx }: { ctx: Ctx }) {
  const [aba, setAba] = useState<(typeof ABAS)[number]>("Calendário");
  const gest = !!ctx.bebe?.gestante;
  const nome = gest ? "você" : ctx.bebe?.nome ?? "bebê";
  return (
    <>
      <Cabecalho etiqueta={gest ? "Pré-natal" : "Agendinha"} titulo={gest ? "Minha agenda" : `A agenda de ${nome}`} />
      <div className="px-4">
        <div className="mb-4 flex rounded-full bg-surface-2 p-1">
          {ABAS.map((a) => (
            <button key={a} onClick={() => setAba(a)} className="relative flex-1 rounded-full py-2.5 text-sm font-extrabold">
              {aba === a && <motion.span layoutId="aba-agenda" className="absolute inset-0 rounded-full bg-surface shadow-macia" />}
              <span className={cx("relative", aba === a ? "text-ink" : "text-ink-mute")}>{comEmoji(a)}</span>
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={aba} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            {aba === "Calendário" && <Calendario nome={gest ? "pré-natal" : nome} novo={new URLSearchParams(location.search).get("novo") === "1"} gest={gest} />}
            {aba === "Anotações" && <Notas pergunta={false} />}
            {aba === "Dúvidas" && <Notas pergunta nomeBebe={nome} quem={gest ? "obstetra" : "pediatra"} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </>
  );
}

/* ---------------- Calendário ---------------- */
function Calendario({ nome, novo: abrirNovo = false, gest = false }: { nome: string; novo?: boolean; gest?: boolean }) {
  const { eventos, salvar, remover } = useAgenda();
  const [mes, setMes] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const [dia, setDia] = useState(hojeISO());
  const [form, setForm] = useState<Evento | null>(null);
  const [detalhe, setDetalhe] = useState<Evento | null>(null);
  const toast = useToast();

  const celulas = useMemo(() => {
    const ini = new Date(mes); ini.setDate(1 - ini.getDay());
    return Array.from({ length: 42 }, (_, k) => { const d = new Date(ini); d.setDate(ini.getDate() + k); return d; });
  }, [mes]);
  const doDia = eventos.filter((e) => ocorreEm(e, dia));
  // Hoje, a próxima hora cheia. Depois das 20h (ou antes das 7h) ninguém marca consulta: sugere amanhã às 09:00.
  const sugestao = () => {
    const d = new Date(), h = d.getHours();
    if (dia !== hojeISO()) return { data: dia, hora: "09:00" };
    if (h >= 20) { const am = new Date(d); am.setDate(am.getDate() + 1); return { data: isoLocal(am), hora: "09:00" }; }
    if (h < 7) return { data: dia, hora: "09:00" };
    return { data: dia, hora: `${String(h + 1).padStart(2, "0")}:00` };
  };
  const novo = (): Evento => ({ id: uid(), tipo: "consulta", titulo: "", ...sugestao(), lembrete: 60, repetir: "nao" });
  useEffect(() => { if (abrirNovo) { setForm(novo()); history.replaceState(null, "", "/app/agenda"); } }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4">
      <Cartao className="!p-4">
        <div className="mb-3 flex items-center justify-between">
          <button aria-label="Mês anterior" onClick={() => { const d = new Date(mes); d.setMonth(d.getMonth() - 1); setMes(d); }} className="grid h-9 w-9 place-items-center rounded-full bg-surface-2"><ChevronLeft size={18} /></button>
          <p className="font-serif text-lg font-semibold capitalize">{comEmoji(MESES[mes.getMonth()])} {comEmoji(mes.getFullYear())}</p>
          <button aria-label="Próximo mês" onClick={() => { const d = new Date(mes); d.setMonth(d.getMonth() + 1); setMes(d); }} className="grid h-9 w-9 place-items-center rounded-full bg-surface-2"><ChevronRight size={18} /></button>
        </div>
        <div className="grid grid-cols-7 text-center text-[11px] font-extrabold uppercase text-ink-mute">{DIAS_SEM.map((d) => <span key={d}>{comEmoji(d)}</span>)}</div>
        <div className="mt-1 grid grid-cols-7 gap-y-1">
          {celulas.map((d) => {
            const iso = isoDe(d), fora = d.getMonth() !== mes.getMonth(), sel = iso === dia, hoje = iso === hojeISO();
            const tipos = [...new Set(eventos.filter((e) => e.repetir !== "diario" && ocorreEm(e, iso)).map((e) => e.tipo))].slice(0, 3);
            return (
              <button key={iso} onClick={() => setDia(iso)} className="flex flex-col items-center py-1">
                <span className={cx("grid h-9 w-9 place-items-center rounded-full text-sm font-bold transition-colors", sel ? "bg-rosa-400 text-white" : hoje ? "bg-rosa-t text-ink" : fora ? "text-ink-mute/50" : "")}>{comEmoji(d.getDate())}</span>
                <span className="mt-0.5 flex h-1.5 gap-0.5">
                  {tipos.map((t) => <span key={t} className={cx("h-1.5 w-1.5 rounded-full", { consulta: "bg-azul-400", vacina: "bg-salvia-400", exame: "bg-lilas-400", remedio: "bg-rosa-400", outro: "bg-manteiga-400" }[t])} />)}
                </span>
              </button>
            );
          })}
        </div>
      </Cartao>

      <div className="flex items-center justify-between px-1">
        <h3 className="text-lg font-semibold">{comEmoji(dataBonita(dia))}</h3>
        <Botao className="!px-4 !py-2 text-sm" onClick={() => setForm(novo())}><Plus size={16} /> Novo</Botao>
      </div>
      {doDia.length ? (
        <div className="space-y-2.5">
          {doDia.map((e) => (
            <motion.button key={e.id} layout whileTap={{ scale: 0.98 }} onClick={() => setDetalhe(e)} className={cx("flex w-full items-center gap-3 rounded-[22px] p-4 text-left", TIPOS_EVENTO[e.tipo].cor, e.feito && "opacity-60")}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface text-2xl">{comEmoji(TIPOS_EVENTO[e.tipo].emoji)}</span>
              <div className="min-w-0 flex-1">
                <p className={cx("truncate font-bold", e.feito && "line-through")}>{comEmoji(e.titulo)}</p>
                <p className="truncate text-sm text-ink-soft">{comEmoji(e.hora)}{comEmoji(e.local ? ` · ${e.local}` : "")}{comEmoji(e.repetir && e.repetir !== "nao" ? ` · ${{ diario: "todo dia", semanal: "toda semana", mensal: "todo mês" }[e.repetir]}` : "")}</p>
              </div>
              {e.lembrete > 0 && <BellRing size={16} className="text-ink-mute" />}
            </motion.button>
          ))}
        </div>
      ) : (
        <div className="rounded-[26px] border-2 border-dashed border-linha p-6 text-center text-ink-soft">
          <p className="text-3xl"><Emoji e="🗓️" /></p>
          <p className="mt-1">Nada marcado neste dia.</p>
          <button onClick={() => setForm(novo())} className="mt-2 font-bold text-rosa-600 underline">Adicionar consulta, vacina ou lembrete</button>
        </div>
      )}

      <FormEvento gest={gest} ev={form} fechar={() => setForm(null)} salvar={(e) => { salvar(e); setForm(null); setDia(e.data); setDetalhe(e); toast("Compromisso salvo 🗓️"); }} />
      <Folha aberta={!!detalhe} fechar={() => setDetalhe(null)}>
        {detalhe && (
          <div className="space-y-4">
            <div className={cx("flex items-center gap-4 rounded-[26px] p-5", TIPOS_EVENTO[detalhe.tipo].cor)}>
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-surface text-3xl">{comEmoji(TIPOS_EVENTO[detalhe.tipo].emoji)}</span>
              <div><p className="text-xs font-extrabold uppercase tracking-wider text-ink-soft">{comEmoji(TIPOS_EVENTO[detalhe.tipo].nome)}</p><p className="text-xl font-semibold leading-tight">{comEmoji(detalhe.titulo)}</p></div>
            </div>
            <div className="space-y-1.5 px-1 text-sm">
              <p><Emoji e="📅" /> {comEmoji(dataBonita(detalhe.data))} às {comEmoji(detalhe.hora)}</p>
              {detalhe.local && <p className="flex items-center gap-1.5"><MapPin size={14} /> {comEmoji(detalhe.local)}</p>}
              {detalhe.notas && <p data-texto-livre className="whitespace-pre-wrap rounded-2xl bg-surface-2 p-3">{comEmoji(detalhe.notas)}</p>}
            </div>
            <div className="rounded-[24px] bg-lilas-t p-4">
              <p className="font-bold"><Emoji e="⏰" /> Receber o lembrete no celular</p>
              <p className="mt-1 text-sm text-ink-soft">Adicione ao calendário do seu celular e o celular avisa {comEmoji(detalhe.lembrete ? `${detalhe.lembrete >= 1440 ? `${detalhe.lembrete / 1440} dia antes` : `${detalhe.lembrete >= 60 ? `${detalhe.lembrete / 60}h` : `${detalhe.lembrete} min`} antes`}` : "na hora")}, mesmo com o app fechado.</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Botao variante="claro" className="!py-3 text-sm" onClick={() => baixarICS(detalhe, nome)}><CalendarPlus size={16} /> iPhone / outros</Botao>
                <Botao variante="claro" className="!py-3 text-sm" href={linkGoogle(detalhe, nome)} alvo="_blank">Google Agenda</Botao>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Botao variante="contorno" className="!px-2 !py-3 text-sm" onClick={() => { const e = { ...detalhe, feito: !detalhe.feito }; salvar(e); setDetalhe(e); }}><Check size={16} /> {comEmoji(detalhe.feito ? "Desfazer" : "Feito")}</Botao>
              <Botao variante="contorno" className="!px-2 !py-3 text-sm" onClick={() => { setForm(detalhe); setDetalhe(null); }}>Editar</Botao>
              <Botao variante="contorno" className="!px-2 !py-3 text-sm text-rosa-600" onClick={async () => { if (await confirmar("Excluir este compromisso?")) { remover(detalhe.id); setDetalhe(null); } }}><Trash2 size={16} /></Botao>
            </div>
          </div>
        )}
      </Folha>
    </div>
  );
}

function FormEvento({ ev, fechar, salvar, gest = false }: { ev: Evento | null; fechar: () => void; salvar: (e: Evento) => void; gest?: boolean }) {
  const [e, setE] = useState<Evento | null>(ev);
  const [ultimo, setUltimo] = useState<Evento | null>(null);
  if (ev !== ultimo) { setUltimo(ev); setE(ev); }
  const up = (d: Partial<Evento>) => setE((x) => (x ? { ...x, ...d } : x));
  return (
    <Folha aberta={!!ev} fechar={fechar} titulo={ev?.titulo ? "Editar compromisso" : "Novo compromisso"}>
      {e && (
        <div className="space-y-4">
          <div className="grid grid-cols-5 gap-2">
            {(Object.keys(TIPOS_EVENTO) as TipoEvento[]).map((t) => (
              <button key={t} onClick={() => up({ tipo: t, repetir: t === "remedio" ? "diario" : e.repetir })}
                className={cx("flex flex-col items-center gap-1 rounded-2xl border py-2.5", e.tipo === t ? "border-rosa-400 bg-rosa-t" : "border-linha bg-surface")}>
                <span className="text-2xl">{comEmoji(TIPOS_EVENTO[t].emoji)}</span><span className="text-[10px] font-extrabold">{comEmoji(TIPOS_EVENTO[t].nome)}</span>
              </button>
            ))}
          </div>
          <Campo rot="O quê?"><input autoFocus value={e.titulo} onChange={(x) => up({ titulo: x.target.value })} placeholder={gest ? { consulta: "Pré-natal, Dr. Paulo", vacina: "Vacina dTpa", exame: "Ultrassom morfológico", remedio: "Ácido fólico", outro: "Visita à maternidade" }[e.tipo] : { consulta: "Pediatra, Dra. Ana", vacina: "Vacina dos 6 meses", exame: "Ultrassom", remedio: "Vitamina D", outro: "Teste do pezinho" }[e.tipo]} className={inputCls} /></Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo rot="Dia"><CampoData curto value={e.data} onChange={(v) => up({ data: v })} className="gap-2 px-3" /></Campo>
            <Campo rot="Hora"><CampoHora value={e.hora} onChange={(v) => up({ hora: v })} className="gap-2 px-3" /></Campo>
          </div>
          {e.tipo !== "remedio" && <Campo rot="Local (opcional)"><input value={e.local ?? ""} onChange={(x) => up({ local: x.target.value })} placeholder="Clínica, endereço" className={inputCls} /></Campo>}
          <div className="grid grid-cols-2 gap-3">
            <Campo rot="Lembrete">
              <Escolha titulo="Lembrete" value={e.lembrete} onChange={(v) => up({ lembrete: v })} opcoes={[{ v: 0, t: "Na hora" }, { v: 15, t: "15 min antes" }, { v: 60, t: "1 hora antes" }, { v: 180, t: "3 horas antes" }, { v: 1440, t: "1 dia antes" }]} />
            </Campo>
            <Campo rot="Repetir">
              <Escolha titulo="Repetir" value={(e.repetir ?? "nao") as NonNullable<Evento["repetir"]>} onChange={(v) => up({ repetir: v })} opcoes={[{ v: "nao", t: "Não repete" }, { v: "diario", t: "Todo dia" }, { v: "semanal", t: "Toda semana" }, { v: "mensal", t: "Todo mês" }]} />
            </Campo>
          </div>
          <Campo rot="Anotações (opcional)"><textarea rows={3} value={e.notas ?? ""} onChange={(x) => up({ notas: x.target.value })} placeholder="O que levar, o que perguntar…" className={cx(inputCls, "resize-none")} /></Campo>
          <Botao className="w-full text-lg" disabled={!e.titulo.trim() || !e.data} onClick={() => salvar({ ...e, titulo: e.titulo.trim() })}>Salvar</Botao>
        </div>
      )}
    </Folha>
  );
}

/* ---------------- Anotações e perguntas ---------------- */
function Notas({ pergunta, nomeBebe, quem = "pediatra" }: { pergunta: boolean; nomeBebe?: string; quem?: string }) {
  const { notas, add, atualizar, remover } = useNotas();
  const [txt, setTxt] = useState("");
  const toast = useToast();
  const lista = notas.filter((n) => !!n.pergunta === pergunta);
  const abertas = lista.filter((n) => !n.resolvida);
  async function levar() {
    const texto = (quem === "obstetra" ? "Minhas dúvidas para a consulta:\n\n" : `Dúvidas sobre ${nomeBebe} para a consulta:\n\n`) + abertas.map((n, i) => `${i + 1}. ${n.texto}`).join("\n");
    if (navigator.share) { try { await navigator.share({ text: texto }); } catch { /* cancelado */ } }
    else { await navigator.clipboard.writeText(texto); toast("Lista copiada 📋"); }
  }
  return (
    <div className="space-y-4">
      {pergunta && (
        <Cartao tom="rosa" className="text-sm">
          <p className="font-bold"><Emoji e="🩺" /> Anote as dúvidas assim que surgirem</p>
          <p className="mt-1 text-ink-soft">Na consulta, a gente sempre esquece alguma. Aqui elas ficam guardadas, e você marca as que o {comEmoji(quem)} já respondeu.</p>
        </Cartao>
      )}
      <div className="flex gap-2">
        <input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={pergunta ? (quem === "obstetra" ? "Ex.: posso pintar o cabelo na gravidez?" : "Ex.: posso dar água antes dos 6 meses?") : "Escreva uma anotação…"}
          onKeyDown={(e) => { if (e.key === "Enter" && txt.trim()) { add({ texto: txt.trim(), pergunta }); setTxt(""); } }} className={inputCls} />
        <Botao className="!px-4" disabled={!txt.trim()} onClick={() => { add({ texto: txt.trim(), pergunta }); setTxt(""); toast(pergunta ? "Dúvida guardada 🩺" : "Anotação salva 📝"); }}><Plus size={20} /></Botao>
      </div>
      {pergunta && abertas.length > 0 && <Botao variante="claro" className="w-full" onClick={levar}><Share2 size={18} /> Enviar a lista ({comEmoji(abertas.length)})</Botao>}
      {pergunta && quem === "pediatra" && <BotaoResumo nome={nomeBebe ?? "bebê"} />}
      <div className="space-y-2.5">
        <AnimatePresence initial={false}>
          {lista.map((n) => (
            <motion.div key={n.id} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -40 }}
              className={cx("flex items-start gap-3 rounded-[22px] p-4", pergunta ? (n.resolvida ? "bg-salvia-t" : "bg-surface shadow-macia") : "bg-manteiga-t")}>
              {pergunta && (
                <button aria-label="Respondida" onClick={() => atualizar(n.id, { resolvida: !n.resolvida })}
                  className={cx("mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2", n.resolvida ? "border-salvia-400 bg-salvia-400 text-white" : "border-linha")}>
                  {n.resolvida && <Check size={14} strokeWidth={3.5} />}
                </button>
              )}
              <div className="min-w-0 flex-1">
                <p data-texto-livre className={cx("whitespace-pre-wrap", n.resolvida && "text-ink-mute line-through")}>{comEmoji(n.texto)}</p>
                <p className="mt-1 text-xs text-ink-mute">{comEmoji(new Date(n.t).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }))} · {comEmoji(new Date(n.t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }))}</p>
              </div>
              <button aria-label="Excluir" onClick={async () => { if (await confirmar("Excluir?")) remover(n.id); }} className="text-ink-mute"><Trash2 size={16} /></button>
            </motion.div>
          ))}
        </AnimatePresence>
        {!lista.length && <p className="py-6 text-center text-ink-mute">{comEmoji(pergunta ? "Nenhuma dúvida anotada ainda." : "Nenhuma anotação ainda.")}</p>}
      </div>
    </div>
  );
}
