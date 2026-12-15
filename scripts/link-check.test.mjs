import test from "node:test";
import assert from "node:assert/strict";
import { publicV4, allowedLink, classifyHTTP } from "../src/lib/link-check.ts";
test("Link checks accept only registered HTTPS origins", () => {
  assert(allowedLink("https://lex.uz/uz/acts/-6420836"));
  for (const url of [
    "http://lex.uz",
    "https://localhost",
    "https://[::1]",
    "https://lex.uz:8443",
    "https://lex.uz.example.org",
    "https://user@lex.uz",
    "not a URL",
  ])
    assert.equal(allowedLink(url), false);
});
test("No special-use destinations or IPv6 fallback", () => {
  for (const ip of [
    "0.0.0.0",
    "127.0.0.1",
    "10.1.1.1",
    "169.254.1.1",
    "172.31.1.1",
    "192.168.1.1",
    "100.64.0.1",
    "192.0.2.1",
    "198.18.0.1",
    "198.51.100.1",
    "203.0.113.9",
    "224.1.2.3",
    "::1",
    "::ffff:127.0.0.1",
  ])
    assert.equal(publicV4(ip), false);
  assert(publicV4("8.8.8.8"));
});
test("HTTP status is not a factual judgement", () => {
  for (const [code, result] of [
    [200, "ok"],
    [301, "redirect"],
    [308, "redirect"],
    [404, "broken"],
    [410, "broken"],
    [403, "unknown"],
    [405, "unknown"],
    [429, "unknown"],
    [503, "unknown"],
  ])
    assert.equal(classifyHTTP(code), result);
});
