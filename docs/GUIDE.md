# 📖 Installer DarumaSub, pas à pas

Environ **5 minutes**, une seule fois. Il te faut **Google Chrome** (ou un navigateur basé sur Chrome : Edge, Brave, Arc…).

- [Partie 1 — Installer l'extension](#partie-1--installer-lextension) *(obligatoire)*
- [Partie 2 — La clé Jimaku pour ADN et Crunchyroll](#partie-2--la-clé-jimaku-pour-adn-et-crunchyroll) *(seulement si tu regardes des animés sur ADN ou Crunchyroll)*
- [En cas de souci](#en-cas-de-souci)

> 💡 **YouTube, Netflix et Disney+ marchent dès la partie 1.** La clé Jimaku ne sert que pour ADN et Crunchyroll.

---

## Partie 1 — Installer l'extension

### Étape 1 · Télécharger

Va sur la page de la [**dernière version**](https://github.com/NateagXiorcled/darumasub/releases/latest) et clique sur **DarumaSub.zip** ①, tout en bas, dans la partie « Assets ».

<img src="guide/1-telecharger.jpg" alt="Télécharger DarumaSub.zip" width="760">

### Étape 2 · Dézipper

Le fichier arrive dans ton dossier **Téléchargements**.

- **Mac** : double-clique sur `DarumaSub.zip`. Un dossier `DarumaSub` apparaît.
- **Windows** : clic droit sur `DarumaSub.zip` → **Extraire tout…** → **Extraire**.

📁 **Range ce dossier quelque part où tu ne le supprimeras pas** (par exemple dans *Documents*). Chrome a besoin qu'il reste là : si tu le supprimes, l'extension s'arrête.

> **Sur Mac, raccourci possible :** dans le dossier, double-clique sur `Installer DarumaSub.command` (si macOS bloque : clic droit → **Ouvrir** → **Ouvrir**). Il range l'extension dans `Applications/DarumaSub`, ouvre la bonne page de Chrome et te guide. Tu peux alors passer directement à l'étape 4.

### Étape 3 · Ouvrir la page des extensions de Chrome

Dans la barre d'adresse de Chrome, tape exactement :

```
chrome://extensions
```

puis appuie sur **Entrée**.

### Étape 4 · Activer le « Mode développeur »

En haut à droite de la page, active l'interrupteur **Mode développeur** ①.

<img src="guide/2-mode-developpeur.jpg" alt="Activer le mode développeur" width="760">

> C'est normal et sans danger : ce mode permet simplement d'installer une extension depuis un dossier de ton ordinateur plutôt que depuis le Chrome Web Store.

### Étape 5 · Charger l'extension

Trois boutons apparaissent. Clique sur **Charger l'extension non empaquetée** ①.

<img src="guide/3-charger.jpg" alt="Charger l'extension non empaquetée" width="760">

Une fenêtre s'ouvre pour choisir un dossier :
1. va dans le dossier `DarumaSub` que tu as dézippé ;
2. sélectionne le sous-dossier **`extension`** (celui qui contient `manifest.json`) — **pas** le dossier `DarumaSub` lui-même ;
3. clique sur **Sélectionner** (Mac) ou **Sélectionner un dossier** (Windows).

> **Mac, avec l'installateur :** dans la fenêtre, appuie sur **Cmd + Maj + G**, colle avec **Cmd + V** (le chemin est déjà copié) puis **Entrée**, et clique sur **Sélectionner**.

### Étape 6 · C'est installé ✓

La carte **DarumaSub** apparaît ①, et une **page de bienvenue** s'ouvre toute seule.

<img src="guide/4-installee.jpg" alt="DarumaSub installé" width="760">

### Étape 7 · Épingler l'icône (conseillé)

En haut à droite de Chrome, clique sur la **pièce de puzzle** 🧩, puis sur la **punaise** 📌 à côté de **DarumaSub**. L'icône rouge **字** reste alors visible : c'est là que se trouvent les réglages.

### Étape 8 · Essayer

Ouvre une vidéo YouTube qui a des sous-titres japonais — par exemple [celle-ci](https://www.youtube.com/watch?v=3rq06zHahws) — et lance-la : les sous-titres japonais apparaissent avec les furigana. Survole un mot pour voir sa traduction.

> Si tu utilises **asbplayer** ou **Yomitan**, désactive-les dans `chrome://extensions` (petit interrupteur bleu sur leur carte), sinon tu auras les sous-titres en double.

---

## Partie 2 — La clé Jimaku pour ADN et Crunchyroll

ADN et Crunchyroll n'ont presque jamais de sous-titres japonais. DarumaSub va les chercher tout seul sur **Jimaku**, une bibliothèque gratuite de sous-titres japonais faite par des fans. Jimaku demande juste une **clé gratuite**, liée à un compte. Ça prend 2 minutes, une seule fois.

### Étape 1 · Créer un compte Jimaku

Va sur [**jimaku.cc/login**](https://jimaku.cc/login) :
1. choisis un **pseudo** ① ;
2. choisis un **mot de passe** ② (note-le quelque part) ;
3. clique sur **Register** ③ — **pas** sur Login.

<img src="guide/5-jimaku-inscription.jpg" alt="Créer un compte Jimaku" width="760">

> Pas d'adresse e-mail demandée, pas de carte bancaire : c'est gratuit.

### Étape 2 · Générer ta clé

Va sur ta page de compte : [**jimaku.cc/account**](https://jimaku.cc/account). Dans la partie **Developer Access**, clique sur **Generate** ①.

<img src="guide/6-jimaku-generate.jpg" alt="Générer la clé" width="760">

### Étape 3 · L'envoyer à DarumaSub en un clic

Ta clé s'affiche, et DarumaSub ajoute juste en dessous un **bandeau rouge**. Clique sur **Utiliser cette clé dans DarumaSub** ①.

<img src="guide/7-jimaku-bandeau.jpg" alt="Bandeau Utiliser cette clé dans DarumaSub" width="760">

Le message **« ✓ Clé enregistrée : les sous-titres ADN / Crunchyroll sont maintenant automatiques ! »** s'affiche. C'est fini ! 🎉

> 🔒 **Ta clé est personnelle** : ne la partage pas. Elle reste uniquement dans ton navigateur.

### Vérifier (facultatif)

Clique sur l'icône **字** : le champ « Sous-titres auto ADN / Crunchyroll » affiche **✓ Clé enregistrée** ①.

<img src="guide/8-cle-enregistree.jpg" alt="Clé enregistrée dans les réglages" width="300">

> **Pas de bandeau rouge sur la page Jimaku ?** Recharge la page. Sinon, copie la clé avec le bouton **Copy**, clique sur l'icône **字**, colle-la dans le champ et clique sur **OK**.

---

## En cas de souci

| Problème | Solution |
|---|---|
| Je ne trouve pas le bouton « Charger l'extension non empaquetée » | Le **Mode développeur** n'est pas activé (étape 4). |
| Chrome dit « Fichier manifeste manquant » | Tu as choisi le mauvais dossier : il faut le sous-dossier **`extension`**. |
| Au démarrage, Chrome affiche « Désactivez les extensions en mode développeur » | Ferme simplement le message avec la croix. C'est normal pour une extension installée à la main. |
| L'extension a disparu | Le dossier a été supprimé ou déplacé : refais la partie 1. |
| Pas de sous-titres sur une vidéo YouTube | La vidéo n'a peut-être aucun sous-titre japonais. Le message en haut de la vidéo te le dit. |
| ADN / Crunchyroll : « ajoute ta clé Jimaku » | Fais la partie 2. |
| ADN / Crunchyroll : « introuvable » | Jimaku n'a pas encore cet épisode, ou le titre est en français sur la page. Tu peux glisser un fichier `.srt`/`.ass` sur la vidéo. |
| Les sous-titres sont en avance ou en retard | Appuie sur **`[`** (plus tôt) ou **`]`** (plus tard). C'est mémorisé pour toute la série. |
| Je veux retrouver le site normal (vidéo en français…) | Coupe DarumaSub : interrupteur dans l'icône **字**, bouton **⏻** sur la vidéo, ou **Alt + Maj + D**. Ou décoche « Activé sur YouTube » pour ce site seulement. |

### Mettre à jour DarumaSub
1. Télécharge le nouveau `DarumaSub.zip` et dézippe-le **au même endroit** que l'ancien (remplace les fichiers).
2. Dans `chrome://extensions`, clique sur la flèche ↻ de la carte DarumaSub.

Tes réglages et ta clé Jimaku sont conservés.

---

[← Retour à la présentation](../README.md)
