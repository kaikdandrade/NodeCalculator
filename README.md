<div align="center">

# Node Tycoon

### Editor visual de cálculos baseado em nós

Crie expressões matemáticas, operações geométricas e fluxos de cálculo conectando componentes em uma área de trabalho interativa.

[**Abrir demonstração**](https://kaikdandrade.github.io/NodeCalculator/) · [**Ver repositório**](https://github.com/kaikdandrade/NodeCalculator)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=111111)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-222222?style=flat-square&logo=github&logoColor=white)

</div>

---

## Sobre o projeto

O **Node Tycoon** é uma aplicação web para construção visual de cálculos. Em vez de escrever uma expressão completa em uma única linha, o usuário monta o raciocínio por meio de nós conectados.

Cada nó representa uma entrada, operação, função matemática, cálculo geométrico ou elemento de organização do fluxo. Quando os valores ou conexões são alterados, os resultados são recalculados e propagados automaticamente pela estrutura criada.

O projeto funciona diretamente no navegador e foi desenvolvido com **HTML, CSS e JavaScript puro**. As únicas bibliotecas são o **Tailwind CSS**, compilado para um arquivo estático, e o **KaTeX**, que desenha as fórmulas.

## Demonstração

A versão publicada pode ser utilizada diretamente pelo navegador:

### [kaikdandrade.github.io/NodeCalculator](https://kaikdandrade.github.io/NodeCalculator/)

A demonstração é hospedada pelo **GitHub Pages** e corresponde à interface disponível neste repositório.

## Principais funcionalidades

- Editor visual com área de trabalho expansível.
- Criação de nós por arrastar e soltar.
- Conexões visuais entre saídas e entradas.
- Recalculo automático de todo o fluxo.
- Validação de conexões incompatíveis.
- Prevenção de ciclos inválidos entre os nós.
- Entradas e saídas com pré-visualização dos valores.
- Seleção individual ou múltipla de componentes.
- Movimentação conjunta dos nós selecionados.
- Copiar, colar, recortar e excluir.
- Histórico com ações de desfazer e refazer.
- Controle de zoom e movimentação da área de trabalho.
- Pontos de rota ajustáveis nas linhas de conexão.
- Biblioteca de componentes organizada por categorias.
- Exportação do fluxo completo como imagem PNG.
- Interface responsiva para diferentes tamanhos de tela.
- Suporte à preferência de redução de movimentos do sistema.

## Biblioteca de nós

### Entradas

Nós responsáveis por fornecer valores ao restante do fluxo.

| Nó | Função |
|---|---|
| Gerador | Fornece um valor em uma a quatro saídas; cada melhoria soma 0,5. |
| Inversor | Conectado à entrada de inversão de um Gerador, torna o valor negativo. |
| Constante PI | Fornece o valor da constante π. |
| Constante de Euler | Fornece o valor da constante matemática *e*. |
| Vetor | Transforma dois valores, X e Y, em um vetor. |

### Operações e funções

Componentes destinados aos cálculos matemáticos gerais.

| Nó | Operações disponíveis |
|---|---|
| Operação | Soma, subtração, multiplicação e divisão, utilizando de duas a quatro entradas. |
| Resto da divisão | Calcula o módulo de uma divisão. |
| Potência | Eleva uma base a um expoente. |
| Raiz enésima | Calcula uma raiz a partir do radicando e do índice. |
| Raiz quadrada | Calcula a raiz quadrada de um valor. |
| Porcentagem | Aplica um percentual sobre um valor total. |
| Logaritmo | Calcula o logaritmo a partir do número e da base. |
| Média | Calcula a média aritmética entre valores. |
| Mínimo | Retorna o menor valor recebido. |
| Máximo | Retorna o maior valor recebido. |
| Valor absoluto | Retorna o módulo de um número. |
| Arredondar | Arredonda um valor para cima ou para baixo. |
| Seno | Calcula o seno de um ângulo em graus. |
| Cosseno | Calcula o cosseno de um ângulo em graus. |
| Tangente | Calcula a tangente de um ângulo em graus. |

### Geometria

Nós que agrupam fórmulas de áreas, perímetros, volumes e distâncias.

| Nó | Cálculos disponíveis |
|---|---|
| Área | Círculo, quadrado, retângulo, triângulo, trapézio, losango, paralelogramo e elipse. |
| Perímetro | Círculo, quadrado, retângulo, triângulo, trapézio, losango, paralelogramo e polígono regular. |
| Volume | Esfera, cubo, prisma trapezoidal, cilindro e cone. |
| Hipotenusa | Calcula a hipotenusa a partir dos dois catetos. |
| Distância entre pontos | Calcula a distância entre dois pontos em um plano cartesiano. |
| Plano cartesiano | Desenha um ponto, uma reta ou uma parábola e mostra a posição, a raiz ou o vértice. |
| Operação de vetores | Soma, subtração, multiplicação por número, produto escalar, produto vetorial e módulo. |
| Campo vetorial | Aplica um campo de rotação, radial, sela ou espiral a um ponto recebido como vetor. |

Os cálculos que dependem de π possuem uma entrada específica para a conexão do nó **Constante PI**. Essa restrição mantém o fluxo visualmente coerente e permite que a origem da constante seja identificada.

### Fluxo

Componentes usados para organizar e finalizar os sinais.

| Nó | Função |
|---|---|
| Bifurcação | Replica um valor de entrada em até quatro saídas independentes. |
| Resultado | Exibe o resultado recebido e também o disponibiliza em uma saída. |

## Funcionamento do editor

Os componentes são adicionados a partir da biblioteca lateral. Depois de posicionados na área de trabalho, suas portas podem ser conectadas para criar uma sequência de operações.

O motor do editor percorre as dependências entre os nós, avalia os valores necessários e atualiza as prévias exibidas nas entradas e saídas. Conexões que formariam dependências circulares são bloqueadas para impedir fluxos matematicamente inválidos.

Cada porta de entrada recebe somente uma origem, enquanto uma saída também mantém uma conexão direta. Para distribuir o mesmo valor a diferentes partes do projeto, o fluxo utiliza o nó de **Bifurcação**.

As linhas podem receber pontos de rota, permitindo organizar manualmente o caminho visual das conexões em estruturas maiores.

## Interações e atalhos

| Ação | Controle |
|---|---|
| Mover a área de trabalho | Arrastar uma região vazia com o botão esquerdo ou central do mouse |
| Mover nós e pontos de rota | Arrastar (movimento livre) |
| Mover alinhado à grade | Segurar `Ctrl/Cmd` ou `Shift` durante o arraste |
| Aplicar zoom | Roda do mouse ou botões `−` e `+` |
| Selecionar vários nós | `Ctrl` ou `Cmd` + arrastar na área vazia |
| Adicionar ou remover um nó da seleção | `Shift` + clique |
| Copiar | `Ctrl/Cmd + C` |
| Colar | `Ctrl/Cmd + V` |
| Recortar | `Ctrl/Cmd + X` |
| Excluir | `Delete` ou `Backspace` |
| Desfazer | `Ctrl/Cmd + Z` |
| Refazer | `Ctrl/Cmd + Y` ou `Ctrl/Cmd + Shift + Z` |
| Adicionar ponto de rota | Clique duplo sobre uma conexão |
| Remover ponto de rota | `Ctrl/Cmd` + clique no ponto |
| Conectar | Arrastar de uma saída para uma entrada, ou o contrário |
| Criar um nó já conectado | Arrastar um fio e soltar em uma área vazia |
| Mover a ponta de um fio | `Ctrl/Cmd` + arrastar a porta conectada |
| Desconectar uma porta ou linha | `Alt` + clique (na linha, `Ctrl/Cmd` + clique também funciona) |
| Exportar o fluxo | Botão **Exportar PNG** |

## Exportação em PNG

A exportação gera uma imagem contendo os nós, os valores exibidos e as conexões do fluxo. O enquadramento é calculado a partir dos componentes existentes, independentemente da posição atual da câmera ou do nível de zoom utilizado no editor.

Esse recurso permite registrar, apresentar ou compartilhar visualmente uma estrutura de cálculo criada no projeto.

## Estrutura do projeto

```text
NodeCalculator/
├── favicon.ico
├── index.html
├── js/
├── package.json
├── style.css
├── tailwind.config.js
├── tailwind.css
└── tests/
```

### `tailwind.css`

Arquivo gerado a partir das classes usadas em `index.html` e `js/`. Não edite à mão. Ao adicionar ou remover classes do Tailwind, gere-o de novo e versione o resultado:

```bash
npm install
npm run build:css
```

Durante o desenvolvimento, `npm run watch:css` atualiza o arquivo a cada mudança.

### `index.html`

Define a estrutura da aplicação:

- biblioteca lateral de componentes;
- categorias e botões dos nós;
- área principal do editor;
- painel de ações;
- controles de zoom e histórico;
- camada SVG utilizada pelas conexões;
- elementos de seleção e mensagens da interface.

### `style.css`

Concentra toda a apresentação visual:

- tema escuro;
- layout da barra lateral e da área de trabalho;
- identidade visual das categorias;
- aparência dos nós, portas e conexões;
- estados de seleção e interação;
- painel de ações;
- notificações;
- barras de rolagem personalizadas;
- adaptações para telas menores;
- tratamento para usuários que preferem movimentos reduzidos.

### `js/`

Contém o funcionamento completo do editor:

- classes dos diferentes tipos de nó;
- criação, movimentação e seleção dos componentes;
- gerenciamento de entradas e saídas;
- validação das conexões;
- avaliação e propagação dos cálculos;
- desenho das linhas em SVG;
- pontos de rota;
- zoom e movimentação do canvas;
- área de transferência interna;
- histórico de alterações;
- exportação do fluxo em PNG;
- atalhos de teclado e mensagens da interface.

### `favicon.ico`

Ícone utilizado pela página e pelas abas do navegador.

## Arquitetura

O projeto utiliza uma arquitetura orientada a componentes em JavaScript.

A classe base dos nós reúne comportamentos comuns, como renderização, identificação, posicionamento, leitura das entradas, atualização das prévias e serialização do estado. Cada tipo específico de componente estende essa base e implementa sua própria interface e regra de cálculo.

O `CanvasEngine` centraliza a coordenação da aplicação, mantendo:

- o conjunto de nós;
- as conexões;
- a seleção atual;
- o histórico;
- a área de transferência;
- a posição e o zoom da câmera;
- a avaliação do grafo;
- a exportação visual.

Essa organização permite que novos tipos de cálculo sejam adicionados preservando o comportamento geral do editor.

## Tecnologias

- **HTML5** para a estrutura semântica da interface.
- **CSS3** para o design, responsividade e estados visuais.
- **JavaScript ES6+** para os componentes, cálculos e interações.
- **Tailwind CSS** para as classes utilitárias, compilado com o Tailwind CLI.
- **KaTeX** para a renderização das fórmulas, carregado por CDN.
- **SVG** para o desenho dinâmico das conexões.
- **Canvas API** para a geração da imagem exportada.
- **Local Storage API** para salvar o progresso do jogo.
- **GitHub Pages** para a publicação da demonstração.

## Interface e responsividade

A aplicação utiliza uma interface escura, com cores específicas para distinguir as categorias:

- verde para entradas;
- azul para operações;
- ciano para geometria;
- laranja para elementos de fluxo.

Em telas menores, a biblioteca passa a funcionar como um painel lateral retrátil e os controles são redimensionados para preservar a área disponível ao editor.

O projeto também utiliza atributos de acessibilidade em botões, painéis, entradas e regiões da aplicação, além de respeitar a configuração `prefers-reduced-motion` do sistema operacional.

## Repositório

O código-fonte está disponível em:

### [github.com/kaikdandrade/NodeCalculator](https://github.com/kaikdandrade/NodeCalculator)

## Autoria

Projeto desenvolvido e mantido por [@kaikdandrade](https://github.com/kaikdandrade).

A disponibilidade pública do repositório serve para apresentação e acompanhamento do projeto. Para reutilização, redistribuição ou incorporação do código em outros trabalhos, consulte os termos definidos pelo autor e os arquivos legais existentes no repositório.
