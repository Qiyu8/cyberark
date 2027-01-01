"""Bundle the local renderer and the cave into a double-clickable offline HTML."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent


def bundle(destination):
    def read(name):
        return (ROOT / name).read_text(encoding="utf-8-sig")

    html = read("cave.html")
    engine = read("vendor/three.module.min.js")
    game = read("world/cave.js")
    imports, game = game.split("\n", 1)
    assert "import * as T from '../vendor/three.module.min.js'" in imports
    engine, exports = engine.rsplit("export{", 1)
    pairs = []
    for spec in exports.split("}", 1)[0].split(","):
        local, _, public = spec.strip().partition(" as ")
        pairs.append(f"{public or local}:{local}")
    js = "/*" + read("vendor/three.LICENSE") + "*/\nconst T=(()=>{" + engine
    js += "\nreturn {" + ",".join(pairs) + "}})();\n" + game
    start = html.index('<script type="module"')
    end = html.index("</script>", start)
    assert "</script" not in js.lower()
    destination.write_text(html[:start] + '<script type="module">\n' + js + html[end:], encoding="utf-8")


if __name__ == "__main__":
    bundle(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "cave-offline.html")
