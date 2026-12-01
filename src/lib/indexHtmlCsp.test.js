// Security audit 2026-12, F6-03. Essentials' Content-Security-Policy will forbid inline
// scripts, so index.html must load every script from a file. These tests fail on the old
// index.html, which carried the Maze loader and the theme resolver inline.
//
// The test environment is node (no DOM parser), so index.html is read as text and its tags
// are found with a pattern. The "detector" tests below are its positive control: they plant
// an inline script and an onclick= in a sample page and check the pattern sees both.
import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync } from "node:fs";

const root = new URL("../../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

// Comments can mention <script>; strip them before scanning.
const stripComments = (html) => html.replace(/<!--[\s\S]*?-->/g, "");
const scriptsOf = (html) =>
  [...stripComments(html).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)].map((m) => ({
    attrs: m[1],
    body: m[2],
    tag: m[0],
    index: m.index,
  }));
const srcOf = (attrs) => (attrs.match(/\bsrc\s*=\s*["']([^"']*)["']/i) || [])[1];
const handlerAttrsOf = (html) =>
  [...stripComments(html).matchAll(/<[a-z][^>]*?\s(on[a-z]+)\s*=/gi)].map((m) => m[1]);
const headOf = (html) => {
  const s = stripComments(html);
  return s.slice(s.search(/<head\b/i), s.search(/<\/head\s*>/i));
};

const inlineScripts = (html) => scriptsOf(html).filter((s) => !srcOf(s.attrs) || s.body.trim() !== "");

describe("the detector itself (positive control)", () => {
  const planted =
    '<html><head><script src="/a.js"></script><script>alert(1)</script></head>' +
    '<body><button onclick="x()">x</button></body></html>';

  it("sees a planted inline script", () => {
    expect(inlineScripts(planted)).toHaveLength(1);
  });

  it("sees a planted inline event handler", () => {
    expect(handlerAttrsOf(planted)).toEqual(["onclick"]);
  });
});

describe("index.html has no inline script (CSP script-src 'self')", () => {
  const html = read("index.html");

  it("every <script> has a src and no body", () => {
    expect(scriptsOf(html).length).toBeGreaterThan(0);
    expect(inlineScripts(html).map((s) => s.tag.slice(0, 80))).toEqual([]);
  });

  it("no inline event handler attributes (onload=, onclick=, ...)", () => {
    expect(handlerAttrsOf(html)).toEqual([]);
  });

  it("no javascript: URLs", () => {
    expect(stripComments(html)).not.toMatch(/javascript:/i);
  });

  it("the theme resolver runs as a plain blocking script in <head>, before the app", () => {
    const head = scriptsOf(headOf(html));
    const theme = head.find((s) => srcOf(s.attrs) === "/theme-init.js");
    expect(theme).toBeTruthy();
    // No async/defer/module: it must run before first paint, or a light-mode visitor sees a dark flash.
    expect(theme.attrs).not.toMatch(/async|defer|type\s*=\s*["']module/i);
    expect(head.some((s) => srcOf(s.attrs) === "/maze-loader.js")).toBe(true);
  });
});

describe("theme-init.js still resolves the theme before paint", () => {
  let classes;
  let storage;

  beforeEach(() => {
    classes = new Set();
    storage = new Map();
    globalThis.document = {
      cookie: "",
      documentElement: { classList: { add: (c) => classes.add(c) } },
    };
    globalThis.localStorage = {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    };
  });

  const run = () => new Function(read("public/theme-init.js"))();

  it("defaults to dark when the visitor never chose", () => {
    run();
    expect(classes.has("dark")).toBe(true);
  });

  it("honours a light choice from the cross-app cookie", () => {
    document.cookie = "ev_theme=light";
    run();
    expect(classes.has("dark")).toBe(false);
  });

  it("honours a light choice stored locally, and publishes it to the cross-app cookie", () => {
    storage.set("ev:color-scheme", "light");
    run();
    expect(classes.has("dark")).toBe(false);
    expect(document.cookie).toMatch(/^ev_theme=light; domain=\.empowered\.vote; path=\//);
  });
});

it("maze-loader.js still loads the Maze snippet", () => {
  const maze = read("public/maze-loader.js");
  expect(maze).toContain("https://snippet.maze.co/maze-universal-loader.js");
  expect(maze).toContain("9e51b4ab-973b-464c-9b7d-fc9bf7153d90");
});
