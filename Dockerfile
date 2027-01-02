# ============================================================
#  Pwneglyph — vitrine. Build multi-stage.
#  Stage 1 : compile le SCSS avec Dart Sass (aucune lib runtime).
#  Stage 2 : nginx non-root qui sert le statique.
# ============================================================

# ---- Stage 1 : build CSS ----
FROM node:22-alpine AS build
WORKDIR /app

# deps (sass uniquement, en devDependency)
COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund || npm install --no-audit --no-fund

# sources + compilation
COPY src ./src
COPY site ./site
RUN npm run build \
 && test -s site/assets/css/main.css   # échoue si le CSS n'a pas été généré

# données CTFtime / GitHub (en cas d'échec : JSON commités conservés).
# DATA_REFRESH : changer sa valeur invalide le cache Docker de cette étape,
# sinon un rebuild sans changement de code réutiliserait les anciennes données.
COPY scripts ./scripts
ARG DATA_REFRESH=0
RUN echo "data refresh: ${DATA_REFRESH}" && npm run data

# ---- Stage 2 : runtime nginx non-root ----
FROM nginxinc/nginx-unprivileged:1.27-alpine

# Config durcie (remplace celle de l'image)
COPY nginx/nginx.conf /etc/nginx/nginx.conf

# Contenu statique (CSS compilé inclus)
COPY --from=build /app/site /usr/share/nginx/html

# L'image tourne déjà en non-root (uid 101) et écoute sur 8080
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/ >/dev/null 2>&1 || exit 1
