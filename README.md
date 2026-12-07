---
tipo: readme
estado: activo
---
# obsidian-formatear-markdown/ — Formatear Markdown, el complemento que formatea y corrige notas con Prettier y markdownlint

Complemento de Obsidian que **formatea y corrige** notas Markdown como lo hace un editor de código (VS Code, Positron)
con Prettier, más las correcciones de [markdownlint](https://github.com/DavidAnson/markdownlint), **sin romper la
sintaxis de Obsidian**: `[[enlaces|alias]]`, `![[incrustaciones]]`, `#etiquetas`, callouts, `==resaltado==`,
`%%comentarios%%`, `$fórmulas$`, campos de Dataview y plantillas.

![Las órdenes del complemento: las órdenes en la paleta de Obsidian: «Revisar el documento» informa los problemas de Markdown sin tocar el archivo; las demás formatean el documento, la carpeta o el vault entero](docs/capturas/ordenes.png)

Todas las capturas del proyecto, en [docs/capturas.md](docs/capturas.md).

## Qué hace

| corrige (markdownlint) | formatea (Prettier) |
|---|---|
| `** negrita **` y `* cursiva *` con espacios dentro | tablas con las columnas alineadas (o compactas si no caben) |
| marcadores de lista mezclados (`*`, `+`, `-`) | sangría uniforme de listas y sublistas |
| varias líneas en blanco seguidas, espacios al final | una línea en blanco entre bloques |
| títulos, listas, tablas y código sin línea en blanco alrededor | `1.  ` → `1. `, numeración de listas |
| `#  Título`, `>  cita`, `-   elemento` con espacios de más | un salto de línea al final del archivo |

Cada regla de markdownlint se activa o se apaga en los ajustes. `MD018` («#Título» → «# Título») viene apagada porque
convertiría en título una `#etiqueta` al inicio de línea.

### Los párrafos cortados a un ancho

Un párrafo cortado a mano o por otra herramienta a un ancho fijo queda en una sola línea, también dentro de citas,
listas y tareas. Como en Obsidian cada salto se ve, no todo salto sobra, y se decide así:

- **Se une** el párrafo cuya línea más larga llega a 70 caracteres, en cuanto una línea, con lo que la sigue, alcanza
  el 75 % de ese máximo. Un rótulo inicial corto se queda en su línea: `Respuesta:` seguido del párrafo.
- **No se une** el párrafo de líneas cortas: una dirección, un poema, los datos de un problema.
- **Nunca se unen**, en ningún modo: los saltos duros (dos espacios, `\` o `<br>` al final), el título de un callout,
  las líneas de un campo de Dataview, solo etiquetas, un `^bloque`, un `[[enlace]]` o `![[incrustación]]` solos o una
  fila de tabla, lo que empieza como lista tras dos puntos (`Son:` + `4. algo`), y los párrafos con `$$`, `%%` o
  plantillas.

Si quieres otra cosa, en los ajustes están «Unir todos los párrafos» (también los de líneas cortas) y «Dejarlas como
están».

## Cómo se usa

| | |
|---|---|
| **Formatear el documento** | `Mayús+Alt+F` (como en VS Code y Positron), o el menú del editor |
| **Formatear al guardar** | al pulsar `Ctrl+S`; el autoguardado de Obsidian no formatea (se apaga en los ajustes) |
| **Revisar el documento** | lista los problemas de markdownlint, también los que no se corrigen solos, y salta a la línea |
| **Formatear una carpeta o el vault** | clic derecho en una carpeta, o la orden «Formatear todos los archivos del vault…»: **primero simula** y dice qué archivos cambiarían y cuáles no se tocarán; aplica solo si se confirma |

## Red de seguridad

Después de formatear, el complemento compara el antes y el después. Si cambió algo que el formato nunca debe tocar,
**el archivo no se modifica** y se dice qué se habría roto:

- las palabras y su orden;
- los enlaces, incrustaciones, etiquetas, resaltados, comentarios, fórmulas, callouts, casillas de tarea, notas al pie
  y campos de Dataview;
- la cursiva, la negrita, el tachado, el código en línea y los enlaces tal como los lee CommonMark + GFM (micromark):
  Prettier puede cambiar `*x*` por `_x_`, pero no lo que se ve;
- el contenido de los bloques de código (salvo los espacios al final de línea) y el frontmatter;
- el título de los callouts, que «Cortar en el ancho de línea» podría mezclar con el cuerpo;
- los saltos de línea dentro de los párrafos que no se unieron a propósito: Prettier une a veces dos líneas, por
  ejemplo «texto» seguido de «4. algo», para que no parezca una lista.

Además, los `$` que para Obsidian no son fórmulas (`US$ 45`) se ocultan mientras se formatea: Prettier los leería
como fórmula y desordenaría el énfasis de alrededor. Y el formato se repite hasta que no cambia, así que formatear dos
veces da lo mismo que una.

Las plantillas (Templater `<% %>`, Nunjucks `{% %}` y `{{ variable }}` como las de Zotero Integration) se omiten por
defecto.

Usado sobre 522 notas reales: 507 formateadas, 3 plantillas omitidas y 12 sin tocar por la red de seguridad (énfasis
ambiguo junto a `$`, líneas de párrafo que empiezan con un número, código dentro de listas). Solo una cambia en una
segunda pasada: la sangría de una lista muy anidada, sea cual sea el modo de las líneas.

## Ajustes

- Formatear al guardar · omitir plantillas · carpetas ignoradas.
- Prettier sí o no · líneas de los párrafos (unir los ajustados, unir todos, dejarlas, cortar en el ancho) · ancho de línea ·
  tablas (alinear si caben, alinear siempre, compactas) · cursiva `*` o `_` · sangría como el editor de Obsidian
  (tabulador y ancho) · formatear también el frontmatter.
- Cada regla de corrección de markdownlint.

## Instalar

Desde una versión publicada: copia `main.js`, `manifest.json` y `styles.css` de la
[última versión](https://github.com/achalmed/obsidian-formatear-markdown/releases/latest) a
`<vault>/.obsidian/plugins/formatear-markdown/`, o instálalo con
[BRAT](https://github.com/TfTHacker/obsidian42-brat) dando `achalmed/obsidian-formatear-markdown`. Después:
Ajustes → Complementos de la comunidad → activar «Formatear Markdown».

Desde este repo:

```bash
npm install
npm run build                              # main.js
./instalar.sh <ruta-del-vault>             # simula
./instalar.sh <ruta-del-vault> --aplicar   # copia a <vault>/.obsidian/plugins/formatear-markdown/
```

## Desarrollar y probar

```bash
npm test                                          # el núcleo (src/formatear.js), sin Obsidian
npm run dev                                       # recompila al guardar
node herramientas/simular.mjs <carpeta>... --omitir-plantillas   # formatea en memoria y dice qué pasaría; no escribe
```

`src/formatear.js` es el núcleo (texto de entrada, texto de salida); `src/main.js`, el complemento.

## Licencia

MIT. Incluye [Prettier](https://prettier.io) y [markdownlint](https://github.com/DavidAnson/markdownlint), ambos MIT.
