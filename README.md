# 達磨 DarumaSub

**Sous-titres japonais automatiques pour apprendre le japonais en regardant tes séries et animés.**
Extension Chrome pensée pour les personnes dys / TDAH : grands sous-titres lisibles, furigana, et traduction du mot que tu survoles — sans rien configurer.

| Site | D'où viennent les sous-titres japonais |
|---|---|
| YouTube | piste de la vidéo (officielle › auto-générée › traduite) |
| Netflix | piste japonaise de Netflix, même si tu n'as rien choisi |
| Disney+ | piste japonaise de Disney+ |
| Crunchyroll | piste japonaise si elle existe, sinon [Jimaku](https://jimaku.cc) automatiquement, **recalé tout seul** sur la vidéo |
| ADN | [Jimaku](https://jimaku.cc) automatiquement (titre + épisode lus sur la page) |
| Partout | fichier `.srt` / `.ass` / `.vtt` glissé sur la vidéo |

## Ce que ça fait
- **Furigana** au-dessus des kanji (découpage automatique des phrases).
- **Dictionnaire intégré** (219 000 mots, JMdict) : survole un mot → traduction en français quand elle existe, sinon en anglais. Fonctionne hors ligne.
- **Pause au survol** : la vidéo s'arrête le temps de lire, reprend quand tu enlèves la souris.
- **Navigation phrase par phrase** et boucle, pause automatique en fin de phrase, mode flou pour travailler l'écoute.
- **Synchro automatique** des fichiers Jimaku sur Crunchyroll, et décalage manuel mémorisé par série.
- Nettoyage des sous-titres « pour sourds » (noms de personnages, bruits, ♪).

## Raccourcis
| Touche | Effet |
|---|---|
| ← / → | Phrase précédente / suivante |
| S | Réécouter la phrase |
| R | Boucle sur la phrase |
| A | Pause automatique à la fin de chaque phrase |
| B | Flou (écoute d'abord, survole pour lire) |
| Y | Furigana on/off |
| H | Masquer / afficher |
| [ / ] | Sous-titres plus tôt / plus tard (0,5 s ; `{` `}` = 0,1 s), mémorisé par série |

## Installation
Télécharge le zip de la [dernière version](../../releases/latest) et dézippe-le.

**Mac** : double-clique sur `Installer DarumaSub.command` et suis la fenêtre.

**Windows / Linux / Mac à la main** :
1. Ouvre `chrome://extensions` et active **Mode développeur** (en haut à droite).
2. Clique sur **Charger l'extension non empaquetée** et choisis le dossier **`extension`**.

**Animés d'ADN / Crunchyroll** : crée un compte gratuit sur [jimaku.cc](https://jimaku.cc/login), va sur [jimaku.cc/account](https://jimaku.cc/account), génère ta clé API puis clique sur le bandeau rouge **« Utiliser cette clé dans DarumaSub »** qui apparaît sur la page.

Désactive asbplayer / Yomitan s'ils sont installés, pour éviter les doublons.

## Limites connues
- Les fichiers Jimaku sont faits par des fans : un épisode très récent ou un titre traduit en français peut ne pas être trouvé.
- Sur les vidéos Crunchyroll à sous-titres incrustés (ex. Black Clover), pas de synchro automatique possible : règle une fois avec `[` `]`.
- Furigana automatiques : parfois faux sur les noms propres ou les mots rares.
- Les sites changent régulièrement leur fonctionnement interne : une mise à jour peut être nécessaire.

## Développement
- `extension/` : l'extension (Manifest V3, aucun outil de build).
  - `hook-*.js` : scripts injectés dans chaque site pour récupérer les sous-titres.
  - `content.js` : affichage, furigana, dictionnaire, raccourcis, synchro.
  - `background.js` : recherche Jimaku.
- `tools/build_dict.py` : reconstruit `extension/dict/` depuis [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html) :
  `python3 -I tools/build_dict.py JMdict.gz extension`

## Licences et crédits
- Code de DarumaSub : [MIT](LICENSE).
- Dictionnaire (`extension/dict/`) : dérivé de **JMdict** © Electronic Dictionary Research and Development Group, licence [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) — voir [NOTICE.md](NOTICE.md).
- Découpage et lectures (`extension/lib/`) : **kuromoji.js** et le dictionnaire IPADIC, licence Apache 2.0 — voir `extension/lib/LICENSE-kuromoji.txt`.
- Sous-titres communautaires : [jimaku.cc](https://jimaku.cc).

DarumaSub n'est affilié à aucune des plateformes citées.
