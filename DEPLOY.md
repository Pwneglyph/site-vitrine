# Déploiement

Le conteneur écoute sur `127.0.0.1:8080`. Le TLS est géré devant lui par un reverse
proxy : le nginx de l'hôte, ou Caddy avec `docker-compose.prod.yml`.

## Déployer ou mettre à jour

```bash
git checkout main && git pull
DATA_REFRESH=$(date +%s) docker compose up -d --build
```

Avec Caddy, ajoute `-f docker-compose.yml -f docker-compose.prod.yml` après `docker compose`.

`DATA_REFRESH` force Docker à relancer la récupération des données. Sans lui, un rebuild
peut réutiliser l'étape en cache, donc d'anciennes données.

## Données générées

`scripts/fetch-data.mjs` tourne pendant le build Docker et écrit dans `site/assets/data/` :

| Fichier | Source | Contenu |
| --- | --- | --- |
| `stats.json` | API CTFtime | rang mondial, rang FR, points |
| `writeups.json` | repo GitHub `Pwneglyph/writeups` | titre, catégorie, CTF, lien |

- Le navigateur ne lit que ces fichiers locaux. La CSP n'autorise aucun domaine tiers.
- Si une API échoue, le build continue avec le JSON commité et affiche `[data] WARNING`.
- Pour rafraîchir ces JSON de secours : `npm run data`, puis commit.
- Tant que la team n'est pas classée, `stats.json` contient `{"ranked": false}` et le site
  affiche un message à la place du rang.
- Le nombre de CTF joués reste manuel, dans `site/index.html`.

Config par variables d'env, valeurs par défaut en haut du script : `CTFTIME_TEAM_ID`,
`WRITEUPS_REPO`, `DATA_USER_AGENT`, `DATA_DIR`. Dans le build Docker, seules les valeurs
par défaut s'appliquent : modifie-les dans le script.

### Format attendu des writeups

Un writeup = `<ctf>/<challenge>/README.md`, au format du `TEMPLATE.md` du repo. Le titre
vient du premier `#`, la catégorie et le CTF du tableau d'en-tête. Deux fichiers identiques
ne comptent qu'une fois.

## Option : rafraîchir par cron, sans rebuild

Le conteneur est en lecture seule. C'est donc l'hôte qui écrit les JSON, dans un dossier
monté en lecture seule dans le conteneur.

1. Créer le dossier et y copier les JSON de secours, depuis la racine du repo :

   ```bash
   sudo mkdir -p /srv/pwneglyph-data
   sudo cp site/assets/data/*.json /srv/pwneglyph-data/
   ```

2. Démarrer avec la surcouche (à garder ensuite à chaque déploiement) :

   ```bash
   docker compose -f docker-compose.yml -f docker-compose.data.yml up -d --build
   ```

3. Ajouter au cron de root (`sudo crontab -e`), en adaptant `/chemin/du/repo` :

   ```cron
   17 */6 * * * docker run --rm -v /chemin/du/repo/scripts:/scripts:ro -v /srv/pwneglyph-data:/data -e DATA_DIR=/data node:22-alpine node /scripts/fetch-data.mjs
   ```

Avec ce montage, les JSON de l'hôte remplacent ceux de l'image. Monte bien le dossier et pas
les fichiers un par un : le script remplace chaque fichier, et un montage par fichier
resterait bloqué sur l'ancien.
