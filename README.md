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


Em **Seu desempenho**, use **Baixar resumo do desempenho** após completar
uma rodada. O JSON inclui apenas o número de rodadas, total de perguntas e
percentual de acertos arredondado (acertos divididos pelo total de perguntas).
Usa o mesmo histórico exibido no painel, incluindo rodadas pendentes da
sessão. Não inclui datas, livros, dificuldades, IDs ou respostas e não serve
para restaurar o histórico.

## Ferramentas em JavaScript e Python

O exportador em JavaScript lê o banco TypeScript usado pelo quiz e gera JSON.
O validador em Python verifica IDs únicos, dificuldades, alternativas, gabaritos
e os campos obrigatórios. As ferramentas usam Node.js 24 e Python 3.10 ou superior,
sem pacotes Python adicionais. Python é necessário apenas para essas verificações.

```bash
# Exportar uma cópia para manutenção ou integração com outras ferramentas
npm run --silent export:questions > /tmp/quiz-perguntas.json

# Validar diretamente o banco atual
npm run validate:questions

# Validar um arquivo exportado ou editado
python3 scripts/validate_questions.py /tmp/quiz-perguntas.json

# Executar os testes das ferramentas
npm run test:python

# Executar todas as verificações usadas pelo CI (requer Python)
npm run check
```

Os scripts ficam em `scripts/`. O JSON exportado não é importado de volta pelo quiz;
as perguntas continuam sendo mantidas em `src/questions.ts`. O CI executa os testes
Python e valida o banco em cada execução, além dos testes TypeScript e do build.

## Exemplo de uso

Escolha um livro e uma rodada de 5, 10 ou 20 perguntas (10 por padrão).
Se houver menos perguntas no filtro, a rodada usa apenas as disponíveis. Confira a referência após cada resposta. A rodada é enviada ao histórico assim que a última pergunta for resolvida, inclusive se o tempo acabar. **Ver resultado** abre o relatório, sem registrar a rodada novamente. No resultado, marque **Mostrar só perguntas a revisar** para focar nas respostas incorretas e nas que tiveram tempo esgotado. A nota e o histórico não mudam.

Pelo teclado, use **Tab** para percorrer os controles e **Enter** para ativá-los.
Ao começar, avançar ou encerrar a rodada, o foco vai para o título da nova etapa.
Depois de escolher uma resposta, o foco vai para a explicação, e **Tab** leva ao
botão de continuar. Se o tempo acabar com foco numa alternativa, o foco vai
para a explicação; se estiver em outro controle, fica onde está.

## Limitações

O banco de perguntas é inicial e cobre uma seleção de livros.

O histórico fica no navegador e é compartilhado entre abas da mesma origem. Em navegadores com Web Locks, novas rodadas são gravadas uma por vez para evitar que uma aba sobrescreva o histórico da outra. Em navegadores sem esse recurso, a gravação relê o armazenamento, mas não garante concorrência. Se houver rodadas pendentes, use **Tentar salvar pendências** antes de fechar ou recarregar. O botão relê o histórico, evita duplicatas e conserva as 100 rodadas mais recentes. Se o histórico estiver inválido, os dados anteriores são preservados e as pendências seguem disponíveis apenas na sessão.

## Arquitetura e fontes

A interface usa React e TypeScript, com Vite para desenvolvimento e build. A lógica do domínio fica em módulos de `src/`, separados da interface, e os testes em `tests/`. Os dados pessoais dos recursos que exigem persistência usam armazenamento local do navegador.

As fontes e licenças estão em [docs/FONTES.md](docs/FONTES.md). A licença do código está em [LICENSE](LICENSE). O fluxo em `.github/workflows/ci.yml` executa testes e build em pushes e pull requests.

## Código e roteiro de estudo

Como separar a escolha aleatória de questões do cálculo determinístico de pontuação? O [guia de engenharia reversa](docs/ENGENHARIA_REVERSA.md) reúne o mapa dos módulos e uma pergunta técnica baseada no projeto.

Mantido por [João Junior](https://github.com/juniordev830).
