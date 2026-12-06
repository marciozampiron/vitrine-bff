# vitrine-bff

BFF (Backend for Frontend) em Node/Express de **vitrine**: Aplicacao vitrine da apresentacao do golden path

| | |
| --- | --- |
| Aplicacao publicada | <http://vitrine.localhost:8088> |
| Repositorio | <https://github.com/marciozampiron/vitrine-bff> |
| Frontend | [vitrine-frontend](https://github.com/marciozampiron/vitrine-frontend) |
| Esteira | <http://localhost:8080/job/poc-golden-path/job/vitrine-bff/> |

## Endpoints

| Metodo | Caminho | Descricao |
| --- | --- | --- |
| GET | `/health` | health check (readiness probe do Kubernetes) |
| GET | `/api/hello` | mensagem consumida pelo frontend |

O contrato OpenAPI completo esta na aba **API** do catalogo (`vitrine-api`).

## Desenvolvimento local

```bash
make install
make dev      # http://localhost:3001
make test     # testes com supertest
make scan     # gitleaks + trivy
```
