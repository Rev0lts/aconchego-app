import { comEmoji, Emoji } from "../lib/emoji";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight, BellRing, CalendarHeart, Camera, Check, Clock, Eye, HandHeart, HeartHandshake, Lock, Moon, PlayCircle, Plus, ShieldCheck,
  Smartphone, Sparkles, Timer, X,
} from "lucide-react";
import { Anel, Botao, Estrela, Logo, Lua, Nuvem, Pergunta, cx } from "../ui";

/** Link do checkout da Kiwify. Enquanto vazio, os botões rolam até o preço. */
const CHECKOUT: string = "";
const PRECO = "27";

function linkCompra() {
  if (!CHECKOUT) return "#preco";
  const qs = typeof location !== "undefined" ? location.search.slice(1) : "";
  return CHECKOUT + (qs ? (CHECKOUT.includes("?") ? "&" : "?") + qs : "");
}

const sobe = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { duration: 0.6 } };

function Kicker({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <span className={cx("inline-flex items-center gap-1.5 rounded-full bg-rosa-100 px-4 py-1.5 text-xs font-extrabold uppercase tracking-[.08em] text-rosa-600", className)}>{comEmoji(children)}</span>;
}

function CTA({ children = `Quero o Aconchego por R$${PRECO}`, className = "" }: { children?: React.ReactNode; className?: string }) {
  return <Botao href={linkCompra()} className={cx("px-8 py-[18px] text-lg", className)}>{comEmoji(children)} <ArrowRight size={20} /></Botao>;
}

/* ---------- Celular com a tela do app ---------- */
function Celular({ className = "" }: { className?: string }) {
  return (
    <div className={cx("relative mx-auto w-[300px]", className)}>
      <div className="rounded-[48px] bg-white p-3 shadow-[0_40px_80px_-30px_rgba(108,92,231,0.39)] ring-[10px] ring-[#f2eefc]">
        <div className="overflow-hidden rounded-[38px] bg-creme pb-4 text-ameixa">
          <div className="relative overflow-hidden rounded-b-[28px] bg-gradient-to-br from-manteiga-200 via-rosa-100 to-azul-100 px-5 pb-12 pt-8">
            <div className="absolute right-5 top-6 h-10 w-10 rounded-full bg-manteiga-200 shadow-[0_0_30px_8px_rgba(253,238,196,.9)]" />
            <Nuvem className="absolute -bottom-2 -left-3 w-32" />
            <Nuvem className="absolute -bottom-3 -right-4 w-24" />
            <p className="text-[11px] font-bold opacity-70"><Emoji e="☀️" /> Bom dia, Ana</p>
            <p className="font-serif text-[19px] font-semibold leading-tight">Como está o Theo hoje?</p>
            <p className="text-[11px] font-bold opacity-70">Theo tem 5 meses e 2 semanas</p>
          </div>
          <div className="space-y-2.5 px-3 pt-3">
            <div className="flex items-center justify-between rounded-[20px] bg-white p-3 shadow-[0_8px_20px_-12px_rgba(108,92,231,0.33)]">
              <div><p className="text-[9px] font-extrabold uppercase tracking-wider text-rosa-600">Acordado</p><p className="font-serif text-[18px] font-semibold">há 1h10</p><p className="text-[10px] font-bold opacity-70">Próxima soneca em 40 min</p></div>
              <div className="grid h-11 w-11 animate-respira place-items-center rounded-full bg-manteiga-200 text-xl"><Emoji e="🌙" /></div>
            </div>
            <div className="grid grid-cols-4 gap-1.5 text-center text-[9px] font-extrabold">
              {[["😴", "Sono"], ["🍼", "Mamada"], ["🧷", "Fralda"], ["💊", "Remédio"]].map(([e, t]) => <div key={t} className="rounded-[14px] bg-white py-1.5"><p className="text-base">{comEmoji(e)}</p>{comEmoji(t)}</div>)}
            </div>
            <div className="flex items-center gap-2.5 rounded-[18px] bg-azul-100 p-2.5"><span className="grid h-8 w-8 place-items-center rounded-xl bg-white"><Emoji e="🩺" /></span><div><p className="text-[12px] font-bold leading-tight">Pediatra · Dra. Ana</p><p className="text-[10px] opacity-70">sexta, 10:30 · lembrete 1 dia antes</p></div></div>
            <div className="flex items-center gap-2.5 rounded-[18px] bg-rosa-100 p-2.5"><span className="grid h-8 w-8 place-items-center rounded-xl bg-white"><Emoji e="💊" /></span><div><p className="text-[12px] font-bold leading-tight">Amoxicilina 5 ml</p><p className="text-[10px] opacity-70">próxima dose às 18:00</p></div></div>
            <div className="rounded-[18px] bg-gradient-to-br from-[#2d2660] to-[#3b3480] p-3 text-white"><p className="text-[9px] font-extrabold uppercase tracking-wider opacity-80">Esta noite</p><p className="font-serif text-[20px] font-semibold leading-none">20:15 <span className="text-[10px] font-sans font-bold opacity-80">no berço · ritual às 19:50</span></p></div>
          </div>
          <div className="mx-3 mt-3 flex items-center justify-around rounded-[18px] border border-[#ebe6f7] bg-white py-1.5 text-[9px] font-extrabold text-ameixa-soft">
            {["Hoje", "Sono", "+", "Agenda", "Menu"].map((t, i) => t === "+" ? <span key={t} className="grid h-7 w-7 place-items-center rounded-full bg-rosa-400 text-white"><Plus size={14} strokeWidth={3} /></span> : <span key={t} className={i === 0 ? "rounded-xl bg-rosa-100 px-2 py-1 text-ameixa" : "px-2 py-1"}>{comEmoji(t)}</span>)}
          </div>
        </div>
      </div>
      <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 4 }}
        className="absolute -left-14 top-28 hidden items-center gap-2 rounded-2xl bg-white px-3 py-2 text-sm font-extrabold text-ameixa shadow-[0_16px_30px_-14px_rgba(108,92,231,0.39)] sm:flex">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-salvia-200 text-salvia-600"><Check size={15} strokeWidth={3} /></span> Lembrete: vacina amanhã
      </motion.div>
      <motion.div animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 5 }}
        className="absolute -right-12 bottom-36 hidden items-center gap-2 rounded-2xl bg-white px-3 py-2 text-sm font-extrabold text-ameixa shadow-[0_16px_30px_-14px_rgba(108,92,231,0.39)] sm:flex">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-lilas-200 text-lilas-400"><Moon size={15} /></span> Dormiu às 19:40
      </motion.div>
    </div>
  );
}

/* ---------- Quiz ---------- */
const PERGUNTAS = [
  { q: "Quantos meses tem o seu bebê?", op: ["0 a 3 meses", "4 a 6 meses", "7 a 12 meses", "1 a 2 anos"] },
  { q: "Como ele costuma pegar no sono?", op: ["Mamando", "No colo, ninando", "No carrinho ou no sling", "Sozinho no berço"] },
  { q: "Quantas vezes acorda à noite?", op: ["0 ou 1 vez", "2 ou 3 vezes", "4 vezes ou mais"] },
  { q: "Quanto tempo leva a hora de dormir?", op: ["Menos de 20 minutos", "20 a 60 minutos", "Mais de 1 hora"] },
];

function resultado(r: number[]) {
  const [idade, adormece, acorda, demora] = r;
  if (idade === 0)
    return {
      titulo: "Nessa idade, rotina vem antes de tudo",
      texto: "Até os 4 meses é normal acordar para mamar. O que mais ajuda agora é acertar a janela de sono, criar o ritual da noite e separar dia de noite. O app libera exatamente essa parte para bebês pequenos.",
      dias: "hora de dormir, ritual e sonecas da idade",
    };
  if (adormece < 3 && acorda >= 1)
    return {
      titulo: "Parece uma associação de sono",
      texto: `Quando o bebê só adormece ${["mamando", "no colo", "em movimento"][adormece]}, ele precisa da mesma ajuda em cada despertar entre um ciclo e outro. O plano ensina, com você ao lado, a pegar no sono no berço, sem deixar chorar sozinho.`,
      dias: "a escada da autonomia, sem choro sozinho",
    };
  if (demora >= 1)
    return {
      titulo: "A janela de sono pode estar passando do ponto",
      texto: "Hora de dormir longa costuma ser bebê cansado demais ou ainda sem sono. A calculadora de janelas e um ritual curto e sempre igual costumam encurtar essa batalha.",
      dias: "a hora de dormir calculada e o ritual guiado",
    };
  return {
    titulo: "Seu bebê já tem uma boa base",
    texto: "Vale ajustar os horários das sonecas e manter a rotina firme nas fases difíceis (dentes, saltos, viagens). O diário mostra o que está funcionando.",
    dias: "o planejador de sonecas e o registro da rotina",
  };
}

function Quiz() {
  const [resp, setResp] = useState<number[]>([]);
  const fim = resp.length === PERGUNTAS.length;
  const atual = PERGUNTAS[resp.length];
  const res = fim ? resultado(resp) : null;
  return (
    <div className="relative mx-auto max-w-[620px] overflow-hidden rounded-[36px] bg-white p-6 shadow-[0_40px_80px_-40px_rgba(108,92,231,0.44)] sm:p-9">
      <div className="mb-6 flex gap-1.5">
        {PERGUNTAS.map((_, i) => <div key={i} className={cx("h-2 flex-1 rounded-full transition-colors duration-500", i < resp.length ? "bg-rosa-400" : "bg-rosa-100")} />)}
      </div>
      <AnimatePresence mode="wait">
        {!fim ? (
          <motion.div key={resp.length} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.3 }}>
            <p className="text-sm font-extrabold text-rosa-600">Pergunta {comEmoji(resp.length + 1)} de {comEmoji(PERGUNTAS.length)}</p>
            <h3 className="mt-1 text-2xl font-semibold sm:text-[1.7rem]">{comEmoji(atual.q)}</h3>
            <div className="mt-6 grid gap-3">
              {atual.op.map((o, i) => (
                <motion.button key={o} whileHover={{ x: 4 }} whileTap={{ scale: 0.98 }} onClick={() => setResp([...resp, i])}
                  className="flex items-center justify-between rounded-2xl border-2 border-[#ebe6f7] bg-creme px-5 py-4 text-left text-lg font-bold transition-colors hover:border-rosa-300 hover:bg-rosa-50">
                  {comEmoji(o)} <ArrowRight size={18} className="text-rosa-400" />
                </motion.button>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div key="res" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-salvia-100 px-4 py-1.5 text-sm font-extrabold text-salvia-600"><Sparkles size={16} /> Seu resultado</div>
            <h3 className="text-[1.75rem] font-semibold leading-tight">{comEmoji(res!.titulo)}</h3>
            <p className="mt-3 text-lg text-ameixa-soft">{comEmoji(res!.texto)}</p>
            <div className="mt-5 rounded-2xl bg-lilas-100 p-4 font-bold">No Aconchego, o foco para você: <span className="text-lilas-400">{comEmoji(res!.dias)}</span></div>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <CTA>Quero o Aconchego</CTA>
              <button onClick={() => setResp([])} className="text-sm font-bold text-ameixa-soft underline">refazer</button>
            </div>
            <p className="mt-4 text-xs text-ameixa-soft">Resultado educativo, não é diagnóstico. Sinais de alerta devem ser vistos pelo pediatra.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Celular da gestante ---------- */
function CelularGestante({ className = "" }: { className?: string }) {
  return (
    <div className={cx("relative mx-auto w-[300px]", className)}>
      <div className="rounded-[48px] bg-white p-3 shadow-[0_40px_80px_-30px_rgba(108,92,231,0.39)] ring-[10px] ring-[#f2eefc]">
        <div className="overflow-hidden rounded-[38px] bg-creme pb-4 text-ameixa">
          <div className="relative overflow-hidden rounded-b-[28px] bg-gradient-to-br from-rosa-100 via-lilas-100 to-azul-100 px-5 pb-8 pt-8">
            <Lua className="absolute right-5 top-6 h-9 w-9 opacity-80" />
            <p className="text-[11px] font-bold opacity-70">Oi, Ana</p>
            <p className="font-serif text-[26px] font-semibold leading-none">29 semanas</p>
            <p className="mt-1 text-[10px] font-bold opacity-70">3º trimestre · faltam 75 dias</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/70"><div className="h-full w-[73%] rounded-full bg-gradient-to-r from-rosa-300 to-lilas-400" /></div>
          </div>
          <div className="space-y-2.5 px-3 pt-3">
            <div className="rounded-[18px] bg-white p-3 text-[11px] shadow-[0_8px_20px_-12px_rgba(108,92,231,0.33)]"><b>Nesta fase:</b> abre os olhos e os chutes ficam fortes. Hora da vacina do VSR.</div>
            <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
              <div className="rounded-[16px] bg-white p-2.5"><Emoji e="⏱️" /> Contrações</div>
              <div className="rounded-[16px] bg-white p-2.5"><Emoji e="🧳" /> Mala 12/27</div>
              <div className="rounded-[16px] bg-white p-2.5"><Emoji e="🔬" /> Exames</div>
              <div className="rounded-[16px] bg-white p-2.5"><Emoji e="🩺" /> Pré-natal</div>
            </div>
            <div className="flex items-center gap-2.5 rounded-[18px] bg-azul-100 p-2.5"><span className="grid h-8 w-8 place-items-center rounded-xl bg-white"><Emoji e="🩺" /></span><div><p className="text-[12px] font-bold leading-tight">Pré-natal · Dr. Paulo</p><p className="text-[10px] opacity-70">quinta, 14:00 · lembrete 1 dia antes</p></div></div>
            <div className="rounded-[18px] bg-gradient-to-br from-rosa-300 to-rosa-400 p-3 text-white"><p className="font-serif text-[16px] font-semibold"><Emoji e="👶" /> Helena nasceu!</p><p className="text-[10px] opacity-90">No grande dia, vira o app do bebê</p></div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Ângulos de venda: um produto, três dores ---------- */
type Angulo = "geral" | "sono" | "gestante" | "rotina";
const ANG: Record<Angulo, {
  titulo: string; kicker: string; h1a: string; h1b: string; sub: string; link: [string, string];
  doresKicker: string; doresH2: string; dores: string[]; fecho: ReactNode; paraQuem: string[];
}> = {
  geral: {
    titulo: "Aconchego — o app do bebê: rotina, sono e saúde num lugar só",
    kicker: "O app do bebê, da gravidez aos 2 anos",
    h1a: "Tudo do seu bebê num lugar só.", h1b: "Até as noites mais tranquilas.",
    sub: "Registre mamada, fralda e sono em um toque. O app monta a rotina do dia com a hora certa de cada soneca, lembra dos remédios e das vacinas e prepara o resumo para o pediatra. E quando o sono complica, o programa de sono guia você noite a noite, sem deixar o bebê chorando sozinho.",
    link: ["#recursos", "Ver tudo o que vem"],
    doresKicker: "Talvez seja o seu dia", doresH2: "Cuidar de um bebê é lembrar de mil coisas ao mesmo tempo.",
    dores: [
      "Você não lembra de que lado foi a última mamada nem se já deu o remédio.",
      "As sonecas viraram um mistério e a hora de dormir, uma batalha.",
      "A receita sumiu bem na hora da farmácia.",
      "Na consulta, metade das dúvidas ficou para trás.",
      "Qual é a próxima vacina? Cada coisa está anotada num lugar diferente.",
    ],
    fecho: <>Não é falta de jeito: é <b>coisa demais para uma pessoa só</b>. O Aconchego guarda tudo, lembra por você, organiza a rotina e ajuda o bebê a dormir melhor.</>,
    paraQuem: ["tem um bebê de 0 a 2 anos e quer a rotina organizada no celular", "quer saber a hora certa das sonecas e de dormir", "dá remédio no horário e tem medo de esquecer uma dose", "quer chegar na consulta com tudo na mão", "está grávida e quer começar organizada desde já"],
  },
  sono: {
    titulo: "Aconchego — o bebê dormindo melhor, sem choro sozinho",
    kicker: "Sono do bebê, sem choro sozinho",
    h1a: "Seu bebê pode dormir melhor.", h1b: "E você também.",
    sub: "Um programa de sono no seu celular que calcula a hora de dormir, guia o ritual e te acompanha de madrugada. E ainda vem junto: ruído branco, registro de mamadas, vacinas, receitas em foto e o resumo para o pediatra.",
    link: ["#quiz", "Fazer o teste grátis"],
    doresKicker: "Talvez seja a sua noite", doresH2: "Se você se reconhece aqui, foi feito para você.",
    dores: [
      "Ele só dorme no colo e acorda assim que encosta no berço.",
      "Acorda várias vezes por noite e só volta a dormir mamando.",
      "As sonecas duram 20 minutos e o dia vira uma maratona.",
      "A hora de dormir virou uma batalha de mais de uma hora.",
      "Você está exausta e cuida das madrugadas praticamente sozinha.",
    ],
    fecho: <>Quase sempre não é falta de jeito nem “bebê difícil”. É falta de uma <b>rotina de sono</b>: o momento certo da soneca, um ritual que o bebê reconhece e um jeito de adormecer que ele consegue repetir de madrugada.</>,
    paraQuem: ["seu bebê tem de 4 meses a 2 anos e o sono virou um problema", "tem um bebê menor e quer começar a rotina certa desde já", "quer um caminho claro, sem deixar o bebê chorando sozinho", "não tem rede de apoio e precisa de algo prático", "prefere algo no celular a horas de aula"],
  },
  gestante: {
    titulo: "Aconchego — o app da sua gravidez que vira o app do bebê",
    kicker: "Para gestantes",
    h1a: "Sua gravidez organizada.", h1b: "E o bebê já chega com o app pronto.",
    sub: "Semana a semana, consultas do pré-natal com lembrete, exames em foto, vacinas da gestação, mala da maternidade e cronômetro de contrações. No dia do parto, o Aconchego vira o app do bebê, com sono, mamadas e vacinas.",
    link: ["#recursos", "Ver tudo o que vem"],
    doresKicker: "Talvez seja você", doresH2: "Uma gravidez já tem coisa demais para lembrar.",
    dores: [
      "Os exames ficam espalhados entre papel, e-mail e a galeria do celular.",
      "Você sai da consulta e lembra da pergunta que esqueceu de fazer.",
      "Não sabe direito quando tomar a dTpa e a vacina do VSR.",
      "A mala da maternidade ainda é uma lista na cabeça.",
      "E já bate a dúvida: como vai ser o sono do bebê quando ele chegar?",
    ],
    fecho: <>O Aconchego junta tudo num lugar só: <b>agenda, exames, vacinas, mala e contrações</b>. Quando o bebê nascer, é só tocar em “nasceu!” e o app passa a cuidar da rotina dele, inclusive do sono.</>,
    paraQuem: ["está grávida e quer o pré-natal organizado no celular", "quer saber o que acontece em cada semana, sem ler 20 sites", "quer chegar ao parto com a mala pronta e sabendo cronometrar as contrações", "quer começar a rotina do bebê certa desde o primeiro dia"],
  },
  rotina: {
    titulo: "Aconchego — a rotina do bebê num app só",
    kicker: "Para mães de bebês de 0 a 2 anos",
    h1a: "Mamadas, remédios, vacinas e consultas.", h1b: "Tudo num lugar só.",
    sub: "Registre mamada, fralda e sono em um toque. Veja qual peito oferecer, quando é a próxima dose do remédio e quais vacinas vêm por aí. Na consulta, mostre o resumo em PDF. E se o sono complicar, o programa de sono já está lá.",
    link: ["#recursos", "Ver tudo o que vem"],
    doresKicker: "Talvez seja o seu dia", doresH2: "Quem cuida de bebê não tem cabeça para lembrar de tudo.",
    dores: [
      "Você não lembra se já deu o remédio nem de que lado foi a última mamada.",
      "A receita sumiu bem na hora da farmácia.",
      "Na consulta, você esqueceu metade das dúvidas e não sabia dizer quantas mamadas ele fez.",
      "A caderneta de vacinas é um mistério: qual é a próxima?",
      "Cada coisa está anotada num lugar: papel, bloco de notas, WhatsApp.",
    ],
    fecho: <>Não é desorganização sua: é <b>coisa demais para uma pessoa só</b>. O Aconchego guarda tudo, lembra por você e monta o resumo para o pediatra sozinho.</>,
    paraQuem: ["tem um bebê de 0 a 2 anos e vive anotando as coisas em vários lugares", "dá remédio no horário e tem medo de esquecer uma dose", "quer chegar na consulta com tudo na mão", "quer guardar os marcos e o mesversário com fotos"],
  },
};

/* ---------- Página ---------- */
export default function Landing({ angulo = "geral" }: { angulo?: Angulo }) {
  const A = ANG[angulo];
  const [rolou, setRolou] = useState(false);
  useEffect(() => {
    document.documentElement.classList.remove("noite");
    document.documentElement.classList.add("tema-app");
    document.title = A.titulo;
    const h = () => setRolou(window.scrollY > 600);
    window.addEventListener("scroll", h, { passive: true });
    return () => window.removeEventListener("scroll", h);
  }, []);

  return (
    <div className="overflow-x-hidden bg-creme text-ameixa">
      {/* Topo */}
      <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <a href="/" className="flex items-center gap-2.5 font-serif text-[1.4rem] font-semibold"><Logo tamanho={40} /> Aconchego</a>
        <a href="/app" className="rounded-full bg-white/80 px-4 py-2 text-sm font-extrabold shadow-[0_8px_20px_-12px_rgba(108,92,231,0.33)] backdrop-blur">Já comprei · Entrar</a>
      </header>

      {/* Hero */}
      <section className="relative -mt-20 overflow-hidden bg-[radial-gradient(ellipse_at_85%_25%,#eeeaff_0,transparent_55%),radial-gradient(ellipse_at_5%_95%,#e3f0f8_0,transparent_45%),radial-gradient(ellipse_at_50%_100%,#f1ecfc_0,transparent_40%)] pb-24 pt-32">
        <Nuvem className="absolute left-[-40px] top-24 w-48 animate-flutua opacity-90" />
        <Nuvem className="absolute right-[8%] top-16 w-32 animate-flutua opacity-80 [animation-delay:2s]" />
        {[[12, 60, "#ffab8f"], [46, 14, "#7fb0d1"], [92, 48, "#8dbd9b"], [58, 88, "#9b8cff"]].map(([x, y, c], i) => (
          <Estrela key={i} className="absolute h-4 w-4 animate-brilha" cor={c as string} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.6}s` }} />
        ))}
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 lg:grid-cols-[1.1fr_.9fr]">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="text-center lg:text-left">
            <Kicker>{angulo === "sono" ? <Moon size={14} /> : <Sparkles size={14} />} {A.kicker}</Kicker>
            <h1 className="mt-5 text-[2.6rem] font-semibold leading-[1.05] sm:text-6xl">
              {A.h1a} <em className="bg-gradient-to-r from-[#8b7cf6] to-[#5aa9f0] bg-clip-text not-italic text-transparent">{A.h1b}</em>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-xl text-ameixa-soft lg:mx-0">
              {A.sub}
            </p>
            <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row lg:justify-start">
              <CTA />
              <a href={A.link[0]} className="font-extrabold text-rosa-600 underline-offset-4 hover:underline">{A.link[1]}</a>
            </div>
            {angulo !== "geral" && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-sm font-bold lg:justify-start">
                <span className="text-ameixa-soft">Também no app:</span>
                {(angulo === "sono" ? ["🍼 Mamadas", "💉 Vacinas do SUS", "📄 Resumo para o pediatra", "📸 Memórias"] : angulo === "rotina" ? ["🌙 Programa de sono", "🎶 Ruído branco", "📸 Memórias", "🤰 Modo gestante"] : ["🌙 Programa de sono", "🍼 Mamadas", "💉 Vacinas do bebê", "📸 Memórias"]).map((t) => (
                  <span key={t} className="rounded-full bg-white/80 px-3 py-1.5 shadow-[0_6px_16px_-12px_rgba(108,92,231,0.39)]">{comEmoji(t)}</span>
                ))}
              </div>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-bold text-ameixa-soft lg:justify-start">
              <span className="flex items-center gap-1.5"><Check size={16} className="text-salvia-400" strokeWidth={3} /> Acesso imediato</span>
              <span className="flex items-center gap-1.5"><Check size={16} className="text-salvia-400" strokeWidth={3} /> Pagamento único</span>
              <span className="flex items-center gap-1.5"><Check size={16} className="text-salvia-400" strokeWidth={3} /> 7 dias de garantia</span>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 40, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.9, delay: 0.2 }}>
            {angulo === "gestante" ? <CelularGestante /> : <Celular />}
          </motion.div>
        </div>
      </section>

      {/* Dores */}
      <section className="relative rounded-t-[56px] bg-rosa-50 py-24">
        <div className="mx-auto max-w-3xl px-5">
          <motion.div {...sobe} className="text-center">
            <Kicker>{A.doresKicker}</Kicker>
            <h2 className="mt-4 text-4xl font-semibold sm:text-5xl">{A.doresH2}</h2>
          </motion.div>
          <div className="mt-10 grid gap-3">
            {A.dores.map((t, i) => (
              <motion.div key={t} {...sobe} transition={{ duration: 0.5, delay: i * 0.06 }}
                className="flex items-center gap-4 rounded-3xl bg-white p-5 font-bold shadow-[0_10px_24px_-18px_rgba(108,92,231,0.39)]">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lilas-100 text-lilas-400">{angulo === "sono" ? <Moon size={18} /> : angulo === "gestante" ? <HeartHandshake size={18} /> : <CalendarHeart size={18} />}</span>{comEmoji(t)}
              </motion.div>
            ))}
          </div>
          <motion.p {...sobe} className="mt-10 rounded-[28px] border-2 border-dashed border-rosa-300 bg-white p-6 text-center text-lg">
            {A.fecho}
          </motion.p>
        </div>
      </section>

      {/* Quiz */}
      {angulo === "sono" && <section id="quiz" className="scroll-mt-6 bg-[linear-gradient(180deg,#f7f5ff_0,#f1ecfc_100%)] py-24">
        <div className="mx-auto max-w-6xl px-5">
          <motion.div {...sobe} className="mb-10 text-center">
            <Kicker><Sparkles size={14} /> Teste grátis · 30 segundos</Kicker>
            <h2 className="mt-4 text-4xl font-semibold sm:text-5xl">O que está atrapalhando o sono do seu bebê?</h2>
            <p className="mx-auto mt-3 max-w-xl text-lg text-ameixa-soft">Responda 4 perguntas e veja por onde começar.</p>
          </motion.div>
          <motion.div {...sobe}><Quiz /></motion.div>
        </div>
      </section>}

      {/* App x curso */}
      <section className="py-24">
        <div className="mx-auto max-w-5xl px-5">
          <motion.div {...sobe} className="text-center">
            <Kicker><Smartphone size={14} /> Por que um app</Kicker>
            <h2 className="mt-4 text-4xl font-semibold sm:text-5xl">Às 3 da manhã, ninguém abre PDF.</h2>
            <p className="mx-auto mt-3 max-w-2xl text-lg text-ameixa-soft">Caderninho, bloco de notas, foto perdida na galeria, curso em vídeo… O Aconchego junta tudo e te responde na hora que você precisa.</p>
          </motion.div>
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            <motion.div {...sobe} className="rounded-[32px] border border-[#ebe6f7] bg-white p-7">
              <p className="flex items-center gap-2 font-extrabold text-ameixa-soft"><PlayCircle size={20} /> Do jeito de sempre</p>
              <ul className="mt-5 space-y-3.5 text-ameixa-soft">
                {["Horários de mamada e remédio de cabeça", "Receitas espalhadas pela galeria do celular", "Dúvidas para o pediatra esquecidas na hora", "Método de sono em vídeo que ninguém lembra de madrugada"].map((t) => (
                  <li key={t} className="flex gap-3"><X size={20} className="mt-0.5 shrink-0 text-rosa-300" />{comEmoji(t)}</li>
                ))}
              </ul>
            </motion.div>
            <motion.div {...sobe} className="rounded-[32px] bg-gradient-to-br from-rosa-100 via-lilas-100 to-azul-100 p-7 shadow-[0_30px_60px_-36px_rgba(108,92,231,0.50)]">
              <p className="flex items-center gap-2 font-extrabold"><Logo tamanho={26} /> Aconchego</p>
              <ul className="mt-5 space-y-3.5">
                {["Mamada, fralda, sono e remédio em um toque", "Agenda com lembrete no calendário do celular", "Receitas e exames em foto, prontos para enviar", "Hora de dormir calculada e guia da madrugada na tela"].map((t) => (
                  <li key={t} className="flex gap-3 font-bold"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-salvia-400 text-white"><Check size={13} strokeWidth={3.5} /></span>{comEmoji(t)}</li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Recursos */}
      <section id="recursos" className="scroll-mt-6 bg-creme pb-24">
        <div className="mx-auto max-w-6xl px-5">
          <motion.div {...sobe} className="text-center">
            <Kicker>O que vem no app</Kicker>
            <h2 className="mt-4 text-4xl font-semibold sm:text-5xl">Tudo na palma da mão.</h2>
          </motion.div>
          <div className="mt-12 grid gap-5 md:grid-cols-6">
            <motion.div {...sobe} className="rounded-[32px] bg-gradient-to-br from-[#2d2660] to-[#3b3480] p-7 text-white md:col-span-4">
              <Moon size={32} className="text-manteiga-200" />
              <h3 className="mt-4 text-2xl font-semibold">Programa de sono</h3>
              <p className="mt-2 max-w-md opacity-90">Em 1 minuto o app entende o sono do seu bebê e monta o plano: hora de dormir calculada, ritual guiado na tela, escada da autonomia sem choro sozinho e um guia para cada vez que ele acordar de madrugada.</p>
              <div className="mt-6 flex flex-wrap gap-2 text-sm font-bold">{["⏰ Hora de dormir", "🛁 Ritual guiado", "🪜 Escada", "🌙 Modo madrugada", "📈 Relatório"].map((t) => <span key={t} className="rounded-full bg-white/15 px-3 py-1.5">{comEmoji(t)}</span>)}</div>
            </motion.div>
            <motion.div {...sobe} className="rounded-[32px] bg-rosa-100 p-7 md:col-span-2">
              <Plus className="text-rosa-400" size={32} />
              <h3 className="mt-4 text-2xl font-semibold">Registro em um toque</h3>
              <p className="mt-2 text-ameixa-soft">Mamada com cronômetro e lado do peito, fralda, sono, remédio, temperatura. A linha do tempo do dia se monta sozinha.</p>
            </motion.div>
            <motion.div {...sobe} className="rounded-[32px] bg-azul-100 p-7 md:col-span-3">
              <CalendarHeart className="text-azul-400" size={32} />
              <h3 className="mt-4 text-2xl font-semibold">Agendinha do bebê</h3>
              <p className="mt-2 text-ameixa-soft">Consultas, vacinas, exames e remédios num calendário, com lembrete no calendário do celular. E um cantinho para anotar as dúvidas e levar para o pediatra.</p>
            </motion.div>
            <motion.div {...sobe} className="rounded-[32px] bg-salvia-100 p-7 md:col-span-3">
              <Camera className="text-salvia-400" size={32} />
              <h3 className="mt-4 text-2xl font-semibold">Pasta de saúde</h3>
              <p className="mt-2 text-ameixa-soft">Fotografe receitas, exames e a caderneta. Controle as doses dos remédios, as vacinas tomadas e o peso e a altura num gráfico.</p>
            </motion.div>
            <motion.div {...sobe} className="rounded-[32px] bg-lilas-100 p-7 md:col-span-2">
              <Timer className="text-lilas-400" size={32} />
              <h3 className="mt-4 text-2xl font-semibold">Próxima soneca</h3>
              <p className="mt-2 text-ameixa-soft">Pela idade e pela hora que acordou, o app mostra a janela certa antes de ele passar do ponto.</p>
            </motion.div>
            <motion.div {...sobe} className="rounded-[32px] bg-manteiga-100 p-7 md:col-span-2">
              <Lock className="text-manteiga-400" size={32} />
              <h3 className="mt-4 text-2xl font-semibold">Seus dados com você</h3>
              <p className="mt-2 text-ameixa-soft">Fotos e informações de saúde ficam guardadas só no seu celular.</p>
            </motion.div>
            <motion.div {...sobe} className="rounded-[32px] bg-rosa-50 p-7 md:col-span-2">
              <BellRing className="text-rosa-400" size={32} />
              <h3 className="mt-4 text-2xl font-semibold">Feito para a madrugada</h3>
              <p className="mt-2 text-ameixa-soft">Tela escura automática à noite, botões grandes e funciona até sem internet.</p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* E ainda vem junto */}
      <section className="pb-24">
        <div className="mx-auto max-w-6xl px-5">
          <motion.div {...sobe} className="text-center">
            <Kicker><Sparkles size={14} /> E ainda vem junto</Kicker>
            <h2 className="mt-4 text-4xl font-semibold sm:text-5xl">O que nenhum app grátis te dá.</h2>
          </motion.div>
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            {[
              { e: "📄", t: "Resumo para o pediatra", d: "Um toque e o app gera um PDF com as últimas 2 semanas: sono, mamadas, febres, remédios, crescimento e as suas dúvidas. É só mostrar na consulta.", bg: "bg-azul-100" },
              { e: "🎶", t: "Ruído branco e luz noturna", d: "Seis sons para dormir (shhh, útero, chuva…) com timer, e uma tela de luz quente para trocar a fralda sem acender a luz. Funciona sem internet.", bg: "bg-lilas-100" },
              { e: "📸", t: "Memórias e mesversário", d: "Primeiro sorriso, primeiro dentinho, primeiros passos. Cada momento vira um card lindo, pronto para postar ou mandar para a família.", bg: "bg-rosa-100" },
              { e: "💉", t: "Vacinas do SUS já no calendário", d: "As vacinas de cada idade com a data sugerida para o seu bebê. Marque as que tomou e receba o lembrete das próximas.", bg: "bg-salvia-100" },
            ].map((x, i) => (
              <motion.div key={x.t} {...sobe} transition={{ duration: 0.5, delay: i * 0.06 }} className={cx("rounded-[32px] p-7", x.bg)}>
                <span className="text-4xl">{comEmoji(x.e)}</span>
                <h3 className="mt-3 text-2xl font-semibold">{comEmoji(x.t)}</h3>
                <p className="mt-2 text-ameixa-soft">{comEmoji(x.d)}</p>
              </motion.div>
            ))}
          </div>
          <motion.div {...sobe} className="mt-5 flex flex-col items-center gap-4 rounded-[32px] bg-gradient-to-br from-manteiga-100 to-rosa-100 p-7 text-center sm:flex-row sm:text-left">
            <span className="text-5xl"><Emoji e="🤰" /></span>
            <div><h3 className="text-2xl font-semibold">Grávida? Comece agora.</h3><p className="mt-1 text-ameixa-soft">O Aconchego já funciona na gestação: semanas, consultas do pré-natal, fotos dos exames, vacinas, mala da maternidade e cronômetro de contrações. No dia do parto, ele vira o app do bebê.</p></div>
          </motion.div>
        </div>
      </section>

      {/* Método */}
      {angulo === "sono" && <section className="relative overflow-hidden bg-gradient-to-b from-creme to-azul-100 py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 lg:grid-cols-2">
          <motion.div {...sobe}>
            <Kicker><HandHeart size={14} /> Sem choro sozinho</Kicker>
            <h2 className="mt-4 text-4xl font-semibold leading-tight sm:text-5xl">Você continua do lado dele. Só ajuda um pouco menos a cada noite.</h2>
            <p className="mt-5 text-lg text-ameixa-soft">O programa de sono usa o método da presença: você fica ao lado do berço, acalma com a voz e a mão, e o bebê aprende aos poucos a pegar no sono, com você ali.</p>
          </motion.div>
          <div className="grid gap-4">
            {[
              { Ic: HeartHandshake, t: "Presença, não abandono", d: "Se ele chorar forte, você pega, acalma e tenta de novo. Quantas vezes precisar.", bg: "bg-rosa-100", c: "text-rosa-400" },
              { Ic: Eye, t: "Sinais antes do relógio", d: "As janelas de sono são um guia, não uma prisão. Os sinais do seu bebê vêm primeiro.", bg: "bg-salvia-100", c: "text-salvia-400" },
              { Ic: Clock, t: "Respeita a idade", d: "Técnicas de autonomia só a partir dos 4 meses. Antes disso, rotina, ambiente e muito colo.", bg: "bg-lilas-100", c: "text-lilas-400" },
            ].map(({ Ic, t, d, bg, c }, i) => (
              <motion.div key={t} {...sobe} transition={{ duration: 0.5, delay: i * 0.1 }} className="flex gap-4 rounded-[28px] bg-white p-6 shadow-[0_14px_30px_-22px_rgba(108,92,231,0.44)]">
                <div className={cx("grid h-12 w-12 shrink-0 place-items-center rounded-2xl", bg, c)}><Ic size={24} /></div>
                <div><h3 className="text-xl font-semibold">{comEmoji(t)}</h3><p className="mt-1 text-ameixa-soft">{comEmoji(d)}</p></div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>}

      {/* Como funciona */}
      <section className="py-24">
        <div className="mx-auto max-w-6xl px-5">
          <motion.div {...sobe} className="text-center">
            <Kicker>Como funciona</Kicker>
            <h2 className="mt-4 text-4xl font-semibold sm:text-5xl">Da compra ao primeiro registro em minutos.</h2>
          </motion.div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Compre", "Pix ou cartão, pagamento único, garantia de 7 dias."],
              ["Entre", "Abra o app e digite o e-mail da compra. Sem senha."],
              ["Personalize", "Nome e idade do bebê: o app se ajusta a ele."],
              ["Use", "Registre o dia, marque a consulta, monte o plano de sono."],
            ].map(([t, d], i) => (
              <motion.div key={t} {...sobe} transition={{ duration: 0.5, delay: i * 0.08 }} className="rounded-[28px] border border-[#ebe6f7] bg-white p-6">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-rosa-100 font-serif text-xl font-semibold text-rosa-600">{comEmoji(i + 1)}</span>
                <h3 className="mt-4 text-xl font-semibold">{comEmoji(t)}</h3>
                <p className="mt-1 text-ameixa-soft">{comEmoji(d)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Feito por pais */}
      <section className="px-4">
        <motion.div {...sobe} className="relative mx-auto max-w-5xl overflow-hidden rounded-[48px] bg-manteiga-200 px-6 py-16 text-center sm:px-16">
          <Lua className="absolute -right-4 -top-4 h-28 w-28 opacity-60" />
          <Kicker className="bg-white">Feito por pais</Kicker>
          <blockquote className="mx-auto mt-6 max-w-3xl font-serif text-2xl leading-snug sm:text-3xl">
            “Nós passamos por essas madrugadas. O Aconchego é o que gostaríamos de ter tido no celular naquela época.”
          </blockquote>
          <p className="mx-auto mt-6 max-w-2xl text-ameixa-soft">Reunimos num app simples a rotina que funciona, organizada a partir das recomendações da Sociedade Brasileira de Pediatria. Sem promessa milagrosa: tudo organizado num lugar só, um caminho claro para o sono e você no controle. O pai também usa: é só entrar com o mesmo e-mail no celular dele.</p>
        </motion.div>
      </section>

      {/* Para quem */}
      <section className="py-24">
        <div className="mx-auto max-w-5xl px-5">
          <motion.div {...sobe} className="text-center">
            <Kicker>Para quem é</Kicker>
            <h2 className="mt-4 text-4xl font-semibold sm:text-5xl">Seja sincera com você mesma.</h2>
          </motion.div>
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            <motion.div {...sobe} className="rounded-[32px] border-2 border-salvia-400 bg-white p-7">
              <h3 className="text-2xl font-semibold">É para você se…</h3>
              <ul className="mt-4 space-y-3">
                {A.paraQuem.map((t) => (
                  <li key={t} className="flex gap-3"><Check size={20} className="mt-0.5 shrink-0 text-salvia-400" strokeWidth={3} />{comEmoji(t)}</li>
                ))}
              </ul>
            </motion.div>
            <motion.div {...sobe} className="rounded-[32px] border border-[#ebe6f7] bg-white p-7">
              <h3 className="text-2xl font-semibold">Não é para você se…</h3>
              <ul className="mt-4 space-y-3 text-ameixa-soft">
                {["procura uma solução mágica para hoje à noite", "o bebê tem um problema de saúde que afeta o sono (refluxo, apneia, alergias) sem orientação do pediatra", "quer substituir o acompanhamento médico, que o app não substitui"].map((t) => (
                  <li key={t} className="flex gap-3"><X size={20} className="mt-0.5 shrink-0 text-rosa-300" />{comEmoji(t)}</li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Preço */}
      <section id="preco" className="scroll-mt-6 bg-[radial-gradient(ellipse_at_50%_30%,#eeeaff_0,transparent_60%)] pb-24">
        <div className="mx-auto max-w-6xl px-5 text-center">
          <motion.div {...sobe}>
            <Kicker>Comece hoje</Kicker>
            <h2 className="mt-4 text-4xl font-semibold sm:text-5xl">Aconchego completo</h2>
          </motion.div>
          <motion.div {...sobe} className="relative mx-auto mt-10 max-w-[460px] rounded-[40px] bg-white p-8 text-left shadow-[0_40px_80px_-40px_rgba(108,92,231,0.50)] ring-2 ring-rosa-300">
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-rosa-400 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white">App completo</div>
            <p className="text-center font-serif text-7xl font-semibold"><span className="align-super text-2xl">R$</span>{comEmoji(PRECO)}</p>
            <p className="text-center text-ameixa-soft">pagamento único · acesso imediato</p>
            <ul className="my-7 space-y-3">
              {["Programa de sono com plano personalizado", "Ruído branco e luz noturna", "Registro de mamadas, fraldas, sono e remédios", "Agenda, vacinas do SUS e lembretes no celular", "Resumo em PDF para o pediatra", "Receitas e exames em foto", "Memórias e cards de mesversário", "Modo gestante, iPhone e Android, sem loja"].map((t) => (
                <li key={t} className="flex gap-3 border-b border-[#ebe6f7] pb-3 last:border-0"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-salvia-100 text-salvia-600"><Check size={14} strokeWidth={3} /></span>{comEmoji(t)}</li>
              ))}
            </ul>
            <CTA className="w-full">Quero começar hoje</CTA>
            <p className="mt-4 rounded-2xl bg-lilas-100 p-3 text-center text-sm">No checkout, você pode incluir o <b>Guia das Fases 0 a 12 meses</b>: o que esperar do bebê em cada mês.</p>
            <div className="mt-4 flex items-center gap-4 rounded-2xl bg-azul-100 p-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white font-serif text-3xl font-semibold text-azul-400">7</span>
              <p className="text-sm"><b>dias de garantia.</b> Se não for para você, peça o reembolso pela própria plataforma de pagamento.</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FAQ */}
      <section className="pb-24">
        <div className="mx-auto max-w-3xl px-5">
          <motion.div {...sobe} className="text-center">
            <Kicker>Dúvidas</Kicker>
            <h2 className="mt-4 text-4xl font-semibold">Perguntas frequentes</h2>
          </motion.div>
          <div className="mt-10 space-y-3 [--line:#ebe6f7] [--surface:#fff]">
            <Pergunta q="Preciso deixar meu bebê chorar?">Não. O programa de sono usa o método da presença: você fica ao lado e ajuda cada vez menos. Se ele chorar forte, você pega, acalma e tenta de novo.</Pergunta>
            <Pergunta q="Vou ficar presa a horários rígidos?">Não. As janelas de sono são um guia para você não perder o ponto, mas os sinais do bebê vêm primeiro. A ideia é uma rotina que cabe na vida real.</Pergunta>
            <Pergunta q="Serve para quem está grávida?">Sim. Na gestação o app mostra as semanas, organiza o pré-natal, os exames, as vacinas, a mala da maternidade e tem um cronômetro de contrações. Quando o bebê nasce, ele vira o app do bebê, sem perder nada.</Pergunta>
            <Pergunta q="Funciona para recém-nascido?">Para bebês com menos de 4 meses, o app indica só a parte de rotina (janelas, ambiente, ritual e horários), que é o que faz sentido nessa idade.</Pergunta>
            <Pergunta q="Em quanto tempo vou ver resultado?">Cada bebê tem seu ritmo. Muitas famílias percebem mudanças nas primeiras noites, e a melhora completa costuma vir em 2 a 3 semanas. Não prometemos noite inteira em data marcada: prometemos um caminho claro.</Pergunta>
            <Pergunta q="Como acesso? Precisa baixar na loja?">Não precisa de loja. Depois da compra, abra o link do app, digite o e-mail da compra e coloque o ícone na tela inicial do celular.</Pergunta>
            <Pergunta q="O pai pode usar também?">Sim, é só entrar com o mesmo e-mail no celular dele. Os registros, fotos e anotações ficam em cada aparelho.</Pergunta>
            <Pergunta q="Os lembretes funcionam com o app fechado?">Sim. Cada compromisso tem o botão de adicionar ao calendário do celular (iPhone ou Google Agenda), e é o próprio calendário que avisa.</Pergunta>
            <Pergunta q="As fotos das receitas ficam onde?">Só no seu celular. Nada de saúde do seu bebê vai para a internet. Você pode fazer uma cópia de segurança e guardar no Drive ou no WhatsApp quando quiser.</Pergunta>
            <Pergunta q="Isso substitui o pediatra?">Não. O app ajuda a organizar a rotina. Ronco forte, pausas na respiração, febre ou pouco ganho de peso devem ser vistos pelo pediatra.</Pergunta>
            <Pergunta q="E se eu não gostar?">Você tem 7 dias de garantia. É só pedir o reembolso pela plataforma de pagamento.</Pergunta>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#ebe6f7] px-5 py-12 text-center text-sm text-ameixa-soft">
        <p className="flex items-center justify-center gap-2 font-serif text-lg font-semibold text-ameixa"><Logo tamanho={28} /> Aconchego</p>
        <p className="mx-auto mt-3 max-w-xl">O conteúdo do Aconchego tem caráter educativo e não substitui consulta, diagnóstico ou tratamento com pediatra ou outro profissional de saúde.</p>
        <p className="mx-auto mt-2 max-w-xl">Este site não faz parte do site do Facebook ou da Meta Platforms, Inc., e não é endossado pelo Facebook.</p>
      </footer>

      <AnimatePresence>
        {rolou && (
          <motion.div initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }}
            className="fixed inset-x-0 bottom-0 z-30 border-t border-[#ebe6f7] bg-creme/95 px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 backdrop-blur md:hidden">
            <CTA className="w-full" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
