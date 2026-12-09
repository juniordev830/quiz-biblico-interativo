# Quiz bíblico interativo

**Navegação** · [Como executar](#como-executar) · [Exemplo de uso](#exemplo-de-uso) · [Limitações](#limitações) · [Código e estudo](docs/ENGENHARIA_REVERSA.md)

24 perguntas originais, filtros por livro e dificuldade, pontuação, cronômetro opcional, explicações e histórico.

## Como executar

Requisitos: Node.js 24 e npm.

```bash
npm ci
npm run dev
```

Abra o endereço local informado pelo Vite. Para conferir o projeto:

```bash
npm test
npm run build
```

## Exemplo de uso

Escolha um livro, inicie uma rodada e confira a referência após cada resposta. A rodada é enviada ao histórico assim que a última pergunta for resolvida, inclusive se o tempo acabar. **Ver resultado** abre o relatório, sem registrar a rodada novamente.

## Limitações

O banco de perguntas é inicial e cobre uma seleção de livros.

O histórico fica no navegador e é compartilhado entre abas da mesma origem. Em navegadores com Web Locks, novas rodadas são gravadas uma por vez para evitar que uma aba sobrescreva o histórico da outra. Em navegadores sem esse recurso, a gravação relê o armazenamento, mas não garante concorrência. Se houver rodadas pendentes, use **Tentar salvar pendências** antes de fechar ou recarregar. O botão relê o histórico, evita duplicatas e conserva as 100 rodadas mais recentes. Se o histórico estiver inválido, os dados anteriores são preservados e as pendências seguem disponíveis apenas na sessão.

## Arquitetura e fontes

A interface usa React e TypeScript, com Vite para desenvolvimento e build. A lógica do domínio fica em módulos de `src/`, separados da interface, e os testes em `tests/`. Os dados pessoais dos recursos que exigem persistência usam armazenamento local do navegador.

As fontes e licenças estão em [docs/FONTES.md](docs/FONTES.md). A licença do código está em [LICENSE](LICENSE). O fluxo em `.github/workflows/ci.yml` executa testes e build em pushes e pull requests.

## Código e roteiro de estudo

Como separar a escolha aleatória de questões do cálculo determinístico de pontuação? O [guia de engenharia reversa](docs/ENGENHARIA_REVERSA.md) reúne o mapa dos módulos e uma pergunta técnica baseada no projeto.

Mantido por [João Junior](https://github.com/juniordev830).
