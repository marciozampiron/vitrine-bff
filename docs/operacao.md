# Operação

Tudo pelo Backstage, sem `kubectl` na máquina de quem opera. A plataforma dá
ao portal só as permissões necessárias, e só no namespace `apps`.

## Ações do dia a dia

| Preciso... | Onde | Detalhes |
| --- | --- | --- |
| ver se está no ar | aba **Kubernetes** | pods prontos, réplicas, reinícios |
| ver os logs | aba **Kubernetes** → clique no pod | veja [Logs](logs.md) |
| abrir a aplicação | link **Abrir aplicacao** | <http://vitrine.localhost:8088> |
| escalar | *Create → Escalar aplicacao* | System `vitrine`, componente, de 0 a 5 réplicas |
| voltar a versão | *Create → Rollback da aplicacao* | volta para a versão anterior do Deployment |
| remover tudo | *Create → Remover aplicacao* | pede o nome digitado como confirmação |

## Escalar

1. *Create → Escalar aplicacao*.
2. System `vitrine`, componente **So o BFF** (ou **Frontend e BFF**), réplicas `3`.
3. Na aba **Kubernetes**, os pods novos aparecem e passam pelos
   [estados](estados.md) até ficarem prontos.

!!! info "A escala sobrevive aos deploys"
    O manifest não define `replicas`. Assim, o próximo deploy da esteira
    mantém a quantidade escolhida no portal.

## Rollback

1. *Create → Rollback da aplicacao*, System `vitrine`, **So o BFF**.
2. Recarregue <http://vitrine.localhost:8088>: a mensagem volta de
   **v3** para **v2**.
3. Abra os logs do pod novo: as frases de motivação somem, porque vieram na v3.

!!! warning "Rollback é emergência; o Git é a verdade"
    O rollback funciona como um `kubectl rollout undo`: troca a versão no
    cluster, mas a `main` continua apontando para a v3. O próximo merge
    publica de novo o que estiver na `main`. Para fixar a versão anterior,
    faça um *revert* por pull request.

## Remover

*Create → Remover aplicacao*, System `vitrine`, e digite `vitrine` para
confirmar. Saem Deployments, Services e Ingress, os dois repositórios no
GitHub e as entidades do catálogo. Nome errado: nada é apagado.

## Troubleshooting

| Sintoma | Causa provável | O que fazer |
| --- | --- | --- |
| Tela mostra **BFF indisponivel** | nenhum pod do BFF pronto | aba **Kubernetes**: veja estado e logs do pod |
| Pod preso em `Pending` | falta de CPU ou memória no nó | reduza réplicas pelo portal |
| Pod reiniciando | erro na subida do Node | logs do pod: a primeira linha diz onde parou |
| Mensagem antiga depois do merge | a esteira ainda não rodou | `make scan-now` e acompanhe a aba **Jenkins** |
| Aba **Jenkins** vazia | o Jenkins ainda não escaneou o repositório | `make scan-now` |
| Aba **Kubernetes** vazia | aplicação removida ou label diferente | confira `backstage.io/kubernetes-id: vitrine` |
