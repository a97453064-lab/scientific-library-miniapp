"use strict";

const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const html = fs.readFileSync("index.html", "utf8");
const scriptStart = html.lastIndexOf("<script>");
const scriptEnd = html.indexOf("</script>", scriptStart);
assert.ok(scriptStart >= 0 && scriptEnd > scriptStart, "index.html must contain an inline Mini App script");
const inlineScript = html.slice(scriptStart + "<script>".length, scriptEnd);
new vm.Script(inlineScript, { filename: "index.inline.js" });

const proxy = fs.readFileSync("api/library.js", "utf8");
new vm.Script(proxy, { filename: "api/library.js" });
const imageUpload = fs.readFileSync("api/admin-image-upload.js", "utf8");
new vm.Script(imageUpload, { filename: "api/admin-image-upload.js" });

const manifest = JSON.parse(fs.readFileSync("manifest.webmanifest", "utf8"));
assert.equal(manifest.lang, "ar");
assert.equal(manifest.dir, "rtl");

const requiredClientFeatures = [
  'value="system"', 'value="light"', 'value="dark"',
  'data-a="owner-save-settings"', 'data-a="owner-history-restore"',
  'data-a="submit-support-report"', 'data-a="share-content"', 'data-a="owner-ad-edit"',
  "call('GET','content',{id})", "me/favorites',{}, {content_id:id"
];
for (const feature of requiredClientFeatures) {
  assert.ok(html.includes(feature), "Missing client feature marker: " + feature);
}

const requiredApiRoutes = [
  'path === "popular"', 'path === "owner/analytics"',
  '"support-reports"', '"owner/app-settings/restore"',
  '"ad-events"', '"view-events"',
  'path === "me/favorites" ||', 'path === "content"',
  '"MISSING_TELEGRAM_INITDATA"', '"INVALID_REQUEST_BODY"',
  '"UPSTREAM_HTTP_'
];
for (const route of requiredApiRoutes) {
  assert.ok(proxy.includes(route), "Missing proxy allowlist marker: " + route);
}

assert.ok(html.includes("data-image-target=\\"owner-logo-url\\""), "Logo image upload control is missing");
assert.ok(html.includes("data-image-target=\\"owner-icon-url\\""), "App icon upload control is missing");
assert.ok(html.includes("data-image-target=\\"owner-hero-image\\""), "Cover image upload control is missing");
assert.ok(html.includes("data-image-target=\\"ad-image\\""), "Ad image upload control is missing");
assert.ok(imageUpload.includes("verifyOwner") && imageUpload.includes("maximumSizeInBytes: 5 * 1024 * 1024"), "Owner authorization or upload size limit is missing");
console.log("Mini App validation passed: client JS, API proxy JS, owner image upload API, manifest, and required feature markers.");
