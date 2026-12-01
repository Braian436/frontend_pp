import assert from "node:assert/strict";
import { test } from "node:test";
import {
    LIMITE_DNI,
    LIMITE_NOMBRE_PERSONA,
    esDecimalNoNegativo,
    esDocumento,
    esEnteroPositivo,
    esFecha,
    esFechaNoFutura,
    esNombrePersona,
    esPorcentaje,
    esRangoFechas,
    esTelefono,
    limpiarDecimal,
    limpiarDocumento,
    limpiarEntero,
    limpiarNombrePersona,
    limpiarTelefono,
    limpiarTexto,
} from "../src/validacion/campos.js";

test("limpia nombres de personas sin números y con límite", () => {
    assert.equal(limpiarNombrePersona("Juan1 Pérez2"), "Juan Pérez");
    assert.equal(limpiarNombrePersona("José O'Neill-Quiñones"), "José O'Neill-Quiñones");
    assert.equal(limpiarNombrePersona("a".repeat(120)).length, LIMITE_NOMBRE_PERSONA);
    assert.equal(limpiarNombrePersona("Ana María", 5), "Ana M");
});

test("valida nombres de personas", () => {
    assert.equal(esNombrePersona("Ana"), true);
    assert.equal(esNombrePersona("  Ana  "), true);
    assert.equal(esNombrePersona("Ana2"), false);
    assert.equal(esNombrePersona(""), false);
    assert.equal(esNombrePersona("a".repeat(120)), false);
});

test("limpia y valida documentos", () => {
    assert.equal(limpiarDocumento("12.345.678"), "12345678");
    assert.equal(limpiarDocumento("123456789").length, LIMITE_DNI);
    assert.equal(esDocumento("1234567"), true);
    assert.equal(esDocumento("12345678"), true);
    assert.equal(esDocumento("123456"), false);
    assert.equal(esDocumento("123456789"), false);
});

test("limpia y valida teléfonos de 7 a 16 dígitos", () => {
    assert.equal(limpiarTelefono("+54 387 123-4567"), "543871234567");
    assert.equal(esTelefono("3871234567"), true);
    assert.equal(esTelefono("123456"), false);
    assert.equal(esTelefono("12345678901234567"), false);
    assert.equal(esTelefono("387123ABC"), false);
    assert.equal(esTelefono(""), true);
    assert.equal(esTelefono("", { obligatorio: true }), false);
});

test("limpia enteros y valida rango", () => {
    assert.equal(limpiarEntero("12a3"), "123");
    assert.equal(limpiarEntero("1234", 3), "123");
    assert.equal(esEnteroPositivo("5"), true);
    assert.equal(esEnteroPositivo("0"), false);
    assert.equal(esEnteroPositivo("0", { min: 0 }), true);
    assert.equal(esEnteroPositivo("1000", { min: 1, max: 999 }), false);
    assert.equal(esEnteroPositivo("2.5"), false);
});

test("limpia y valida decimales", () => {
    assert.equal(limpiarDecimal("12,345"), "12.34");
    assert.equal(limpiarDecimal("1.2.3"), "1.23");
    assert.equal(limpiarDecimal("abc"), "");
    assert.equal(esDecimalNoNegativo("0"), true);
    assert.equal(esDecimalNoNegativo("12.5"), true);
    assert.equal(esDecimalNoNegativo("-1"), false);
    assert.equal(esDecimalNoNegativo("12.345"), false);
    assert.equal(esDecimalNoNegativo(""), false);
    assert.equal(esDecimalNoNegativo("", { permitirVacio: true }), true);
});

test("valida porcentajes entre 0 y 100", () => {
    assert.equal(esPorcentaje("0"), true);
    assert.equal(esPorcentaje("100"), true);
    assert.equal(esPorcentaje("100.01"), false);
    assert.equal(esPorcentaje("-1"), false);
});

test("valida fechas y rangos", () => {
    assert.equal(esFecha("2026-02-28"), true);
    assert.equal(esFecha("2026-02-30"), false);
    assert.equal(esFecha("28/02/2026"), false);
    assert.equal(esFechaNoFutura("2000-01-01"), true);
    assert.equal(esFechaNoFutura("2999-01-01"), false);
    assert.equal(esRangoFechas("2026-01-01", "2026-01-31"), true);
    assert.equal(esRangoFechas("2026-02-01", "2026-01-31"), false);
});

test("recorta textos al máximo indicado", () => {
    assert.equal(limpiarTexto("abcdef", 3), "abc");
    assert.equal(limpiarTexto(null, 3), "");
});
