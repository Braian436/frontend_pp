import { api, solicitar } from "./productosApi.js";

async function mensajeDesdeBlob(blob) {
    try {
        const texto = await blob.text();
        const datos = JSON.parse(texto);
        return (
            datos?.detail ||
            datos?.error?.detail ||
            datos?.hasta?.[0] ||
            datos?.desde?.[0] ||
            "No se pudo generar el PDF."
        );
    } catch {
        return "No se pudo generar el PDF.";
    }
}

export const consultarInformeApi = (params, signal) =>
    solicitar(api.get("/informes/", { params, signal }));

export const descargarInformePdfApi = async (params) => {
    try {
        const respuesta = await api.get("/informes/pdf/", {
            params,
            responseType: "blob",
            timeout: 60000,
        });
        const disposicion =
            respuesta.headers?.["content-disposition"] ?? "";
        const coincidencia = /filename="?([^";]+)"?/i.exec(disposicion);
        return {
            blob: respuesta.data,
            filename: coincidencia?.[1] ?? "informe.pdf",
        };
    } catch (fallo) {
        const datos = fallo.response?.data;
        if (datos instanceof Blob) {
            throw new Error(await mensajeDesdeBlob(datos), { cause: fallo });
        }
        throw fallo;
    }
};
