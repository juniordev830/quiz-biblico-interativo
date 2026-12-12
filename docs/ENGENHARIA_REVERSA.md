# Engenharia reversa e estudo — Quiz bíblico interativo

## Objetivo e fluxo

Questionário bíblico com filtros e histórico de respostas. questions.ts contém as perguntas; game.ts filtra e embaralha questões, calcula pontuação e fornece funções de histórico e tempo restante. App.tsx coordena a rodada e o cronômetro. storage.ts persiste o histórico e gerencia as gravações pendentes.

**Tecnologias identificadas** · TypeScript, JavaScript, Python, React, Vite, Node.js, HTML e CSS.

## Mapa do código

| Caminho | Papel de leitura | Símbolos selecionados |
| --- | --- | --- |
| [src/App.tsx](../src/App.tsx) | Implementação | `App`, `start`, `choose`, `advance` |
| [src/game.ts](../src/game.ts) | Implementação | `parseHistory`, `shuffle`, `score`, `reviewAnswer`, `summarize`, `timeLeft`, `selectQuestions` |
| [src/main.tsx](../src/main.tsx) | Ponto de leitura para entrada ou composição | — |
| [src/questions.ts](../src/questions.ts) | Implementação | — |
| [src/storage.ts](../src/storage.ts) | Persistência do histórico | `useHistory` |
| [scripts/export-questions.mjs](../scripts/export-questions.mjs) | Exportação do banco em JavaScript | JSON na saída padrão |
| [scripts/validate_questions.py](../scripts/validate_questions.py) | Validação do banco em Python | `validate_bank`, `main` |
| [vite.config.ts](../vite.config.ts) | Implementação | — |
| [index.html](../index.html) | Marcação ou estilos da interface | — |
| [src/style.css](../src/style.css) | Marcação ou estilos da interface | — |

## Configuração e referências

Ambiente e dependências: [package.json](../package.json).

O exportador JavaScript importa o banco TypeScript e envia JSON ao validador Python.
Assim, as ferramentas verificam os dados usados pelo quiz sem manter outra cópia do banco.
O validador confere a estrutura dos registros; a revisão do conteúdo bíblico continua sendo editorial.
Execute `npm run validate:questions` para validar os dados ou `npm run check` para executar
os testes TypeScript, os testes Python, a validação e o build, nessa ordem.

## Roteiro de estudo e desenvolvimento

1. Comece pelo fluxo descrito acima e localize seus pontos de entrada no mapa. Acompanhe uma entrada válida até a transformação ou a resposta.
2. Abra um teste relacionado ao fluxo e descreva qual regra ele protege. Compare o tratamento esperado para entradas válidas, inválidas e nos limites.
3. Ao adicionar uma regra, determine qual módulo controla o dado e cubra o caso nesse nível. Em seguida, confira o efeito no comando, na API ou na interface de entrada.

**Pergunta de entrevista**

Como separar a escolha aleatória de questões do cálculo determinístico de pontuação?

## Testes versionados

Arquivos para começar a leitura dos cenários de teste: [tests/game.test.ts](../tests/game.test.ts), [tests/history.test.ts](../tests/history.test.ts) e [tests/test_questions.py](../tests/test_questions.py).

Os testes Python cobrem dados inválidos, leitura de arquivos e a integração entre o exportador JavaScript e o validador.

Os comandos e versões de runtime usados no CI ficam em [.github/workflows/ci.yml](../.github/workflows/ci.yml).

[Voltar ao README](../README.md).
