# Security policy

## Public repository boundary

Everything committed here is public. Keep this repository limited to static frontend code, public branding assets, and non-sensitive technical documentation.

Never commit bot tokens, webhook bearer URLs, shared secrets, user data, Telegram identifiers, private channel identifiers, private message references, backups, archive files, or production exports.

## Telegram authentication

The frontend passes raw `Telegram.WebApp.initData` to the original bot API. The bot validates Telegram's Ed25519 signature and `auth_date` before trusting the signed user identifier. Never trust `initDataUnsafe`, a browser-supplied `user_id`, or client-side role claims.

## File delivery

The frontend must not call Telegram Bot API methods directly, download files from Telegram, or store archive file bytes. The original bot validates each request and copies the selected archive message to the user's private bot chat.

## Reporting

Do not open a public issue containing credentials, personal information, private channel references, or message identifiers. Report suspected exposure privately to the repository owner and rotate affected credentials immediately.
