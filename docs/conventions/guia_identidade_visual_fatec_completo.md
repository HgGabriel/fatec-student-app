# Guia de Identidade Visual Fatec: Desenvolvimento de Aplicativos (Edição 2026)

Este guia consolida as diretrizes essenciais do Manual de Identidade Visual do Centro Paula Souza (CPS) voltadas especificamente para as **Faculdades de Tecnologia (Fatecs)**. O objetivo é fornecer aos desenvolvedores e designers de aplicativos uma base sólida para criar interfaces que transmitam modernidade, confiança e qualidade, mantendo o alinhamento institucional do Governo do Estado de São Paulo.

---

## 1. O Logotipo Fatec

O logotipo é a representação máxima da marca e deve ser tratado com rigor técnico. Para aplicações em interfaces digitais (apps), é fundamental garantir sua legibilidade e integridade visual.

### Versões Oficiais
O manual prevê diferentes versões para garantir flexibilidade em diversos contextos de fundo:
- **Quadricromia (Positiva):** A versão principal, utilizando as cores oficiais. Deve ser a escolha padrão para fundos claros ou brancos.
- **Tons de Cinza:** Utilizada quando a reprodução colorida não é viável, mantendo a sobriedade.
- **Monocromia (Preta ou Branca):** Ideal para ícones minimalistas ou áreas da interface com uma única cor de destaque.
- **Versão Negativa:** Obrigatória para fundos escuros. No entanto, ela não deve ser aplicada sobre fundos que dificultem a leitura; o limite mínimo permitido de contraste é equivalente a um fundo preto com 30% de opacidade.

### Margens de Segurança e Redução
Para que o logotipo mantenha seu impacto visual dentro do layout do aplicativo, respeite sempre a margem de segurança. Esta distância é definida pela medida "2X", onde X representa uma unidade proporcional do próprio logo. Nenhum elemento gráfico ou texto deve invadir esta área.

Em termos de dimensões mínimas para telas:
- O logotipo acompanhado do texto "Centro Paula Souza" não deve ser reduzido a menos de **18 mm** de largura (em impressão) ou seu equivalente proporcional em pixels para garantir a leitura do texto.
- Apenas o símbolo gráfico pode chegar a **10 mm** de largura.

### Usos Não Permitidos
Para manter a consistência da marca, é stritamente proibido:
- Distorcer o logo (alterar altura ou largura de forma desproporcional).
- Adicionar elementos extras ou sombras.
- Alterar as fontes tipográficas do logotipo.
- Usar contornos ou transparências que comprometam a forma original.
- Aplicar o logo sobre fundos ou imagens que gerem ruído visual.

---

## 2. Paleta de Cores Institucional

As cores são fundamentais para o reconhecimento imediato da Fatec. No desenvolvimento do app, utilize os valores RGB e Hexadecimal para garantir a fidelidade em telas.

| Cor | CMYK | RGB | Hexadecimal |
| :--- | :--- | :--- | :--- |
| **Vermelho CPS** | 30, 100, 100, 0 | 178, 0, 0 | `#B20000` |
| **Preto** | 0, 0, 0, 100 | 0, 0, 0 | `#000000` |
| **Branco** | 0, 0, 0, 0 | 255, 255, 255 | `#FFFFFF` |
| **Cinza** | 0, 0, 0, 60 | 102, 102, 102 | `#666666` |

*Nota: O manual também cita "Cores Acessíveis" e paletas "Alerta", "Padrão/Escala" e "Pastel" para reforçar a identidade e garantir a inclusão visual.*

---

## 3. Tipografia para Interface (UI)

A escolha tipográfica visa a legibilidade em diferentes dispositivos e resoluções.

### Fonte Principal: Verdana
A **Verdana** é a fonte padrão da identidade visual do CPS. Ela é altamente recomendada para sistemas digitais por ser uma fonte de sistema presente em quase todos os dispositivos.
- **Títulos e Destaques:** Verdana Bold.
- **Texto Corrido:** Verdana Regular.

### Fontes Auxiliares e Modernas
Para interfaces que buscam um design mais contemporâneo, o manual autoriza o uso das seguintes famílias (com links diretos):

- **Sans Serif:** [Noto Sans](https://fonts.google.com/noto/specimen/Noto+Sans) e [Raleway](https://fonts.google.com/specimen/Raleway).
- **Serif:** [Noto Serif](https://fonts.google.com/noto/specimen/Noto+Serif) e [Spectral](https://fonts.google.com/specimen/Spectral).
- **Cursiva (Decoração):** [Braniella](https://www.dafont.com/pt/braniella.font) e [Relation](https://fonts.adobe.com/fonts/relation).
- **Fantasia/Temática:** [Orbitron](https://fonts.google.com/specimen/Orbitron) e [Comic Book](https://www.dafont.com/pt/comic-book.font).

---

## 4. Elementos de Interface e UX (Inspirados no Manual)

### Digital ID (Carteirinha)
Se o aplicativo incluir um perfil de usuário ou identificação digital, utilize os padrões estabelecidos para os crachás:
- **Nome do Aluno:** Verdana Bold, cor preto 90% (RGB 25, 25, 25), tamanho sugerido 8pt/11px.
- **Nome do Curso:** Verdana Bold, cor preto 90%, tamanho sugerido 7pt/10px.
- **Dados Gerais (CPF/RG):** Verdana Regular, cor preto 90%, tamanho sugerido 7pt/10px.

### Formas e Containers
O manual introduz o conceito de **"Formas Modernas"**. Para UI, isso se traduz no uso de cards e containers com bordas arredondadas e layouts limpos que privilegiam o espaço em branco, evitando a sobrecarga de informações.

### Assinaturas e Rodapés
Para rodapés de aplicativos ou áreas de contato:
- **Nome/Cargo:** Verdana Bold, Preto.
- **Órgão/Unidade:** Verdana Regular, Preto.
- **Contatos/Endereço:** Verdana Regular, Cinza 50%.

---

## 5. Grafia e Nomenclatura

A padronização textual é tão importante quanto a visual.
- O termo correto é **Fatec** (apenas a primeira letra em maiúscula).
- Evite grafias totalmente em caixa alta (**FATEC**) ou com apóstrofos (**Fatec's**).
- O plural correto é **Fatecs**.

---

## 6. Alinhamento Governamental

Em conformidade com as regras do Estado de São Paulo:
- **Posicionamento:** O logotipo do Governo do Estado deve estar sempre à **direita** em réguas horizontais ou no **topo** em réguas verticais.
- **O Ícone "S":** O "S" do logotipo do Governo deve ser usado como guia de alinhamento central para todos os outros logos parceiros na régua.

---

## 7. Avisos Legais e Restrições

É fundamental ressaltar que os logotipos do CPS e da Fatec são de uso exclusivo dos servidores da instituição e de suas unidades de ensino. O desenvolvimento de aplicativos por alunos ou terceiros exige autorização prévia da Administração Central ou da unidade específica. Este material destina-se a orientar o desenvolvimento técnico autorizado, visando a preservação da marca pública.

---
*Este guia foi gerado com base no Manual de Identidade Visual CPS - Janeiro/2026.*
