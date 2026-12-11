"""Link the first complete occurrence of each codex name in an archive article."""

import re


class PetLinks:
    def __init__(self, pets):
        self.ids = {name: pid for name, pid in pets.items() if len(name) >= 2}
        names = sorted(self.ids, key=len, reverse=True)
        self.pattern = re.compile(
            r"!?(?:\[[^\]\n]*\]\([^()\n]*\))|`[^`\n]*`|(?P<pet>" +
            "|".join(map(re.escape, names)) + ")"
        ) if names else None

    def link(self, text, *, limit, skip):
        if not self.pattern:
            return text
        linked = set()

        def replace(match):
            name = match.group("pet")
            if not name or name in linked or len(linked) >= limit:
                return match[0]
            linked.add(name)
            return f"[{name}](/pets/{self.ids[name]})"

        return "\n".join(
            line if line.startswith(skip) else self.pattern.sub(replace, line)
            for line in text.split("\n")
        )
