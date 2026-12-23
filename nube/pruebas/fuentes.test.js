// npm test (desde nube/). Las páginas de prueba imitan la forma de la agenda oficial.
import { test } from "node:test";
import assert from "node:assert/strict";
import { leerAgenda, leerAgendaEntera, problemaAgenda } from "../fuentes.js";

const show = ([dia, ciudad, link = "https://entradas.example/show"]) =>
  `<h3>${dia}</h3><h4>${ciudad}</h4><p>20:30hs - Teatro</p><a href="${link}">Tickets</a><a href="https://maps.example/x">Mapa</a>`;
const pagina = (...partes) => partes.map((p) => (typeof p === "string" ? `<h2>${p}</h2>` : show(p))).join("\n");
const fechas = (html, hoy) => leerAgenda(html, hoy).map((e) => e.fecha);

const MADRID = ["24 May.", "Madrid", "https://entradas.example/lucho-mellera-en-madrid-2027"];
const GIRA = [
  ["25 Feb.", "Lima - **Agotado**"], ["26 Feb.", "Lima"], ["27 Feb.", "Lima"], ["28 Feb.", "Lima"],
  ["11 Abr.", "Santiago de Chile"], ["23 Abr.", "Bahía Blanca", "https://entradas.example/evento.php?idEvento=1204"],
  ["24 Abr.", "Bahía Blanca"], MADRID, ["20 Ago.", "Bogotá"],
];
const GIRA_2027 = ["2027-02-25", "2027-02-26", "2027-02-27", "2027-02-28", "2027-04-11", "2027-04-23", "2027-04-24", "2027-05-24", "2027-08-20"];

test("la gira de 2027 sin año se lee igual en diciembre y en enero", () => {
  assert.deepEqual(fechas(pagina(...GIRA), "2026-12-23"), GIRA_2027);
  assert.deepEqual(fechas(pagina(...GIRA), "2027-01-01"), GIRA_2027);
});

test("a mitad de gira, lo que ya pasó no vuelve como del año siguiente", () => {
  assert.deepEqual(fechas(pagina(...GIRA), "2027-04-24"), GIRA_2027.slice(6));
  assert.deepEqual(fechas(pagina(...GIRA), "2027-08-21"), []);
});

test("los shows recién pasados que siguen arriba no resucitan", () => {
  const html = pagina(["21 Nov.", "Neuquén"], ["12 Dic.", "Rosario"], ...GIRA);
  assert.deepEqual(fechas(html, "2026-12-23"), GIRA_2027);
  assert.deepEqual(fechas(html, "2027-01-05"), GIRA_2027);
  // sin cambio de año en el medio, el link de 2027 no arrastra al que pasó en mayo de 2026
  const mayo = pagina(["20 May.", "Rosario"], ["24 Ago.", "Madrid", MADRID[2]]);
  assert.deepEqual(fechas(mayo, "2026-06-01"), ["2027-08-24"]);
});

test("un show recién pasado solo, sin links con año, tampoco", () => {
  assert.deepEqual(fechas(pagina(["12 Dic.", "Rosario"]), "2026-12-23"), []);
  assert.deepEqual(fechas(pagina(["28 Dic.", "Rosario"]), "2027-01-02"), []);
  assert.deepEqual(fechas(pagina(["28 Dic.", "Rosario"], ["25 Feb.", "Lima"]), "2027-01-02"), ["2027-02-25"]);
});

test("una fecha de fin de 2027 anunciada después de otras de 2027 se conserva", () => {
  assert.deepEqual(fechas(pagina(MADRID, ["20 Nov.", "Rosario"]), "2026-12-23"), ["2027-05-24", "2027-11-20"]);
});

test("solo cuenta el año suelto en la ruta del link de entradas", () => {
  for (const link of ["https://e.example/show?id=2027", "https://e.example/show-120273", "https://e.example/2027/01/show", "https://e.example/gira-2026-2027", "https://e.example/show-2031"])
    assert.deepEqual(fechas(pagina(["24 May.", "Madrid", link]), "2026-12-23"), [], link);
});

test("el año como título manda", () => {
  assert.deepEqual(fechas(pagina("2026", ["28 Dic.", "Rosario"], "2027", ["25 Feb.", "Lima"]), "2026-12-23"), ["2026-12-28", "2027-02-25"]);
});

test("salud: marca cuando hay fechas y se descartan todas, o cuando no hay ninguna", () => {
  const hoy = "2026-12-23", mira = (html) => problemaAgenda(leerAgendaEntera(html, hoy), hoy);
  assert.equal(mira(pagina(...GIRA)), "");
  assert.match(mira(pagina(...GIRA.filter((g) => g !== MADRID))), /tiene 8 fechas pero las descarté todas/);
  assert.match(mira("<p>Próximamente</p>"), /no encontré fechas/);
});
