#!/usr/bin/env bash
# Construit l'appli web et la recopie dans docs/ (site publié par Cloudflare Pages et GitHub Pages).
#   outils/publier_site.sh public    -> mode démo (aucune clé Firebase), branche main
#   outils/publier_site.sh recette   -> branché sur le projet Firebase peche-connect-recette (app/.env.recette), branche recette
# La liste d'attente de /lancement utilise le projet indiqué par LISTE_ATTENTE_PROJET / LISTE_ATTENTE_CLE
# (par défaut : les valeurs de app/.env.recette).
set -euo pipefail
cible="${1:?public ou recette}"
racine="$(cd "$(dirname "$0")/.." && pwd)"
cd "$racine/app"

lire() { grep -E "^$1=" "$2" 2>/dev/null | head -1 | cut -d= -f2- || true; }
projet="${LISTE_ATTENTE_PROJET:-$(lire EXPO_PUBLIC_FIREBASE_PROJECT_ID .env.recette)}"
cle="${LISTE_ATTENTE_CLE:-$(lire EXPO_PUBLIC_FIREBASE_API_KEY .env.recette)}"

case "$cible" in
  recette) cp .env.recette .env ;;
  public)  rm -f .env ;;            # sans clés : mode démo
  *) echo "cible inconnue : $cible" >&2; exit 1 ;;
esac

npx tsc --noEmit
EXPO_OFFLINE=1 npx expo export --platform web --clear >/dev/null

cd "$racine"
# on garde docs/demo (ancienne démo HTML), on remplace tout le reste de l'appli
find docs -mindepth 1 -maxdepth 1 ! -name demo ! -name .nojekyll ! -name .well-known -exec rm -rf {} +
cp -r app/dist/. docs/
# Cloudflare Pages ne publie pas les dossiers « node_modules » : les polices y étaient rangées
if [ -d docs/assets/node_modules ]; then
  mv docs/assets/node_modules docs/assets/modules
  grep -rl "/assets/node_modules/" docs/_expo | xargs -r sed -i 's#/assets/node_modules/#/assets/modules/#g'
fi
printf "window.PECHE_CONNECT = { projet: '%s', cle: '%s' }; // écrit par outils/publier_site.sh\n" "$projet" "$cle" > docs/lancement/config.js
cp docs/index.html docs/404.html
touch docs/.nojekyll
if [ "$cible" = recette ]; then
  # site de test : jamais dans les moteurs de recherche
  sed -i '0,/^\/\*$/s//\/*\n  X-Robots-Tag: noindex, nofollow/' docs/_headers
fi
echo "docs/ prêt ($cible)"
