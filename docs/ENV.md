# Environment Variables

Copy `.env.example` only when you need to override the local proxy target.

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `REACT_APP_API_URL` | No | `/api` (via proxy) | Optional custom API base URL override. |

> Values prefixed with `REACT_APP_` are compiled into public browser bundles. Never store private keys or database URLs there.
