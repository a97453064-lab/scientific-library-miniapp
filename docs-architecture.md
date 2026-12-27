# Architecture and integration contract

## Layers

- Vercel serves the public, self-contained static frontend and the serverless API routes under `api/`. Production URL: `https://scientific-library-miniapp-a97453064-1247.vercel.app/`.
- GitHub Pages remains enabled as a static-only deployment; it does not execute the API proxy.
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

The bot validates Telegram's Ed25519 signature and `auth_date`, derives the actor from the signed `user` field, then dispatches the request to the library API routes. The client never sends a trusted `user_id` or role claim. The frontend endpoint locator is injected at launch. The Vercel proxy reads the private `TBC_MINIAPP_WEBHOOK_URL` environment variable; the secret itself is not committed to this repository.

Supported routes include `bootstrap`, `content`, `content/{id}`, `search`, `me/favorites`, `me/recent`, `me/favorites/{id}`, and `delivery-requests`. Settings and management are not exposed to the Mini App.

## Integration status

The live bot contains active curriculum placement records. The current bot export did not contain the published `content` or `daily` indices. The frontend displays an honest empty state when there are no published records; it does not invent or upload content to compensate.

Restoring archive indices, if required, is a separate data-recovery operation using the bot backup. It must be compared and approved before writing to the live bot.

## CORS proxy

`api/library.js` is the browser-facing API. It applies an explicit origin allowlist, handles OPTIONS preflight, limits request size, allows only the Mini App's library routes, and forwards the raw signed Telegram `initData` to the original TBC webhook server-to-server. It unwraps the TBC response envelope before returning JSON to the browser. The webhook URL is stored only in Vercel's sensitive production environment variable `TBC_MINIAPP_WEBHOOK_URL`.

The bot remains responsible for Ed25519 validation, `auth_date`, authorization, library data, favourites, recent items, and file delivery. The proxy does not accept client-supplied user IDs or roles.

## Public repository boundary

This repository may contain frontend code, the public Pages workflow, and non-sensitive technical documentation only. Never commit bot tokens, webhook URLs, shared secrets, user records, Telegram IDs, private channel IDs, archive file bytes, production exports, or backups.
