# Logs

O BFF escreve uma linha por evento, sempre com horário ISO 8601 em UTC. Para
deixar a demo mais viva, várias linhas terminam com uma **frase de motivação**.

## Onde ver

=== "Backstage (recomendado)"

    Entidade `vitrine-bff` → aba **Kubernetes** → clique no pod → **logs**.
    Nenhum acesso ao cluster é necessário.

=== "Terminal"

    ```bash
    kubectl -n apps logs deploy/vitrine-bff -f
    ```

## Formato

```text
<horário ISO 8601> <mensagem>[ | <frase de motivação>]
```

## Exemplos reais

```text
2026-12-06T21:43:42.157Z BFF de vitrine no ar, ouvindo na porta 3001
2026-12-06T21:43:42.158Z Criado pelo golden path: repositório, esteira e deploy sem ticket. | Quem testa dorme tranquilo. 😴
2026-12-06T21:44:12.154Z Tudo certo por aqui. | Feito é melhor que perfeito, e versionado é melhor ainda.
2026-12-06T22:04:16.225Z GET /api/hello 200 0.8ms | Cada PR é um passo, e cada passo conta. 👣
2026-12-07T13:10:29.814Z GET /api/hello 200 1.1ms | Esteira verde, time feliz. ✅
```

## Que linhas aparecem

| Evento | Exemplo | Com frase? |
| --- | --- | --- |
| Início do processo | `BFF de vitrine no ar, ouvindo na porta 3001` | não |
| Boas-vindas | `Criado pelo golden path: repositório, esteira e deploy sem ticket.` | sim |
| Cada requisição | `GET /api/hello 200 1.2ms` (método, caminho, status, duração) | sim |
| Heartbeat | `Tudo certo por aqui.` a cada `MOTIVACAO_INTERVALO_S` segundos | sim |
| Encerramento | `Recebido SIGTERM, encerrando com elegância. Até a próxima versão! 👋` | não |

!!! note "O `/health` fica de fora"
    O Kubernetes chama `/health` a cada poucos segundos. Registrar essas
    chamadas afogaria as requisições reais, então o middleware de log ignora
    esse caminho (e há um teste garantindo isso).

## Ajustes

| Variável | Padrão | Efeito |
| --- | --- | --- |
| `MOTIVACAO_INTERVALO_S` | `30` | intervalo do heartbeat, em segundos; `0` desliga |
| `PORT` | `3001` | porta HTTP do processo |

As frases ficam em `src/motivacao.js`. Quer uma nova? Abra um pull request:
a esteira testa, o merge publica e o log muda sem ninguém entrar no cluster.

??? quote "As 12 frases do BFF"
    - Deploy feito pelo portal, sem ticket. Bora! 🚀
    - Pequenos commits, grandes entregas.
    - Esteira verde, time feliz. ✅
    - Quem testa dorme tranquilo. 😴
    - Automatize o chato e foque no que importa.
    - Feito é melhor que perfeito, e versionado é melhor ainda.
    - Seu código está em produção. Respira e comemora! 🎉
    - Cada PR é um passo, e cada passo conta. 👣
    - Errou? Rollback em um clique. Coragem para inovar. 💡
    - Documentação em dia é presente para o seu eu do futuro. 📚
    - O jeito certo é o jeito mais fácil. 🛣️
    - Segurança no caminho, não no caminho de ninguém. 🔒

!!! warning "Os logs com frases vieram na v3"
    Um *Rollback da aplicacao* que volte o BFF para a v2 também volta o
    formato antigo do log, sem frases. É um jeito visual de mostrar que o
    rollback trocou mesmo a versão que está rodando.
