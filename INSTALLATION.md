# 達磨 DarumaSub — installation

📖 **Guide illustré pas à pas (avec captures) :** https://github.com/NateagXiorcled/darumasub/blob/main/docs/GUIDE.md

## En 1 minute
1. Double-clique sur **`Installer DarumaSub.command`**
   (la première fois, macOS peut demander : clic droit → Ouvrir → Ouvrir).
2. Suis la fenêtre : *Mode développeur* → *Charger l'extension non empaquetée* → `Cmd+Maj+G`, `Cmd+V`, Entrée → *Sélectionner*.
3. La page de bienvenue s'ouvre. Pour les animés d'ADN/Crunchyroll : crée un compte gratuit sur
   jimaku.cc, va sur **jimaku.cc/account**, clique sur *Generate*, puis sur le bandeau rouge
   **« Utiliser cette clé dans DarumaSub »**. C'est la seule chose à faire.

L'extension est copiée dans `~/Applications/DarumaSub` : tu peux supprimer ce dossier-ci ensuite.
Mise à jour : relance l'installateur puis clique sur ↻ sur DarumaSub dans `chrome://extensions`.

## Ce qui se passe tout seul

| Site | D'où viennent les sous-titres japonais |
|---|---|
| YouTube | piste de la vidéo (officielle > auto-générée > traduite) |
| Netflix | piste japonaise de Netflix, même si tu n'as rien choisi |
| Disney+ | piste japonaise de Disney+ |
| Crunchyroll | piste japonaise si elle existe, sinon **Jimaku automatiquement** |
| ADN | **Jimaku automatiquement** (titre + numéro d'épisode lus sur la page) |
| Partout | fichier `.srt` / `.ass` / `.vtt` glissé sur la vidéo, ou bouton 📂 |

Puis : furigana, **traduction du mot survolé** (FR si dispo, sinon EN), pause au survol.

## Raccourcis
| Touche | Effet |
|---|---|
| ← / → | Phrase précédente / suivante |
| S | Réécouter la phrase |
| R | Boucle sur la phrase |
| A | Pause auto à la fin de chaque phrase |
| B | Flou (écoute d'abord, survole pour lire) |
| Y | Furigana on/off |
| H | Masquer / afficher |
| Alt + Maj + D | Activer / désactiver DarumaSub (aussi : interrupteur de l'icône 字, bouton ⏻) |
| [ / ] | Sous-titres plus tôt / plus tard de 0,5 s (`{` `}` = 0,1 s) — mémorisé pour toute la série |

## Limites connues
- Jimaku est fait par des fans : un épisode très récent ou un titre traduit en français peut ne pas être trouvé
  → le message l'indique, glisse alors un fichier.
- Les fichiers Jimaku viennent souvent d'une autre version de la vidéo. Sur Crunchyroll, quand l'épisode a une vraie piste
  de sous-titres séparée, DarumaSub s'aligne dessus tout seul. Sinon (vidéo à sous-titres incrustés, ADN), règle une fois
  avec `[` (plus tôt) ou `]` (plus tard) : c'est mémorisé pour les épisodes suivants de la série.
- Deux répliques qui se chevauchent s'affichent sur deux lignes (comme sur le site) au lieu de se couper.
- Netflix / Disney+ : DarumaSub prend la piste japonaise « pour sourds » (CC/SDH), qui transcrit tout ce qui est dit
  (la piste normale ne traduit que les dialogues étrangers) ; les noms et bruits sont retirés automatiquement.
- Plein écran : vérifié sur Netflix. Sur YouTube, Disney+, Crunchyroll et ADN, Chrome refuse le plein écran
  déclenché par un outil de test : à vérifier une fois à la main.
- Les sous-titres Jimaku « pour sourds » sont nettoyés automatiquement (noms （桃屋）, bruits （雨音）, ♪, ⚟).
- Furigana automatiques : parfois faux sur les noms propres ou mots rares (大坂, 魔法帝…).

## Crédits
- Dictionnaire : JMdict © EDRDG, licence CC BY-SA 4.0
- Découpage et lectures : kuromoji.js (Apache 2.0), IPADIC
- Sous-titres communautaires : jimaku.cc
- Reconstruire le dictionnaire : `python3 -I tools/build_dict.py _sources/jmdict/JMdict.gz extension`

## Tests réalisés (29/11/2026)
| Plateforme | Sous-titres auto | Synchro vérifiée | ← → | Boucle | Autre |
|---|---|---|---|---|---|
| YouTube | ✅ officiels + auto-générés | ✅ | ✅ | ✅ | nettoyage [音楽] |
| Netflix | ✅ | ✅ | ✅ | ✅ | épisode suivant ✅, plein écran ✅ |
| Disney+ | ✅ | ✅ comparée phrase à phrase avec la piste officielle | ✅ | ✅ | mini-lecteur ✅ |
| Crunchyroll | ✅ via Jimaku | ≈ (même version CR) | ✅ | — | |
| ADN | ✅ via Jimaku | ✅ comparée au VOSTFR d'ADN (±0,3 s) | ✅ | — | |
