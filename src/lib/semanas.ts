/**
 * A gestação semana a semana: tamanho médio do bebê (comparado a uma fruta ou legume), o que acontece
 * com ele e com a mãe, e uma dica. Medidas aproximadas de referências de crescimento fetal: até a 19ª
 * semana, do alto da cabeça ao bumbum; a partir da 20ª, da cabeça aos pés. Informação geral: o pré-natal
 * acompanha cada caso.
 */
export type Semana = { s: number; emoji: string; fruta: string; cm: string; g?: string; bebe: string; voce: string; dica?: string };

export const SEMANAS: Semana[] = [
  { s: 4, emoji: "🌱", fruta: "uma semente de papoula", cm: "0,1 cm", bebe: "O embrião acabou de se fixar no útero e a placenta começa a se formar.", voce: "Talvez seja a semana do teste positivo. A menstruação atrasou e os seios podem ficar sensíveis.", dica: "Procure a unidade de saúde para começar o pré-natal e pergunte sobre o ácido fólico." },
  { s: 5, emoji: "🌱", fruta: "uma semente de gergelim", cm: "0,2 cm", bebe: "Começam a se formar o coração, o cérebro e a medula.", voce: "Cansaço, vontade de fazer xixi toda hora e um pouco de enjoo são comuns.", dica: "Evite álcool, cigarro e remédios por conta própria. Leve suas dúvidas para a primeira consulta." },
  { s: 6, emoji: "🫘", fruta: "uma lentilha", cm: "0,4 cm", bebe: "O coraçãozinho começa a bater, bem rápido.", voce: "O enjoo costuma aparecer por aqui, às vezes o dia inteiro.", dica: "Refeições pequenas e frequentes ajudam no enjoo. Bolacha de água e sal ao acordar também." },
  { s: 7, emoji: "🫐", fruta: "um mirtilo", cm: "1 cm", bebe: "Surgem os brotinhos dos braços e das pernas.", voce: "Os seios crescem e o olfato fica mais forte. Cheiros comuns podem incomodar.", dica: "Beba água aos golinhos ao longo do dia, principalmente se estiver vomitando." },
  { s: 8, emoji: "🫐", fruta: "uma framboesa", cm: "1,6 cm", g: "1 g", bebe: "Os dedinhos começam a se separar e ele já faz pequenos movimentos.", voce: "Enjoo e sono no auge. Tudo bem descansar mais.", dica: "Os primeiros exames de sangue e de urina costumam ser pedidos nesta fase." },
  { s: 9, emoji: "🍒", fruta: "uma cereja", cm: "2,3 cm", g: "2 g", bebe: "Os órgãos principais estão no lugar e continuam se desenvolvendo.", voce: "Pode surgir azia e intestino preso por causa dos hormônios.", dica: "Frutas, verduras e bastante água ajudam o intestino." },
  { s: 10, emoji: "🍓", fruta: "um morango", cm: "3,1 cm", g: "4 g", bebe: "Agora é chamado de feto. Já tem unhas começando a crescer.", voce: "A barriga ainda não aparece, mas as roupas podem apertar na cintura.", dica: "Combine com o seu obstetra a data do ultrassom do 1º trimestre." },
  { s: 11, emoji: "🥝", fruta: "um kiwi", cm: "4,1 cm", g: "7 g", bebe: "Mexe braços e pernas, abre e fecha as mãos.", voce: "Para muitas mulheres, o enjoo começa a dar uma trégua.", dica: "Entre 11 e 14 semanas é feito o ultrassom com a translucência nucal." },
  { s: 12, emoji: "🍋", fruta: "um limão", cm: "5,4 cm", g: "14 g", bebe: "Os reflexos aparecem: ele pode chupar o dedo e se assustar com barulhos.", voce: "O útero sobe e a vontade de fazer xixi diminui um pouco.", dica: "Fim do 1º trimestre. Muitas famílias escolhem este momento para contar a novidade." },
  { s: 13, emoji: "🍋", fruta: "um limão-siciliano", cm: "7,4 cm", g: "23 g", bebe: "As cordas vocais e os dentinhos começam a se formar por dentro.", voce: "A energia costuma voltar. Bom momento para caminhar e se alongar.", dica: "Atividade física leve faz bem, se o seu obstetra liberar." },
  { s: 14, emoji: "🍑", fruta: "um pêssego", cm: "8,7 cm", g: "43 g", bebe: "Faz caretas e já movimenta os músculos do rosto.", voce: "Começa o 2º trimestre, geralmente o mais tranquilo da gestação.", dica: "Use protetor solar: as manchas no rosto (melasma) são comuns na gravidez." },
  { s: 15, emoji: "🍎", fruta: "uma maçã", cm: "10 cm", g: "70 g", bebe: "Já percebe a luz através da barriga e os ossos ficam mais firmes.", voce: "Pode aparecer congestão nasal e sangramento leve na gengiva.", dica: "Escova macia e uma consulta com o dentista no pré-natal são uma ótima ideia." },
  { s: 16, emoji: "🥑", fruta: "um abacate", cm: "11,6 cm", g: "100 g", bebe: "Os movimentos ficam mais coordenados. Ele ouve as primeiras vibrações.", voce: "A barriga começa a aparecer. Algumas mães de segunda viagem já sentem o bebê.", dica: "Dormir de lado, com um travesseiro entre os joelhos, fica mais confortável daqui em diante." },
  { s: 17, emoji: "🧅", fruta: "uma cebola", cm: "13 cm", g: "140 g", bebe: "Começa a acumular gordurinha, que vai ajudar a manter o calor depois do parto.", voce: "O apetite aumenta. O centro de equilíbrio muda com a barriga.", dica: "Sapatos baixos e confortáveis ajudam a evitar quedas." },
  { s: 18, emoji: "🍠", fruta: "uma batata-doce", cm: "14,2 cm", g: "190 g", bebe: "As orelhas estão no lugar e ele já ouve sons de dentro do seu corpo.", voce: "Muitas mulheres sentem os primeiros movimentos, como bolhinhas.", dica: "Converse e cante para o bebê: ele já está aprendendo a sua voz." },
  { s: 19, emoji: "🥭", fruta: "uma manga", cm: "15,3 cm", g: "240 g", bebe: "A pele fica coberta por uma camada protetora chamada vérnix.", voce: "Dores leves nas laterais da barriga são o útero crescendo.", dica: "Se o morfológico do 2º trimestre ainda não está marcado, é hora de marcar." },
  { s: 20, emoji: "🍌", fruta: "uma banana", cm: "25,6 cm", g: "300 g", bebe: "Metade da gestação! Ele engole líquido amniótico e treina a digestão.", voce: "O umbigo pode começar a ficar para fora. Os movimentos ficam mais claros.", dica: "Entre 20 e 24 semanas é feito o ultrassom morfológico. A vacina dTpa pode ser tomada a partir de agora." },
  { s: 21, emoji: "🥕", fruta: "uma cenoura", cm: "26,7 cm", g: "360 g", bebe: "Tem períodos de sono e de agitação, e você começa a perceber o ritmo dele.", voce: "Pode aparecer inchaço leve nos pés no fim do dia.", dica: "Elevar as pernas e beber água ajuda no inchaço." },
  { s: 22, emoji: "🥭", fruta: "um mamão papaia", cm: "27,8 cm", g: "430 g", bebe: "Os sentidos se desenvolvem: tato, paladar e audição.", voce: "Estrias podem aparecer. Hidratar a pele alivia a coceira.", dica: "Bom momento para começar a pesquisar a maternidade e o enxoval." },
  { s: 23, emoji: "🍈", fruta: "um melão pequeno", cm: "28,9 cm", g: "500 g", bebe: "Ouve bem a sua voz e pode se mexer quando há barulho forte.", voce: "Contrações de treino (a barriga fica dura e depois relaxa) podem começar. São indolores e irregulares.", dica: "Contrações doloridas e regulares antes de 37 semanas são motivo para procurar a maternidade." },
  { s: 24, emoji: "🌽", fruta: "uma espiga de milho", cm: "30 cm", g: "600 g", bebe: "Os pulmões começam a produzir a substância que vai ajudá-lo a respirar.", voce: "Entre 24 e 28 semanas é feita a curva glicêmica, que procura o diabetes da gestação.", dica: "Pergunte ao seu obstetra quando fazer a curva glicêmica." },
  { s: 25, emoji: "🥦", fruta: "uma couve-flor", cm: "34,6 cm", g: "660 g", bebe: "Ganha peso e a pele fica menos enrugada.", voce: "Dor nas costas e cãibras nas pernas à noite são comuns.", dica: "Alongar a panturrilha antes de dormir ajuda nas cãibras." },
  { s: 26, emoji: "🥬", fruta: "uma alface", cm: "35,6 cm", g: "760 g", bebe: "Os olhos começam a se abrir.", voce: "Dormir pode ficar mais difícil. Um travesseiro de corpo ajuda muito.", dica: "Hora de pensar no plano de parto e conversar sobre ele no pré-natal." },
  { s: 27, emoji: "🥦", fruta: "um brócolis", cm: "36,6 cm", g: "875 g", bebe: "Reconhece a sua voz e a do seu parceiro ou parceira.", voce: "Fim do 2º trimestre. A barriga já pesa e o fôlego encurta.", dica: "Se o seu sangue for Rh negativo, o obstetra pode indicar uma vacina por volta de 28 semanas." },
  { s: 28, emoji: "🍆", fruta: "uma berinjela", cm: "37,6 cm", g: "1 kg", bebe: "Pisca, sonha e já tem cílios.", voce: "Começa o 3º trimestre. As consultas ficam mais frequentes.", dica: "A partir de 28 semanas, a vacina contra o VSR protege o bebê da bronquiolite. Comece a prestar atenção aos movimentos dele todo dia." },
  { s: 29, emoji: "🍈", fruta: "um melão cantalupo", cm: "38,6 cm", g: "1,2 kg", bebe: "Os ossos estão firmes e ele chuta com força.", voce: "Azia e falta de ar aparecem porque o útero empurra o estômago e os pulmões.", dica: "Refeições menores e não deitar logo depois de comer aliviam a azia." },
  { s: 30, emoji: "🥬", fruta: "um repolho", cm: "39,9 cm", g: "1,3 kg", bebe: "O cérebro cresce rápido e ele regula melhor a temperatura do corpo.", voce: "Cansaço volta, como no começo. Respeite o seu ritmo.", dica: "Comece a montar a mala da maternidade, sem pressa." },
  { s: 31, emoji: "🥥", fruta: "um coco", cm: "41,1 cm", g: "1,5 kg", bebe: "Mexe a cabeça de um lado para o outro e responde à luz.", voce: "Pode vazar um pouco de colostro dos seios. É normal.", dica: "Se ele mexer bem menos que o normal, procure a maternidade." },
  { s: 32, emoji: "🍍", fruta: "um abacaxi", cm: "42,4 cm", g: "1,7 kg", bebe: "Treina a respiração e a sucção. Costuma já estar de cabeça para baixo.", voce: "As contrações de treino ficam mais frequentes.", dica: "Conheça a maternidade e o caminho até lá, de dia e de noite." },
  { s: 33, emoji: "🍍", fruta: "um abacaxi grande", cm: "43,7 cm", g: "1,9 kg", bebe: "O sistema de defesa se fortalece com anticorpos que passam de você para ele.", voce: "Dormir fica mais difícil. Cochilos durante o dia ajudam.", dica: "Separe os documentos da mala: identidade, cartão do SUS ou do plano e a caderneta da gestante." },
  { s: 34, emoji: "🍈", fruta: "um melão", cm: "45 cm", g: "2,1 kg", bebe: "Os pulmões estão quase maduros.", voce: "A visão pode ficar embaçada e as mãos inchadas. Inchaço de repente no rosto é sinal de alerta.", dica: "Dor de cabeça forte com visão embaçada ou inchaço repentino: procure atendimento na hora." },
  { s: 35, emoji: "🍈", fruta: "um melão grande", cm: "46,2 cm", g: "2,4 kg", bebe: "Engorda cerca de 200 g por semana e o espaço fica apertado.", voce: "O bebê pode descer e a respiração melhora, mas a vontade de fazer xixi volta.", dica: "Entre 35 e 37 semanas é feito o exame do estreptococo B." },
  { s: 36, emoji: "🥬", fruta: "uma alface americana", cm: "47,4 cm", g: "2,6 kg", bebe: "Está se encaixando na bacia para o parto.", voce: "Consultas semanais a partir de agora, na maioria dos pré-natais.", dica: "Deixe a mala pronta perto da porta e o bebê conforto instalado no carro." },
  { s: 37, emoji: "🍉", fruta: "uma melancia pequena", cm: "48,6 cm", g: "2,9 kg", bebe: "A termo! Se nascer a partir de agora, não é mais considerado prematuro.", voce: "O tampão mucoso pode sair. Não quer dizer que o parto vai começar na hora.", dica: "Aprenda a cronometrar as contrações no app e combine com o obstetra quando ir para a maternidade." },
  { s: 38, emoji: "🍉", fruta: "uma melancia pequena", cm: "49,8 cm", g: "3,1 kg", bebe: "Treina abrir os olhos, chupar e agarrar. Está pronto para te conhecer.", voce: "Ansiedade é normal. Descanse sempre que puder.", dica: "Bolsa rompeu, sangramento ou bebê mexendo menos: vá para a maternidade." },
  { s: 39, emoji: "🍉", fruta: "uma melancia", cm: "50,7 cm", g: "3,3 kg", bebe: "Continua ganhando gordurinha e o cérebro segue crescendo.", voce: "Contrações regulares, que ficam mais fortes e próximas, indicam o trabalho de parto.", dica: "Use o cronômetro de contrações para saber o intervalo e a duração." },
  { s: 40, emoji: "🍉", fruta: "uma melancia", cm: "51,2 cm", g: "3,5 kg", bebe: "Chegou a data prevista! Só cerca de 1 em cada 20 bebês nasce exatamente nela.", voce: "Tudo bem ainda não ter nascido. O obstetra vai acompanhar o bem-estar de vocês dois.", dica: "Depois da data prevista, as consultas costumam ser mais próximas." },
  { s: 41, emoji: "🍉", fruta: "uma melancia grande", cm: "51,5 cm", g: "3,6 kg", bebe: "Está pronto e tranquilo. Os movimentos continuam importantes.", voce: "Com 41 semanas, o obstetra conversa com você sobre os próximos passos e a indução do parto.", dica: "Continue prestando atenção aos movimentos: se diminuírem, vá para a maternidade." },
  { s: 42, emoji: "🍉", fruta: "uma melancia grande", cm: "51,7 cm", g: "3,7 kg", bebe: "Já passou da hora: a equipe acompanha de perto.", voce: "Siga as orientações do seu obstetra sobre o parto.", dica: "Mantenha a mala no carro e o celular carregado." },
];

export const semanaDe = (sem: number) => SEMANAS.find((x) => x.s === Math.min(42, Math.max(4, sem)))!;

/** Exames e marcos que costumam caber em cada fase (o pedido é do seu obstetra). */
export const EXAMES: { de: number; ate: number; t: string; d: string }[] = [
  { de: 4, ate: 12, t: "Exames da primeira consulta", d: "Tipo de sangue, hemograma, glicemia, urina e testes de HIV, sífilis, hepatites e toxoplasmose." },
  { de: 7, ate: 10, t: "Primeiro ultrassom", d: "Confirma a idade da gestação e o coraçãozinho batendo." },
  { de: 11, ate: 14, t: "Ultrassom do 1º trimestre", d: "Com a translucência nucal, que avalia o risco de algumas alterações genéticas." },
  { de: 20, ate: 24, t: "Ultrassom morfológico", d: "Olha a formação de cada órgão do bebê com detalhe." },
  { de: 24, ate: 28, t: "Curva glicêmica", d: "Procura o diabetes da gestação." },
  { de: 28, ate: 32, t: "Exames do 3º trimestre", d: "Hemograma e testes de HIV, sífilis e hepatites de novo." },
  { de: 35, ate: 37, t: "Exame do estreptococo B", d: "Um cotonete simples, para saber se é preciso antibiótico no parto." },
  { de: 40, ate: 42, t: "Avaliação depois da data prevista", d: "Ultrassom e monitoramento para ver se o bebê está bem." },
];
export const examesDaFase = (sem: number) => EXAMES.filter((e) => sem >= e.de - 1 && sem <= e.ate);

/** Quando não esperar a consulta. */
export const SINAIS_ALERTA = [
  "Sangramento pela vagina",
  "Perda de líquido (a bolsa pode ter rompido)",
  "Dor forte ou contínua na barriga",
  "Febre",
  "Dor de cabeça forte, visão embaçada ou inchaço de repente no rosto e nas mãos",
  "Bebê mexendo bem menos que o normal (a partir de 28 semanas)",
  "Contrações doloridas e regulares antes de 37 semanas",
  "Vômitos que não param ou ardor forte ao fazer xixi",
];

/** Semanas de gestação a partir da data prevista guardada (0 se não for gestante). */
export const semanaGestacao = (dpp?: string) => {
  if (!dpp) return 0;
  const hoje = new Date(); hoje.setHours(12, 0, 0, 0);
  const faltam = Math.ceil((new Date(dpp + "T12:00:00").getTime() - hoje.getTime()) / 864e5);
  return Math.floor(Math.max(0, 280 - faltam) / 7);
};
