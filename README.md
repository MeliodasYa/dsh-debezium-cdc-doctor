# dsh-debezium-cdc-doctor

Zero-token Debezium & Kafka Connect CDC auditor: flags plaintext DB credentials in connector JSON instead of secret providers, snapshot.mode:'always' re-dumping prod DBs, missing heartbeat.interval.ms filling Postgres WAL disks, errors.tolerance:'all' without DLQ silently dropping rows, and missing slot hygiene.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `debezium_cdc_doctor_scan`: Scan Debezium connector JSON/properties for plaintext DB creds, snapshot.mode:always, missing heartbeat.interval.ms, silent errors.tolerance:all, and large batch sizes.
- `debezium_cdc_doctor_generate_connector`: Generate hardened Debezium Postgres connector JSON with heartbeat & DLQ from 'name=orders-cdc heartbeatMs=10000 dlqTopic=cdc.dlq'.

## Develop

```bash
npm run check
```

## License

MIT
