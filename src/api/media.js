const API_URL = (
    import.meta.env?.VITE_API_URL || "http://localhost:8000/api"
).replace(/\/+$/, "");

export const ORIGEN_API = API_URL.replace(/\/api$/, "");

/**
 * Convierte la ruta relativa que devuelve el backend (ej. /media/productos/x.jpg)
 * en una URL absoluta para poder mostrarla desde el frontend.
 */
export const urlArchivo = (valor) => {
    if (!valor) return "";
    const texto = String(valor);
    if (/^(https?:|blob:|data:)/i.test(texto)) return texto;
    return `${ORIGEN_API}${texto.startsWith("/") ? "" : "/"}${texto}`;
};
