# Docker Compose

`compose.yaml` / `docker-compose.yml`; several files merge key by key like `docker compose -f a -f b`.

- Each service becomes a node: a known database or broker image (`postgres`, `mysql`, `mariadb`, `redis`, `mongo`,
  `kafka`, `elasticsearch`) gets its own kind, anything else is `docker`.
- `depends_on` and `links` become directed links; services sharing a non-default network get an undirected link.
- Environment variables keep only their names.
