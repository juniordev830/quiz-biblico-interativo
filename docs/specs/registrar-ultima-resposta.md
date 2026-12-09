# Registrar uma rodada assim que estiver respondida

- Registre a tentativa quando a última pergunta for resolvida,
  inclusive por tempo esgotado. Não registre uma rodada incompleta.
- Continue mostrando o feedback da pergunta. "Ver resultado" só
  abre o relatório e não registra outra tentativa.
- A mesma rodada é encaminhada ao histórico uma vez, inclusive com cliques
  repetidos ou renderizações adicionais. Falhas de armazenamento usam a
  recuperação existente por "Tentar salvar pendências", sem nova tentativa.
