"""Build frontend/js/wordlist.js from the EFF large list (7776 words, 12.9 bits each).

Source: https://www.eff.org/files/2016/07/18/eff_large_wordlist.txt (CC0/CC-BY)
Usage: curl -sL <url> -o /tmp/eff.txt && python scripts/gen-wordlist.py /tmp/eff.txt
"""
import json
import sys

src = sys.argv[1] if len(sys.argv) > 1 else "/tmp/eff.txt"
words = []
for line in open(src, encoding="utf-8"):
    parts = line.split()
    if len(parts) == 2 and parts[0].isdigit():
        words.append(parts[1])
assert len(words) == 7776, len(words)
out = (
    "/* EFF large diceware wordlist (7776 words). 7 words = ~90.4 bits entropy. */\n"
    "window.VeilDiceware = " + json.dumps(words) + ";\n"
)
open("frontend/js/wordlist.js", "w", encoding="utf-8").write(out)
print("words:", len(words))
