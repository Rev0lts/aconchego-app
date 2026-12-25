import { CampoData } from "../campos";
import { SexoEscolha } from "./Boas";
import type { Sexo } from "../lib/genero";
import { comEmoji, Emoji } from "../lib/emoji";
import { useRef, useState } from "react";
import { Camera, ChevronRight, LogOut, Moon, Smartphone, Sun } from "lucide-react";
import { Link } from "react-router-dom";
import { AvisoIphone, CartaoBackup, abrirInstalar } from "./Passos";
import { gestacao } from "./Gestante";
import { Cabecalho } from "./comum";
import type { Ctx } from "./AppMae";
import { avisarFoto, comprimir, salvarFoto, useFoto } from "../lib/dados";
import { hojeISO, ls, useLocal } from "../lib/store";
import { idadeTexto } from "../lib/sono";
import { Botao, Cartao, Campo, cx, inputCls, useToast } from "../ui";

export function FotoBebe({ tamanho = 64, className = "" }: { tamanho?: number; className?: string }) {
  const url = useFoto("bebe");
  return (
    <div className={cx("grid shrink-0 place-items-center overflow-hidden rounded-full bg-surface/80 ring-4 ring-white/70", className)} style={{ width: tamanho, height: tamanho }}>
      {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : <span style={{ fontSize: tamanho * 0.5 }}><Emoji e="👶" /></span>}
    </div>
  );
}

export default function Perfil({ ctx, tema }: { ctx: Ctx; tema: { noite: boolean; alternar: () => void } }) {
  const [bebe, setBebe] = useLocal<{ nome: string; nasc: string; gestante?: boolean; sexo?: Sexo } | null>("ac_bebe", null);
  const [sexo, setSexo] = useState<Sexo | undefined>(bebe?.sexo);
  const gest = !!bebe?.gestante;
  const [nome, setNome] = useState(bebe?.nome ?? "");
  const [nasc, setNasc] = useState(bebe?.nasc ?? "");
  const arq = useRef<HTMLInputElement>(null);
  const toast = useToast();
  return (
    <>
      <Cabecalho etiqueta="Perfil" titulo={gest ? "Minha gestação" : `${bebe?.nome ?? "Bebê"}`} />
      <div className="space-y-4 px-4">
        <Cartao className="flex flex-col items-center text-center">
          <button onClick={() => arq.current?.click()} className="relative">
            <FotoBebe tamanho={120} className="!ring-rosa-t" />
            <span className="absolute bottom-1 right-1 grid h-9 w-9 place-items-center rounded-full bg-rosa-400 text-white shadow"><Camera size={18} /></span>
          </button>
          <input ref={arq} type="file" accept="image/*" className="hidden" onChange={async (e) => {
            const f = e.target.files?.[0]; if (!f) return;
            await salvarFoto("bebe", await comprimir(f, 800)); avisarFoto("bebe"); toast("Foto atualizada 💗");
          }} />
          <p className="mt-3 text-sm text-ink-soft">{comEmoji(bebe ? (gest ? gestacao(bebe.nasc).texto : idadeTexto(bebe.nasc)) : "")}</p>
        </Cartao>
        <Cartao className="space-y-3">
          <Campo rot="Nome do bebê"><input value={nome} onChange={(e) => setNome(e.target.value)} placeholder={gest ? "Ainda sem nome? Tudo bem" : ""} className={inputCls} /></Campo>
          <div><p className="mb-1.5 text-sm font-bold text-ink-soft">{gest ? "Menina ou menino?" : "Sexo"}</p><SexoEscolha valor={sexo} mudar={setSexo} gest={gest} /></div>
          <Campo rot={gest ? "Data prevista do parto" : "Data de nascimento"}><CampoData {...(gest ? { min: (() => { const d = new Date(); d.setDate(d.getDate() - 21); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })() } : { max: hojeISO() })} value={nasc} onChange={setNasc} /></Campo>
          <Botao className="w-full" disabled={(!gest && !nome.trim()) || !nasc} onClick={() => { setBebe(gest ? { nome: nome.trim(), nasc, gestante: true, sexo } : { nome: nome.trim(), nasc, sexo }); toast("Dados salvos"); }}>Salvar</Botao>
        </Cartao>
        {!gest && (
          <Link to="/app/memorias" className="block">
            <Cartao tom="rosa" className="flex items-center gap-3"><span className="text-2xl"><Emoji e="📸" /></span><p className="flex-1 font-bold">Memórias, marcos e mesversários</p><ChevronRight className="text-ink-mute" /></Cartao>
          </Link>
        )}
        <AvisoIphone />
        <CartaoBackup />
        <Cartao className="space-y-2">
          <button onClick={abrirInstalar} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left font-bold"><Smartphone size={20} /> Colocar na tela inicial</button>
          <button onClick={tema.alternar} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left font-bold">
            {tema.noite ? <Sun size={20} className="shrink-0" /> : <Moon size={20} className="shrink-0" />}
            <span><span className="block">{tema.noite ? "Usar modo dia" : "Usar modo noite"}</span><span className="block text-xs font-semibold text-ink-mute">O app escurece sozinho das 20h às 6h</span></span>
          </button>
          <button onClick={() => { ["ac_token", "ac_cache"].forEach((k) => ls.del(k)); location.href = "/app"; }} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left font-bold text-rosa-600">
            <LogOut size={20} /> Sair
          </button>
        </Cartao>
        <Cartao tom="salvia" className="text-sm">
          <p className="font-bold"><Emoji e="🔒" /> Seus dados ficam no seu celular</p>
          <p className="mt-1 text-ink-soft">Registros, agenda, anotações e fotos de receitas ficam guardados só neste aparelho. Ninguém mais tem acesso, nem a gente.</p>
        </Cartao>
        <p className="pb-4 text-center text-xs text-ink-mute">Conta: {comEmoji(ctx.sessao.nome)}</p>
      </div>
    </>
  );
}
