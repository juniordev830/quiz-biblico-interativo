# Engenharia reversa e estudo — Quiz bíblico interativo

## Objetivo e fluxo

Questionário bíblico com filtros e histórico de respostas. questions.ts contém as perguntas e game.ts seleciona a rodada, controla tempo e calcula a pontuação. App.tsx coordena a interação.

**Tecnologias identificadas** · TypeScript, React, Vite, Node.js.

**Revisão de referência** · `bba34659e6a5`.

## Mapa do código

| Caminho | Papel de leitura | Símbolos selecionados |
| --- | --- | --- |
| [src/App.tsx](../src/App.tsx) | Implementação | `App`, `start`, `choose`, `advance` |
| [src/game.ts](../src/game.ts) | Implementação | `parseHistory`, `shuffle`, `score`, `reviewAnswer`, `summarize`, `timeLeft`, `selectQuestions` |
| [src/main.tsx](../src/main.tsx) | Ponto de leitura para entrada ou composição | — |
| [src/questions.ts](../src/questions.ts) | Implementação | — |
| [src/storage.ts](../src/storage.ts) | Implementação | `useLocalState` |
| [vite.config.ts](../vite.config.ts) | Implementação | — |
| [index.html](../index.html) | Marcação ou estilos da interface | — |
| [src/style.css](../src/style.css) | Marcação ou estilos da interface | — |

## Configuração e referências

Ambiente e dependências: [package.json](../package.json).

## Roteiro de estudo e desenvolvimento

1. Comece pelo fluxo descrito acima e localize seus pontos de entrada no mapa. Acompanhe uma entrada válida até a transformação ou a resposta.
2. Abra um teste relacionado ao fluxo e descreva qual regra ele protege. Compare o tratamento esperado para entradas válidas, inválidas e nos limites.
3. Ao adicionar uma regra, determine qual módulo controla o dado e cubra o caso nesse nível. Em seguida, confira o efeito no comando, na API ou na interface de entrada.

**Pergunta de entrevista**

Como separar a escolha aleatória de questões do cálculo determinístico de pontuação?

## Testes versionados

Arquivos para começar a leitura dos cenários de teste: [tests/game.test.ts](../tests/game.test.ts), [tests/history.test.ts](../tests/history.test.ts).

Os comandos e versões de runtime usados no CI ficam em [.github/workflows/ci.yml](../.github/workflows/ci.yml).

[Voltar ao README](../README.md).
