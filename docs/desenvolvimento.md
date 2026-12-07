# Desenvolvimento

## Pré-requisitos

| Ferramenta | Versão | Para quê |
| --- | --- | --- |
| Node.js | 22.12 ou mais nova | rodar e testar o BFF |
| GNU Make | qualquer | o contrato de comandos do projeto |
| gitleaks e trivy | recentes | `make scan` (opcional na máquina, obrigatório na esteira) |
| Docker | opcional | `make image` local |

## Estrutura do repositório

```text
vitrine-bff/
├── src/
│   ├── app.js          # rotas e middleware de log (sem abrir porta: testável)
│   ├── server.js       # sobe o servidor, heartbeat e SIGTERM
│   └── motivacao.js    # frases e função log()
├── test/app.test.js    # node --test: health, hello, logs e frases
├── k8s/base/           # Deployment + Service (kustomize)
├── docs/ + mkdocs.yml  # esta documentação (TechDocs)
├── catalog-info.yaml   # System, Component e API no Backstage
├── Jenkinsfile         # a esteira: só chama alvos do Makefile
├── Makefile            # o contrato: igual no laptop e no Jenkins
└── Dockerfile          # node:22-alpine, usuário não-root
```

## O Makefile é o contrato

O mesmo comando roda na sua máquina e no Jenkins. Se passa aqui, passa lá.

| Alvo | O que faz |
| --- | --- |
| `make install` | `npm ci` com o lockfile (instalação reproduzível) |
| `make dev` | `node --watch src/server.js` em <http://localhost:3001> |
| `make test` | `node --test`: 4 testes (health, hello, log por requisição, frases) |
| `make build` | nada a compilar: JavaScript puro |
| `make scan` | gitleaks no histórico + trivy no lockfile (HIGH/CRITICAL com correção) |
| `make image` | `docker build` com tag = commit (12 caracteres) |
| `make push` | envia a imagem para o registry |
| `make deploy` | gera um overlay kustomize com a tag e aplica no namespace `apps` |

## Fluxo de contribuição

A `main` é protegida: toda mudança entra por pull request validado pela
esteira, inclusive a do dono do repositório.

- [x] crie um branch: `git switch -c feat/minha-mudanca`
- [x] rode `make test` e, se tiver as ferramentas, `make scan`
- [x] atualize `docs/` e, se mudou a API, o `catalog-info.yaml`
- [x] abra o pull request; o Jenkins valida o `PR-N`
- [x] com o status verde, faça o merge
- [x] a `main` builda, publica a imagem e faz o deploy sozinha

![Diagrama de sequência: do pull request ao deploy](diagramas/sequencia-esteira.png)

??? note "Código do diagrama (Mermaid, em docs/diagramas/sequencia-esteira.mmd)"
    ```mermaid
        sequenceDiagram
          autonumber
          participant D as 👩‍💻 Dev
          participant G as GitHub
          participant J as Jenkins
          participant R as Registry
          participant K as Kubernetes (apps)
          participant P as Backstage
          D->>G: push em um branch e abre o pull request
          D->>J: make scan-now (a POC não usa webhook)
          J->>G: descobre o PR (tópico golden-path)
          J->>J: Scan → Install → Test → Build
          J-->>G: status continuous-integration/jenkins/pr-merge ✅
          D->>G: merge na main (PR obrigatório)
          J->>J: Scan → Install → Test → Build na main
          J->>J: Image: docker build, tag = commit (12 caracteres)
          J->>R: Push vitrine-bff:‹commit›
          J->>K: kubectl apply -k (overlay) + rollout status
          K->>R: pull da imagem nova
          K-->>J: rollout concluído
          P->>J: aba Jenkins mostra o build
          P->>K: aba Kubernetes mostra pods novos e logs
    ```

!!! tip "Sem webhook na POC"
    O Jenkins da POC não recebe webhooks do GitHub. Depois de abrir o PR ou
    fazer o merge, rode `make scan-now` no repositório da plataforma para o
    Jenkins reindexar na hora.
