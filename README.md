# Portafolio de René Dávila

Sitio personal de René Dávila, Data Analyst y Business Intelligence.

- Español: https://rene-dl.github.io/portfolio/
- English: https://rene-dl.github.io/portfolio/en/

## Demos

Recrean mi trabajo con empresas, personas y cifras ficticias.

| Demo | Recrea |
|---|---|
| [Capital Humano](https://rene-dl.github.io/portfolio/demos/capital-humano.html) | Tablero de Power BI |
| [Gestión de incidencias](https://rene-dl.github.io/portfolio/demos/incidencias.html) | App de Power Apps, Power Automate y Dataverse |
| [Ofertas comerciales](https://rene-dl.github.io/portfolio/demos/ofertas.html) | App de Power Apps, Power Automate y Dataverse |
| [Ventas de farmacia](https://rene-dl.github.io/portfolio/demos/farmacia.html) | Análisis con SQL, Python y Tableau |

## Cómo está hecho

HTML, CSS y JavaScript sin frameworks, publicado con GitHub Pages.

```
index.html, en/index.html   Páginas generadas: no se editan a mano
style.css, script.js        Estilos y comportamiento
demos/                      Demos interactivas
assets/                     Imágenes y CV
_src/                       Textos (es.json, en.json), plantilla y generador
```

## Cómo cambiar un texto

1. Edita `_src/es.json` y `_src/en.json`.
2. Ejecuta `python _src/build.py` (no necesita instalar nada más que Python).
3. Sube los archivos modificados, incluidos `index.html` y `en/index.html`.

El premio de una tarjeta se activa con `"award": True` en `_src/build.py`; su texto es `pN.award`.

Para verlo en tu computadora: `python -m http.server 8000` y abre http://localhost:8000.
