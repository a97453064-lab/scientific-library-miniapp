# Architecture and integration contract

## Layers

- GitHub Pages: public static HTML, CSS, JavaScript, manifest, and the official committee logo.
- Original Telegram bot on Telebot Creator: authoritative API, authorization, library records, favourites/recent state, and file delivery.
- Telegram archive channels: original file messages only. The web app never downloads or copies archive files.

## API contract

The frontend posts a JSON body as `text/plain` to the API endpoint injected by the bot at launch:

```json
{
  "init_data": "<raw Telegram.WebApp.initData>",
  "method": "GET",
  "path": "bootstrap",
  "query": {},
  "body": {}
}
```

The bot validates the Telegram Ed25519 signature and `auth_date`, derives the actor from the signed `user` field, then dispatches the request to the existing library API routes. The client must never send a trusted `user_id` or role value.

Supported routes are `bootstrap`, `content`, `content/{id}`, `search`, `me/favorites`, `me/recent`, `me/favorites/{id}`, and `delivery-requests`. App settings and management are not exposed to the Mini App.

## Integration status

The live bot has the unified curriculum placement index. The current bot export did not contain published `content` or `daily` indices. A public frontend must not invent or upload content to compensate. Restoring archive indices, if required, is a separate compared recovery operation using the bot's backup source.

## CORS verification

The browser must be able to read the JSON response from the TBC webhook. TBC's public documentation inspected for this build describes webhook request bodies and headers but does not document a configurable CORS response-header interface. The cross-origin browser request must therefore be verified in the actual Telegram WebView before claiming end-to-end connectivity. If the TBC endpoint does not return the required CORS headers, a browser-facing API proxy or TBC CORS support is required; GitHub Pages alone cannot act as that proxy.
