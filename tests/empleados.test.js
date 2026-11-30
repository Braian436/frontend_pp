import assert from "node:assert/strict";
import { test } from "node:test";
import {
    LIMITE_DNI_EMPLEADO,
    LIMITE_NOMBRE_EMPLEADO,
    esDniValido,
    esNombreValido,
    esTelefonoValido,
    limpiarDniEmpleado,
    limpiarNombreEmpleado,
} from "../src/pages/administrador/adminCrudHelpers.js";

test("quita números del nombre y del apellido", () => {
    assert.equal(limpiarNombreEmpleado("Juan1 Pérez2"), "Juan Pérez");
    assert.equal(limpiarNombreEmpleado("Ana 3 María"), "Ana  María");
});

test("conserva acentos, ñ, espacios, guiones y apóstrofos", () => {
    assert.equal(
        limpiarNombreEmpleado("José María O'Neill-Quiñones"),
        "José María O'Neill-Quiñones",
    );
});

test("limita nombre y apellido a 99 caracteres", () => {
    const textoLargo = "a".repeat(120);

    assert.equal(LIMITE_NOMBRE_EMPLEADO, 99);
    assert.equal(limpiarNombreEmpleado(textoLargo).length, 99);
});

test("limpia el DNI y lo limita a 8 dígitos", () => {
    assert.equal(LIMITE_DNI_EMPLEADO, 8);
    assert.equal(limpiarDniEmpleado("30.123.456"), "30123456");
    assert.equal(limpiarDniEmpleado("abc12345678"), "12345678");
});

test("valida nombre y apellido sin números y dentro del límite", () => {
    assert.equal(esNombreValido("José Muñoz"), true);
    assert.equal(esNombreValido("Juan1"), false);
    assert.equal(esNombreValido(""), false);
    assert.equal(esNombreValido("a".repeat(100)), false);
});

test("valida DNI de 7 u 8 dígitos", () => {
    assert.equal(esDniValido("30123456"), true);
    assert.equal(esDniValido("3012345"), true);
    assert.equal(esDniValido("30.123.456"), false);
    assert.equal(esDniValido("123456789"), false);
});

test("valida teléfono opcional entre 7 y 16 dígitos", () => {
    assert.equal(esTelefonoValido(""), true);
    assert.equal(esTelefonoValido("3871234567"), true);
    assert.equal(esTelefonoValido("123456"), false);
    assert.equal(esTelefonoValido("387-123-4567"), false);
});
