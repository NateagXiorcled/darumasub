#!/bin/bash
# 達磨 DarumaSub — installateur en double-clic (macOS + Google Chrome)
# 1) copie l'extension dans un dossier fixe : ~/Applications/DarumaSub
# 2) ouvre la page des extensions de Chrome et guide les 3 clics restants
set -e
SRC="$(cd "$(dirname "$0")" && pwd)/extension"
DEST="$HOME/Applications/DarumaSub"

if [ ! -f "$SRC/manifest.json" ]; then
  osascript -e 'display alert "DarumaSub" message "Le dossier « extension » est introuvable à côté de cet installateur." as critical'
  exit 1
fi

mkdir -p "$DEST"
rsync -a --delete "$SRC/" "$DEST/"
printf '%s' "$DEST" | pbcopy

open -a "Google Chrome" "chrome://extensions/" 2>/dev/null || open -a "Google Chrome"
open -R "$DEST/manifest.json"

osascript <<'APPLESCRIPT'
display dialog "DarumaSub est prêt à être activé dans Chrome (3 clics, une seule fois) :

1. Sur la page « Extensions » qui vient de s'ouvrir, active « Mode développeur » (en haut à droite).

2. Clique sur « Charger l'extension non empaquetée ».

3. Dans la fenêtre qui s'ouvre, appuie sur Cmd + Maj + G, colle (Cmd + V) puis Entrée, et clique sur « Sélectionner ».

C'est tout : une page de bienvenue s'ouvrira.
(Mise à jour plus tard : relance cet installateur puis clique sur ↻ sur DarumaSub.)" buttons {"OK"} default button "OK" with title "達磨 DarumaSub"
APPLESCRIPT
