# vitrine-bff

!!! tip "Em 30 segundos"
    O **vitrine-bff** é o *Backend for Frontend* da aplicação **vitrine**: um serviço
    Node.js + Express que entrega ao frontend exatamente o que a tela precisa.
    Ele nasceu de um formulário no Backstage (golden path) e, desde o primeiro
    commit, já tinha repositório, esteira, deploy no Kubernetes, catálogo e
    esta documentação. Ninguém abriu ticket.

## Ficha técnica

| | |
| --- | --- |
| **Sistema** | `vitrine` |
| **Tipo** | `service` (BFF HTTP) |
| **Time dono** | `guests` |
| **Ciclo de vida** | `experimental` |
| **Versão no ar** | **v3**: mensagem v3 + logs com frases de motivação |
| **Stack** | Node.js 22 (Alpine) · Express 5 · testes com `node --test` |
| **Porta** | `3001` |
| **API fornecida** | `vitrine-api` (OpenAPI 3.0) |
| **Consumido por** | `vitrine-frontend` |
| **Aplicação publicada** | <http://vitrine.localhost:8088> |
| **Repositório** | <https://github.com/marciozampiron/vitrine-bff> |
| **Esteira** | <http://localhost:8080/job/poc-golden-path/job/vitrine-bff/> |

## Visão em uma imagem

![Arquitetura: componentes da vitrine](diagramas/arquitetura.png)

??? note "Código do diagrama (Mermaid, em docs/diagramas/arquitetura.mmd)"
    ```mermaid
        flowchart LR
          user(["👤 Navegador"]) -->|"vitrine.localhost:8088"| ing["Ingress<br/>ingress-nginx<br/>host vitrine.localhost"]
          subgraph apps["namespace apps"]
            direction LR
            ing --> svcf["Service<br/>vitrine-frontend :80"]
            svcf --> fe["Pod vitrine-frontend<br/>nginx :8080<br/>React (Vite) estático"]
            fe -->|"/api/*<br/>proxy_pass"| svcb["Service<br/>vitrine-bff :3001"]
            svcb --> bff["Pod vitrine-bff<br/>Node 22 + Express :3001"]
          end
          subgraph plat["namespace platform-poc"]
            direction TB
            bs["Backstage<br/>portal + catálogo"]
            jk["Jenkins<br/>esteira como código"]
            reg[("Registry<br/>10.96.0.50:5000")]
          end
          jk -->|"push da imagem"| reg
          jk -->|"make deploy<br/>(kustomize)"| apps
          reg -.->|"pull"| apps
          bs -.->|"lê pods e logs<br/>escala · rollback · remove"| apps
    ```

O navegador nunca fala direto com o BFF: ele chama `/api/*` no mesmo endereço
do frontend, e o nginx do frontend repassa a chamada para o Service
`vitrine-bff` dentro do cluster. Detalhes em [Arquitetura](arquitetura.md).

## Onde cada informação aparece no Backstage

=== "Overview"

    Descrição, dono, sistema, links (**Abrir aplicacao** e **Esteira no Jenkins**),
    relações no **Catalog Graph** e o card **Latest main build** com o último
    build da `main`.

=== "Jenkins"

    Histórico completo de builds deste repositório: `main` e cada pull request
    (`PR-1`, `PR-2`, ...), com status, duração e link para o log do Jenkins.

=== "Kubernetes"

    Deployment, ReplicaSets, Pods e Service do BFF no namespace `apps`.
    Clique em um pod para ver os **logs ao vivo**, com uma frase de motivação
    em cada linha (veja [Logs](logs.md)).

=== "API"

    O contrato `vitrine-api` renderizado a partir do `catalog-info.yaml`
    (aba **Definition**). Exemplos de uso em [API](api.md).

=== "Docs"

    Esta documentação: gerada pelo TechDocs a partir da pasta `docs/` do
    repositório. Muda no mesmo pull request que o código.

## Ciclo de vida da aplicação

Tudo o que acontece com a vitrine passa pelo portal ou por pull request:

![Diagrama de estados: ciclo de vida da aplicação no golden path](diagramas/estado-ciclo-de-vida.png)

??? note "Código do diagrama (Mermaid, em docs/diagramas/estado-ciclo-de-vida.mmd)"
    ```mermaid
        stateDiagram-v2
          state "Criada" as Criada
          state "Na esteira" as Esteira
          state "Publicada" as Publicada
          state "Revertida" as Revertida
          state "Removida" as Removida
          [*] --> Criada: template "Aplicacao Full-stack"
          Criada --> Esteira: make scan-now
          Esteira --> Publicada: main verde → deploy em apps
          Esteira --> Criada: esteira quebrou (scan, teste)
          Publicada --> Esteira: PR mergeado (nova versão)
          note right of Publicada
            "Escalar aplicacao": 0 a 5 réplicas,
            sem sair do estado Publicada
          end note
          Publicada --> Revertida: "Rollback da aplicacao"
          Revertida --> Esteira: correção ou revert por PR
          Publicada --> Removida: "Remover aplicacao" (nome digitado)
          Removida --> [*]
    ```

## Mapa desta documentação

| Página | Para quem | O que você encontra |
| --- | --- | --- |
| [Arquitetura](arquitetura.md) | todos | componentes, recursos Kubernetes e o caminho de uma requisição |
| [API](api.md) | quem consome o BFF | endpoints, exemplos `curl` e respostas |
| [Estados do pod](estados.md) | operação | do `Pending` ao encerramento gracioso |
| [Logs](logs.md) | operação e demo | formato, exemplos reais e como ajustar |
| [Desenvolvimento](desenvolvimento.md) | quem vai alterar o código | setup local, Makefile e fluxo de PR |
| [Esteira](esteira.md) | todos | estágios, guardrails e o que quebra o build |
| [Operação](operacao.md) | operação | escalar, rollback, remover e troubleshooting |
| [Histórico](historico.md) | todos | v1, v2, v3 e como cada uma entrou |
| [Decisões](decisoes.md) | arquitetura | por que o serviço é assim |
