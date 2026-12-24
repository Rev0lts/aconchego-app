/**
 * O método do Aconchego em capítulos curtos. Informação geral de rotina de sono infantil,
 * alinhada às orientações de sono seguro da Sociedade Brasileira de Pediatria.
 * Cada capítulo termina com uma ação para hoje e, quando faz sentido, a ferramenta do app.
 */
export type Aula = {
  id: string;
  titulo: string;
  linha: string; // a frase de abertura, como o "olho" de uma revista
  min: number;
  secoes: { t: string; p: string[] }[];
  hoje: string;
  ferramenta?: { id: string; rot: string };
};

export const AULAS: Aula[] = [
  {
    id: "cedo",
    titulo: "Por que dormir cedo funciona",
    linha: "Parece contraditório, mas bebê que dorme mais cedo costuma dormir melhor e acordar menos.",
    min: 3,
    secoes: [
      { t: "O cansaço que atrapalha", p: [
        "Quando o bebê fica acordado além do que aguenta, o corpo reage como se precisasse ficar alerta. Ele fica agitado, chora mais, demora para pegar no sono e acorda mais vezes à noite.",
        "Por isso o bebê “que não tem sono às 21h” muitas vezes está, na verdade, cansado demais desde as 19h30.",
      ] },
      { t: "O horário que costuma funcionar", p: [
        "Depois dos 4 meses, a maioria dos bebês se dá bem indo para o berço entre 18h30 e 20h. Não é regra fixa: o horário certo é o que respeita a janela acordado da idade depois da última soneca.",
        "Antes dos 4 meses o relógio interno ainda está se formando, e é normal dormir mais tarde. Nessa fase o foco é ritual e sono seguro, não horário.",
      ] },
      { t: "Sem susto: aos poucos", p: [
        "Mudar o horário de uma vez costuma dar errado. O Aconchego antecipa 15 minutos a cada 2 noites em que o bebê pega no sono em até 15 minutos. Em poucas semanas vocês chegam ao horário ideal sem briga.",
      ] },
    ],
    hoje: "Confira a hora de dormir de hoje na aba Rotina e comece o ritual 20 a 30 minutos antes dela.",
  },
  {
    id: "janelas",
    titulo: "Janelas de sono: o relógio do seu bebê",
    linha: "O segredo da soneca fácil é colocar para dormir antes de passar do ponto.",
    min: 4,
    secoes: [
      { t: "O que é a janela acordado", p: [
        "É quanto tempo o bebê consegue ficar acordado entre um sono e outro sem ficar cansado demais. Ela cresce com a idade: cerca de 1 hora aos 2 meses, 2 a 3 horas aos 6 meses, 3 a 4 horas perto de 1 ano.",
        "No mesmo dia, a primeira janela da manhã costuma ser a mais curta e a última, antes da noite, a mais longa. A rotina do app já monta o dia assim.",
      ] },
      { t: "Os sinais que chegam junto", p: [
        "Olhar parado, coçar os olhos, puxar a orelha, bocejar e ficar mais quieto são sinais de que a janela está fechando. Choro, irritação e agitação já são sinais de que passou um pouco.",
        "Use o relógio e os sinais juntos: o horário diz quando ficar atenta, os sinais dizem a hora exata.",
      ] },
    ],
    hoje: "Quando a próxima soneca da rotina estiver a 15 minutos, comece um mini ritual: fralda, luz baixa e o mesmo shhh.",
    ferramenta: { id: "sinais", rot: "Ver os sinais de sono" },
  },
  {
    id: "manha",
    titulo: "Tudo começa na hora de acordar",
    linha: "Quem define a noite é a manhã.",
    min: 3,
    secoes: [
      { t: "Um horário fixo para começar o dia", p: [
        "Acordar sempre no mesmo horário, com até 30 minutos de diferença, ajuda o relógio interno do bebê a se organizar. Com o tempo, ele passa a ter sono nas mesmas horas todos os dias.",
        "Se ele dormir além do horário de manhã, vale acordar com carinho. Dormir até tarde empurra as sonecas e a noite para mais tarde.",
      ] },
      { t: "Luz de dia, escuro de noite", p: [
        "Logo ao acordar, abra as cortinas e leve o bebê para a claridade. De noite, luzes baixas e quentes. Esse contraste é um dos sinais mais fortes para o corpo entender o que é dia e o que é noite.",
      ] },
    ],
    hoje: "Amanhã, registre a hora em que ele acordou no botão +. A rotina do dia inteiro se ajusta a partir dela.",
  },
  {
    id: "sonecas",
    titulo: "Sonecas que ajudam a noite",
    linha: "Dormir bem de dia não rouba o sono da noite. Pelo contrário.",
    min: 4,
    secoes: [
      { t: "Quantas sonecas por idade", p: [
        "Como referência: cerca de 4 sonecas até os 4 meses, 3 entre 4 e 8 meses, 2 entre 8 e 15 meses e 1 depois disso. Cada bebê tem seu ritmo, e a passagem de uma fase para outra leva algumas semanas.",
      ] },
      { t: "Três regras simples", p: [
        "Não pule sonecas para ele dormir melhor à noite: o cansaço acumulado faz o efeito contrário.",
        "A última soneca não deve terminar perto demais da noite. A rotina do app avisa até que horas ele pode dormir à tarde.",
        "Soneca curta (30 a 40 minutos) é comum até uns 6 meses. Escuro, ruído branco e respeitar a janela ajudam a alongar.",
      ] },
    ],
    hoje: "Deixe o quarto escuro e ligue o ruído branco na próxima soneca.",
    ferramenta: { id: "sons", rot: "Abrir os sons para dormir" },
  },
  {
    id: "ritual",
    titulo: "O ritual da noite",
    linha: "Repetir os mesmos passos, na mesma ordem, avisa o corpo que a noite está chegando.",
    min: 3,
    secoes: [
      { t: "Como montar", p: [
        "Escolha de 4 a 6 passos calmos: banho morno, pijama, mamada com luz baixa, livro, canção e a mesma frase de boa noite. Faça sempre na mesma ordem e no mesmo lugar.",
        "O ritual não precisa ser longo: de 20 a 40 minutos é o bastante (com banho, costuma passar de meia hora). O importante é ser previsível.",
      ] },
      { t: "Um detalhe que muda tudo", p: [
        "Se possível, termine a mamada antes de ele adormecer e faça um passo depois dela, como o livro ou a canção. Assim ele aprende a pegar no sono por outros caminhos, não só mamando.",
      ] },
    ],
    hoje: "Hoje à noite, use o ritual guiado: o app mostra cada passo com o tempo certo.",
    ferramenta: { id: "ritual", rot: "Editar o ritual" },
  },
  {
    id: "seguro",
    titulo: "Sono seguro, sempre",
    linha: "Antes de qualquer método, o berço precisa ser um lugar seguro.",
    min: 2,
    secoes: [
      { t: "O que a Sociedade Brasileira de Pediatria orienta", p: [
        "Bebê sempre de barriga para cima, em colchão firme, com lençol bem preso. Nada solto no berço: sem travesseiro, protetor, cobertor fofo ou bichinhos.",
        "O berço pode ficar no quarto dos pais, idealmente nos primeiros 6 meses. Ambiente sem fumaça e sem excesso de roupa ou calor.",
        "Se ele dormir no colo ou no sofá, passe para o berço com cuidado. Dormir com o bebê no sofá ou na poltrona é perigoso.",
      ] },
    ],
    hoje: "Faça a checagem do quarto ideal: leva 1 minuto.",
    ferramenta: { id: "quarto", rot: "Checar o quarto" },
  },
  {
    id: "autonomia",
    titulo: "Pegar no sono sem depender de você",
    linha: "Não é deixar chorar. É ir saindo de cena aos poucos, com você por perto.",
    min: 4,
    secoes: [
      { t: "Por que ele acorda chamando", p: [
        "Todo bebê acorda brevemente várias vezes por noite, entre um ciclo de sono e outro. Se ele pegou no sono mamando ou no colo, ao acordar procura a mesma situação para voltar a dormir.",
      ] },
      { t: "A escada", p: [
        "O app monta uma escada de passos pequenos a partir de como ele dorme hoje. Exemplo para quem dorme no colo: colo até dormir, colo até ficar sonolento, berço com a sua mão, berço com você sentada ao lado, e assim por diante.",
        "Você só sobe um degrau depois de 2 noites boas. Se uma fase difícil chegar, pode voltar um degrau sem culpa.",
      ] },
      { t: "Antes dos 4 meses", p: [
        "Nessa idade, ninar, mamar e dar colo para dormir é esperado. Não comece a escada antes dos 4 meses: foque no ritual e no sono seguro.",
      ] },
    ],
    hoje: "Veja qual é o degrau de hoje e o que fazer se ele acordar de madrugada.",
    ferramenta: { id: "escada", rot: "Abrir a escada" },
  },
  {
    id: "madrugada",
    titulo: "A madrugada: fome ou hábito?",
    linha: "Nem todo despertar precisa de mamada, e nem toda mamada é hábito.",
    min: 3,
    secoes: [
      { t: "Como diferenciar", p: [
        "Fome costuma vir com choro que aumenta, mamada longa e efetiva, e o bebê volta a dormir bem depois. Hábito costuma vir na mesma hora toda noite, com mamada curta, e ele adormece logo no peito ou na mamadeira.",
        "Bebês pequenos e os que estão ganhando pouco peso precisam mamar à noite. Na dúvida, converse com o pediatra antes de reduzir mamadas.",
      ] },
      { t: "O que fazer quando ele acorda", p: [
        "Espere um pouquinho antes de entrar: muitos bebês resmungam e voltam a dormir sozinhos. Entre com luz baixa, pouca conversa e faça a mesma ajuda do degrau em que vocês estão.",
      ] },
    ],
    hoje: "Se ele acordar esta noite, toque em “Acordou” e o app guia você passo a passo.",
    ferramenta: { id: "fome", rot: "Decidir: fome ou hábito" },
  },
  {
    id: "desanda",
    titulo: "Quando a rotina desanda",
    linha: "Dente, gripe, viagem, salto de desenvolvimento: vai acontecer, e tudo bem.",
    min: 3,
    secoes: [
      { t: "Ajuste, não abandone", p: [
        "Em dias difíceis, ofereça mais colo e conforto. Mantenha o que der: o horário de acordar e o ritual da noite. Quando passar, volte para o degrau em que estavam ou um antes.",
        "A fase dos 4 meses e as fases perto dos 8 a 10 meses costumam mexer com o sono. São temporárias.",
      ] },
      { t: "Quando procurar o pediatra", p: [
        "Ronco alto todas as noites, pausas na respiração, febre, perda de peso, muita irritação ou se o bebê deixar de fazer algo que já fazia: converse com o pediatra.",
      ] },
    ],
    hoje: "Veja as respostas para as situações mais comuns.",
    ferramenta: { id: "problemas", rot: "E se acontecer…" },
  },
];
