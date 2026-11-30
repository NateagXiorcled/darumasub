# Composants tiers

## JMdict (extension/dict/)
Les fichiers de `extension/dict/` sont dérivés du fichier JMdict, propriété de
l'Electronic Dictionary Research and Development Group (EDRDG), utilisé conformément
à la licence de l'EDRDG : Creative Commons Attribution-ShareAlike 4.0 International
(https://creativecommons.org/licenses/by-sa/4.0/).
Site du projet : https://www.edrdg.org/jmdict/j_jmdict.html
Modifications : conversion en JSON découpé par premier caractère, limitation du nombre
de sens et de gloses, gloses françaises placées en premier.
Ces fichiers dérivés sont distribués sous la même licence CC BY-SA 4.0.

## kuromoji.js (extension/lib/)
kuromoji.js — Copyright 2014 Takuya Asano, 2010-2014 Atilika Inc. and contributors.
Licence Apache 2.0 (voir extension/lib/LICENSE-kuromoji.txt).
Modification : la jonction de chemins du chargeur de dictionnaire a été remplacée par une
concaténation simple pour accepter les URL `chrome-extension://`.
Le dictionnaire inclus (extension/lib/kuromoji-dict/) provient de mecab-ipadic (voir la
notice de kuromoji).
