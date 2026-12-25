# Architecture and integration contract

## Layers

- GitHub Pages serves the public, self-contained static `index.html` (HTML, CSS, and JavaScript) plus the web app manifest and the official committee logo in `assets/committee-logo.webp`.
- The original Telegram bot on Telebot Creator is the authoritative API, authorization layer, library data source, personal favourites/recent store, and file-delivery service.
- Telegram archive channels retain the original files. The web app never downloads or copies archive file bytes.

## API contract

The frontend posts a JSON body as `text/plain;charset=UTF-8` to the API endpoint injected by the bot when Telegram opens the Mini App:

```json
{
  "init_data": "<raw Telegram.WebApp.initData>",
  "method": "GET",
  "path": "bootstrap",
  "query": {},
  "body": {}
}
```

The bot validates Telegram's Ed25519 signature and `auth_date`, derives the actor from the signed `user` field, then dispatches the request to the library API routes. The client never sends a trusted `user_id` or role claim. The endpoint locator is injected at launch and is not committed to this repository.

Supported routes include `bootstrap`, `content`, `content/{id}`, `search`, `me/favorites`, `me/recent`, `me/favorites/{id}`, and `delivery-requests`. Settings and management are not exposed to the Mini App.

## Integration status

The live bot contains active curriculum placement records. The current bot export did not contain the published `content` or `daily` indices. The frontend displays an honest empty state when there are no published records; it does not invent or upload content to compensate.

Restoring archive indices, if required, is a separate data-recovery operation using the bot backup. It must be compared and approved before writing to the live bot.

## CORS verification

The browser must be able to read the JSON response from the TBC webhook. TBC's public documentation inspected for this build describes webhook request bodies and request headers but does not document a configurable CORS response-header interface. The cross-origin browser request must therefore be verified in the actual Telegram WebView after Pages is enabled and deployed.

If the TBC endpoint does not return the required CORS headers, a browser-facing API proxy or TBC CORS support is required; GitHub Pages alone cannot act as that proxy. Cloudflare is not used in this build.

## Public repository boundary

This repository may contain frontend code, the public Pages workflow, and non-sensitive technical documentation only. Never commit bot tokens, webhook URLs, shared secrets, user records, Telegram IDs, private channel IDs, archive file bytes, production exports, or backups.
