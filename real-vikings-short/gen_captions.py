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

AMBER_KEYS = {
    "horned-helmet", "myth", "engineered", "clinker", "oak", "longships",
    "atlantic", "storms", "bog", "iron", "steel", "rivets", "silver", "scales",
    "keys", "wool", "sails", "relentless", "traders", "hacksilver", "baghdad",
    "north", "america", "five", "hundred", "years", "columbus",
    "ship", "final", "horizon", "viking", "age", "unstoppable",
}

phrases = []
for i, ch in enumerate(chunks):
    nxt = chunks[i + 1][0]["s"] if i + 1 < len(chunks) else round(ch[-1]["e"] + 0.45, 2)
    end = min(round(ch[-1]["e"] + 0.25, 2), nxt)
    words_out = []
    for x in ch:
        clean = re.sub(r"[.,;:]+$", "", x["w"])
        wl = clean.lower().strip(".,?!;:\"'")
        words_out.append({
            "t": clean,
            "s": round(x["s"], 2),
            "e": round(x["e"], 2),
            "c": "amber" if wl in AMBER_KEYS else "white",
        })
    phrases.append({
        "s": round(ch[0]["s"], 2),
        "e": round(end, 2),
        "w": words_out,
    })

with open("src/captions_data.js", "w", encoding="utf-8") as f:
    f.write("export const DURATION = 41.50;\n")
    f.write("export const PHRASES = " + json.dumps(phrases, indent=2) + ";\n")

print(f"Wrote {len(phrases)} phrases to src/captions_data.js")
