// prueba/formatear.test.js — el núcleo del formateador, sin Obsidian: `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatear, verificar, revisar, unirParrafos } from "../src/formatear.js";

const f = async (texto, op) => {
    const r = await formatear(texto, op);
    assert.equal(r.error, null, r.error);
    return r.texto;
};

test("corrige el énfasis con espacios dentro", async () => {
    assert.equal(await f("Una ** negrita ** y * cursiva *.\n"), "Una **negrita** y *cursiva*.\n");
});

test("unifica los marcadores de lista en una sola lista", async () => {
    assert.equal(await f("* uno\n+ dos\n- tres\n"), "- uno\n- dos\n- tres\n");
});

test("quita líneas en blanco de más y espacios al final", async () => {
    assert.equal(await f("Uno.   \n\n\n\nDos.\t\n"), "Uno.\n\nDos.\n");
});

test("alinea las tablas", async () => {
    assert.equal(await f("|a|bb|\n|-|-|\n|ccc|d|\n"), "| a   | bb  |\n| --- | --- |\n| ccc | d   |\n");
});

test("compacta las tablas que no caben en el ancho de línea", async () => {
    const larga = "x".repeat(60);
    assert.equal(
        await f(`|a|b|\n|:-|-:|\n|${larga}|${larga}|\n`),
        `| a | b |\n| :--- | ---: |\n| ${larga} | ${larga} |\n`,
    );
    assert.equal(await f("|a|bb|\n|-|-|\n", { tablas: "compactas" }), "| a | bb |\n| --- | --- |\n");
    assert.equal(await f("|a|bb|\n|-|-|\n|ccc|d|\n", { tablas: "alinear", anchoDeLinea: 5 }), "| a   | bb  |\n| --- | --- |\n| ccc | d   |\n");
});

test("separa títulos, listas y código con una línea en blanco", async () => {
    assert.equal(
        await f("# Título\nTexto\n- a\n```js\nx\n```\nFin\n"),
        "# Título\n\nTexto\n\n- a\n\n```js\nx\n```\n\nFin\n",
    );
});

test("termina el archivo con un salto de línea", async () => {
    assert.equal(await f("Texto"), "Texto\n");
});

test("respeta la sintaxis de Obsidian", async () => {
    const nota = [
        "[[Nota|alias]] ![[img.png|300]] [[Otra#Sección]] #etiqueta/anidada",
        "==resaltado== %%comentario%% $x_1^2$ nota[^1]",
        "",
        "> [!warning] Cuidado",
        "> dentro del callout",
        "",
        "- [ ] pendiente",
        "- [x] hecha",
        "- [/] a medias",
        "",
        "campo:: valor",
        "",
        "$$",
        "\\int_0^1 x\\,dx",
        "$$",
        "",
        "[^1]: Nota al pie.",
        "",
    ].join("\n");
    assert.equal(await f(nota), nota);
});

test("no convierte #etiqueta al inicio de línea en título", async () => {
    assert.equal(await f("#etiqueta y texto\n"), "#etiqueta y texto\n");
});

test("no toca el frontmatter ni el interior de los bloques de código", async () => {
    const t = "---\ntipo:   nota\nlista: [a,b]\n---\n\n```python\nx  =  1\n\n\n\ny=2\n```\n";
    assert.equal(await f(t), t);
    assert.equal(await f("```\ny=2   \n```\n"), "```\ny=2\n```\n", "solo se van los espacios finales");
});

test("conserva los saltos de línea de Windows", async () => {
    assert.equal(await f("* a\r\n+ b\r\n"), "- a\r\n- b\r\n");
});

test("une las líneas de cada párrafo si se pide", async () => {
    assert.equal(await f("una\nsola\nidea\n", { ajusteDeLineas: "never" }), "una sola idea\n");
});

const L = "palabra ".repeat(12).trim(); // 95 caracteres: una línea de un párrafo ajustado a un ancho

test("por defecto une los párrafos ajustados a un ancho", async () => {
    assert.equal(await f(`${L}\n${L}\n${L}\ncierre.\n`), `${L} ${L} ${L} cierre.\n`);
    assert.equal(await f(`**Propósito.** ${L}\n[un enlace](a.md) y ${L}\n`), `**Propósito.** ${L} [un enlace](a.md) y ${L}\n`);
});

test("une dentro de citas, listas y tareas, sin dejar los prefijos en medio", async () => {
    assert.equal(await f(`> ${L}\n> ${L}\n`), `> ${L} ${L}\n`);
    assert.equal(await f(`- ${L}\n  ${L}\n- otro\n`), `- ${L} ${L}\n- otro\n`);
    assert.equal(await f(`- [ ] ${L}\n      ${L}\n`), `- [ ] ${L} ${L}\n`);
    assert.equal(unirParrafos(`- ${L}\n  > ${L}\n  > ${L}\n`), `- ${L}\n  > ${L} ${L}\n`);
});

test("une aunque la línea sea corta porque lo que sigue no cabía", async () => {
    const enlace = `[un enlace muy largo de varias palabras](../carpeta-con-nombre-largo/archivo-con-nombre-largo.md)`;
    assert.equal(await f(`${L}\nver ${L}\nver\n${enlace}.\n`), `${L} ver ${L} ver ${enlace}.\n`);
});

test("no une las líneas cortas intencionales", async () => {
    for (const t of ["una\nsola\nidea\n", "Jr. Lima 123\nAyacucho\nPerú\n", "P=$32,000.00\ni= 4,8% trimestral\nn= 12 trimestres\n"])
        assert.equal(await f(t), t);
    assert.equal(await f(`Respuesta:\n${L}\n${L}\n`), `Respuesta:\n${L} ${L}\n`, "el rótulo corto sigue en su línea");
});

test("no une lo que en Obsidian necesita su propia línea", async () => {
    const conservar = [
        `> [!note]\n> ${L}\n`,
        `> [!tip]- Título\n> ${L}\n`,
        `autor:: ${L}\nfecha:: ${L}\n`,
        `${L}\n#etiqueta #otra\n`,
        `${L}\n^bloque\n`,
        `![[a.png]]\n${L}\n`,
        `${L}  \n${L}\n`,
        `${L}\\\n${L}\n`,
        `${L}<br>\n${L}\n`,
    ];
    for (const t of conservar) {
        assert.equal(await f(t), t);
        assert.equal(await f(t, { ajusteDeLineas: "never" }), t, "tampoco al unirlo todo");
    }
    assert.equal(await f(`> [!note] Título\n> ${L}\n> ${L}\n`), `> [!note] Título\n> ${L} ${L}\n`, "el cuerpo sí se une");
});

test("no une fórmulas, comentarios ni plantillas, aunque ocupen varios párrafos", () => {
    const iguales = [
        `$$\n${L}\n${L}\n$$\n`,
        `%%\n${L}\n${L}\n%%\n`,
        `%%\n${L}\n\n${L}\n${L}\n\n${L}\n%%\n`,
        `$$\n${L}\n\n${L}\n${L}\n$$\n`,
        `${L} <% tp.date.now() %>\n${L}\n`,
        `${L} {{ variable }}\n${L}\n`,
    ];
    for (const t of iguales) assert.equal(unirParrafos(t), t);
    assert.equal(unirParrafos(`%%oculto%%\n\n${L}\n${L}\n`), `%%oculto%%\n\n${L} ${L}\n`, "un comentario cerrado no afecta a lo siguiente");
    assert.equal(unirParrafos("`%%` y\n\n" + `${L}\n${L}\n`), "`%%` y\n\n" + `${L} ${L}\n`, "un %% en código no abre comentario");
});

test("no une el frontmatter, el código, las tablas ni los títulos", async () => {
    const t = `---\ntitulo: ${L}\n\nb: ${L}\nc: ${L}\n---\n\n\`\`\`\n${L}\n${L}\n\`\`\`\n\n    ${L}\n    ${L}\n\n| a |\n| --- |\n| ${L} |\n| ${L} |\n`;
    assert.equal(unirParrafos(t), t);
    const fm = `---\na: 1\n---\n\n${L}\n${L}\n`;
    assert.equal(unirParrafos(fm), `---\na: 1\n---\n\n${L} ${L}\n`);
    assert.equal(unirParrafos(`﻿${L}\n${L}\n`), `﻿${L} ${L}\n`, "la marca de orden de bytes no descuadra");
});

test("unir no toca nada con Prettier apagado ni con preserve", async () => {
    const t = `${L}\n${L}\n`;
    assert.equal(await f(t, { prettier: false }), t);
    assert.equal(await f(t, { ajusteDeLineas: "preserve" }), t);
});

test("unir es idempotente y conserva los saltos de Windows", async () => {
    const t = `Respuesta:\n${L}\n${L}\ncorta\nfin.\n\n> [!note]\n> ${L}\n> ${L}\n`;
    const una = await f(t);
    assert.equal(una, `Respuesta:\n${L} ${L} corta fin.\n\n> [!note]\n> ${L} ${L}\n`);
    assert.equal(await f(una), una);
    assert.equal(await f(`${L}\r\n${L}\r\n`), `${L} ${L}\r\n`);
});

test("une aunque la línea siguiente empiece con un número, si es prosa cortada", async () => {
    assert.equal(await f(`${L} (Autor,\n2024) y con ${L}\n`), `${L} (Autor, 2024) y con ${L}\n`);
    assert.equal(await f(`${L} etapa\n8. Después, ${L}\n`), `${L} etapa 8. Después, ${L}\n`);
    assert.equal(unirParrafos(`${L}:\n4. uno\n5. dos\n`), `${L}:\n4. uno\n5. dos\n`, "tras dos puntos parece una lista");
});

test("cortar en el ancho no se come el título de un callout", async () => {
    const t = "> [!tip] Título\n> cuerpo\n";
    const r = await formatear(t, { ajusteDeLineas: "always" });
    assert.ok(r.error && r.error.includes("títulos de los callouts"), r.error);
    assert.equal(r.texto, t);
});

test("usa _ para la cursiva si se pide", async () => {
    assert.equal(await f("Una *cursiva*.\n", { enfasis: "underscore" }), "Una _cursiva_.\n");
});

test("la verificación detecta palabras, enlaces, etiquetas y código alterados", () => {
    assert.deepEqual(verificar("hola mundo\n", "hola\n"), ["las palabras y su orden"]);
    assert.ok(verificar("[[a]]\n", "[a]\n").includes("los [[enlaces]] e ![[incrustaciones]]"));
    assert.ok(verificar("#a b\n", "# a b\n").includes("las #etiquetas"));
    assert.ok(verificar("```\nx  =  1\n```\n", "```\nx = 1\n```\n").includes("los bloques de código"));
    assert.ok(verificar("---\na:  1\n---\n", "---\na: 1\n---\n").includes("el frontmatter"));
    assert.ok(verificar("- [ ] a\n", "- [/] a\n").includes("las casillas de tarea"));
    assert.ok(verificar("```\nx  \n```\n", "```\nx\n```\n").length === 0, "los espacios finales en el código se consienten");
    assert.ok(verificar("Respuesta:\n4. uno\n5. dos\n", "Respuesta: 4. uno 5. dos\n").includes("los saltos de línea dentro de los párrafos"));
});

test("no une las líneas de un párrafo que empiezan con número", async () => {
    // Prettier las uniría para que no parezcan lista; en Obsidian el salto se ve, así que el archivo no se toca.
    const r = await formatear("**Respuesta**:\n4. is flying\n5. isn't coming\n");
    assert.ok(r.error && r.error.includes("saltos de línea"), r.error);
    assert.equal(r.texto, "**Respuesta**:\n4. is flying\n5. isn't coming\n");
});

test("si la verificación falla, devuelve el original", async () => {
    // Con MD018 activa, «#Título» pasa a título: la etiqueta desaparece y se acepta porque la regla lo pide;
    // sin MD018, el mismo texto queda igual.
    const r = await formatear("#Título\n", { reglas: { MD018: true } });
    assert.equal(r.texto, "# Título\n");
});

test("revisar lista también lo que no se corrige solo", () => {
    const problemas = revisar("## Sin título principal\n\nTexto con <b>html</b>.\n");
    assert.ok(problemas.some((p) => p.regla === "MD033" && !p.arreglable));
});

test("un $ que no es fórmula no desordena el énfasis", async () => {
    const t = "| *US$ 45*, *$ 45* | *USD* |\n| --- | --- |\n";
    assert.equal(await f(t), "| *US$ 45*, *$ 45* | *USD* |\n| ---------------- | ----- |\n");
    // `*US$* / *$*` es ambiguo también en Obsidian ($* / *$ cumple sus reglas de fórmula): no se toca.
    const ambiguo = "*USD* / *US$* / *$*\n";
    assert.equal((await formatear(ambiguo)).texto, ambiguo);
    assert.equal(await f("Cuesta *US$ 45*, o *$ 45*; y $x_1$ es fórmula.\n"), "Cuesta *US$ 45*, o *$ 45*; y $x_1$ es fórmula.\n");
});

test("la verificación detecta el énfasis descuadrado", () => {
    assert.ok(verificar("*US$ 45*, *$ 45*\n", "*US$ 45_, _$ 45*\n").some((x) => x.startsWith("la cursiva")));
    assert.deepEqual(verificar("*a* y __b__\n", "_a_ y **b**\n"), [], "cambiar el carácter del énfasis no altera lo que se ve");
});

test("formatear dos veces da lo mismo que una", async () => {
    const t = "1.  Pregunta: What is your name?\n    Respuesta: Jhon.\n2.  Otra\n";
    const una = await f(t, { sangriaConTabulador: true, anchoDeTabulador: 4 });
    assert.equal(await f(una, { sangriaConTabulador: true, anchoDeTabulador: 4 }), una);
});
