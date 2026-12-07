<div align="center">

# 達磨 DarumaSub

**Apprends le japonais en regardant tes séries et tes animés.**
Sous-titres japonais automatiques, furigana et dictionnaire au survol, sur YouTube, Netflix, Disney+, Crunchyroll et ADN.

[![Dernière version](https://img.shields.io/github/v/release/NateagXiorcled/darumasub?label=t%C3%A9l%C3%A9charger&color=c8102e)](../../releases/latest)
![Chrome](https://img.shields.io/badge/Chrome-extension-c8102e)
![Gratuit](https://img.shields.io/badge/100%25-gratuit-2e7d32)
[![Licence MIT](https://img.shields.io/badge/licence-MIT-555)](LICENSE)

**[📖 Guide d'installation pas à pas (avec captures)](docs/GUIDE.md)**

<img src="docs/screenshots/02-dictionnaire.jpg" alt="Survol d'un mot : la traduction s'affiche" width="820">

</div>

---

## Pourquoi DarumaSub ?

Regarder des vidéos en japonais, c'est la meilleure façon de progresser… à condition de pouvoir **lire** ce qui est dit et **comprendre** les mots qu'on ne connaît pas, sans passer son temps à chercher dans un dictionnaire.

DarumaSub fait tout ça **automatiquement**, dès que tu lances une vidéo :
- il trouve tout seul les sous-titres **en japonais** ;
- il les affiche **en grand**, avec la lecture (**furigana**) au-dessus des kanji ;
- tu **survoles un mot** : la vidéo se met en pause et sa **traduction** s'affiche.

Il a été pensé pour les personnes **dyslexiques ou TDAH** : gros texte lisible, un seul élément à regarder à la fois, aucun réglage obligatoire.

---

## Ce que fait l'extension

### 1. Les sous-titres japonais, partout, sans rien chercher

| Site | D'où viennent les sous-titres japonais |
|---|---|
| **YouTube** | la piste de la vidéo : officielle, sinon auto-générée, sinon traduite automatiquement |
| **Netflix** | la piste japonaise de Netflix, même si tu n'as rien choisi dans le menu |
| **Disney+** | la piste japonaise de Disney+ |
| **Crunchyroll** | la piste japonaise si elle existe, sinon **[Jimaku](https://jimaku.cc)** automatiquement |
| **ADN** | **[Jimaku](https://jimaku.cc)** automatiquement (titre et numéro d'épisode lus sur la page) |
| **Partout** | un fichier `.srt`, `.ass` ou `.vtt` glissé sur la vidéo (ou bouton 📂) |

Sur Netflix et Disney+, DarumaSub prend la piste japonaise **complète** (celle « pour sourds », qui transcrit tout ce qui est dit) et retire automatiquement les noms de personnages, les bruits et les notes de musique : il ne reste que le dialogue.

<p align="center">
  <img src="docs/screenshots/06-netflix.jpg" alt="Netflix" width="49%">
  <img src="docs/screenshots/07-disney.jpg" alt="Disney+" width="49%">
</p>
<p align="center"><sub>Netflix (Alice in Borderland) et Disney+ (Shōgun)</sub></p>

### 2. Furigana au-dessus des kanji

Chaque phrase est découpée en mots et la lecture s'affiche au-dessus des kanji, en jaune, uniquement sur la partie en kanji (pas sur les terminaisons en hiragana). Un mot n'est jamais coupé en fin de ligne.

<p align="center"><img src="docs/screenshots/01-furigana.jpg" alt="Furigana" width="720"></p>

### 3. Dictionnaire au survol (hors ligne)

Survole n'importe quel mot :
- la vidéo **se met en pause** le temps de lire, puis **reprend** quand tu enlèves la souris ;
- tu vois le mot, sa **lecture**, s'il est **courant**, sa **nature** (nom, verbe, adjectif…) et ses **traductions** — **en français** quand elles existent, sinon en anglais ;
- les **verbes conjugués** sont reconnus : sur 使って, tu obtiens 使う « employer, utiliser » ;
- les **mots composés** sont détectés (日本+語 → 日本語).

Le dictionnaire (219 000 mots, JMdict) est **inclus dans l'extension** : rien à télécharger, ça marche même sans internet.

<p align="center"><img src="docs/screenshots/03-verbe-conjugue.jpg" alt="Verbe conjugué" width="720"></p>

### 4. La barre d'outils

Elle apparaît quand tu bouges la souris sur la vidéo, et indique d'où viennent les sous-titres.

<p align="center"><img src="docs/screenshots/04-barre-outils.jpg" alt="Barre d'outils" width="720"></p>

| Bouton | Effet |
|---|---|
| ふりがな | afficher / masquer les furigana |
| Pause auto | la vidéo s'arrête à la fin de chaque phrase, le temps de la relire |
| Pause survol | pause quand la souris est sur la phrase |
| Flou | mode écoute (voir plus bas) |
| Boucle | répète la phrase en boucle |
| A− / A+ | taille du texte |
| 📂 | charger un fichier de sous-titres |
| 👁 | masquer / afficher les sous-titres |
| ⏻ | désactiver DarumaSub (voir plus bas) |

### 5. Mode flou : écouter d'abord, lire ensuite

La phrase est floutée : tu écoutes et tu essaies de comprendre, puis tu passes la souris dessus pour vérifier.

<p align="center"><img src="docs/screenshots/05-mode-flou.jpg" alt="Mode flou" width="720"></p>

### 6. Navigation phrase par phrase

- **← / →** : phrase précédente / suivante (au lieu de sauter de 5 ou 10 secondes au hasard) ;
- **S** : réécouter la phrase ;
- **R** : boucle sur la phrase, idéal pour le *shadowing* (répéter à voix haute) ;
- **A** : pause automatique à la fin de chaque phrase.

Ça marche aussi sur Netflix et Disney+, en passant par leurs propres lecteurs.

### 7. Animés d'ADN et Crunchyroll : Jimaku + synchro automatique

ADN et Crunchyroll n'ont presque jamais de sous-titres japonais. DarumaSub lit le nom de l'animé et le numéro d'épisode sur la page, et va chercher le bon fichier sur **[Jimaku](https://jimaku.cc)**, la grande bibliothèque gratuite de sous-titres japonais faite par des fans.

Ces fichiers viennent souvent d'une autre version de l'épisode et sont décalés de quelques secondes. Sur Crunchyroll, DarumaSub **les recale tout seul** : il compare les moments où chaque réplique commence avec les sous-titres de Crunchyroll (français ou anglais) et en déduit le décalage. Exemples mesurés : Overgeared **+0,94 s**, Black Torch **−4,10 s**.

<p align="center"><img src="docs/screenshots/08-crunchyroll-synchro.jpg" alt="Synchro automatique sur Crunchyroll" width="820"></p>
<p align="center"><sub>La phrase japonaise tombe en même temps que les sous-titres français de Crunchyroll</sub></p>

Quand la synchro automatique n'est pas possible (vidéo avec sous-titres incrustés, ADN), **`[`** et **`]`** décalent les sous-titres, et le réglage est **mémorisé pour toute la série**.

### 8. Petits détails qui comptent
- Deux personnes qui parlent en même temps → deux lignes, comme sur le site (rien ne disparaît trop vite).
- Les sous-titres d'origine du site sont masqués pour éviter les doublons.
- Suit la vidéo en plein écran (vérifié sur Netflix) et dans le mini-lecteur de Disney+.
- Passage à l'épisode suivant : les nouveaux sous-titres se chargent tout seuls.

### 9. Activer / désactiver en un clic

Tu regardes une vidéo en français et tu veux retrouver YouTube ou Netflix comme d'habitude ? Coupe DarumaSub :
- **l'interrupteur** en haut de la fenêtre de réglages (icône **字**) ;
- **le bouton ⏻** dans la barre d'outils sur la vidéo ;
- **le raccourci `Alt` + `Maj` + `D`**.

Désactivé, DarumaSub ne touche plus à rien : les sous-titres et les raccourcis du site reviennent à la normale (sur YouTube, la piste japonaise que l'extension avait choisie est retirée), et l'icône affiche **OFF**. Tu peux aussi le désactiver **sur un seul site** (case « Activé sur YouTube », par exemple).

<p align="center">
  <img src="docs/screenshots/09-reglages-haut.jpg" alt="DarumaSub activé" width="300">
  <img src="docs/screenshots/11-desactive-haut.jpg" alt="DarumaSub désactivé" width="300">
</p>

### 10. Réglages

Clique sur l'icône **字** dans la barre de Chrome.

<p align="center"><img src="docs/screenshots/09-reglages.jpg" alt="Réglages" width="300"></p>

---

## Installation (5 minutes)

👉 **Le plus simple : suis le [guide pas à pas illustré](docs/GUIDE.md)** (installation + clé Jimaku).

En bref :

1. Télécharge **DarumaSub.zip** dans la [dernière version](../../releases/latest) et dézippe-le.
2. **Mac** : double-clique sur `Installer DarumaSub.command` et suis la fenêtre.
   **Windows / Linux** : ouvre `chrome://extensions`, active **Mode développeur** (en haut à droite), clique sur **Charger l'extension non empaquetée** et choisis le dossier **`extension`**.
3. La page de bienvenue s'ouvre. Pour les animés d'ADN/Crunchyroll : crée un compte gratuit sur [jimaku.cc](https://jimaku.cc/login), va sur [jimaku.cc/account](https://jimaku.cc/account), génère ta clé API, puis clique sur le bandeau rouge **« Utiliser cette clé dans DarumaSub »** qui apparaît sur la page.

Si tu utilises **asbplayer** ou **Yomitan**, désactive-les pour éviter les sous-titres en double.

<details>
<summary>Voir la page de bienvenue</summary>
<p align="center"><img src="docs/screenshots/10-bienvenue.jpg" alt="Page de bienvenue" width="600"></p>
</details>

## Raccourcis clavier

| Touche | Effet |
|---|---|
| ← / → | Phrase précédente / suivante |
| S | Réécouter la phrase |
| R | Boucle sur la phrase |
| A | Pause automatique à la fin de chaque phrase |
| B | Flou (écoute d'abord, survole pour lire) |
| Y | Furigana on/off |
| H | Masquer / afficher |
| [ / ] | Sous-titres plus tôt / plus tard de 0,5 s (`{` `}` = 0,1 s), mémorisé par série |
| Alt + Maj + D | Activer / désactiver DarumaSub (partout) |

## Vie privée

Tout se passe **dans ton navigateur** : pas de compte DarumaSub, pas de serveur, pas de statistiques. La seule chose envoyée sur internet, ce sont les recherches de sous-titres sur Jimaku (nom de l'animé et numéro d'épisode), avec ta propre clé.

## Limites connues

- Les fichiers Jimaku sont faits par des fans : un épisode très récent, ou un titre que la page affiche en français, peut ne pas être trouvé (un message te le dit).
- Furigana automatiques : parfois faux sur les noms propres ou les mots rares.
- Les plateformes changent régulièrement leur fonctionnement interne : une mise à jour de l'extension peut être nécessaire.
- Extension installée « à la main » : Chrome peut afficher un avertissement « mode développeur » au démarrage (il suffit de le fermer).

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
- Découpage et lectures (`extension/lib/`) : **kuromoji.js** et le dictionnaire IPADIC, licence Apache 2.0.
- Sous-titres communautaires : [jimaku.cc](https://jimaku.cc).
- Captures d'écran : vidéos YouTube de la chaîne *Nihongo-Learning* ; extraits d'Alice in Borderland (Netflix), Shōgun (Disney+) et Overgeared (Crunchyroll), à titre d'illustration.

DarumaSub n'est affilié à aucune des plateformes citées.
