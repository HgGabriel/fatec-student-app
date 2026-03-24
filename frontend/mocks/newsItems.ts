/**
 * Typed news item shape.
 * When a real API exists, replace this mock with an API hook that returns NewsItem[].
 * The `color` property was intentionally removed — badge styling is handled entirely
 * by the component with the project's primary colour token, following the
 * "Foco Monocromático de Ação" design guideline.
 */
export interface NewsItem {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  date: string;
  image: string;
}

/**
 * @todo Replace with real API call (e.g. useNewsItems hook backed by /api/news)
 */
export const NEWS_ITEMS: NewsItem[] = [
  {
    id: 1,
    title: 'Semana de Tecnologia 2024',
    subtitle: 'Inovação e Futuro',
    description: 'Participe das palestras e workshops exclusivos sobre o futuro da tecnologia.',
    date: '25-30 Out',
    image:
      'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=2070&auto=format&fit=crop',
  },
  {
    id: 2,
    title: 'Renovação de Matrícula',
    subtitle: 'Prazo Final',
    description: 'Não perca o prazo para garantir sua vaga no próximo semestre.',
    date: 'Até 15 Nov',
    image:
      'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?q=80&w=2070&auto=format&fit=crop',
  },
  {
    id: 3,
    title: 'Estágio nas Empresas Parceiras',
    subtitle: 'Parceria IBM',
    description: 'Vagas abertas para alunos a partir do 3º semestre de qualquer curso.',
    date: 'Novo',
    image:
      'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?q=80&w=2084&auto=format&fit=crop',
  },
  {
    id: 4,
    title: 'Feira de Projetos Integradores',
    subtitle: 'Exposição Acadêmica',
    description: 'Apresente seu projeto integrador e concorra a prêmios da indústria.',
    date: '10 Dez',
    image:
      'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?q=80&w=2051&auto=format&fit=crop',
  },
  {
    id: 5,
    title: 'Bolsas de Iniciação Científica',
    subtitle: 'Pesquisa & Extensão',
    description: 'Novas bolsas PIBIC abertas para candidatura até o fim do mês.',
    date: 'Inscrições',
    image:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=2070&auto=format&fit=crop',
  },
];
