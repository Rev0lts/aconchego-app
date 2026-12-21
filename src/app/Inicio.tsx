import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ChevronRight, Moon, Sun, Sunrise } from "lucide-react";
import type { Ctx } from "./AppMae";
import { Bloqueado, Instalar, diaAtual, useDiario } from "./comum";
import { CheckinManha } from "./ferramentas";
import { abrirMadrugada, horaDeDormirHoje, type Horarios } from "./metodo";
import { dur, hhmm, ls, useAgora, useLocal } from "../lib/store";
import { idadeMeses, idadeTexto, janelaPara, resumo24h } from "../lib/sono";
import { Anel, Cartao, Estrela, Lua, Nuvem, cx, useToast } from "../ui";

function saudacao(h: number) {
  if (h >= 5 && h < 12) return { txt: "Bom dia", Ic: Sunrise, ceu: "from-manteiga-200 via-rosa-100 to-azul-100" };
  if (h >= 12 && h < 18) return { txt: "Boa tarde", Ic: Sun, ceu: "from-azul-200 via-azul-100 to-rosa-100" };
  return { txt: "Boa noite", Ic: Moon, ceu: "from-[#5a4d72] via-[#7a5065] to-[#3b3040]" };
}

export default function Inicio({ ctx, tema }: { ctx: Ctx; tema: { noite: boolean; alternar: () => void } }) {
  const agora = useAgora(30000);
  const h = new Date(agora).getHours();
  const s0 = saudacao(h);
  const s = tema.noite && s0.txt !== "Boa noite" ? { ...s0, ceu: "from-[#5a4d72] via-[#7a5065] to-[#3b3040]" } : s0;
  const noiteCeu = s.txt === "Boa noite" || tema.noite;
  const mae = (ls.get<string>("ac_mae", "") || ctx.sessao.nome || "").split(" ")[0];
  const bebe = ctx.bebe!;
  const diario = useDiario();
  const r = resumo24h(diario.ev);
  const toast = useToast();
  const ultimo = diario.ev.at(-1);
  const meses = idadeMeses(bebe.nasc);
  const [missoes] = useLocal<Record<number, number[]>>("ac_missoes", {});
  const [ferr] = useLocal<Record<number, boolean>>("ac_ferr", {});
  const [horarios] = useLocal<Horarios | null>("ac_horarios", null);
  const dormirHoje = horaDeDormirHoje(horarios);

  return (
    <div className="space-y-4 px-4 pt-[calc(12px+env(safe-area-inset-top))]">
      {/* Céu */}
      <motion.section
        initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
        className={cx("relative overflow-hidden rounded-[32px] bg-gradient-to-br p-6 pb-16", s.ceu, noiteCeu ? "text-[#fbeef1]" : "text-ameixa")}
      >
        {noiteCeu ? (
          <>
            <Lua className="absolute right-6 top-5 h-14 w-14" />
            {[[18, 30], [62, 18], [80, 60], [40, 70]].map(([x, y], i) => (
              <Estrela key={i} className="absolute h-3 w-3 animate-brilha" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.7}s` }} />
            ))}
          </>
        ) : (
          <div className="absolute right-5 top-5 h-14 w-14 rounded-full bg-manteiga-200 shadow-[0_0_40px_10px_rgba(253,238,196,.8)]" />
        )}
        <Nuvem className="absolute -bottom-2 left-[-10px] w-44 opacity-90" cor={noiteCeu ? "#4e3a4a" : "#fff"} />
        <Nuvem className="absolute -bottom-4 right-[-20px] w-36 opacity-80" cor={noiteCeu ? "#5a4560" : "#fff"} />
        <div className="relative flex items-start justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-sm font-bold opacity-80"><s.Ic size={16} /> {s.txt}{mae ? `, ${mae}` : ""}</p>
            <h1 className="mt-1 text-[1.75rem] font-semibold leading-tight">Como está {bebe.nome} hoje?</h1>
            <p className="mt-1 text-sm font-bold opacity-75">{bebe.nome} tem {idadeTexto(bebe.nasc)}</p>
          </div>
        </div>
        <button
          onClick={() => { tema.alternar(); toast(tema.noite ? "Modo dia ligado" : "Modo noite ligado"); }}
          className="absolute bottom-4 right-4 z-10 rounded-full bg-white/70 px-3 py-1.5 text-xs font-extrabold text-ameixa backdrop-blur"
        >
          {tema.noite ? "☀️ Modo dia" : "🌙 Modo noite"}
        </button>
      </motion.section>

      <Instalar />

      {ctx.tem("sono") && (diaAtual() > 1 || ls.get("ac_diag", null)) && <CheckinManha nome={bebe.nome} compacto />}

      {(h >= 19 || h < 7) && (
        <motion.button whileTap={{ scale: 0.97 }} onClick={abrirMadrugada}
          className="flex w-full items-center justify-between rounded-[28px] bg-gradient-to-br from-[#5a4d72] to-[#7a5065] p-5 text-left text-[#fbeef1] shadow-macia">
          <div><p className="text-xs font-extrabold uppercase tracking-wider opacity-70">Modo madrugada</p><p className="font-serif text-xl font-semibold">{bebe.nome} acordou à noite?</p><p className="text-sm opacity-75">Um guia passo a passo, na hora.</p></div>
          <Moon size={30} />
        </motion.button>
      )}

      {dormirHoje && (
        <Cartao tom="lilas" className="flex items-center justify-between">
          <div><p className="text-xs font-extrabold text-ink-soft">Hora de dormir hoje</p><p className="font-serif text-2xl font-semibold">{dormirHoje.hora}</p></div>
          <p className="max-w-[55%] text-right text-sm text-ink-soft">Comece o ritual uns 25 minutos antes.</p>
        </Cartao>
      )}

      {/* Plano */}
      {ctx.tem("sono") ? (
        (() => {
          const dia = diaAtual();
          const d = ctx.itens("sono").find((x) => x.tipo === "dia" && x.dia === dia);
          const feitos = (missoes[dia] || []).length;
          const concluidos = ctx.itens("sono").filter((x) => x.tipo === "dia" && x.missoes && ferr[x.dia] && (missoes[x.dia] || []).length >= x.missoes.length).length;
          return (
            <Link to="/app/plano" className="block">
              <Cartao className="flex items-center gap-4">
                <Anel valor={concluidos / 10} tamanho={84}>
                  <div><div className="font-serif text-2xl font-semibold leading-none">{dia}</div><div className="text-[10px] font-extrabold text-ink-mute">DE 10</div></div>
                </Anel>
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-[.08em] text-rosa-600 noite:text-rosa-300">Dia {dia} · {feitos}/{d?.missoes?.length ?? 0} missões</span>
                  <h2 className="text-lg font-semibold leading-snug">{d?.titulo}</h2>
                  <p className="truncate text-sm text-ink-soft">{d?.subtitulo}</p>
                </div>
                <ChevronRight className="shrink-0 text-ink-mute" />
              </Cartao>
            </Link>
          );
        })()
      ) : (
        <Bloqueado nome="Plano Sono Tranquilo" desc="Os 10 dias para criar a rotina de sono do bebê." url={ctx.checkout("sono")} emoji="🌙" />
      )}

      {/* Sono agora */}
      <div className="grid grid-cols-2 gap-3">
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={() => { const t = diario.registrar(); toast(t === "dorme" ? `${bebe.nome} dormiu 🌙` : `${bebe.nome} acordou ☀️`); }}
          className={cx("col-span-2 flex items-center justify-between rounded-[28px] p-5 text-left text-ameixa shadow-macia",
            diario.dorme ? "bg-gradient-to-br from-lilas-200 to-rosa-200" : "bg-gradient-to-br from-manteiga-200 to-[#f9d3b8]")}
        >
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[.08em] opacity-70">{diario.dorme ? "Dormindo agora" : "Acordado"}</p>
            <p className="font-serif text-2xl font-semibold">
              {ultimo ? dur((agora - ultimo.t) / 6e4) : "Toque para registrar"}
            </p>
            <p className="text-sm font-bold opacity-70">{ultimo ? `desde ${hhmm(ultimo.t)}` : "o primeiro sono do dia"}</p>
          </div>
          <div className={cx("grid h-16 w-16 place-items-center rounded-full bg-white/70 text-3xl", diario.dorme && "animate-respira")}>
            {diario.dorme ? "☀️" : "🌙"}
          </div>
        </motion.button>
        <Cartao tom="azul" className="!p-4">
          <p className="text-xs font-extrabold text-ink-soft">Sono em 24h</p>
          <p className="font-serif text-2xl font-semibold">{r.total ? dur(r.total) : "–"}</p>
        </Cartao>
        {!diario.dorme && ultimo && meses !== null ? (
          <Link to="/app/janelas">
            <Cartao tom="salvia" className="!p-4">
              <p className="text-xs font-extrabold text-ink-soft">Próxima soneca</p>
              <p className="font-serif text-2xl font-semibold">{hhmm(ultimo.t + janelaPara(meses).de * 6e4)}</p>
            </Cartao>
          </Link>
        ) : (
          <Cartao tom="salvia" className="!p-4">
            <p className="text-xs font-extrabold text-ink-soft">Sonecas hoje</p>
            <p className="font-serif text-2xl font-semibold">{r.sonecas}</p>
          </Cartao>
        )}
      </div>

      {/* Fase */}
      {ctx.tem("fases") && meses !== null ? (
        (() => {
          const mes = Math.min(12, Math.max(1, Math.floor(meses) + 1));
          const f = ctx.itens("fases").find((x) => x.tipo === "fase" && x.mes === mes);
          return f ? (
            <Link to="/app/fases" className="block">
              <Cartao tom="lilas">
                <span className="text-[11px] font-extrabold uppercase tracking-[.08em] text-lilas-400">Fase atual · {mes}º mês</span>
                <h2 className="text-xl font-semibold">{f.titulo}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{f.sono}</p>
              </Cartao>
            </Link>
          ) : null;
        })()
      ) : !ctx.tem("fases") ? (
        <Bloqueado nome="Guia das Fases 0 a 12 meses" desc={`O que esperar de ${bebe.nome} em cada mês: sono, alimentação, comportamento e marcos.`} url={ctx.checkout("fases")} emoji="🌱" />
      ) : null}

      <p className="px-6 pb-2 pt-4 text-center text-xs text-ink-mute">
        O Aconchego não substitui o acompanhamento do pediatra.<br />
        <button className="mt-2 underline" onClick={() => { ["ac_token", "ac_cache"].forEach((k) => ls.del(k)); location.href = "/app"; }}>Sair</button>
      </p>
    </div>
  );
}
