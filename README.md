# Pwneglyph — site vitrine

La façade publique de la team CTF **Pwneglyph** : qui on est, nos writeups, et le point
d'entrée pour rejoindre la team. Lien vers la plateforme de challenges [pwne.fr](https://pwne.fr).

- **Statique** (HTML / SCSS / JS vanilla), zéro base de données côté vitrine
- **Aucune lib runtime**, aucune requête tierce (fonts self-host → CSP stricte possible)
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

`npm run data` régénère les stats CTFtime et la liste des writeups (voir [DEPLOY.md](DEPLOY.md)).

---
## Workflow de contribution

`main` est protégée : **pas de push direct**, tout passe par une Pull Request.

### Bosser sur une feature
```bash
# toujours repartir d'un main à jour
git checkout main
git pull

# créer sa branche
git checkout -b feat/ma-feature

# bosser, puis :
git add .
git commit -m "feat: description courte"
git push -u origin feat/ma-feature
```
Puis sur GitHub : **Open a pull request** → relecture → **Merge**.

### Après le merge
```bash
# nettoyer la branche
git checkout main
git pull
git branch -d feat/ma-feature
git push origin --delete feat/ma-feature   # supprime aussi sur GitHub
```

> 1 branche = 1 feature. Mergée = supprimée. On branche toujours depuis un `main` à jour.
