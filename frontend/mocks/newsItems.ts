/**
 * Typed news item shape.
 * When a real API exists, replace this mock with an API hook that returns NewsItem[].
 * The `color` property was intentionally removed — badge styling is handled entirely
 * by the component with the project's primary colour token, following the
 * "Foco Monocromático de Ação" design guideline.
 */
import type { ImageSourcePropType } from 'react-native';
import { DEMO_MODE } from '@/lib/demo';

/**
 * Imagem de notícia: URL remota ou imagem local (resultado do require, que é um
 * número no nativo e um objeto { uri, width, height } no web).
 */
export type NewsImage = string | ImageSourcePropType;

export function newsImage(img: NewsImage): ImageSourcePropType {
  return typeof img === 'string' ? { uri: img } : img;
}

export interface NewsItem {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  date: string;
  image: NewsImage;
  author?: string;
  readTime?: string;
  body: string;
  tags?: string[];
  sourceUrl?: string;
  gallery?: NewsImage[];
}

/**
 * @todo Replace with real API call (e.g. useNewsItems hook backed by /api/news)
 */
const ITEMS: NewsItem[] = [
  {
    id: 1,
    title: 'Semana de Tecnologia 2024',
    subtitle: 'Inovação e Futuro',
    description: 'Participe das palestras e workshops exclusivos sobre o futuro da tecnologia.',
    date: '25-30 Out',
    image:
      'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=2070&auto=format&fit=crop',
    author: 'Prof. Carlos Silva',
    readTime: '4 min',
    tags: ['Tecnologia', 'Evento', 'Fatec'],
    sourceUrl: 'https://fatec.sp.gov.br/semana-tecnologia',
    body: 'A Semana de Tecnologia da Fatec em 2024 promete ser um dos maiores marcos acadêmicos do ano. O evento reunirá profissionais renomados da indústria de tecnologia, ex-alunos que hoje lideram projetos em grandes empresas globais e especialistas acadêmicos para debater as principais inovações disruptivas do mercado.\n\nDurante os cinco dias de evento, os participantes terão acesso a mais de 30 palestras e workshops práticos cobrindo áreas como Inteligência Artificial generativa, Desenvolvimento de Software Moderno, Segurança da Informação e Computação em Nuvem. É uma oportunidade única de networking e aprendizado prático.\n\nAs inscrições já estão abertas através do portal oficial do evento e são gratuitas para todos os estudantes regularmente matriculados. Participe e garanta suas horas de atividades complementares!',
    gallery: [
      'https://images.unsplash.com/photo-1531482615713-2afd69097998?q=80&w=2070&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=2070&auto=format&fit=crop'
    ]
  },
  {
    id: 2,
    title: 'Renovação de Matrícula',
    subtitle: 'Prazo Final',
    description: 'Não perca o prazo para garantir sua vaga no próximo semestre.',
    date: 'Até 15 Nov',
    image:
      'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?q=80&w=2070&auto=format&fit=crop',
    author: 'Secretaria Acadêmica',
    readTime: '2 min',
    tags: ['Secretaria', 'Matrícula', 'Aviso'],
    sourceUrl: 'https://siga.cps.sp.gov.br',
    body: 'A Secretaria Acadêmica informa a todos os estudantes de graduação que o período de renovação de matrícula para o próximo semestre letivo já está ativo. A renovação deve ser efetuada obrigatoriamente através do Sistema Integrado de Gestão Acadêmica (SIGA).\n\nPara os alunos que possuem pendências documentais ou financeiras, solicita-se o comparecimento à secretaria presencial antes do prazo final de regularização. Lembre-se: a não renovação dentro do prazo acarreta na perda do vínculo com a instituição de ensino.\n\nFique atento aos prazos e às disciplinas obrigatórias e optativas disponíveis para seleção no seu respectivo período curricular.',
  },
  {
    id: 3,
    title: 'Estágio nas Empresas Parceiras',
    subtitle: 'Parceria IBM',
    description: 'Vagas abertas para alunos a partir do 3º semestre de qualquer curso.',
    date: 'Novo',
    image:
      'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?q=80&w=2084&auto=format&fit=crop',
    author: 'Setor de Estágios',
    readTime: '3 min',
    tags: ['Estágio', 'Carreira', 'IBM'],
    body: 'O Setor de Estágio e Relações Corporativas da Fatec, em parceria com a IBM, anuncia a abertura do processo seletivo para o programa de estágio do segundo semestre. São mais de 20 vagas destinadas a estudantes das áreas de tecnologia, análise de dados e suporte técnico.\n\nO programa oferece bolsa-auxílio altamente competitiva, plano de saúde, vale-refeição e trilhas de certificação exclusivas em tecnologias IBM Cloud e IA Watson. As etapas de seleção serão conduzidas de forma 100% online, compreendendo testes lógicos e dinâmicas em grupo.\n\nAlunos matriculados a partir do 3º semestre podem se inscrever diretamente pelo link enviado no e-mail institucional.',
  },
  {
    id: 4,
    title: 'Feira de Projetos Integradores',
    subtitle: 'Exposição Acadêmica',
    description: 'Apresente seu projeto integrador e concorra a prêmios da indústria.',
    date: '10 Dez',
    image:
      'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?q=80&w=2051&auto=format&fit=crop',
    author: 'Coordenação de Cursos',
    readTime: '3 min',
    tags: ['Projetos', 'Acadêmico', 'Exposição'],
    body: 'A tradicional Feira de Projetos Integradores da Fatec está chegando à sua 15ª edição. Este evento celebra a inovação prática desenvolvida pelos alunos durante o semestre letivo, aplicando conceitos teóricos a problemas reais propostos pelo setor produtivo.\n\nNesta edição, contaremos com a presença de avaliadores externos vindos de startups de base tecnológica e empresas consolidadas, que analisarão a viabilidade técnica, o design de solução e o impacto de cada projeto. Os três melhores projetos de cada categoria receberão troféus de excelência acadêmica e incentivos financeiros para desenvolvimento de MVPs.\n\nConsulte seu orientador para submeter a ficha de inscrição do grupo e garantir seu estande na feira.',
  },
  {
    id: 5,
    title: 'Bolsas de Iniciação Científica',
    subtitle: 'Pesquisa & Extensão',
    description: 'Novas bolsas PIBIC abertas para candidatura até o fim do mês.',
    date: 'Inscrições',
    image:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=2070&auto=format&fit=crop',
    author: 'Núcleo de Pesquisa',
    readTime: '5 min',
    tags: ['Pesquisa', 'PIBIC', 'Ciência'],
    body: 'Estão abertas as inscrições para o programa de Bolsas de Iniciação Científica (PIBIC/CNPq) para o ciclo acadêmico vigente. O programa visa incentivar a pesquisa científica e tecnológica entre estudantes de graduação, sob a orientação de professores pesquisadores da instituição.\n\nOs bolsistas selecionados receberão um auxílio financeiro mensal e deverão dedicar horas semanais ao desenvolvimento do plano de trabalho de pesquisa aprovado pelo comitê. As áreas temáticas deste edital cobrem sustentabilidade, cidades inteligentes, automação e otimização de sistemas.\n\nOs interessados devem ler atentamente o edital completo disponível no mural eletrônico do Núcleo de Pesquisa e Extensão da Fatec.',
  }
];

/**
 * Na demonstração as imagens são ilustrações locais, para funcionar mesmo onde
 * imagens externas são bloqueadas.
 */
const DEMO_IMAGES: Record<number, { image: NewsImage; gallery?: NewsImage[] }> = {
  1: {
    image: require('@/assets/demo/news-tecnologia.webp'),
    gallery: [require('@/assets/demo/news-tecnologia-2.webp'), require('@/assets/demo/news-tecnologia-3.webp')],
  },
  2: { image: require('@/assets/demo/news-matricula.webp') },
  3: { image: require('@/assets/demo/news-estagio.webp') },
  4: { image: require('@/assets/demo/news-feira.webp') },
  5: { image: require('@/assets/demo/news-bolsas.webp') },
};

export const NEWS_ITEMS: NewsItem[] = DEMO_MODE
  ? ITEMS.map((item) => {
      const demo = DEMO_IMAGES[item.id];
      if (!demo) return item;
      return { ...item, image: demo.image, gallery: item.gallery ? demo.gallery ?? item.gallery : undefined };
    })
  : ITEMS;
