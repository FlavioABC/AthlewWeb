import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../", import.meta.url)));
const { source, files } = JSON.parse(await readFile(join(root, "scripts/public-assets.json"), "utf8"));
const dist = join(root, "dist");

async function list(directory, prefix = "") {
  const all = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = prefix + entry.name;
    if (entry.isDirectory()) all.push(...await list(join(directory, entry.name), relative + "/"));
    else {
      assert(entry.isFile(), `Archivo no regular: ${relative}`);
      all.push(relative);
    }
  }
  return all.sort();
}

test("dist contiene exactamente los archivos públicos", async () => {
  assert.deepEqual(await list(dist), [...files].sort());
});

test("todos los archivos coinciden byte a byte con el origen", async () => {
  for (const file of files) {
    assert.deepEqual(await readFile(join(dist, file)), await readFile(join(root, source, file)), file);
  }
});

test("JavaScript válido para todos los archivos públicos", () => {
  for (const file of files.filter(name => /\.m?js$/.test(name))) {
    execFileSync(process.execPath, ["--check", join(dist, file)]);
  }
});

test("el documento mantiene recursos relativos, sin subruta de GitHub Pages", async () => {
  const html = await readFile(join(dist, "index.html"), "utf8");
  const references = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map(match => match[1]);
  for (const reference of references) {
    if (/^(?:https?:|#|data:|mailto:|tel:)/i.test(reference)) continue;
    assert(!reference.startsWith("/"), reference);
    assert(files.includes(reference.replace(/^\.\//, "")), `Recurso ausente: ${reference}`);
  }
});

test("el build rechaza archivos ajenos y posibles credenciales", async () => {
  const { copyFile, mkdir, mkdtemp, rm, writeFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const isolated = await mkdtemp(join(tmpdir(), "athlew-assets-test-"));
  try {
    await mkdir(join(isolated, "scripts"));
    await copyFile(join(root, "scripts/build-assets.mjs"), join(isolated, "scripts/build-assets.mjs"));
    await writeFile(join(isolated, "scripts/public-assets.json"), JSON.stringify({ source: ".", files: ["index.html"] }));
    await writeFile(join(isolated, "index.html"), "<!doctype html><title>Test</title>");
    await mkdir(join(isolated, "dist"));
    await writeFile(join(isolated, "dist/private.txt"), "synthetic private test material");
    const run = () => execFileSync(process.execPath, [join(isolated, "scripts/build-assets.mjs")], { stdio: "pipe" });
    assert.throws(run, /Archivo inesperado en dist/);
    await rm(join(isolated, "dist/private.txt"));
    await writeFile(join(isolated, "index.html"), "const api_token = 'synthetic-private-token-for-test';");
    assert.throws(run, /Posible credencial o enlace privado/);
  } finally {
    await rm(isolated, { recursive: true, force: true });
  }
});
