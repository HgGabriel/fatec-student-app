const fs = require("fs");
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  HeadingLevel,
} = require("docx");

// ABNT Formatting Constants
const FONT_FAMILY = "Arial";
const FONT_SIZE_TEXT = 24; // 12pt in DXA (12 * 2)
const FONT_SIZE_TITLE = 24; // 12pt in DXA - usually bold
const FONT_SIZE_SMALL = 20; // 10pt in DXA (for citations/footnotes - not used here but good practice)
const LINE_SPACING_TEXT = 360; // 1.5 line spacing (240 * 1.5)
const INDENT_FIRST_LINE = 708; // 1.25 cm in DXA (1.25 * 567)

const doc = new Document({
  styles: {
    default: {
      document: {
        run: { font: FONT_FAMILY, size: FONT_SIZE_TEXT, color: "000000" },
      },
    },
    paragraphStyles: [
      {
        id: "Normal",
        name: "Normal",
        basedOn: "Normal",
        next: "Normal",
        quickFormat: true,
        run: { font: FONT_FAMILY, size: FONT_SIZE_TEXT },
        paragraph: {
          spacing: { line: LINE_SPACING_TEXT, before: 0, after: 0 },
          indent: { firstLine: INDENT_FIRST_LINE },
          alignment: AlignmentType.JUSTIFIED,
        },
      },
      {
        id: "Heading1",
        name: "Heading 1",
        basedOn: "Normal",
        next: "Normal",
        quickFormat: true,
        run: { size: FONT_SIZE_TITLE, bold: true, font: FONT_FAMILY },
        paragraph: {
          spacing: { before: 240, after: 240, line: LINE_SPACING_TEXT },
          outlineLevel: 0,
          alignment: AlignmentType.LEFT,
          indent: { firstLine: 0 }, // Headings usually don't have paragraph indent
        },
      },
      {
        // Custom style for the Abstract/Resumo text (single paragraph, single spacing often used, but we'll stick to normal if not specified otherwise, ABNT says Resumo is single spaced usually but rules vary. Let's use 1.5 for the body of the text per Reference.md, but Reference.md says Resumo might be different. We will use Normal style for simplicity but without indent for Resumo single paragraph usually).
        id: "ResumoText",
        name: "Resumo Text",
        basedOn: "Normal",
        next: "Normal",
        quickFormat: true,
        run: { font: FONT_FAMILY, size: FONT_SIZE_TEXT },
        paragraph: {
          spacing: { line: 240, before: 0, after: 0 }, // Single spacing for abstract
          indent: { firstLine: 0 }, // No indent
          alignment: AlignmentType.JUSTIFIED,
        },
      },
    ],
  },
  sections: [
    {
      properties: {
        page: {
          size: {
            width: 11906, // A4 width in DXA
            height: 16838, // A4 height in DXA
          },
          margin: {
            top: 1701, // 3.0 cm in DXA (3 * 567)
            left: 1701, // 3.0 cm in DXA
            bottom: 1134, // 2.0 cm in DXA (2 * 567)
            right: 1134, // 2.0 cm in DXA
          },
        },
      },
      children: [
        // Resumo (Abstract) - Often comes before introduction in ABNT
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          alignment: AlignmentType.CENTER,
          children: [new TextRun("RESUMO")],
        }),
        new Paragraph({
          style: "ResumoText",
          children: [
            new TextRun(
              "Este trabalho apresenta o desenvolvimento do SIGA FATEC Mobile, um aplicativo móvel criado para otimizar o acesso às informações acadêmicas pelos estudantes da Faculdade de Tecnologia (FATEC), operando em conjunto com um agente de Inteligência Artificial prestativo. O sistema web tradicional, projetado primariamente para navegadores desktop, apresenta limitações de usabilidade em dispositivos móveis, como lentidão e navegação complexa, o que dificulta a consulta rápida a notas e frequências, além de não fornecer suporte pedagógico adaptativo aos estudantes de forma autônoma. O objetivo principal deste projeto é desenvolver uma interface responsiva, nativa e intuitiva, aliada a um agente de Inteligência Artificial conversacional, capaz de não só mitigar essas limitações operacionais, mas também auxiliar ativamente na criação de planos de estudos a partir dos materiais institucionais. A metodologia adotada baseou-se na utilização do framework React Native com Expo, permitindo a criação de uma aplicação multiplataforma (iOS e Android), integrada as APIs de IA para curadoria de conhecimento. Os resultados esperados incluem uma melhora significativa na independência acadêmica dos discentes, fornecendo o poder de elucidar dúvidas instantaneamente e auxiliando a estruturar a rotina de estudos de cada indivíduo. Conclui-se que a adoção de tecnologias e assistentes modernos voltados ao ecossistema mobile-first é uma solução eficaz e de excelente custo-benefício para a modernização da experiência nas ferramentas acadêmicas institucionais.",
            ),
          ],
        }),
        new Paragraph({
          style: "ResumoText",
          spacing: { before: 240 },
          children: [
            new TextRun({ text: "Palavras-chave: ", bold: true }),
            new TextRun(
              "Desenvolvimento Mobile. React Native. Inteligência Artificial. Assistente Virtual. Gestão Acadêmica. FATEC.",
            ),
          ],
        }),

        // Introdução
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          pageBreakBefore: true,
          children: [new TextRun("1 INTRODUÇÃO")],
        }),
        new Paragraph({
          style: "Normal",
          children: [
            new TextRun(
              "O avanço das tecnologias móveis e a consolidação dos smartphones como principal meio de acesso à internet transformaram os hábitos digitais da sociedade contemporânea. No ambiente acadêmico, essa realidade demanda que as instituições de ensino acompanhem as inovações tecnológicas para proporcionar experiências eficientes aos seus estudantes. O acesso rápido e simplificado a dados vitais, assim como contar com um direcionamento pedagógico sempre presente, deixou de ser um diferencial para tornar-se uma necessidade básica diária. É nesse contexto que as plataformas de gestão acadêmica precisam ser pensadas e projetadas sob a ótica da portabilidade, apoiadas pelas crescentes faculdades oferecidas pelas Inteligências Artificiais Generativas.",
            ),
          ],
        }),
        new Paragraph({
          style: "Normal",
          children: [
            new TextRun(
              "Atualmente, os alunos da Faculdade de Tecnologia (FATEC) utilizam o Sistema Integrado de Gestão Acadêmica (SIGA) primariamente através de navegadores web padrão. Embora o sistema cumpra seu propósito técnico-administrativo, sua arquitetura não é adequadamente otimizada para o consumo nativo em dispositivos móveis, e possui caráter puramente protocolar. Consequentemente, o corpo discente enfrenta obstáculos de usabilidade que vão desde a péssima experiência de navegação entre telas e módulos até a completa ausência de um suporte individualizado quanto aos materiais apresentados em sala e ao planejamento dos estudos extra-classe. Diante deste cenário, e visando uma emancipação acadêmica, surge o seguinte questionamento central: Como o desenvolvimento de um aplicativo móvel de interface responsiva, aliada à integração de um agente de Inteligência Artificial conversacional, pode mitigar as limitações operacionais e de usabilidade do atual sistema web acadêmico (SIGA), potencializando o planejamento de estudos para os estudantes da FATEC?",
            ),
          ],
        }),
        new Paragraph({
          style: "Normal",
          children: [
            new TextRun(
              "Para responder a essa problemática, a presente pesquisa apresenta a implementação do SIGA FATEC Mobile assistido por IA. A motivação para este desenvolvimento é justificada sob três pilares fundamentais. Inicialmente, no âmbito prático, observa-se a necessidade iminente de facilitar a curadoria do vasto material pedagógico ofertado na grade cursada com planos tangíveis para a construção de conhecimento de base consolidado. Do ponto de vista acadêmico e social, a ferramenta possui alta relevância ao empoderar os alunos a gerirem o próprio planejamento com um assistente perene, solucionando dúvidas em tempo real para alavancar a retenção dos ensinamentos curriculares. Por fim, no aspecto técnico, o estudo evidencia originalidade ao propor a utilização da stack React Native comunicando-se ativamente com as arquiteturas de Inteligência Artificial sem onerar infraestruturas institucionais, mantendo um design responsivo. Assim, o objetivo primário desta proposição concentra-se na modernização da experiência estudantil por meio do apoio personalizado de uma IA acessada na palma das mãos.",
            ),
          ],
        }),
      ],
    },
  ],
});

Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync("SIGA_FATEC_Estruturacao_Academica.docx", buffer);
  console.log("Document created successfully");
});
