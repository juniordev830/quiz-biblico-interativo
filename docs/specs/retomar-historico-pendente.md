# Retomar gravação do histórico local

Uma rodada cuja gravação falhou permanece na sessão. Uma nova rodada pode ser salva sem apagar o aviso da anterior. A tela indica quantas rodadas continuam pendentes e oferece uma nova tentativa explícita, sem recarregar.

O botão relê o armazenamento sob o mesmo Web Lock da gravação normal, mescla por ID e preserva as 100 rodadas mais recentes pela data da tentativa. Dados já persistidos têm prioridade para IDs repetidos. A mesma ordem é usada na apresentação quando há pendências. Um erro de leitura não permite substituir os bytes existentes; as pendências e o aviso permanecem. Navegadores sem Web Locks continuam relendo antes de escrever, sem garantia de concorrência entre abas. Enquanto a pendência não for salva, fechar ou recarregar a página pode perdê-la.

Aceitação: rodada A fictícia falha ao gravar; B termina depois e salva. O aviso permanece até a nova tentativa. Após recarregar, a lista tem B e A nessa ordem, uma vez cada. Um histórico inválido deve continuar byte a byte igual após a nova tentativa.
