# Nginx Reverse Proxy Notes

`nginx.conf` serves the compiled React SPA and forwards API traffic inside Docker Compose:

- `client_max_body_size 30m` — matches the backend 25 MB Multer upload limit with multipart header headroom.
- `proxy_read_timeout 90s` / `proxy_send_timeout 90s` — prevents premature gateway timeouts during large document parsing or AI analysis.
- `/static/` — served with `expires 1y` and `Cache-Control: public, immutable` because CRA hashes asset filenames.
- `/` — falls back to `/index.html` for client-side navigation.
