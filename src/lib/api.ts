const API = "https://nfnhuodrorrljjuroszx.supabase.co/functions/v1/ac-api";

export type Item = { modulo: string; chave: string; ordem: number; dados: any };
export type Sessao = { nome: string; modulos: string[]; bloqueados: Record<string, string>; conteudo: Item[] };

async function post(body: unknown) {
  const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  let j: any = {};
  try {
    j = await r.json();
  } catch {
    /* corpo vazio */
  }
  return { ok: r.ok, status: r.status, ...j };
}

export const entrar = (email: string) => post({ acao: "login", email });
export const buscarConteudo = (token: string) => post({ acao: "conteudo", token });

/** Link do checkout de cada módulo (preencher depois de criar os produtos na Kiwify). */
export const CHECKOUT: Record<string, string> = {
  sono: "https://pay.kiwify.com.br/UtK76e7",
  fases: "https://pay.kiwify.com.br/obgru0U",
};
