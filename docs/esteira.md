# Esteira

O Jenkins descobre este repositório sozinho, pelo tópico `golden-path` no
GitHub, e roda o `Jenkinsfile` em todo branch e pull request. Ninguém criou
job à mão: a organização inteira é configurada como código (CasC + Job DSL).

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

## Estágios

| # | Estágio | Comando | Quando roda | Quebra se... |
| --- | --- | --- | --- | --- |
| 1 | **Scan** | `make scan` | todo branch e PR | houver segredo no histórico ou CVE HIGH/CRITICAL com correção |
| 2 | **Install** | `make install` | todo branch e PR | o lockfile não bater com o `package.json` |
| 3 | **Test** | `make test` | todo branch e PR | qualquer teste falhar |
| 4 | **Build** | `make build` | todo branch e PR | (nada a compilar no BFF) |
| 5 | **Image** | `make image` | só `main` | o `Dockerfile` falhar |
| 6 | **Push** | `make push` | só `main` | o registry estiver fora |
| 7 | **Deploy** | `make deploy` | só `main` | o rollout não ficar pronto em 180 s |

!!! success "Guardrail, não portão"
    Ninguém precisa aprovar a segurança à mão: o scan está no caminho.
    Segredo vazado ou CVE crítica com correção disponível quebram a esteira
    **antes** de virar imagem.

## Imagem e versão

- A tag da imagem é o **commit** (12 caracteres): `vitrine-bff:08490e5b224f`.
  Olhando o pod, você sabe exatamente qual código está rodando.
- O `make deploy` gera na hora um overlay kustomize que troca a imagem lógica
  `vitrine-bff` pela tag do commit. Nenhum arquivo versionado é reescrito.
- O deploy espera o `rollout status`: a esteira só fica verde quando os pods
  novos estão prontos.

## Quando a esteira quebra

??? failure "Scan: segredo encontrado pelo gitleaks"
    Remova o segredo do código **e do histórico** e revogue a credencial. O
    gitleaks olha todos os commits, não só o último.

??? failure "Scan: CVE HIGH/CRITICAL pelo trivy"
    Atualize a dependência apontada para a versão corrigida, rode `npm install`
    para atualizar o lockfile e abra um novo commit.

??? failure "Test: teste falhou"
    Rode `make test` localmente: é exatamente o mesmo comando da esteira.

??? failure "Deploy: rollout não ficou pronto"
    Veja na aba **Kubernetes** se o pod ficou preso em `Pending` (recursos) ou
    se o `/health` não responde (veja os logs do pod).

## Onde acompanhar

| Lugar | O que mostra |
| --- | --- |
| Backstage → aba **Jenkins** | histórico de builds da `main` e de cada PR |
| Backstage → card **Latest main build** | o último build da `main` na Overview |
| GitHub → pull request | status `continuous-integration/jenkins/pr-merge` |
| Jenkins → *POC — Golden Path* → `vitrine-bff` | logs completos de cada estágio |
