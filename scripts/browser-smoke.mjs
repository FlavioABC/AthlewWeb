import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const site = fileURLToPath(new URL("../dist/", import.meta.url));
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".png": "image/png", ".svg": "image/svg+xml" };
const server = createServer(async (request, response) => {
  const url = new URL(request.url, "http://localhost");
  const relative = url.pathname.slice(1);
  const file = resolve(site, relative || "index.html");
  if (!file.startsWith(`${resolve(site)}${sep}`)) return response.writeHead(404).end();
  try {
    const bytes = await readFile(file);
    response.setHeader("Content-Type", types[extname(file)] ?? "application/octet-stream");
    response.end(bytes);
  } catch {
    response.writeHead(404).end();
  }
});

const root = await mkdtemp(join(tmpdir(), "athlew-browser-"));
const running = server.listen(0, "127.0.0.1");
await once(running, "listening");
const base = `http://127.0.0.1:${server.address().port}`;
let browser;
let socket;
let counter = 0;
const pending = new Map();
const errors = [];
const failedResources = [];

try {
  browser = spawn(process.env.FIREFOX_BINARY || "firefox", [
    "--headless", "--no-remote", "--profile", root, "--remote-debugging-port", "0", "about:blank",
  ], { stdio: ["ignore", "pipe", "pipe"] });
  const endpoint = await new Promise((resolve, reject) => {
    let diagnostics = "";
    const timer = setTimeout(() => reject(new Error(diagnostics || "Firefox no abrió el puerto BiDi")), 12000);
    const read = chunk => {
      diagnostics += chunk.toString();
      const match = diagnostics.match(/WebDriver BiDi listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    };
    browser.stderr.on("data", read);
    browser.stdout.on("data", read);
    browser.once("error", error => { clearTimeout(timer); reject(error); });
    browser.once("exit", code => { clearTimeout(timer); reject(new Error(`Firefox terminó: ${code}\n${diagnostics}`)); });
  });
  socket = new WebSocket(`${endpoint}/session`);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  socket.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    if (message.type === "event") {
      if (message.method === "log.entryAdded" && message.params.type === "javascript") errors.push(message.params.text);
      if (message.method === "network.responseCompleted" && message.params.response.status >= 400) {
        failedResources.push(message.params.response.url);
      }
      return;
    }
    pending.get(message.id)?.(message);
  });

  function command(method, params = {}) {
    const id = ++counter;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { pending.delete(id); reject(new Error(`Tiempo de espera para ${method}`)); }, 8000);
      pending.set(id, message => {
        clearTimeout(timer);
        pending.delete(id);
        if (message.type === "error") reject(new Error(`${method}: ${message.message}`));
        else resolve(message.result);
      });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }

  await command("session.new", { capabilities: { alwaysMatch: {} } });
  const { context } = await command("browsingContext.create", { type: "tab" });
  await command("session.subscribe", { events: ["log.entryAdded", "network.responseCompleted"], contexts: [context] });
  const go = path => command("browsingContext.navigate", { context, url: base + path, wait: "complete" });
  const viewport = (width, height) => command("browsingContext.setViewport", { context, viewport: { width, height } });
  async function evaluate(expression) {
    const result = await command("script.evaluate", { expression, target: { context }, awaitPromise: true });
    if (result.type !== "success") throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }
  const click = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const select = (selector, value) => evaluate(`{
    const el = document.querySelector(${JSON.stringify(selector)});
    el.value = ${JSON.stringify(value)};
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }`);
  async function noOverflow(label) {
    assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth"), true, label);
  }

  const isV2 = JSON.parse(await readFile(new URL("public-assets.json", import.meta.url), "utf8")).files.includes("catalog.mjs");
  for (const path of ["/.git/config", "/.env", "/package.json", "/docs/", "/scripts/public-assets.json", "/README.md", "/missing.html"]) {
    assert.equal((await fetch(base + path)).status, 404, path);
  }
  if (isV2) {
    const module = await fetch(base + "/catalog.mjs");
    assert.equal(module.status, 200);
    assert.match(module.headers.get("Content-Type"), /javascript/);
  }
  await viewport(1440, 960);
  await go("/");
  assert.match(await evaluate("document.title"), /athlew/i);
  assert.equal(await evaluate(`[...document.querySelectorAll('a[href^="#"]')].every(a => document.getElementById(a.hash.slice(1)))`), true);
  assert.equal(await evaluate(`!!document.querySelector('a[href^="https://wa.me/"]')`), true);
  await noOverflow("Escritorio");
  if (isV2) {
    assert.equal(await evaluate('document.querySelectorAll(".product-card").length'), 43);
    assert.equal(await evaluate('document.querySelector("[data-appearance=system]").getAttribute("aria-pressed")'), "true");
    await click("[data-appearance=light]");
    assert.equal(await evaluate("document.documentElement.dataset.theme"), "light");
    await click("[data-appearance=dark]");
    await go("/");
    assert.equal(await evaluate("document.documentElement.dataset.theme"), "dark");
    await click("[data-appearance=system]");
    assert.equal(await evaluate('localStorage.getItem("athlew-appearance")'), "system");
    assert.equal(await evaluate('document.documentElement.dataset.theme === (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark")'), true);
    await select("#search", "polo basico");
    assert.equal(await evaluate('document.querySelectorAll(".product-card").length'), 1);
    await click(".card-button");
    assert.equal(await evaluate('document.querySelector("#product-title").textContent'), "Polo Básico");
    assert.equal(await evaluate('document.querySelector(".order-button").hasAttribute("href")'), false);
    await click("#option-color-1");
    await click("#option-size-1");
    const url = new URL(await evaluate('document.querySelector(".order-button").href'));
    assert.equal(url.hostname, "wa.me");
    assert.equal(url.pathname, "/51973683167");
    assert.match(url.searchParams.get("text"), /Polo Básico/);
    await select("#quantity", "0");
    assert.equal(await evaluate('document.querySelector(".order-button").hasAttribute("href")'), false);
    await click("#close-product");
    assert.equal(await evaluate('document.querySelector("dialog").open'), false);
    await select("#search", "");
    await select("#filter-category", "Guantes");
    assert.equal(await evaluate('document.querySelectorAll(".product-card").length'), 2);
    await viewport(390, 844);
    await noOverflow("Móvil V2");
    await click("#nav-toggle");
    assert.equal(await evaluate('document.querySelector("#nav-toggle").getAttribute("aria-expanded")'), "true");
  } else {
    assert.equal(await evaluate(`document.querySelectorAll('a[href^="https://wa.me/"]').length`), 2);
    console.log("Documento V1: " + await evaluate("document.compatMode"));
    await viewport(390, 844);
    await click("#hamburger");
    assert.equal(await evaluate('document.querySelector("#navMenu").classList.contains("active")'), true);
    await click("#navMenu a");
    assert.equal(await evaluate('document.querySelector("#navMenu").classList.contains("active")'), false);
  }
  const localFailures = failedResources.filter(url => url.startsWith(base) && !url.endsWith("/favicon.ico"));
  assert.deepEqual(localFailures, []);
  assert.deepEqual(errors, []);
  console.log("Firefox: navegación, menú y enlaces de WhatsApp correctos. " + (isV2 ? "Catálogo, filtros, pedido y apariencia correctos." : ""));
  console.log("Recursos externos HTTP con error: " + failedResources.filter(url => !url.startsWith(base)).length);
} finally {
  socket?.close();
  if (browser && browser.exitCode === null && browser.signalCode === null) {
    browser.kill();
    await once(browser, "exit").catch(() => {});
  }
  server.close();
  await rm(root, { recursive: true, force: true });
}
