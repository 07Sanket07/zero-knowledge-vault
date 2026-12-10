# Zero-Knowledge Vault

Serve this folder from any static web server (do not open `index.html` directly, because Web Workers and offline caching require an HTTP/HTTPS origin). No backend, API key, or network request is used by the application.

For a local preview, use any static server, for example: `npx serve .` or `python -m http.server`.

Encrypted files use the `ZKV1` container format. Each file receives a fresh random AES-256-GCM data key, salt, IVs, and an SHA-256 ciphertext audit hash. Password mode uses PBKDF2-HMAC-SHA256 with 600,000 iterations; key-pair mode uses RSA-OAEP SHA-256 with 4096-bit keys.

For very large files, browser memory limits still apply because standard Web Crypto AES-GCM takes a complete plaintext buffer for authenticated encryption. Keep the tab open while processing and use a modern desktop browser for multi-hundred-MB inputs.
