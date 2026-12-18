# dsh-cache-poison-shield

Zero-token Web cache poisoning & deception auditor for JS/TS and Python: flags unkeyed proxy headers (x-forwarded-host, x-original-url, x-rewrite-url) reflected on responses, Cache-Control public/s-maxage paired with session/cookies/auth, missing Vary headers on negotiated responses, wildcard routes susceptible to .css/.js cache deception, and weak unquoted/MD5 ETags, plus a safe cache policy generator.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `cache_poison_shield_scan`: Scan JS/TS and Python HTTP handlers for unkeyed header cache poisoning, authenticated public cache headers, missing Vary headers, wildcard cache deception routes, and weak MD5 ETags.
- `cache_poison_shield_generate_policy`: Generate zero-dep cache-policy middleware (private no-store on auth, pinned Vary, SHA-256 strong ETag, deception path detector) from 'publicMaxAge=300 vary=Accept-Encoding,Accept-Language'.

## Develop

```bash
npm run check
```

## License

MIT
