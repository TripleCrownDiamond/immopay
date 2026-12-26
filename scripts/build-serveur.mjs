// Prépare le dossier à déposer sur un serveur Node (cPanel) : rien à installer sur place.
// Usage : npm run build:serveur -- <dossier de sortie>
import {execFileSync} from "node:child_process";
import {cpSync, existsSync, readdirSync, rmSync, writeFileSync} from "node:fs";
import {join, resolve} from "node:path";

const out = resolve(process.argv[2] ?? "dist-serveur");
if (existsSync(out) && readdirSync(out).length) throw new Error(`Le dossier ${out} n’est pas vide.`);
const env = {...process.env, CIBLE: "serveur", NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || "https://immopay.me"};
execFileSync("npx", ["next", "build", "--webpack"], {stdio: "inherit", env});
// cPanel refuse un dossier node_modules à la racine de l'application : le serveur vit dans un sous-dossier.
const server = join(out, "serveur");
cpSync(".next/standalone", server, {recursive: true, filter: path => !/\/\.env/.test(path)});
cpSync(".next/static", join(server, ".next/static"), {recursive: true});
cpSync("public", join(server, "public"), {recursive: true});
for (const part of ["node_modules/@img", "node_modules/sharp"]) rmSync(join(server, part), {recursive: true, force: true});
// Les réglages secrets restent dans un fichier à part, hors de ce dossier.
writeFileSync(join(out, "app.js"), `const {join} = require("node:path");
process.env.NODE_ENV = "production";
process.loadEnvFile(process.env.IMMOPAY_REGLAGES || join(__dirname, "..", "immopay-reglages.env"));
process.env.HOSTNAME = "127.0.0.1";
process.chdir(join(__dirname, "serveur"));
require("./serveur/server.js");
`);
writeFileSync(join(out, "package.json"), JSON.stringify({name: "immopay", version: "1.0.0", private: true, main: "app.js", engines: {node: ">=22"}}, null, 2) + "\n");
console.log(`Dossier prêt : ${out}`);
