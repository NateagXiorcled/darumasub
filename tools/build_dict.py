#!/usr/bin/env python3
"""Construit le dictionnaire intégré de DarumaSub à partir de JMdict (EDRDG).

Sortie (dans extension/dict/) :
  idx/<hex du 1er caractère>.json  -> { "mot": [id, id, ...] }   (ids triés : mots courants d'abord)
  ent/<n>.json                     -> { "id": entrée }            (BUCKET entrées par fichier)

Entrée = { k: [kanji], r: [lectures], c: 1 si courant, s: [ {p: "nom", fr: [...], en: [...]} ] }

Usage : python3 -I build_dict.py <JMdict.gz> <dossier extension>
"""
import gzip
import json
import os
import shutil
import sys
import xml.etree.ElementTree as ET

BUCKET = 400
MAX_GLOSS = 4
MAX_SENSES = 6

POS_FR = [
    ("noun", "nom"), ("pronoun", "pronom"), ("Godan verb", "verbe"), ("Ichidan verb", "verbe"),
    ("Kuru verb", "verbe"), ("suru verb", "verbe (suru)"), ("verb", "verbe"),
    ("adjective (keiyoushi)", "adjectif -i"), ("adjectival nouns", "adjectif -na"),
    ("adjective", "adjectif"), ("adverb", "adverbe"), ("particle", "particule"),
    ("conjunction", "conjonction"), ("interjection", "interjection"), ("expression", "expression"),
    ("auxiliary", "auxiliaire"), ("counter", "compteur"), ("suffix", "suffixe"), ("prefix", "préfixe"),
    ("numeric", "nombre"),
]
XML_LANG = "{http://www.w3.org/XML/1998/namespace}lang"


def pos_fr(text):
    for en, fr in POS_FR:
        if en.lower() in text.lower():
            return fr
    return ""


def main(src, ext_dir):
    out = os.path.join(ext_dir, "dict")
    if os.path.isdir(out):
        shutil.rmtree(out)
    os.makedirs(os.path.join(out, "idx"))
    os.makedirs(os.path.join(out, "ent"))

    entries = []          # liste d'entrées compactes
    index = {}            # mot -> [(priorité, id)]

    with gzip.open(src, "rb") as fh:
        for _, el in ET.iterparse(fh, events=("end",)):
            if el.tag != "entry":
                continue
            kebs = [k.findtext("keb") for k in el.findall("k_ele")]
            rebs = [r.findtext("reb") for r in el.findall("r_ele")]
            common = any(p.text and (p.text.startswith(("news1", "ichi1", "spec1", "spec2", "gai1")))
                         for p in el.iter() if p.tag in ("ke_pri", "re_pri"))
            senses, last_pos = [], ""
            for s in el.findall("sense"):
                ps = [p.text or "" for p in s.findall("pos")]
                if ps:
                    last_pos = pos_fr(ps[0])
                fr, en = [], []
                for g in s.findall("gloss"):
                    lang = g.get(XML_LANG, "eng")
                    if lang == "fre" and len(fr) < MAX_GLOSS and g.text:
                        fr.append(g.text)
                    elif lang == "eng" and len(en) < MAX_GLOSS and g.text:
                        en.append(g.text)
                if fr or en:
                    sense = {"p": last_pos}
                    if fr:
                        sense["fr"] = fr
                    if en:
                        sense["en"] = en
                    senses.append(sense)
            el.clear()
            if not senses or not rebs:
                continue
            # Les gloses françaises de JMdict sont souvent rangées dans des « sense » à part :
            # on remonte celles-ci en tête pour qu'elles soient visibles.
            senses.sort(key=lambda s: 0 if "fr" in s else 1)
            eid = len(entries)
            e = {"k": kebs[:3], "r": rebs[:3], "s": senses[:MAX_SENSES]}
            if common:
                e["c"] = 1
            entries.append(e)
            prio = 0 if common else 1
            for w in set(kebs + rebs):
                index.setdefault(w, []).append((prio, eid))

    for b in range(0, len(entries), BUCKET):
        chunk = {str(i): entries[i] for i in range(b, min(b + BUCKET, len(entries)))}
        with open(os.path.join(out, "ent", f"{b // BUCKET}.json"), "w", encoding="utf-8") as f:
            json.dump(chunk, f, ensure_ascii=False, separators=(",", ":"))

    shards = {}
    for w, lst in index.items():
        lst.sort()
        shards.setdefault(f"{ord(w[0]):x}", {})[w] = [i for _, i in lst[:8]]
    for name, data in shards.items():
        with open(os.path.join(out, "idx", f"{name}.json"), "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, separators=(",", ":"))

    with open(os.path.join(out, "meta.json"), "w") as f:
        json.dump({"bucket": BUCKET, "entries": len(entries), "keys": len(index)}, f)
    print(f"{len(entries)} entrées, {len(index)} clés, {len(shards)} fichiers d'index")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
