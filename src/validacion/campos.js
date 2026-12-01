export const LIMITE_NOMBRE_PERSONA = 99;
export const LIMITE_DNI = 8;
export const MIN_TELEFONO = 7;
export const MAX_TELEFONO = 16;
export const MAX_DECIMALES = 2;
export const LIMITE_ENTEROS = 12;

export const MENSAJES = {
    nombre: "Completá el nombre sin números.",
    apellido: "Completá el apellido sin números.",
    dni: "Ingresá 7 u 8 números sin puntos.",
    telefono: "Ingresá un teléfono de entre 7 y 16 dígitos.",
    telefonoOpcional: "El teléfono debe tener entre 7 y 16 dígitos.",
    fecha: "Ingresá una fecha válida.",
    fechaFutura: "La fecha no puede ser posterior a hoy.",
    rangoFechas: "La fecha fin debe ser igual o posterior a la fecha inicio.",
    entero: "Ingresá un número entero válido.",
    enteroPositivo: "Ingresá un número entero mayor a cero.",
    decimal: "Ingresá un número válido.",
    decimalNoNegativo: "El importe no puede ser negativo.",
    porcentaje: "Ingresá un porcentaje entre 0 y 100.",
    montoMayorCero: "Ingresá un monto mayor a cero.",
    montoRecibido: "El monto recibido debe ser igual o mayor al total.",
};

const fechaLocal = (fecha) =>
    `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}-${String(fecha.getDate()).padStart(2, "0")}`;

/** Quita números y recorta el texto para nombres de personas. */
export const limpiarNombrePersona = (valor, max = LIMITE_NOMBRE_PERSONA) =>
    String(valor ?? "")
        .replace(/\d/g, "")
        .slice(0, max);

/** Deja solo números y recorta el documento. */
export const limpiarDocumento = (valor) =>
    String(valor ?? "")
        .replace(/\D/g, "")
        .slice(0, LIMITE_DNI);

/** Deja solo números y recorta el teléfono. */
export const limpiarTelefono = (valor, max = MAX_TELEFONO) =>
    String(valor ?? "")
        .replace(/\D/g, "")
        .slice(0, max);

/** Deja solo números y recorta un entero. */
export const limpiarEntero = (valor, max = LIMITE_ENTEROS) =>
    String(valor ?? "")
        .replace(/\D/g, "")
        .slice(0, max);

/** Normaliza separadores y limita la cantidad de decimales. */
export const limpiarDecimal = (valor, maxDecimals = MAX_DECIMALES) => {
    let texto = String(valor ?? "")
        .replace(/,/g, ".")
        .replace(/[^\d.]/g, "");

    const partes = texto.split(".");
    if (partes.length > 1) {
        texto = `${partes.shift()}.${partes.join("")}`;
    }

    const [entero = "", decimales] = texto.split(".");
    const enteroLimpio = entero.slice(0, LIMITE_ENTEROS);
    if (decimales === undefined) return enteroLimpio;
    return `${enteroLimpio}.${decimales.slice(0, maxDecimals)}`;
};

export const limpiarTexto = (valor, max = 255) =>
    String(valor ?? "").slice(0, max);

export const esNombrePersona = (valor, max = LIMITE_NOMBRE_PERSONA) => {
    const texto = String(valor ?? "").trim();
    return texto.length > 0 && texto.length <= max && !/\d/.test(texto);
};

export const esDocumento = (valor) => /^\d{7,8}$/.test(String(valor ?? "").trim());

/** El teléfono es opcional salvo que se indique lo contrario. */
export const esTelefono = (valor, { obligatorio = false } = {}) => {
    const texto = String(valor ?? "").trim();
    if (texto === "") return !obligatorio;
    return /^\d+$/.test(texto) && texto.length >= MIN_TELEFONO && texto.length <= MAX_TELEFONO;
};

export const esEnteroPositivo = (valor, { min = 1, max = 999999 } = {}) => {
    const texto = String(valor ?? "").trim();
    if (!/^\d+$/.test(texto)) return false;
    const numero = Number(texto);
    return Number.isSafeInteger(numero) && numero >= min && numero <= max;
};

export const esDecimalNoNegativo = (
    valor,
    { permitirVacio = false, maxDecimals = MAX_DECIMALES } = {},
) => {
    const texto = String(valor ?? "").trim();
    if (texto === "") return permitirVacio;
    if (!/^\d+(\.\d+)?$/.test(texto)) return false;
    const [, decimales = ""] = texto.split(".");
    const numero = Number(texto);
    return decimales.length <= maxDecimals && Number.isFinite(numero) && numero >= 0;
};

export const esPorcentaje = (valor) =>
    esDecimalNoNegativo(valor) && Number(valor) <= 100;

export const esFecha = (valor) => {
    const texto = String(valor ?? "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
    const fecha = new Date(`${texto}T00:00:00`);
    return !Number.isNaN(fecha.getTime()) && fechaLocal(fecha) === texto;
};

export const esFechaNoFutura = (valor) =>
    esFecha(valor) && String(valor).trim() <= fechaLocal(new Date());

export const esRangoFechas = (inicio, fin) =>
    esFecha(inicio) && esFecha(fin) && String(inicio) <= String(fin);
