import json
import re

words = json.load(open("audio/vo.words.json", encoding="utf-8"))

# Build chunks of up to 3 words, splitting em-dashes and punctuation cleanly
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
    # Beat 1 (0..10.48)
    if t_start < 10.48:
        if wl in {"movie-style", "flirting"}:
            return "red"
        if wl in {"subtle", "nervousness"}:
            return "yellow"
        if wl in {"quiet", "effort"}:
            return "cyan"
    # Beat 2 (10.48..19.63)
    elif t_start < 19.63:
        if wl in {"low-stakes", "excuses", "small", "reason"}:
            return "yellow"
        if wl in {"your", "orbit"} and t_start > 13.7:
            return "cyan"
    # Beat 3 (19.63..30.45)
    elif t_start < 30.45:
        if wl in {"throwaway", "details", "offhand", "song"}:
            return "yellow"
        if wl in {"selective", "memory", "real", "interest"}:
            return "cyan"
    # Beat 4 (30.45..38.24)
    elif t_start < 38.24:
        if wl in {"group", "laughs", "most", "drawn"}:
            return "yellow"
        if wl in {"your", "reaction", "first"} and t_start > 33.0:
            return "cyan"
    # Beat 5 (38.24..47.51)
    elif t_start < 47.51:
        if wl in {"rescues", "dying", "conversations", "random", "meme"}:
            return "yellow"
        if wl in {"reopen", "the", "door"} and t_start > 46.3:
            return "cyan"
    # Beat 6 (47.51..60.0)
    else:
        if wl in {"baseline", "changes", "self-conscious", "three", "together"}:
            return "yellow"
        if wl in {"playful", "make", "a", "move"} and (wl == "playful" or t_start > 58.7):
            return "cyan"
    return "white"


phrases = []
for i, ch in enumerate(chunks):
    nxt = chunks[i + 1][0]["s"] if i + 1 < len(chunks) else round(ch[-1]["e"] + 0.45, 2)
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
    f.write("export const DURATION = 60.00;\n")
    f.write("export const PHRASES = " + json.dumps(phrases, indent=2) + ";\n")

print(f"Wrote {len(phrases)} phrases to src/captions_data.js")
