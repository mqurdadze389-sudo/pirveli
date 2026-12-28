// Run by hand: copies the two Cloudinary secrets from .env.local to Vercel, then redeploys production.
// Values go to the CLI through stdin, so they are never printed or visible in the process list.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parse } from "dotenv";

const NAMES = ["CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"];
const SCOPE = "--scope mako-eb24";
const local = parse(readFileSync(new URL("../.env.local", import.meta.url)));
const missing = NAMES.filter((name) => !local[name]);
if (missing.length) throw new Error(`Empty in .env.local: ${missing.join(", ")}`);

// One command string, built only from constants: npx on Windows needs a shell.
const vercel = (args, input) =>
  spawnSync(`npx --yes vercel@latest ${args}`, {
    shell: true,
    input,
    stdio: [input === undefined ? "inherit" : "pipe", "inherit", "inherit"],
  }).status === 0;
const must = (ok, step) => {
  if (ok) return;
  console.error(`\nFAILED: ${step}`);
  process.exit(1);
};

if (process.argv.includes("--check")) {
  console.log(`Ready: ${NAMES.join(", ")} are set in .env.local. Nothing was sent.`);
  process.exit(0);
}

must(vercel("whoami") || vercel("login"), "sign in to Vercel");
for (const name of NAMES) {
  must(
    vercel(`env add ${name} --environment production,preview --project pirveli --sensitive --force --yes ${SCOPE}`, local[name]),
    `add ${name}`,
  );
}
must(vercel(`redeploy pirveli-wine.vercel.app ${SCOPE}`), "redeploy production");
console.log("\nDONE: both secrets are on Vercel and production was redeployed.");
