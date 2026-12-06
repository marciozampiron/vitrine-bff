# vitrine-bff

BFF (Backend for Frontend) de **vitrine**: Aplicacao vitrine da apresentacao do golden path

O frontend fica em [vitrine-frontend](https://github.com/marciozampiron/vitrine-frontend).

## Desenvolvimento

```bash
make install
make dev      # http://localhost:3001/health
make test
make scan     # requer gitleaks e trivy instalados
```

## Esteira (Jenkins)

Todo branch: `make scan install test build`. Na `main`, também `make image push deploy`:
imagem com tag do commit, push para o registry interno e deploy no namespace `apps`.

## Deploy manual no Minikube

```bash
eval $(minikube -p platform-poc docker-env)
make image deploy
```
