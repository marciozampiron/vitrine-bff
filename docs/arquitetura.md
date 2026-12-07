# Arquitetura

## Componentes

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

| Peça | Onde roda | Papel |
| --- | --- | --- |
| **Ingress** `vitrine-frontend` | namespace `apps` (ingress-nginx do Minikube) | publica `vitrine.localhost`; criado pelo repositório do frontend |
| **vitrine-frontend** | namespace `apps`, nginx `:8080` | serve o React e faz *proxy* de `/api/*` para o BFF |
| **vitrine-bff** (este repositório) | namespace `apps`, Node `:3001` | responde a API que a tela consome |
| **Registry** | namespace `platform-poc`, `10.96.0.50:5000` | guarda as imagens, uma tag por commit |
| **Jenkins** | namespace `platform-poc` | roda a esteira e faz o deploy em `apps` |
| **Backstage** | namespace `platform-poc` | catálogo, docs e operação (escalar, rollback, remover) |

!!! info "Por que um BFF?"
    O frontend não conhece serviços internos, URLs de backend nem credenciais.
    Ele fala só com `/api/*` no próprio domínio, e o BFF decide como montar a
    resposta. Isso elimina CORS, esconde a topologia interna e deixa o
    contrato da tela versionado num lugar só (`vitrine-api`).

## O caminho de uma requisição

O diagrama de sequência abaixo mostra o que acontece quando alguém abre
<http://vitrine.localhost:8088>: primeiro o nginx entrega a página, depois o
React chama `/api/hello`, que atravessa o nginx até chegar a este BFF.

![Diagrama de sequência: uma requisição do navegador ao BFF](diagramas/sequencia-requisicao.png)

??? note "Código do diagrama (Mermaid, em docs/diagramas/sequencia-requisicao.mmd)"
    ```mermaid
        sequenceDiagram
          autonumber
          participant U as 👤 Usuário
          participant B as Navegador (React)
          participant I as Ingress (ingress-nginx)
          participant F as vitrine-frontend (nginx)
          participant S as vitrine-bff (Express)
          U->>B: abre http://vitrine.localhost:8088
          B->>I: GET / (Host: vitrine.localhost)
          I->>F: Service vitrine-frontend:80 → pod :8080
          F-->>B: index.html + bundle do Vite
          Note over F: log: GET / 200 0.000s | frase
          B->>B: React monta a tela: "Carregando..."
          B->>I: GET /api/hello
          I->>F: mesma regra do Ingress
          F->>S: proxy_pass http://vitrine-bff:3001/api/hello
          activate S
          S->>S: middleware mede o tempo da requisição
          S-->>F: 200 {"message": "Frontend conectado ao BFF de vitrine 🚀 — v3"}
          deactivate S
          Note over S: log: GET /api/hello 200 1.2ms | frase
          F-->>B: 200 (JSON repassado)
          B->>U: mostra a mensagem do BFF
          alt BFF fora do ar ou sem pods prontos
            F-->>B: 502 Bad Gateway (HTML)
            B->>U: "BFF indisponivel"
          end
    ```

Pontos que valem atenção:

1. **Mesma origem.** O navegador só conhece `vitrine.localhost:8088`. O salto
   para o BFF acontece dentro do cluster (passo 8), pelo nome do Service
   `vitrine-bff`, resolvido pelo DNS do Kubernetes.
2. **Logs dos dois lados.** O frontend registra o `GET /` e o `GET /api/hello`;
   o BFF registra só o `GET /api/hello`. Os dois logs têm frase de
   motivação (veja [Logs](logs.md)).
3. **Falha controlada.** Sem pod pronto no BFF, o nginx devolve `502` e a tela
   mostra **BFF indisponivel** em vez de quebrar.

## Recursos no Kubernetes

Os manifests ficam em `k8s/base/workload.yaml`. Todos levam o label
`backstage.io/kubernetes-id: vitrine`, que é como o Backstage encontra,
mostra, escala, faz rollback e remove a aplicação.

| Recurso | Nome | Detalhes |
| --- | --- | --- |
| Deployment | `vitrine-bff` | sem `replicas` no manifest (a escala definida pelo portal sobrevive aos deploys) |
| Container | `bff` | imagem `10.96.0.50:5000/vitrine-bff:<commit>`, porta `3001` |
| Readiness probe | `GET /health` | o pod só recebe tráfego quando responde `200` |
| Recursos | requests `50m` CPU / `64Mi` · limit `256Mi` | cabe com folga em um Minikube de laptop |
| Service | `vitrine-bff` | `ClusterIP`, porta `3001`; é o `BFF_HOST` do frontend |

??? example "Manifest completo (k8s/base/workload.yaml)"
    ```yaml
    apiVersion: apps/v1
    kind: Deployment
    metadata:
      name: vitrine-bff
      labels: {backstage.io/kubernetes-id: "vitrine"}
    spec:
      selector: {matchLabels: {app: "vitrine-bff"}}
      template:
        metadata:
          labels: {app: "vitrine-bff", backstage.io/kubernetes-id: "vitrine"}
        spec:
          containers:
            - name: bff
              image: vitrine-bff
              imagePullPolicy: IfNotPresent
              ports: [{containerPort: 3001}]
              readinessProbe: {httpGet: {path: /health, port: 3001}}
              resources: {requests: {cpu: 50m, memory: 64Mi}, limits: {memory: 256Mi}}
    ---
    apiVersion: v1
    kind: Service
    metadata:
      name: vitrine-bff
      labels: {backstage.io/kubernetes-id: "vitrine"}
    spec:
      selector: {app: "vitrine-bff"}
      ports: [{port: 3001, targetPort: 3001}]
    ```

## Como o catálogo enxerga o sistema

O `catalog-info.yaml` deste repositório declara três entidades. O frontend
declara a quarta.

| Entidade | Declarada em | Relações |
| --- | --- | --- |
| System `vitrine` | este repositório | agrupa os dois componentes e a API |
| Component `vitrine-bff` | este repositório | `providesApis: vitrine-api` |
| API `vitrine-api` | este repositório | contrato OpenAPI do BFF |
| Component `vitrine-frontend` | vitrine-frontend | `consumesApis: vitrine-api`, `dependsOn: vitrine-bff` |

As anotações ligam as abas do portal às ferramentas:

| Anotação | Liga a aba |
| --- | --- |
| `github.com/project-slug` | links para o GitHub |
| `backstage.io/kubernetes-id: vitrine` | **Kubernetes** |
| `jenkins.io/job-full-name: poc-golden-path/vitrine-bff` | **Jenkins** e o card de último build |
| `backstage.io/techdocs-ref: dir:.` | **Docs** (esta página) |
