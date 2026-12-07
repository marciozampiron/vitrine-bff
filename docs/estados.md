# Estados do pod

Todo pod do BFF passa pelos mesmos estados, seja ele criado por um deploy da
esteira, por uma escala ou por um rollback feito no portal.

![Diagrama de estados: o pod do BFF](diagramas/estado-pod-bff.png)

??? note "Código do diagrama (Mermaid, em docs/diagramas/estado-pod-bff.mmd)"
    ```mermaid
        stateDiagram-v2
          state "Pending" as Pending
          state "Iniciando o Node" as Iniciando
          state "Rodando, ainda fora do Service" as NaoPronto
          state "Pronto (recebe tráfego)" as Pronto
          state "Encerrando" as Encerrando
          [*] --> Pending: rollout, escala ou rollback cria o pod
          Pending --> Iniciando: imagem baixada do registry
          Iniciando --> NaoPronto: log "BFF de vitrine no ar, ouvindo na porta 3001"
          NaoPronto --> Pronto: readinessProbe GET /health → 200
          state Pronto {
            state "Ocioso" as Ocioso
            state "Atendendo" as Atendendo
            [*] --> Ocioso
            Ocioso --> Atendendo: requisição /api/*
            Atendendo --> Ocioso: 1 linha de log com frase
            Ocioso --> Ocioso: a cada 30 s "Tudo certo por aqui."
          }
          Pronto --> NaoPronto: /health falha
          Pronto --> Encerrando: SIGTERM (novo deploy, escala para baixo, remoção)
          Encerrando --> [*]: log "encerrando com elegância" + server.close()
    ```

| Estado | O que está acontecendo | Como ver no Backstage |
| --- | --- | --- |
| **Pending** | o Kubernetes agendou o pod e está baixando a imagem do registry | aba **Kubernetes**: pod sem estar pronto |
| **Iniciando o Node** | `node src/server.js` sobe e abre a porta `3001` | log: `BFF de vitrine no ar, ouvindo na porta 3001` |
| **Fora do Service** | o processo roda, mas a readiness probe ainda não passou | pod `0/1` pronto |
| **Pronto** | `GET /health` respondeu `200`; o Service manda tráfego | pod `1/1`; logs com requisições |
| **Ocioso / Atendendo** | alterna entre esperar e responder `/api/*` | uma linha de log por requisição; heartbeat a cada 30 s |
| **Encerrando** | recebeu `SIGTERM` e termina as requisições em andamento | log: `Recebido SIGTERM, encerrando com elegância` |

!!! info "Encerramento gracioso"
    Dentro do container o Node é o PID 1. Sem um handler, ele ignoraria o
    `SIGTERM` e o Kubernetes só mataria o processo depois do timeout (30 s),
    atrasando cada rollout. Por isso o `server.js` trata `SIGTERM` e `SIGINT`,
    chama `server.close()` e sai com código `0`.

## Quando cada transição acontece

| Gatilho | Origem | Efeito nos pods |
| --- | --- | --- |
| Merge na `main` | GitHub → Jenkins (`make deploy`) | pods novos com a imagem do commit; os antigos vão para **Encerrando** |
| *Escalar aplicacao* | Backstage | cria pods (até 5) ou encerra os excedentes |
| *Rollback da aplicacao* | Backstage | pods novos com a imagem da versão anterior |
| *Remover aplicacao* | Backstage | todos os pods vão para **Encerrando** e o Deployment some |
| `/health` falha | o próprio pod | volta para **Fora do Service** até se recuperar |
