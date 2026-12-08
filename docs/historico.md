# Histórico

Cada versão entrou por pull request validado pelo Jenkins. A `main` nunca
recebeu push direto.

![Histórico de versões do BFF](diagramas/historico-bff.png)

??? note "Código do diagrama (Mermaid, em docs/diagramas/historico-bff.mmd)"
    ```mermaid
        gitGraph
          commit id: "v1: initial commit"
          branch feat/v2
          commit id: "mensagem v2"
          checkout main
          merge feat/v2 id: "PR #1 → v2"
          branch feat/logs-motivacao
          commit id: "logs com frases"
          checkout main
          merge feat/logs-motivacao id: "PR #2 → v3"
          branch docs/documentacao-detalhada
          commit id: "docs + diagramas"
          checkout main
          merge docs/documentacao-detalhada id: "PR #3 docs"
    ```

| Versão | Quando | Como entrou | O que mudou |
| --- | --- | --- | --- |
| **v1** | 06/12/2026 | template *Aplicacao Full-stack* no Backstage | repositório, esteira, manifests, catálogo e docs gerados pelo golden path |
| **v2** | 06/12/2026 | [PR #1](https://github.com/marciozampiron/vitrine-bff/pull/1) | mensagem do `/api/hello` com sufixo `— v2` |
| **v3** | 06/12/2026 | [PR #2](https://github.com/marciozampiron/vitrine-bff/pull/2) | logs com frases de motivação, heartbeat e encerramento gracioso; mensagem `— v3` |
| docs | 07/12/2026 | [PR #3](https://github.com/marciozampiron/vitrine-bff/pull/3) | esta documentação detalhada, com diagramas de arquitetura, sequência e estados |
| **v4** | 08/12/2026 | [PR #4](https://github.com/marciozampiron/vitrine-bff/pull/4) | mensagem do `/api/hello` com sufixo `— v4`, para o teste de rollback no cluster novo |

!!! tip "Rollback na demo"
    O rollback pelo portal volta o BFF da v3 para a v2. É o jeito mais visual
    de mostrar a operação: a mensagem da tela muda e os logs perdem as frases.
