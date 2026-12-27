"use strict";

const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const html = fs.readFileSync("index.html", "utf8");
const scriptTags = [...html.matchAll(/<script(?:\\s[^>]*)?>([\\s\\S]*?)<\\/script>/gi)];
const inlineScripts = scriptTags.map(match => match[1]).filter(value => value.trim());

assert.ok(inlineScripts.length, "index.html must contain the Mini App client script");
new vm.Script(inlineScripts[inlineScripts.length - 1], { filename: "index.inline.js" });

const proxy = fs.readFileSync("api/library.js", "utf8");
new vm.Script(proxy, { filename: "api/library.js" });

const manifest = JSON.parse(fs.readFileSync("manifest.webmanifest", "utf8"));
assert.equal(manifest.lang, "ar");
assert.equal(manifest.dir, "rtl");

const requiredClientFeatures = [
  'value="system"', 'value="light"', 'value="dark"',
  'data-a="owner-save-settings"', 'data-a="owner-history-restore"',
  'data-a="submit-support-report"', 'data-a="share-content"'
];
for (const feature of requiredClientFeatures) {
  assert.ok(html.includes(feature), "Missing client feature marker: " + feature);
}

const requiredApiRoutes = [
  'path === "popular"', 'path === "owner/analytics"',
  'path == "support-reports"', 'path == "owner/app-settings/restore"',
  'path == "ad-events"', 'path == "view-events"'
];
for (const route of requiredApiRoutes) {
  assert.ok(proxy.includes(route), "Missing proxy allowlist marker: " + route);
}

console.log("Mini App validation passed: client JS, API proxy JS, manifest, and required feature markers.");
