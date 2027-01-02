// ============================================================
//  Récupère les données du site AU BUILD (jamais depuis le navigateur).
//    CTFtime -> stats.json      GitHub -> writeups.json
//  Si une source échoue : warning, et on garde le dernier JSON valide.
//  Le script sort toujours en code 0 : il ne bloque jamais un déploiement.
//  Usage : npm run data
// ============================================================
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

// ---- CONFIG (surchargeable par variables d'env) ----
// TODO(Pwneglyph) : CONFIRMER LE TEAM_ID. 456726 vient du lien CTFtime du footer.
const TEAM_ID = process.env.CTFTIME_TEAM_ID || "456726";
const WRITEUPS_REPO = process.env.WRITEUPS_REPO || "Pwneglyph/writeups";
const USER_AGENT = process.env.DATA_USER_AGENT || "ctf-team-site-build/1.0";
const DATA_DIR =
  process.env.DATA_DIR || fileURLToPath(new URL("../site/assets/data", import.meta.url));
const TIMEOUT_MS = 10_000;

async function get(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} sur ${url}`);
  return res;
}

// ---- CTFtime ----
const isRank = (n) => Number.isInteger(n) && n > 0;

async function fetchStats() {
  const team = await (await get(`https://ctftime.org/api/v1/teams/${TEAM_ID}/`)).json();
  if (String(team?.id) !== TEAM_ID || !team.rating || typeof team.rating !== "object") {
    throw new Error("format CTFtime inattendu");
  }

  // CTFtime renvoie un country_place même pour une team NON classée (y compris
  // pour des années où elle n'existait pas). Seul, il ne veut rien dire : on
  // n'accepte une année que si rang mondial, rang pays et points sont là.
  const currentYear = new Date().getUTCFullYear();
  const [latest] = Object.entries(team.rating)
    .filter(([year, r]) => Number(year) <= currentYear && isRank(r?.rating_place) &&
      isRank(r.country_place) && Number.isFinite(r.rating_points) && r.rating_points > 0)
    .sort(([a], [b]) => Number(b) - Number(a));

  if (!latest) return { ranked: false };
  const [year, r] = latest;
  return {
    ranked: true,
    year: Number(year),
    rating_place: r.rating_place,
    country_place: r.country_place,
    rating_points: Math.round(r.rating_points * 100) / 100,
  };
}

// ---- Writeups GitHub : <ctf>/<challenge>/README.md ----
// Valeur d'une ligne du tableau d'en-tête : | **Catégorie** | Web — SSRF |
function tableValue(markdown, label) {
  const row = markdown.match(new RegExp(`^\\|\\s*\\*\\*${label}\\*\\*\\s*\\|([^|\\n]*)\\|`, "m"));
  // On garde le premier terme : "Web — SSRF / XXE" -> "Web"
  return row ? row[1].split(/\s[—→/]\s|\(/)[0].trim() : "";
}

function parseWriteup(markdown, filePath) {
  const parts = filePath.split("/");
  const heading = markdown.match(/^#\s+(.+)$/m)?.[1] ?? "";
  const title = heading.replace(/^.*?write-?up\s*[—–:-]\s*/i, "").trim();
  return {
    title: title || parts.at(-2).replaceAll("-", " "),
    category: tableValue(markdown, "Catégorie"),
    ctf: tableValue(markdown, "(?:CTF(?: / Plateforme)?|Plateforme)") || parts[0],
    url: `https://github.com/${WRITEUPS_REPO}/blob/HEAD/${parts.map(encodeURIComponent).join("/")}`,
  };
}

async function fetchWriteups() {
  const api = `https://api.github.com/repos/${WRITEUPS_REPO}/git/trees/HEAD?recursive=1`;
  const { tree, truncated } = await (await get(api)).json();
  if (!Array.isArray(tree) || truncated) throw new Error("format GitHub inattendu");

  // Un même fichier rangé à deux endroits (même sha) ne compte qu'une fois :
  // on garde le chemin le plus court.
  const bySha = new Map();
  tree
    .filter((f) => f.type === "blob" && /^[^/]+\/.+\/README\.md$/i.test(f.path))
    .sort((a, b) => a.path.length - b.path.length)
    .forEach((f) => { if (!bySha.has(f.sha)) bySha.set(f.sha, f.path); });
  const paths = [...bySha.values()].sort((a, b) => a.localeCompare(b, "fr", { numeric: true }));
  if (!paths.length) throw new Error("aucun writeup trouvé");

  return Promise.all(paths.map(async (p) => {
    const raw = `https://raw.githubusercontent.com/${WRITEUPS_REPO}/HEAD/`;
    const res = await get(raw + p.split("/").map(encodeURIComponent).join("/"));
    return parseWriteup(await res.text(), p);
  }));
}

// ---- Écriture atomique : jamais de JSON à moitié écrit ----
async function update(file, fetcher) {
  const target = path.join(DATA_DIR, file);
  try {
    const json = JSON.stringify(await fetcher(), null, 2) + "\n";
    if (json === await readFile(target, "utf8").catch(() => null)) {
      console.log(`[data] ${file} : déjà à jour`);
      return;
    }
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(`${target}.tmp`, json);
    await rename(`${target}.tmp`, target);
    console.log(`[data] ${file} : mis à jour`);
  } catch (err) {
    console.warn(`[data] WARNING ${file} : ${err.message} -> dernier JSON valide conservé`);
  }
}

await Promise.all([update("stats.json", fetchStats), update("writeups.json", fetchWriteups)]);
