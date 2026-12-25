import { abrirPosVacina } from "./PosVacina";
import { confirmar } from "../ui";
import { CampoData, Escolha } from "../campos";
import { capaDoPdf } from "../lib/pdf";
import { comEmoji, Emoji } from "../lib/emoji";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { BellRing, Camera, ChevronDown, ChevronRight, FileText, Plus, Share2, Trash2 } from "lucide-react";
import type { Ctx } from "./AppMae";
import { Cabecalho } from "./comum";
import {
  apagarFoto, avisarFoto, comprimir, compartilharFoto, dataBonita, salvarFoto, uid, useAgenda, useDocs, useFoto, useMedidas, useRegistros, useRemedios, useVacinas,
  type Documento, type Remedio,
} from "../lib/dados";
import { dur, hhmm, hojeISO, useAgora } from "../lib/store";
import { Botao, Campo, Cartao, Folha, cx, inputCls, useToast } from "../ui";
import { FONTE_VACINAS, VACINAS_CRIANCA, dataSugerida, rotuloIdade, type DoseSUS } from "../lib/vacinas";
import { baixarICSDoses, linkGoogleDoses } from "../lib/ics";
import { compartilharResumo } from "../lib/resumo";
import { useLocal } from "../lib/store";

const TIPOS_DOC: Record<Documento["tipo"], string> = { receita: "📄 Receita", exame: "🔬 Exame", laudo: "📋 Laudo", vacina: "💉 Vacina", outro: "📎 Outro" };

export default function Saude({ ctx }: { ctx: Ctx }) {
  const nome = ctx.bebe?.nome ?? "bebê";
  return (
    <>
      <Cabecalho etiqueta="Saúde" titulo={`A pasta de ${nome}`} />
      <div className="space-y-5 px-4">
        <BotaoResumo nome={nome} />
        <Documentos />
        <Remedios nome={nome} />
        <VacinasSUS nasc={ctx.bebe?.nasc ?? hojeISO()} nome={nome} />
        <Crescimento />
        <Vacinas />
        {ctx.tem("fases") ? (
          <Link to="/app/fases" className="block">
            <Cartao tom="lilas" className="flex items-center gap-4">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-surface text-2xl"><Emoji e="🌱" /></span>
              <div className="flex-1"><p className="font-semibold">Desenvolvimento mês a mês</p><p className="text-sm text-ink-soft">O que esperar de {comEmoji(nome)} agora</p></div>
              <ChevronRight className="text-ink-mute" />
            </Cartao>
          </Link>
        ) : ctx.checkout("fases") ? (
          <a href={ctx.checkout("fases")} target="_blank" rel="noopener" className="block">
            <Cartao tom="lilas" className="flex items-center gap-4">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-surface text-2xl"><Emoji e="🌱" /></span>
              <div className="flex-1"><p className="font-semibold">Desenvolvimento mês a mês</p><p className="text-sm text-ink-soft">Liberar o Guia das Fases 0 a 12 meses</p></div>
              <ChevronRight className="text-ink-mute" />
            </Cartao>
          </a>
        ) : null}
        <p className="pb-2 text-center text-xs text-ink-mute"><Emoji e="🔒" /> Fotos e dados de saúde ficam guardados só neste celular.</p>
      </div>
    </>
  );
}

function Secao({ titulo, emoji, acao, children }: { titulo: string; emoji: string; acao?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="flex items-center gap-2 text-[1.4rem] leading-tight"><Emoji e={emoji} className="!h-7 !w-7" />{comEmoji(titulo)}</h2>
        {comEmoji(acao)}
      </div>
      {comEmoji(children)}
    </section>
  );
}
const BotaoMais = ({ onClick, rot = "Adicionar" }: { onClick: () => void; rot?: string }) => (
  <button onClick={onClick} className="flex items-center gap-1 text-[14px] font-semibold text-ink"><Plus size={15} /> {comEmoji(rot)}</button>
);

/* ---------------- Receitas e documentos ---------------- */
type Novo = { blob: Blob; preview: string | null; capa: Blob | null; pdf: boolean; nome: string };
async function prepararNovo(f: Blob & { name?: string }): Promise<Novo> {
  if (f.type === "application/pdf") {
    const capa = await capaDoPdf(f);
    return { blob: f, capa, preview: capa ? URL.createObjectURL(capa) : null, pdf: true, nome: f.name ?? "documento.pdf" };
  }
  const b = f instanceof File ? await comprimir(f) : f;
  return { blob: b, capa: null, preview: URL.createObjectURL(b), pdf: false, nome: "" };
}
function CapaPdf() {
  return (
    <div className="grid h-full place-items-center bg-gradient-to-br from-lilas-t to-azul-t">
      <span className="flex flex-col items-center gap-1"><Emoji e="📄" className="!h-10 !w-10" /><span className="rounded-md bg-[#e5484d] px-2 py-0.5 text-[11px] font-extrabold text-white">PDF</span></span>
    </div>
  );
}

function Miniatura({ d, onClick }: { d: Documento; onClick: () => void }) {
  const url = useFoto(d.pdf ? `${d.id}:capa` : d.id);
  return (
    <motion.button whileTap={{ scale: 0.95 }} onClick={onClick} className="relative aspect-[3/4] w-[calc((100%-20px)/3)] shrink-0 snap-start overflow-hidden rounded-[20px] bg-surface-2 text-left shadow-macia">
      {url ? <img src={url} alt="" className="h-full w-full object-cover object-top" /> : d.pdf ? <CapaPdf /> : <div className="grid h-full place-items-center text-3xl"><Emoji e="📄" /></div>}
      {d.pdf && url && <span className="absolute right-2 top-2 rounded-md bg-[#e5484d] px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow">PDF</span>}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2 pt-6 text-white">
        <p className="truncate text-xs font-extrabold">{comEmoji(d.titulo)}</p>
        <p className="text-[10px] opacity-80">{comEmoji(new Date(d.data + "T12:00:00").toLocaleDateString("pt-BR"))}</p>
      </div>
    </motion.button>
  );
}

/** Foto escolhida no botão + que ainda vai ganhar título e tipo aqui na pasta de saúde. */
export const fotoPendente: { blob: Blob | null } = { blob: null };

export function Documentos({ tipoPadrao = "receita" }: { tipoPadrao?: Documento["tipo"] } = {}) {
  const [docs, setDocs] = useDocs();
  const arq = useRef<HTMLInputElement>(null);
  const [novo, setNovo] = useState<Novo | null>(null);
  useEffect(() => {
    const b = fotoPendente.blob; fotoPendente.blob = null;
    if (b) prepararNovo(b).then((n) => { setNovo(n); setMeta({ titulo: "", tipo: tipoPadrao, data: hojeISO() }); });
  }, []);
  const [meta, setMeta] = useState<Omit<Documento, "id" | "t">>({ titulo: "", tipo: tipoPadrao, data: hojeISO() });
  const [ver, setVer] = useState<Documento | null>(null);
  const [filtro, setFiltro] = useState<string>("todos");
  const toast = useToast();
  const lista = [...docs].sort((a, b) => b.data.localeCompare(a.data)).filter((d) => filtro === "todos" || d.tipo === filtro);
  return (
    <Secao titulo="Receitas e documentos" emoji="📁" acao={<BotaoMais rot="Adicionar" onClick={() => arq.current?.click()} />}>
      <input ref={arq} type="file" accept="image/*,application/pdf" className="hidden" onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
        setNovo(await prepararNovo(f)); setMeta({ titulo: "", tipo: tipoPadrao, data: hojeISO() });
      }} />
      {docs.length > 0 && (
        <div className="sem-barra mb-3 flex gap-2 overflow-x-auto">
          {["todos", ...Object.keys(TIPOS_DOC)].map((t) => (
            <button key={t} onClick={() => setFiltro(t)} className={cx("shrink-0 rounded-full border px-3 py-1.5 text-xs font-extrabold", filtro === t ? "border-rosa-400 bg-rosa-t" : "border-linha bg-surface text-ink-soft")}>
              {comEmoji(t === "todos" ? "Todos" : TIPOS_DOC[t as Documento["tipo"]])}
            </button>
          ))}
        </div>
      )}
      {lista.length ? (
        <>
          <div className="-mx-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-px-4 px-4 pb-2">{lista.map((d) => <Miniatura key={d.id} d={d} onClick={() => setVer(d)} />)}</div>
          {lista.length > 3 && <p className="mt-1 text-center text-[12px] font-bold text-ink-mute">{lista.length} documentos · deslize para o lado</p>}
        </>
      ) : (
        <button onClick={() => arq.current?.click()} className="flex w-full flex-col items-center rounded-[26px] border-2 border-dashed border-linha p-6 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-rosa-t text-rosa-600"><Camera /></span>
          <span className="mt-2 font-bold">Fotografe ou envie receitas, exames e a caderneta</span>
          <span className="text-sm text-ink-soft">Foto ou PDF, tudo num lugar só, para mostrar na farmácia ou no pronto-socorro.</span>
        </button>
      )}

      <Folha aberta={!!novo} fechar={() => setNovo(null)} titulo="Guardar documento">
        {novo && (
          <div className="space-y-4">
            {novo.preview ? <img src={novo.preview} alt="" className="max-h-64 w-full rounded-[22px] object-contain bg-surface-2" /> : <div className="mx-auto h-48 w-36 overflow-hidden rounded-[20px]"><CapaPdf /></div>}
            {novo.pdf && <p className="text-center text-[13px] font-bold text-ink-soft">{novo.nome}</p>}
            <div className="flex flex-wrap gap-2">
              {(Object.keys(TIPOS_DOC) as Documento["tipo"][]).map((t) => (
                <button key={t} onClick={() => setMeta({ ...meta, tipo: t })} className={cx("rounded-full border px-3 py-1.5 text-sm font-bold", meta.tipo === t ? "border-rosa-400 bg-rosa-t" : "border-linha bg-surface")}>{comEmoji(TIPOS_DOC[t])}</button>
              ))}
            </div>
            <Campo rot="Nome"><input value={meta.titulo} onChange={(e) => setMeta({ ...meta, titulo: e.target.value })} placeholder="Ex.: Receita amoxicilina" className={inputCls} /></Campo>
            <Campo rot="Data"><CampoData value={meta.data} max={hojeISO()} onChange={(v) => setMeta({ ...meta, data: v })} /></Campo>
            <Botao className="w-full" onClick={async () => {
              const id = uid(); await salvarFoto(id, novo.blob);
              if (novo.capa) await salvarFoto(`${id}:capa`, novo.capa);
              setDocs([...docs, { id, t: Date.now(), ...meta, titulo: meta.titulo.trim() || TIPOS_DOC[meta.tipo].slice(3), ...(novo.pdf ? { pdf: true } : {}) }]);
              if (novo.preview) URL.revokeObjectURL(novo.preview); setNovo(null); avisarFoto(id); toast("Documento guardado 📁");
            }}>Guardar</Botao>
          </div>
        )}
      </Folha>
      <Folha aberta={!!ver} fechar={() => setVer(null)}>{ver && <VerDoc d={ver} apagar={async () => { if (await confirmar("Apagar este documento?")) { await apagarFoto(ver.id); await apagarFoto(`${ver.id}:capa`); setDocs(docs.filter((x) => x.id !== ver.id)); setVer(null); } }} />}</Folha>
    </Secao>
  );
}

function VerDoc({ d, apagar }: { d: Documento; apagar: () => void }) {
  const url = useFoto(d.id);
  const capa = useFoto(d.pdf ? `${d.id}:capa` : null);
  return (
    <div className="space-y-4">
      <div><p className="text-xs font-extrabold uppercase tracking-wider text-ink-soft">{comEmoji(TIPOS_DOC[d.tipo])} · {comEmoji(dataBonita(d.data))}</p><h2 className="text-2xl font-semibold">{comEmoji(d.titulo)}</h2></div>
      {d.pdf ? (
        <a href={url ?? undefined} target="_blank" rel="noopener" className="relative block overflow-hidden rounded-[22px] bg-surface-2">
          {capa ? <img src={capa} alt={d.titulo} className="max-h-[52vh] w-full object-contain object-top" /> : <div className="h-56"><CapaPdf /></div>}
          <span className="absolute inset-x-3 bottom-3 rounded-full bg-surface/95 py-2.5 text-center text-[14px] font-extrabold text-rosa-600 shadow-macia">Abrir o PDF</span>
        </a>
      ) : url && <a href={url} target="_blank" rel="noopener"><img src={url} alt={d.titulo} className="w-full rounded-[22px]" /></a>}
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <Botao onClick={() => compartilharFoto(d.id, d.titulo)}><Share2 size={18} /> Enviar ou salvar</Botao>
        <Botao variante="contorno" className="text-rosa-600" onClick={apagar}><Trash2 size={18} /></Botao>
      </div>
    </div>
  );
}

/* ---------------- Remédios ---------------- */
export function Remedios({ nome }: { nome: string }) {
  const [rems, setRems] = useRemedios();
  const { regs, add } = useRegistros();
  const { salvar } = useAgenda();
  const agora = useAgora(30000);
  const [form, setForm] = useState<Remedio | null>(null);
  const [lembrar, setLembrar] = useState<{ r: Remedio; primeira: Date } | null>(null);
  const toast = useToast();
  const ativos = rems.filter((r) => r.ativo && (!r.ate || r.ate >= hojeISO()));
  return (
    <Secao titulo="Remédios em uso" emoji="💊" acao={<BotaoMais onClick={() => setForm({ id: uid(), nome: "", dose: "", intervaloH: 8, ativo: true })} />}>
      {ativos.length ? (
        <div className="space-y-2.5">
          {ativos.map((r) => {
            const ult = regs.find((x) => x.tipo === "remedio" && x.dados.nome === r.nome);
            const prox = ult ? ult.t + r.intervaloH * 36e5 : null;
            const atrasado = prox !== null && prox < agora;
            return (
              <div key={r.id} className="rounded-[24px] bg-rosa-t p-4">
                <div className="flex items-start justify-between gap-2">
                  <div><p className="text-lg font-semibold">{comEmoji(r.nome)}</p><p className="text-sm text-ink-soft">{comEmoji(r.dose)} · a cada {comEmoji(r.intervaloH)}h{comEmoji(r.ate ? ` · até ${new Date(r.ate + "T12:00:00").toLocaleDateString("pt-BR")}` : "")}</p></div>
                  <button className="text-xs font-bold text-ink-mute underline" onClick={() => setForm(r)}>editar</button>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <div className="flex-1 rounded-2xl bg-surface px-3 py-2 text-sm">
                    {ult ? <>Última: <b>{comEmoji(hhmm(ult.t))}</b> · {atrasado ? <b className="text-rosa-600">próxima já passou</b> : <>próxima em <b>{comEmoji(dur((prox! - agora) / 6e4))}</b> ({comEmoji(hhmm(prox!))})</>}</> : "Nenhuma dose registrada"}
                  </div>
                  <Botao className="!px-4 !py-2.5 text-sm" onClick={() => { add({ t: Date.now(), tipo: "remedio", dados: { nome: r.nome, dose: r.dose } }); toast(`Dose de ${r.nome} registrada 💊`); }}>Dei agora</Botao>
                </div>
                <button onClick={() => setLembrar({ r, primeira: new Date(prox && prox > agora ? prox : agora + r.intervaloH * 36e5) })} className="mt-2 flex items-center gap-1.5 text-sm font-bold text-rosa-600 noite:text-rosa-200"><BellRing size={15} /> Avisar no celular em todas as doses</button>
              </div>
            );
          })}
        </div>
      ) : <p className="rounded-[22px] bg-surface-2 p-4 text-sm text-ink-soft">Cadastre um remédio para controlar os horários das doses e nunca ficar na dúvida se já deu.</p>}
      <Folha aberta={!!lembrar} fechar={() => setLembrar(null)} titulo="Lembrete de todas as doses">
        {lembrar && (
          <div className="space-y-4">
            <p className="text-ink-soft">O calendário do celular vai avisar a cada {comEmoji(lembrar.r.intervaloH)}h{comEmoji(lembrar.r.ate ? `, até ${new Date(lembrar.r.ate + "T12:00:00").toLocaleDateString("pt-BR")}` : ", por 7 dias")}, mesmo com o app fechado.</p>
            <Campo rot="Primeira dose do lembrete">
              <input type="datetime-local" value={`${lembrar.primeira.getFullYear()}-${String(lembrar.primeira.getMonth() + 1).padStart(2, "0")}-${String(lembrar.primeira.getDate()).padStart(2, "0")}T${hhmm(lembrar.primeira.getTime())}`}
                onChange={(e) => e.target.value && setLembrar({ ...lembrar, primeira: new Date(e.target.value) })} className={inputCls} />
            </Campo>
            <div className="grid grid-cols-2 gap-2">
              <Botao variante="claro" onClick={() => baixarICSDoses(lembrar.r, lembrar.primeira, nome)}>iPhone / outros</Botao>
              <Botao variante="claro" href={linkGoogleDoses(lembrar.r, lembrar.primeira, nome)} alvo="_blank">Google Agenda</Botao>
            </div>
            <p className="text-xs text-ink-mute">Sem data de fim na receita? Edite o remédio e coloque o “Até” para os avisos pararem no dia certo.</p>
          </div>
        )}
      </Folha>
      <Folha aberta={!!form} fechar={() => setForm(null)} titulo="Remédio">
        {form && (
          <div className="space-y-4">
            <Campo rot="Nome"><input autoFocus value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} placeholder="Ex.: Amoxicilina" className={inputCls} /></Campo>
            <Campo rot="Dose (como está na receita)"><input value={form.dose} onChange={(e) => setForm({ ...form, dose: e.target.value })} placeholder="Ex.: 5 ml" className={inputCls} /></Campo>
            <div className="grid grid-cols-2 gap-3">
              <Campo rot="De quantas em quantas horas"><Escolha titulo="De quantas em quantas horas" value={form.intervaloH} onChange={(v) => setForm({ ...form, intervaloH: v })} opcoes={[4, 6, 8, 12, 24].map((h) => ({ v: h, t: `De ${h} em ${h} horas` }))} /></Campo>
              <Campo rot="Até (opcional)"><CampoData value={form.ate ?? ""} min={hojeISO()} placeholder="Sem data para acabar" onChange={(v) => setForm({ ...form, ate: v || undefined })} /></Campo>
            </div>
            <Botao className="w-full" disabled={!form.nome.trim()} onClick={() => {
              setRems(rems.some((x) => x.id === form.id) ? rems.map((x) => (x.id === form.id ? form : x)) : [...rems, form]);
              if (!rems.some((x) => x.id === form.id) && form.intervaloH === 24) salvar({ id: uid(), tipo: "remedio", titulo: form.nome, data: hojeISO(), hora: "09:00", lembrete: 0, repetir: "diario" });
              setForm(null); toast("Remédio salvo 💊");
            }}>Salvar</Botao>
            {rems.some((x) => x.id === form.id) && <button className="w-full text-sm font-bold text-rosa-600" onClick={() => { setRems(rems.map((x) => (x.id === form.id ? { ...x, ativo: false } : x))); setForm(null); }}>Parar este remédio</button>}
          </div>
        )}
      </Folha>
    </Secao>
  );
}

/* ---------------- Crescimento ---------------- */
function Crescimento() {
  const [ms, setMs] = useMedidas();
  const [aberto, setAberto] = useState(false);
  const [f, setF] = useState({ data: hojeISO(), peso: "", altura: "", cabeca: "" });
  const lista = [...ms].sort((a, b) => a.data.localeCompare(b.data));
  const pesos = lista.filter((m) => m.peso);
  const ult = lista.at(-1);
  const num = (s: string) => (s ? parseFloat(s.replace(",", ".")) : undefined);
  let grafico = null;
  if (pesos.length >= 2) {
    const W = 300, H = 90, xs = pesos.map((_, i) => (i / (pesos.length - 1)) * W);
    const vmin = Math.min(...pesos.map((p) => p.peso!)), vmax = Math.max(...pesos.map((p) => p.peso!));
    const ys = pesos.map((p) => H - 10 - ((p.peso! - vmin) / (vmax - vmin || 1)) * (H - 20));
    grafico = (
      <svg viewBox={`-6 0 ${W + 12} ${H}`} className="mt-3 w-full">
        <motion.path d={xs.map((x, i) => `${i ? "L" : "M"}${x} ${ys[i]}`).join(" ")} fill="none" stroke="#e8909f" strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1 }} />
        {xs.map((x, i) => <circle key={i} cx={x} cy={ys[i]} r="4.5" fill="#fff" stroke="#e8909f" strokeWidth="2.5" />)}
      </svg>
    );
  }
  return (
    <Secao titulo="Crescimento" emoji="📏" acao={<BotaoMais rot="Medida" onClick={() => { setF({ data: hojeISO(), peso: "", altura: "", cabeca: "" }); setAberto(true); }} />}>
      <Cartao tom="azul">
        {ult ? (
          <>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[["Peso", ult.peso ? `${String(ult.peso).replace(".", ",")} kg` : "–"], ["Altura", ult.altura ? `${ult.altura} cm` : "–"], ["Cabeça", ult.cabeca ? `${ult.cabeca} cm` : "–"]].map(([r, v]) => (
                <div key={r} className="rounded-2xl bg-surface p-3"><p className="font-serif text-lg font-semibold">{comEmoji(v)}</p><p className="text-[11px] font-bold text-ink-soft">{comEmoji(r)}</p></div>
              ))}
            </div>
            {comEmoji(grafico)}
            <p className="mt-2 text-xs text-ink-soft">Última medida: {comEmoji(dataBonita(ult.data))}. A curva de crescimento oficial fica com o pediatra.</p>
          </>
        ) : <p className="text-sm text-ink-soft">Anote peso e altura de cada consulta e veja {comEmoji("")}a evolução num gráfico.</p>}
      </Cartao>
      <Folha aberta={aberto} fechar={() => setAberto(false)} titulo="Nova medida">
        <div className="space-y-4">
          <Campo rot="Data"><CampoData value={f.data} max={hojeISO()} onChange={(v) => setF({ ...f, data: v })} /></Campo>
          <div className="grid grid-cols-3 gap-2">
            <Campo rot="Peso (kg)"><input inputMode="decimal" value={f.peso} onChange={(e) => setF({ ...f, peso: e.target.value })} placeholder="7,2" className={inputCls} /></Campo>
            <Campo rot="Altura (cm)"><input inputMode="decimal" value={f.altura} onChange={(e) => setF({ ...f, altura: e.target.value })} placeholder="66" className={inputCls} /></Campo>
            <Campo rot="Cabeça (cm)"><input inputMode="decimal" value={f.cabeca} onChange={(e) => setF({ ...f, cabeca: e.target.value })} placeholder="43" className={inputCls} /></Campo>
          </div>
          <Botao className="w-full" disabled={!f.peso && !f.altura && !f.cabeca} onClick={() => { setMs([...ms, { id: uid(), data: f.data, peso: num(f.peso), altura: num(f.altura), cabeca: num(f.cabeca) }]); setAberto(false); }}>Salvar</Botao>
        </div>
      </Folha>
    </Secao>
  );
}

/* ---------------- Vacinas ---------------- */
function Vacinas() {
  const [vs, setVs] = useVacinas();
  const [aberto, setAberto] = useState(false);
  const [f, setF] = useState({ nome: "", data: hojeISO(), obs: "" });
  const lista = [...vs].sort((a, b) => b.data.localeCompare(a.data));
  return (
    <Secao titulo="Outras vacinas (rede particular)" emoji="🏥" acao={<BotaoMais onClick={() => { setF({ nome: "", data: hojeISO(), obs: "" }); setAberto(true); }} />}>
      {lista.length ? (
        <div className="space-y-2">
          {lista.map((v) => (
            <div key={v.id} className="flex items-center gap-3 rounded-[20px] bg-salvia-t p-3.5">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-surface">✓</span>
              <div className="min-w-0 flex-1"><p className="truncate font-bold">{comEmoji(v.nome)}</p><p className="text-xs text-ink-soft">{comEmoji(new Date(v.data + "T12:00:00").toLocaleDateString("pt-BR"))}{comEmoji(v.obs ? ` · ${v.obs}` : "")}</p></div>
              <button aria-label="Excluir" onClick={async () => { if (await confirmar("Excluir esta vacina?")) setVs(vs.filter((x) => x.id !== v.id)); }} className="text-ink-mute"><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
      ) : <p className="rounded-[22px] bg-surface-2 p-4 text-sm text-ink-soft">Vacinas que não estão no calendário do SUS, como as da rede particular. Fotografar a caderneta em “Receitas e documentos” também ajuda.</p>}
      <Folha aberta={aberto} fechar={() => setAberto(false)} titulo="Vacina aplicada">
        <div className="space-y-4">
          <Campo rot="Vacina"><input autoFocus value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} placeholder="Ex.: Pentavalente 2ª dose" className={inputCls} /></Campo>
          <Campo rot="Data"><CampoData value={f.data} max={hojeISO()} onChange={(v) => setF({ ...f, data: v })} /></Campo>
          <Campo rot="Observação (opcional)"><input value={f.obs} onChange={(e) => setF({ ...f, obs: e.target.value })} placeholder="Ex.: teve febrinha à noite" className={inputCls} /></Campo>
          <Botao className="w-full" disabled={!f.nome.trim()} onClick={() => { setVs([...vs, { id: uid(), nome: f.nome.trim(), data: f.data, obs: f.obs.trim() || undefined }]); setAberto(false); }}>Salvar</Botao>
        </div>
      </Folha>
    </Secao>
  );
}

/* ---------------- Resumo para o pediatra ---------------- */
export function BotaoResumo({ nome }: { nome: string }) {
  const [gerando, setGerando] = useState(false);
  const toast = useToast();
  return (
    <motion.button whileTap={{ scale: 0.98 }} disabled={gerando} onClick={async () => {
      setGerando(true);
      try { await compartilharResumo(); } catch { toast("Não deu para gerar o PDF. Tente de novo."); } finally { setGerando(false); }
    }} className="flex w-full items-center gap-4 rounded-[26px] bg-gradient-to-br from-azul-t via-lilas-t to-rosa-t p-4 text-left text-ink shadow-macia">
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-surface/80"><FileText size={26} className="text-azul-400" /></span>
      <div className="flex-1">
        <p className="font-serif text-lg font-semibold leading-tight">{comEmoji(gerando ? "Montando o resumo…" : "Resumo para o pediatra")}</p>
        <p className="text-sm opacity-80">PDF com as últimas 2 semanas de {comEmoji(nome)}: sono, mamadas, febres, remédios e suas dúvidas.</p>
      </div>
      <ChevronRight className="opacity-50" />
    </motion.button>
  );
}

/* ---------------- Vacinas do SUS ---------------- */
function VacinasSUS({ nasc, nome }: { nasc: string; nome: string }) {
  const [tomadas, setTomadas] = useLocal<Record<string, { data: string }>>("ac_vac_sus", {});
  const { salvar } = useAgenda();
  const [abertos, setAbertos] = useState<Record<number, boolean>>({});
  const [dose, setDose] = useState<DoseSUS | null>(null);
  const [data, setData] = useState(hojeISO());
  const toast = useToast();
  const hoje = hojeISO();
  const grupos = [...new Set(VACINAS_CRIANCA.map((v) => v.meses))];
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const pendentes = VACINAS_CRIANCA.filter((v) => !tomadas[v.id]);
  const proxima = pendentes.find((v) => iso(dataSugerida(nasc, v.meses)) >= hoje) ?? null;
  const passaram = pendentes.filter((v) => iso(dataSugerida(nasc, v.meses)) < hoje);
  const total = VACINAS_CRIANCA.length, feitas = total - pendentes.length;
  const [resposta, setResposta] = useLocal<"sim" | "algumas" | "naosei" | null>("ac_vac_resposta", null);
  const atrasadas = passaram.filter((v) => (new Date(hoje).getTime() - dataSugerida(nasc, v.meses).getTime()) / 864e5 > 30);
  const aberto = (m: number) => abertos[m] ?? (m === proxima?.meses || (resposta === "algumas" && passaram.some((v) => v.meses === m)));
  const emDia = () => {
    const novo = { ...tomadas };
    for (const v of passaram) novo[v.id] = { data: iso(dataSugerida(nasc, v.meses)), lote: true } as { data: string };
    setTomadas(novo); setResposta("sim"); toast("Prontinho! Vacinas marcadas em dia 💉");
  };
  return (
    <Secao titulo="Vacinas" emoji="💉">
      {Object.values(tomadas).some((v) => !(v as { lote?: boolean }).lote && (Date.now() - new Date(v.data + "T12:00:00").getTime()) / 864e5 < 2.5) && (
        <button onClick={abrirPosVacina} className="mb-2.5 flex w-full items-center gap-3 rounded-[22px] bg-gradient-to-br from-salvia-t to-azul-t p-4 text-left">
          <Emoji e="💉" className="!h-9 !w-9 shrink-0" />
          <span className="flex-1"><span className="block font-extrabold">Tomou vacina há pouco</span><span className="text-[14px] text-ink-soft">O que é normal nas próximas 48 horas</span></span>
          <ChevronRight size={18} className="text-ink-mute" />
        </button>
      )}
      {resposta === null && passaram.length > 0 ? (
        <div className="rounded-[24px] bg-gradient-to-br from-salvia-t to-azul-t p-5">
          <p className="text-[1.15rem] font-extrabold leading-tight">As vacinas de {nome} estão em dia?</p>
          <p className="mt-1 text-[14px] text-ink-soft">Assim o app já mostra só o que vem pela frente.</p>
          <div className="mt-4 space-y-2">
            <button onClick={emDia} className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[#a79bff] to-[#7f6ff0] py-3.5 text-[15px] font-extrabold text-white noite:text-[#17142b]"><Emoji e="✅" /> Sim, estão em dia</button>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setResposta("algumas")} className="rounded-full bg-surface py-3 text-[14px] font-bold shadow-macia">Algumas faltando</button>
              <button onClick={() => setResposta("naosei")} className="rounded-full bg-surface py-3 text-[14px] font-bold shadow-macia">Não sei, vou conferir</button>
            </div>
          </div>
        </div>
      ) : (
      <Cartao tom="salvia" className="!p-4">
        <div className="flex items-center gap-3">
          <div className="relative h-14 w-14 shrink-0">
            <svg viewBox="0 0 36 36" className="h-14 w-14 -rotate-90"><circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth="4" /><circle cx="18" cy="18" r="15" fill="none" stroke="#8dbd9b" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(feitas / total) * 94.2} 94.2`} /></svg>
            <span className="absolute inset-0 grid place-items-center text-sm font-extrabold">{comEmoji(feitas)}/{comEmoji(total)}</span>
          </div>
          <div className="min-w-0 text-sm">
            {proxima ? <><p className="font-bold">Próxima: {comEmoji(proxima.nome)}</p><p className="text-ink-soft">{comEmoji(proxima.dose)} · a partir de {comEmoji(dataSugerida(nasc, proxima.meses).toLocaleDateString("pt-BR"))}</p></> : <p className="font-bold">Calendário até 4 anos completo <Emoji e="🎉" /></p>}
            {resposta === "naosei" && passaram.length > 0 && <p className="mt-1 text-ink-soft">Confira a caderneta quando puder <Emoji e="💙" /></p>}
            {resposta !== "naosei" && atrasadas.length > 0 && <p className="mt-1 text-ink-soft">{atrasadas.length === 1 ? `${atrasadas[0].nome} ainda não foi marcada.` : `${atrasadas.length} doses ainda não foram marcadas.`} Vale confirmar no posto <Emoji e="💙" /></p>}
          </div>
        </div>
      </Cartao>
      )}
      <div className="mt-2.5 space-y-2">
        {grupos.map((m) => {
          const doses = VACINAS_CRIANCA.filter((v) => v.meses === m);
          const ok = doses.filter((v) => tomadas[v.id]).length;
          const dia = dataSugerida(nasc, m);
          const futuro = iso(dia) > hoje;
          return (
            <div key={m} className="overflow-hidden rounded-[20px] bg-surface shadow-macia">
              <button onClick={() => setAbertos({ ...abertos, [m]: !aberto(m) })} className="flex w-full items-center gap-3 p-3.5 text-left">
                <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-extrabold", ok === doses.length ? "bg-salvia-400 text-white" : "bg-surface-2")}>{comEmoji(ok === doses.length ? "✓" : `${ok}/${doses.length}`)}</span>
                <div className="flex-1"><p className="font-bold">{comEmoji(rotuloIdade(m))}</p><p className="text-xs text-ink-soft">{comEmoji(futuro ? "a partir de " : "")}{comEmoji(dia.toLocaleDateString("pt-BR"))}</p></div>
                <ChevronDown size={18} className={cx("text-ink-mute transition-transform", aberto(m) && "rotate-180")} />
              </button>
              {aberto(m) && (
                <div className="space-y-1.5 px-3.5 pb-3.5">
                  {doses.map((v) => (
                    <button key={v.id} onClick={() => { setDose(v); setData(tomadas[v.id]?.data ?? (iso(dia) < hoje ? iso(dia) : hoje)); }} className="flex w-full items-center gap-3 rounded-2xl bg-surface-2 p-2.5 text-left">
                      <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-full border-2", tomadas[v.id] ? "border-salvia-400 bg-salvia-400 text-white" : "border-linha")}>{comEmoji(tomadas[v.id] && "✓")}</span>
                      <div className="min-w-0 flex-1"><p className="text-sm font-bold leading-tight">{comEmoji(v.nome)}</p><p className="text-xs text-ink-soft">{comEmoji(v.dose)}{comEmoji(tomadas[v.id] ? ` · tomada em ${new Date(tomadas[v.id].data + "T12:00:00").toLocaleDateString("pt-BR")}` : "")}</p></div>
                    </button>
                  ))}
                  {futuro && ok < doses.length && (
                    <button onClick={() => { salvar({ id: uid(), tipo: "vacina", titulo: m === 0 ? "Vacinas do nascimento" : `Vacinas dos ${rotuloIdade(m)}`, data: iso(dia), hora: "09:00", lembrete: 1440, repetir: "nao", notas: doses.map((v) => `${v.nome} (${v.dose})`).join("\n") }); toast("Lembrete criado na Agenda 🗓️"); }}
                      className="mt-1 flex items-center gap-1.5 text-sm font-bold text-rosa-600 noite:text-rosa-200"><BellRing size={15} /> Criar lembrete na Agenda</button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-2 px-1 text-xs text-ink-mute">Baseado no {comEmoji(FONTE_VACINAS)}. As datas são sugestões pela idade de {comEmoji(nome)}: confirme sempre no posto e na caderneta. Vacinas da rede particular podem ter outro esquema.</p>
      <Folha aberta={!!dose} fechar={() => setDose(null)} titulo={dose ? `${dose.nome}` : ""}>
        {dose && (
          <div className="space-y-4">
            <p className="text-ink-soft">{comEmoji(dose.dose)} · indicada com {comEmoji(rotuloIdade(dose.meses).toLowerCase())}</p>
            {dose.nota && <Cartao tom="manteiga" className="text-sm">{comEmoji(dose.nota)}</Cartao>}
            <Campo rot="Data em que tomou"><CampoData max={hoje} min={nasc} value={data} onChange={setData} /></Campo>
            <Botao className="w-full" onClick={() => { setTomadas({ ...tomadas, [dose.id]: { data } }); setDose(null); toast("Vacina marcada 💉"); if ((Date.now() - new Date(data + "T12:00:00").getTime()) / 864e5 < 2) setTimeout(abrirPosVacina, 500); }}>{comEmoji(tomadas[dose.id] ? "Atualizar data" : "Marcar como tomada")}</Botao>
            {tomadas[dose.id] && <button className="w-full text-sm font-bold text-rosa-600" onClick={() => { const { [dose.id]: _, ...resto } = tomadas; setTomadas(resto); setDose(null); }}>Desmarcar</button>}
          </div>
        )}
      </Folha>
    </Secao>
  );
}
