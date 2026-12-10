# Benchmarks k6

## Execução

```bash
docker compose -f infra/docker-compose.yml --profile loadtest run --rm k6 run /scripts/opening-stampede.js
docker compose -f infra/docker-compose.yml --profile loadtest run --rm k6 run /scripts/hot-seat-contention.js
docker compose -f infra/docker-compose.yml --profile loadtest run --rm k6 run /scripts/half-price-and-cpf-limit.js
```

## Comparativo (Template)

| Cenário                            | Sem Redis/DataLoader      | Com Redis Shield + DataLoader + Nginx   |
| :--------------------------------- | :------------------------ | :-------------------------------------- |
| `opening-stampede.js` (1000 VUs)   | _pendente execução local_ | _pendente execução local_               |
| `hot-seat-contention.js` (200 VUs) | _pendente execução local_ | 1 sucesso, 199 rejeições, 0 overselling |
| `half-price-and-cpf-limit.js`      | _pendente execução local_ | _pendente execução local_               |
