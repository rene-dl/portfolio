"""Genera index.html (español) y en/index.html (inglés).

Los textos viven solo en es.json y en.json; la estructura, en template.html.
Después de cambiar cualquiera de los tres, ejecuta:  python _src/build.py
"""
import html
import json
import re
from pathlib import Path

SRC = Path(__file__).resolve().parent
ROOT = SRC.parent
SITE = "https://rene-dl.github.io/portfolio/"

# Las etiquetas entre llaves se traducen; las demás se escriben tal cual.
# "award": True muestra en la tarjeta el texto pN.award.
PROJECTS = [
    {"n": "1", "demo": "capital-humano", "img": "dashboards", "tags": ["Power BI", "SQL", "DAX", "{tag.dataModeling}", "RLS"]},
    {"n": "2", "demo": "incidencias", "img": "incident-app", "tags": ["Power Apps", "Power Automate", "Dataverse", "SharePoint"], "award": True},
    {"n": "3", "demo": "ofertas", "img": "offers-app", "tags": ["Power Apps", "Power Automate", "Dataverse"]},
    {"n": "4", "demo": "farmacia", "img": "pharmacy", "tags": ["SQL", "Python", "Pandas", "NumPy", "Tableau"]},
]

AWARD = (
    '<p class="project-award"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" '
    'stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="7.5" r="5"/><path d="M7 11.8 5.8 18l4.2-2.3 4.2 2.3-1.2-6.2"/></svg>{{p.award}}</p>'
)

LANGS = {
    "es": {"out": "index.html", "base": "", "url": SITE},
    "en": {"out": "en/index.html", "base": "../", "url": SITE + "en/"},
}


def expand_projects(template):
    """Repite cada bloque <!-- proyectos --> ... <!-- /proyectos --> por proyecto."""
    def repeat(match):
        blocks = []
        for p in PROJECTS:
            tags = "\n".join(
                '<span class="tag">' + (("{{" + t[1:-1] + "}}") if t[0] == "{" else t) + "</span>" for t in p["tags"]
            )
            block = match.group(1).replace("{{project:award}}", AWARD if p.get("award") else "").replace("{{p.", "{{p" + p["n"] + ".")
            for key in ("n", "demo", "img"):
                block = block.replace("{{project:" + key + "}}", p[key])
            blocks.append(block.replace("{{project:tags}}", tags))
        return "".join(blocks)

    return re.sub(r"[ \t]*<!-- proyectos -->\n(.*?)[ \t]*<!-- /proyectos -->\n", repeat, template, flags=re.S)


def main():
    texts = {lang: json.loads((SRC / f"{lang}.json").read_text("utf-8")) for lang in LANGS}
    missing = set(texts["es"]) ^ set(texts["en"])
    if missing:
        raise SystemExit("Faltan textos en uno de los idiomas: " + ", ".join(sorted(missing)))

    template = expand_projects((SRC / "template.html").read_text("utf-8"))
    used = set(re.findall(r"\{\{([\w.]+)\}\}", template))
    unused = set(texts["es"]) - used
    if unused:
        print("Aviso, textos sin uso:", ", ".join(sorted(unused)))

    for lang, cfg in LANGS.items():
        values = {key: html.escape(text) for key, text in texts[lang].items()}
        values.update(
            lang=lang, LANG=lang.upper(), base=cfg["base"], url=cfg["url"], site=SITE,
            home_es="./" if lang == "es" else "../", home_en="en/" if lang == "es" else "./",
            on_es=' is-active" aria-current="page' if lang == "es" else "",
            on_en=' is-active" aria-current="page' if lang == "en" else "",
        )
        unknown = used - set(values)
        if unknown:
            raise SystemExit("Textos que no existen: " + ", ".join(sorted(unknown)))
        page = re.sub(r"\{\{([\w.]+)\}\}", lambda m: values[m.group(1)], template)
        out = ROOT / cfg["out"]
        out.parent.mkdir(exist_ok=True)
        out.write_text(page, "utf-8", newline="\n")
        print("Listo:", cfg["out"])


if __name__ == "__main__":
    main()
