import { mkdir, lstat, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../", import.meta.url)));
const { source, files } = JSON.parse(await readFile(join(root, "scripts/public-assets.json"), "utf8"));
const sourceRoot = resolve(root, source);
const output = join(root, "dist");
const allowed = new Set(files);
const disclosures = [
  /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/,
  /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b/,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/,
  /\bAIza[A-Za-z0-9_-]{35}\b/,
  /\beyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/,
  /\b(?:api[_-]?key|api[_-]?token|client[_-]?secret|password|authorization)\s*[=:]\s*["'][^"'\r\n]{12,}["']/i,
  /(?:drive|docs)\.google\.com\/(?:drive\/|file\/|document\/|spreadsheets\/|presentation\/|open\?)/i,
];

async function regularPath(base, relative) {
  const segments = relative.split("/");
  let current = base;
  for (const [index, segment] of segments.entries()) {
    current = join(current, segment);
    const info = await lstat(current);
    const final = index === segments.length - 1;
    if (final ? !info.isFile() : !info.isDirectory()) throw new Error(`Ruta no regular: ${relative}`);
  }
  return current;
}

async function inventory(directory, prefix = "") {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = prefix + entry.name;
    if (entry.isDirectory() && files.some(file => file.startsWith(relative + "/"))) {
      await inventory(join(directory, entry.name), relative + "/");
    } else if (!entry.isFile() || !allowed.has(relative)) {
      throw new Error(`Archivo inesperado en dist: ${relative}`);
    }
  }
}

if (sourceRoot !== root && !sourceRoot.startsWith(root + sep)) throw new Error("Origen fuera del proyecto");
if (!(await lstat(sourceRoot)).isDirectory()) throw new Error("Origen no regular");
if (allowed.size !== files.length || !allowed.has("index.html")) throw new Error("Manifiesto inválido");

const payload = new Map();
for (const relative of files) {
  if (!/^(?:assets\/(?:[a-zA-Z0-9_-]+\/)*)?[a-zA-Z0-9_-]+\.(?:html|css|m?js|png|svg|webp|avif|jpg|jpeg|ico|woff2?)$/.test(relative)) {
    throw new Error(`Archivo no permitido: ${relative}`);
  }
  const bytes = await readFile(await regularPath(sourceRoot, relative));
  if (disclosures.some(pattern => pattern.test(bytes.toString("utf8")))) {
    throw new Error(`Posible credencial o enlace privado en ${relative}. Revisar antes de publicar.`);
  }
  payload.set(relative, bytes);
}

await mkdir(output, { recursive: true });
if (!(await lstat(output)).isDirectory()) throw new Error("dist no es un directorio regular");
await inventory(output);

for (const [relative, bytes] of payload) {
  const target = join(output, relative);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, bytes);
}
await inventory(output);
console.log(`${files.length} archivos públicos preparados en dist/ (${[...payload.values()].reduce((total, bytes) => total + bytes.length, 0)} bytes).`);
