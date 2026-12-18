# Pwneglyph — site vitrine

La façade publique de la team CTF **Pwneglyph** : qui on est, nos writeups, et le point
d'entrée pour rejoindre la team. Lien vers la plateforme de challenges [pwne.fr](https://pwne.fr).

- **Statique** (HTML / SCSS / JS vanilla), zéro base de données côté vitrine
- **Aucune lib runtime**, aucune requête tierce (fonts self-host → CSP stricte possible)
- Servi par **nginx durci**, dans un conteneur **non-root, read-only**
- DA reprise du kit **pwne.fr** (doré `#E8B64C` sur fond `#0E141B`, JetBrains Mono)

---

## Démarrage rapide (Docker)

```bash
docker compose up --build
# -> http://localhost:8080
```

C'est tout. Le build compile le SCSS (stage Node), puis nginx sert le statique.

> Si `docker compose` n'existe pas, utilise `docker-compose` (ancien binaire).

## Dev local sans Docker

Besoin de Node pour compiler le SCSS :

```bash
npm install
npm run build        # génère site/assets/css/main.css
# puis sers le dossier site/ avec n'importe quel serveur statique, ex :
python3 -m http.server -d site 8080
```

`npm run watch` recompile le CSS à chaque modif SCSS.

---

## Arborescence

```
pwneglyph-vitrine/
├── docker-compose.yml      # déploiement durci (read-only, non-root, tmpfs, limites)
├── Dockerfile              # multi-stage : build SCSS -> nginx non-root
├── nginx/nginx.conf        # conf durcie (CSP, headers, GET/HEAD only, dotfiles bloqués)
├── package.json            # build SCSS (Dart Sass, devDependency)
├── src/scss/               # sources du design system
│   ├── _tokens.scss        #   variables DA (couleurs, typo, radius, breakpoints)
│   ├── _base.scss          #   reset, font-face self-host, helpers
│   ├── _layout.scss        #   header/nav, footer, sections, grilles
│   ├── _components.scss     #   boutons, cartes, badges, hero, steps…
│   └── main.scss           #   point d'entrée (@use)
└── site/                   # racine servie (le build écrit le CSS dedans)
    ├── index.html          # accueil
    ├── writeups.html       # liste des writeups (statique, à la main)
    ├── rejoindre.html      # process + lien vers le form externe
    ├── 404.html
    ├── robots.txt / sitemap.xml
    ├── .well-known/security.txt
    └── assets/ (css, js, fonts, logo, img)
```

---

## ⚠️ À remplacer avant la mise en ligne

Tous les placeholders sont repérables : cherche `TODO`, `data-todo`, `.example`, ou le
badge rouge **« à remplir »** affiché sur le site en attendant.

| Où | Quoi | Fichier(s) |
|---|---|---|
| Form de recrutement | URL réelle du formulaire externe (`https://form.example/pwneglyph`) | `site/rejoindre.html` |
| Footer (toutes pages) | Lien **Discord team** (`href="#" data-todo="discord-team"`) | `index`, `writeups`, `rejoindre` |
| Footer (toutes pages) | Lien **CTFtime** (`href="#" data-todo="ctftime"`) | idem |
| Accueil → Palmarès | Rang CTFtime, nb de CTF, nb de writeups (les `—`) | `site/index.html` |
| Writeups | Remplacer les 3 writeups d'exemple par les vrais | `site/writeups.html` |
| security.txt | Contact réel (`security@pwneglyph.fr`) | `site/.well-known/security.txt` |

Grep express :

```bash
grep -rn "data-todo\|TODO\|form.example\|à remplir" site/
```

### Ajouter un writeup

Dans `site/writeups.html`, duplique un bloc `<article class="card writeup">`, change la
catégorie, le badge (`badge--easy|medium|hard|insane`), le titre, le lien et le texte.

---

## Déploiement sur le VPS Hostinger

Le conteneur sert en **HTTP sur 8080, lié à la loopback uniquement** (`127.0.0.1:8080`).
Rien n'est exposé publiquement : tu mets un **reverse proxy TLS** devant (nginx, Caddy ou
Traefik) qui gère le certificat `pwneglyph.fr` et forward vers `127.0.0.1:8080`.

```bash
# sur le VPS
git clone <ton-repo> && cd pwneglyph-vitrine
docker compose up -d --build
```

Exemple de vhost nginx côté hôte (TLS via certbot) :

```nginx
server {
    listen 443 ssl http2;
    server_name pwneglyph.fr www.pwneglyph.fr;
    # ssl_certificate ... (certbot)

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

> Une fois le TLS en place, décommente la ligne **HSTS** dans `nginx/nginx.conf`
> (elle n'a de sens qu'en HTTPS).

---

## Ce qui est durci

**Conteneur** (`docker-compose.yml`)
- `read_only: true` — système de fichiers en lecture seule
- `/tmp` en tmpfs (RAM), seul point inscriptible
- `cap_drop: ALL`, `no-new-privileges`, utilisateur **non-root** (uid 101)
- `pids_limit` + `mem_limit` (anti-abus), port lié à la loopback

**nginx** (`nginx/nginx.conf`)
- CSP stricte `default-src 'none'` (tout en `'self'`, zéro inline, zéro tiers)
- `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`,
  `Permissions-Policy`, `Cross-Origin-*`
- `server_tokens off`, **GET/HEAD uniquement** (reste → 405)
- dotfiles bloqués (sauf `/.well-known/`), tailles de requête serrées, 404 custom

**Front**
- Aucune lib JS, JS en fichier externe (`defer`), `textContent` only (pas d'injection)
- Fonts self-host (aucun appel Google), pas de `style=""` ni de `<script>` inline

> Note : ces en-têtes et cette CSP ont été testés avec nginx (headers vérifiés, URL
> propres, 405 sur POST, 404 custom, dotfiles bloqués). Build Docker à lancer chez toi.
