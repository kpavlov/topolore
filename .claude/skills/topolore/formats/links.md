# Links that carry the file

`#infra=<value>` (or `?infra=`) holds the file itself: its text, deflated (raw, no zlib header), then base64url without
padding. Plain base64url also works. Prefer the hash: it never reaches a server.

```sh
python3 -c "import sys,zlib,base64;print(base64.urlsafe_b64encode(zlib.compress(sys.stdin.buffer.read(),9)[2:-4]).decode().rstrip('='))" < infra.hcl
# https://kpavlov.github.io/topolore/#infra=<output>
```

The format is detected from the content, so any single supported file works.

## Bundles

Several files that belong together (a Terraform directory whose files reference each other, a topology plus Kubernetes
YAML) go as one JSON bundle, encoded the same way. A bundle is also how YAML reaches the `load_infra` tool
(`format: "json"`).

```json
{
  "version": 1,
  "rawSources": [
    { "path": "main.tf", "text": "…" },
    { "path": "network.tf", "text": "…" }
  ]
}
```

Paths matter: they pick the parser (`.tf`, `.yaml`, `.tf.json`) and appear in node details.

## Limits

- Keep links under ~4000 characters if they will be pasted into chat apps; beyond that, host the file and use `src`.
- The link is the file: strip secrets, passwords and internal hostnames first.
