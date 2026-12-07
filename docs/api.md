# API

O BFF expõe uma API HTTP pequena e estável. O contrato oficial é o
**`vitrine-api`**, declarado no `catalog-info.yaml` e renderizado na aba
**Definition** da entidade da API no Backstage.

## Endpoints

| Método | Caminho | Uso | Gera log? |
| --- | --- | --- | --- |
| `GET` | `/health` | readiness probe do Kubernetes | não (seria ruído a cada poucos segundos) |
| `GET` | `/api/hello` | mensagem exibida pelo frontend | sim, com frase de motivação |

### `GET /health`

Responde quando o processo está pronto para receber tráfego. O Kubernetes só
coloca o pod no Service depois do primeiro `200`.

```json
{ "status": "ok" }
```

### `GET /api/hello`

Mensagem que a tela da vitrine mostra. O sufixo indica a versão publicada.

```json
{ "message": "Frontend conectado ao BFF de vitrine 🚀 — v3" }
```

## Testando

=== "Pela aplicação publicada"

    Passa pelo Ingress e pelo nginx do frontend, exatamente como o navegador:

    ```bash
    curl -s http://vitrine.localhost:8088/api/hello
    ```

=== "Direto no cluster"

    Sem passar pelo frontend (útil para isolar problemas):

    ```bash
    kubectl -n apps port-forward svc/vitrine-bff 3001:3001
    curl -s http://localhost:3001/health
    curl -s http://localhost:3001/api/hello
    ```

=== "Na sua máquina"

    ```bash
    make install
    make dev            # node --watch src/server.js
    curl -s http://localhost:3001/api/hello
    ```

## Contrato OpenAPI

```yaml
openapi: 3.0.3
info:
  title: vitrine BFF
  version: 0.1.0
paths:
  /health:
    get:
      summary: Health check
      responses:
        '200': {description: OK}
  /api/hello:
    get:
      summary: Mensagem de boas-vindas para o frontend
      responses:
        '200': {description: OK}
```

!!! note "Mudou a API? Mude o contrato no mesmo PR"
    O contrato vive no `catalog-info.yaml` deste repositório. Um pull request
    que altera um endpoint deve alterar também a `definition` da `vitrine-api`.
    Assim o catálogo nunca descreve uma API que não existe mais.
