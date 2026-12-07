# Decisões

Registro curto das decisões que moldam este serviço. Todas vieram do golden
path e valem para qualquer aplicação criada pelo template.

## 1. Um BFF na frente da tela

**Contexto:** a tela precisa de dados, mas não deve conhecer a topologia
interna. **Decisão:** o frontend só chama `/api/*` no próprio domínio; o
nginx encaminha para este BFF. **Consequência:** sem CORS, sem URLs internas
no navegador e com um contrato único (`vitrine-api`).

## 2. O Makefile é o contrato da esteira

**Decisão:** o `Jenkinsfile` só chama alvos do `Makefile`. **Consequência:**
o desenvolvedor reproduz qualquer estágio na própria máquina, e trocar a
ferramenta de CI no futuro é barato.

## 3. Tag da imagem = commit

**Decisão:** a imagem leva os 12 primeiros caracteres do commit.
**Consequência:** sem `latest`; cada pod aponta para um código exato e o
rollback volta para uma imagem que já existe no registry.

## 4. Sem `replicas` no manifest

**Decisão:** o Deployment não fixa réplicas. **Consequência:** a escala feita
pelo portal não é desfeita pelo próximo deploy da esteira.

## 5. Node como PID 1 com tratamento de sinal

**Decisão:** o container roda `node src/server.js` direto (sem `npm start`) e
trata `SIGTERM`. **Consequência:** rollouts rápidos, sem esperar o timeout de
30 s, e nenhuma requisição cortada no meio.

## 6. Logs legíveis, sem ruído

**Decisão:** uma linha por requisição, com horário, status e duração; o
`/health` fica de fora. **Consequência:** a aba **Kubernetes** mostra o que
importa. As frases de motivação são o toque de demo, e saem com um rollback.

## 7. Documentação no repositório

**Decisão:** `docs/` + `mkdocs.yml` desde o primeiro commit, publicados pelo
TechDocs. **Consequência:** a documentação muda no mesmo pull request que o
código e aparece na aba **Docs** sem passo extra.
