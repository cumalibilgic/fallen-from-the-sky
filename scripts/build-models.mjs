/** NASA Astromaterials 3D scans -> public/models/*.glb. Downloads into .cache/scans/ and converts there. */
import { exec } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { unzip } from "./unzip.mjs";

const SAMPLES = ["LAR12326-32", "GRO17049-0", "GRO17102-0", "LON94102-37", "GRO17059-0", "MIL07411-0", "ALH84001-55", "MIL090036-35"];
const ARCHIVE = "https://ares-a3d.s3.us-gov-east-1.amazonaws.com/samples";
const root = new URL("../", import.meta.url);

async function get(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res;
}

async function download(sample) {
  const folder = new URL(`.cache/scans/${sample}/`, root);
  const files = () => existsSync(folder) ? readdirSync(folder) : [];
  if (!files().some((f) => f.endsWith(".obj"))) {
    mkdirSync(folder, { recursive: true });
    const meta = await (await get(`${ARCHIVE}/${sample}/${sample}_A3D_EXPLORER_metadata.json`)).json();
    const zip = new URL("scan.zip", folder);
    const mesh = `${meta.mesh_foldername}/${meta.mesh_filename.split(".")[0]}.zip`;
    writeFileSync(zip, Buffer.from(await (await get(`${ARCHIVE}/${sample}/${mesh}`)).arrayBuffer()));
    unzip(zip, folder);
  }
  return files().find((f) => f.endsWith(".obj"));
}

// Relative paths, so a space in the project's own path does no harm in the shell.
const run = (command) => promisify(exec)(`npx --yes ${command}`, { cwd: fileURLToPath(root) });

async function convert(sample, obj) {
  const raw = `.cache/scans/${sample}/raw.glb`, out = `public/models/${sample}.glb`;
  await run(`obj2gltf@3.2.0 -i ".cache/scans/${sample}/${obj}" -o "${raw}"`);
  await run(`@gltf-transform/cli@4.5.1 optimize "${raw}" "${out}" --compress meshopt --texture-compress webp --texture-size 1536 --simplify-error 0.0008`);
  console.log(sample, `${Math.round(statSync(new URL(out, root)).size / 1024)} KB`);
}

const queue = await Promise.all(SAMPLES.map(async (sample) => [sample, await download(sample)]));
// The first one alone, so npx installs each tool once. Then three at a time.
await convert(...queue.shift());
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let next = queue.shift(); next; next = queue.shift()) await convert(...next);
}));
