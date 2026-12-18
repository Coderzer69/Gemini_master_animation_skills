import json
import re

words = json.load(open("audio/vo.words.json", encoding="utf-8"))

chunks, cur = [], []
for w in words:
    txt = w["w"]
    if "\u2014" in txt:
        a, b = txt.split("\u2014", 1)
        mid = round((w["s"] + w["e"]) * 0.5, 2)
        if a:
            cur.append({"w": a, "s": w["s"], "e": mid})
            chunks.append(cur)
            cur = []
        if b:
            cur.append({"w": b, "s": mid, "e": w["e"]})
        continue
    cur.append(w)
    joined = " ".join(x["w"] for x in cur)
    if re.search(r"[.,?!;:]$", txt) or len(cur) >= 3 or len(joined) >= 18:
        chunks.append(cur)
        cur = []
if cur:
    chunks.append(cur)


def word_style(clean_word, t_start):
    wl = clean_word.lower().strip(".,?!;:\"'")
    # Beat 1 (0..14.35)
    if t_start < 14.35:
        if wl in {"ruined", "ten-million-dollar", "scarred"}:
            return "red"
        if wl in {"ten", "thousand", "grooves", "concrete", "saw"}:
            return "yellow"
        if wl in {"land", "hurricane"}:
            return "cyan"
    # Beat 2 (14.35..32.15)
    elif t_start < 32.15:
        if wl in {"skating", "rinks", "skidding", "loses"}:
            return "red"
        if wl in {"white", "safety", "line", "twin", "parallel"}:
            return "cyan"
        if wl in {"monsoon", "rainwater", "national", "contract"}:
            return "yellow"
    # Beat 3 (32.15..55.75)
    elif t_start < 55.75:
        if wl in {"shredded", "rubber", "chew", "apart"} and t_start < 48.9:
            return "red"
        if wl in {"three", "centimeters", "apart", "bevels", "smooth"} and t_start > 48.8:
            return "cyan"
        if wl in {"mirror-smooth", "push", "broom", "never", "catches"}:
            return "yellow"
    # Beat 4 (55.75..71.15)
    elif t_start < 71.15:
        if wl in {"trapped", "water", "hockey", "pucks", "mud"}:
            return "red"
        if wl in {"monsoon", "two", "hundred", "fifty", "kilometers", "slam", "brakes"}:
            return "yellow"
    # Beat 5 (71.15..85.0)
    else:
        if wl in {"pressurized", "water", "escape", "channels", "dry", "concrete"}:
            return "cyan"
        if wl in {"forty", "meters", "short", "coffee", "cockpit"}:
            return "yellow"
    return "white"


phrases = []
for i, ch in enumerate(chunks):
    nxt = chunks[i + 1][0]["s"] if i + 1 < len(chunks) else round(ch[-1]["e"] + 0.50, 2)
    end = min(round(ch[-1]["e"] + 0.25, 2), nxt)
    words_out = []
    for x in ch:
        clean = re.sub(r"[.,;:]+$", "", x["w"])
        words_out.append({
            "t": clean,
            "s": round(x["s"], 2),
            "e": round(x["e"], 2),
            "c": word_style(clean, x["s"]),
        })
    phrases.append({
        "s": round(ch[0]["s"], 2),
        "e": round(end, 2),
        "w": words_out,
    })

with open("src/captions_data.js", "w", encoding="utf-8") as f:
    f.write("export const DURATION = 84.30;\n")
    f.write("export const PHRASES = " + json.dumps(phrases, indent=2) + ";\n")

print(f"Wrote {len(phrases)} phrases to src/captions_data.js")
