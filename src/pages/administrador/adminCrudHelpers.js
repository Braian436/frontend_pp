import { urlArchivo } from "../../api/media.js";
import {
    LIMITE_DNI,
    LIMITE_NOMBRE_PERSONA,
    esDocumento,
    esNombrePersona,
    esTelefono,
    limpiarDocumento,
    limpiarNombrePersona,
} from "../../validacion/campos.js";

export const extraerFilas = (data, clave) => {
    if (Array.isArray(data)) return data;
    for (const key of [clave, "results", "data", "items"]) {
        if (Array.isArray(data?.[key])) return data[key];
    }
    return data && typeof data === "object" ? [data] : [];
};

export const obtenerId = (item) =>
    String(item?.id ?? item?.id_liquidacion ?? item?.id_servicio ?? item?.id_empleado ?? item?.pk ?? item?.uuid ?? "");

export const rutaDetalle = (endpoint, id) => `${endpoint.replace(/\/$/, "")}/${String(id).replace(/^\//, "").replace(/\/$/, "")}/`;

export const obtenerTexto = (item, claves, fallback = "") => {
    for (const clave of claves) {
        if (item?.[clave] !== undefined && item?.[clave] !== null && item[clave] !== "") return item[clave];
    }
    return fallback;
};

export const validarCatalogo = (item) => {
    const nombre = item?.nombre ?? item?.name ?? "";
    const precio = item?.precio ?? item?.price;
    return String(nombre).trim() && (precio === undefined || precio === "" || (Number(precio) >= 0 && Number.isFinite(Number(precio))))
        ? ""
        : "Completá el nombre y un precio válido.";
};

export const LIMITE_NOMBRE_EMPLEADO = LIMITE_NOMBRE_PERSONA;
export const LIMITE_DNI_EMPLEADO = LIMITE_DNI;

/** Quita números y recorta el texto para nombre y apellido del empleado. */
export const limpiarNombreEmpleado = (valor) =>
    limpiarNombrePersona(valor, LIMITE_NOMBRE_EMPLEADO);

/** Deja solo números y recorta el DNI a 8 caracteres. */
export const limpiarDniEmpleado = (valor) => limpiarDocumento(valor);

export const esNombreValido = (valor) =>
    esNombrePersona(valor, LIMITE_NOMBRE_EMPLEADO);

export const esDniValido = (valor) => esDocumento(valor);

/** El teléfono es opcional: vacío es neutro, si se completa debe tener 7 a 16 dígitos. */
export const esTelefonoValido = (valor) => esTelefono(valor);

export const validarCuentaEmpleado = (datos, tieneCuenta = false) => {
    const usuario = datos.usuario?.trim() ?? "";
    const contrasena = datos.contrasena ?? "";
    const grupo = datos.grupoUsuario?.trim() ?? "";

    if (tieneCuenta) return "";

    const tieneUsuario = Boolean(usuario);
    const tieneContrasena = Boolean(contrasena);

    if (tieneUsuario !== tieneContrasena) {
        return "Completá usuario y contraseña, o dejá ambos vacíos.";
    }
    if (tieneUsuario && !grupo) {
        return "Seleccioná un grupo para crear la cuenta.";
    }
    return "";
};

export const construirEmpleado = (datos) => {
    const payload = {
        nombre: datos.nombre?.trim(),
        apellido: datos.apellido?.trim(),
        dni: datos.dni?.trim(),
        telefono: datos.telefono?.trim() ?? "",
        porcentaje_comision: Number(datos.comision),
        estado: datos.estado || "activo",
    };
    if (datos.foto && !String(datos.foto).startsWith("data:")) {
        payload.foto_empleado = datos.foto;
    }

    const usuario = datos.usuario?.trim();
    const grupo = datos.grupoUsuario?.trim();
    if (usuario) payload.usuario = usuario;
    if (datos.contrasena) payload.contrasena = datos.contrasena;
    if (grupo) payload.grupo_usuario = grupo;

    return Object.fromEntries(
        Object.entries(payload).filter(([, value]) => value !== undefined && value !== null),
    );
};

export const construirProducto = (datos) => ({
    nombre: datos.nombre?.trim(),
    descripcion: datos.descripcion?.trim() ?? "",
    stock_actual: Number(datos.stock_actual),
    stock_minimo: datos.stock_minimo === "" || datos.stock_minimo == null ? null : Number(datos.stock_minimo),
    precio_venta: datos.precio_venta === "" || datos.precio_venta == null ? null : Number(datos.precio_venta),
    estado: datos.estado === "true" || datos.estado === true,
    id_marca: Number(datos.id_marca),
    id_categoria: Number(datos.id_categoria),
    id_descuento: Number(datos.id_descuento),
});

export const construirServicio = (datos) => ({
    nombre: datos.nombre?.trim(),
    descripcion: datos.descripcion?.trim() ?? "",
    precio: Number(datos.precio),
    estado: datos.estado === "true" || datos.estado === true,
});

/**
 * Arma un FormData con los campos del payload y, si corresponde, el archivo
 * de imagen. `quitar` envía el campo vacío para eliminar la foto existente.
 */
export const construirFormData = (payload, { archivo, campo, quitar } = {}) => {
    const formData = new FormData();
    Object.entries(payload).forEach(([clave, valor]) => {
        if (valor === undefined) return;
        formData.append(clave, valor === null ? "" : valor);
    });
    if (campo) {
        if (quitar) formData.append(campo, "");
        else if (archivo) formData.append(campo, archivo);
    }
    return formData;
};

export const formatearPorcentaje = (valor) => {
    const numero = Number(valor) || 0;
    if (numero <= 0) return "Sin descuento";
    const porcentaje = numero > 1 ? numero : numero * 100;
    return `${porcentaje.toLocaleString("es-AR")}%`;
};

export const normalizarActivo = (valor) =>
    valor === true || valor === "true" || valor === 1 || valor === "1";

const textoObjeto = (valor) => {
    if (typeof valor === "string" || typeof valor === "number") return String(valor);
    if (Array.isArray(valor)) return String(valor[0]?.name ?? valor[0]?.nombre ?? valor[0] ?? "");
    if (valor && typeof valor === "object") return String(valor.name ?? valor.nombre ?? valor.username ?? "");
    return "";
};

export const normalizarEmpleado = (empleado) => {
    const usuario = empleado?.user ?? empleado?.usuario ?? {};
    const nombre = textoObjeto(empleado?.nombre ?? empleado?.first_name ?? usuario?.first_name);
    const apellido = textoObjeto(empleado?.apellido ?? empleado?.last_name ?? usuario?.last_name);
    const nombreCompleto = textoObjeto(empleado?.nombre_completo ?? empleado?.name);
    const cuenta = empleado?.cuenta;
    const usuarioCuenta = textoObjeto(cuenta?.usuario);
    const grupoUsuario = textoObjeto(cuenta?.grupo);
    const activo = empleado?.is_active;
    const estado = empleado?.estado ?? empleado?.status ??
        (typeof activo === "boolean" ? (activo ? "activo" : "inactivo") : "activo");
    return {
        id: obtenerId(empleado),
        nombre: nombre || nombreCompleto || "Empleado",
        apellido,
        dni: textoObjeto(empleado?.dni ?? empleado?.documento ?? usuario?.dni),
        telefono: textoObjeto(empleado?.telefono ?? usuario?.telefono),
        estado: String(estado).toLowerCase(),
        comision: Number(empleado?.porcentaje_comision ?? empleado?.comision ?? empleado?.commission ?? 15),
        fechaAlta: textoObjeto(empleado?.fechaAlta ?? empleado?.fecha_alta ?? empleado?.date_joined) || "Automática al crear",
        foto: urlArchivo(textoObjeto(empleado?.foto_empleado ?? empleado?.foto ?? empleado?.photo ?? empleado?.imagen)),
        usuario: usuarioCuenta,
        grupoUsuario,
        tieneCuenta: Boolean(cuenta),
    };
};
