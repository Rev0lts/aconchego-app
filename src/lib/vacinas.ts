/**
 * Calendário Nacional de Vacinação (Ministério da Saúde), vacinas da criança até 4 anos
 * e da gestante. Fonte: gov.br/saude/pt-br/vacinacao/calendario, conferido em dez/2026.
 * As datas do app são só sugestões pela idade: quem decide é o posto, com a caderneta.
 */
export type DoseSUS = { id: string; meses: number; nome: string; dose: string; nota?: string };

export const VACINAS_CRIANCA: DoseSUS[] = [
  { id: "hepb-0", meses: 0, nome: "Hepatite B", dose: "dose ao nascer" },
  { id: "bcg", meses: 0, nome: "BCG", dose: "dose única" },
  { id: "penta-1", meses: 2, nome: "Pentavalente (DTP+Hib+HB)", dose: "1ª dose" },
  { id: "vip-1", meses: 2, nome: "Poliomielite inativada (VIP)", dose: "1ª dose" },
  { id: "rota-1", meses: 2, nome: "Rotavírus", dose: "1ª dose" },
  { id: "pneumo-1", meses: 2, nome: "Pneumocócica", dose: "1ª dose" },
  { id: "menc-1", meses: 3, nome: "Meningocócica C", dose: "1ª dose" },
  { id: "penta-2", meses: 4, nome: "Pentavalente (DTP+Hib+HB)", dose: "2ª dose" },
  { id: "vip-2", meses: 4, nome: "Poliomielite inativada (VIP)", dose: "2ª dose" },
  { id: "rota-2", meses: 4, nome: "Rotavírus", dose: "2ª dose" },
  { id: "pneumo-2", meses: 4, nome: "Pneumocócica", dose: "2ª dose" },
  { id: "menc-2", meses: 5, nome: "Meningocócica C", dose: "2ª dose" },
  { id: "penta-3", meses: 6, nome: "Pentavalente (DTP+Hib+HB)", dose: "3ª dose" },
  { id: "vip-3", meses: 6, nome: "Poliomielite inativada (VIP)", dose: "3ª dose" },
  { id: "flu-1", meses: 6, nome: "Influenza (gripe)", dose: "1ª dose", nota: "Na primeira vez são 2 doses com 30 dias de intervalo. Depois, 1 dose por ano até os 5 anos." },
  { id: "covid-1", meses: 6, nome: "Covid-19", dose: "1ª dose" },
  { id: "covid-2", meses: 7, nome: "Covid-19", dose: "2ª dose" },
  { id: "covid-3", meses: 9, nome: "Covid-19", dose: "3ª dose" },
  { id: "fa-1", meses: 9, nome: "Febre amarela", dose: "1ª dose", nota: "Em viagem para área de risco, vacinar pelo menos 10 dias antes." },
  { id: "pneumo-r", meses: 12, nome: "Pneumocócica", dose: "reforço" },
  { id: "acwy", meses: 12, nome: "Meningocócica ACWY", dose: "dose única" },
  { id: "scr-1", meses: 12, nome: "Tríplice viral (sarampo, caxumba, rubéola)", dose: "1ª dose" },
  { id: "dtp-r1", meses: 15, nome: "DTP (tríplice bacteriana)", dose: "1º reforço" },
  { id: "vip-r1", meses: 15, nome: "Poliomielite inativada (VIP)", dose: "1º reforço" },
  { id: "scr-2", meses: 15, nome: "Tríplice viral", dose: "2ª dose" },
  { id: "varicela-1", meses: 15, nome: "Varicela (catapora)", dose: "1ª dose" },
  { id: "hepa", meses: 15, nome: "Hepatite A", dose: "dose única" },
  { id: "dtp-r2", meses: 48, nome: "DTP (tríplice bacteriana)", dose: "2º reforço" },
  { id: "vip-r2", meses: 48, nome: "Poliomielite inativada (VIP)", dose: "2º reforço" },
  { id: "varicela-2", meses: 48, nome: "Varicela (catapora)", dose: "2ª dose" },
  { id: "fa-r", meses: 48, nome: "Febre amarela", dose: "reforço" },
];

export type DoseGestante = { id: string; semana: number | null; nome: string; quando: string };
export const VACINAS_GESTANTE: DoseGestante[] = [
  { id: "g-flu", semana: null, nome: "Influenza (gripe)", quando: "Em qualquer fase da gestação, na campanha anual" },
  { id: "g-covid", semana: null, nome: "Covid-19", quando: "1 dose em cada gestação" },
  { id: "g-hepb", semana: null, nome: "Hepatite B", quando: "Se o esquema de 3 doses estiver incompleto" },
  { id: "g-dtpa", semana: 20, nome: "dTpa (difteria, tétano e coqueluche)", quando: "A partir da 20ª semana, em cada gestação" },
  { id: "g-vsr", semana: 28, nome: "VSR (protege o bebê da bronquiolite)", quando: "A partir da 28ª semana, em cada gestação" },
];

export const FONTE_VACINAS = "Calendário Nacional de Vacinação 2026, Ministério da Saúde";

/** Data sugerida: nascimento + meses. */
export function dataSugerida(nasc: string, meses: number) {
  const d = new Date(nasc + "T12:00:00");
  d.setMonth(d.getMonth() + meses);
  return d;
}

export const rotuloIdade = (m: number) => (m === 0 ? "Ao nascer" : m < 12 ? `${m} meses` : m === 12 ? "12 meses" : m === 15 ? "15 meses" : `${m / 12} anos`);
