import { useCallback, useEffect, useState } from "react";
import { LuDownload, LuSearch } from "react-icons/lu";

import {
    consultarInformeApi,
    descargarInformePdfApi,
} from "../../api/informesApi.js";
import PageHeader from "../../components/pageLayout/PageHeader.jsx";
import PageShell from "../../components/pageLayout/PageShell.jsx";
import PageState from "../../components/pageLayout/PageState.jsx";
import { IMAGENES } from "../../datos.js";
import styles from "./Informes.module.css";

const TIPOS = [
    { value: "ventas", label: "Ventas" },
    { value: "caja", label: "Movimientos de caja" },
    { value: "inventario", label: "Movimientos de inventario" },
    { value: "asistencia", label: "Asistencia" },
    { value: "liquidaciones", label: "Liquidaciones" },
];

const METODOS = [
    { value: "todos", label: "Todos" },
    { value: "efectivo", label: "Efectivo" },
    { value: "transferencia", label: "Transferencia" },
];

const aISO = (fecha) => {
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");
    return `${fecha.getFullYear()}-${mes}-${dia}`;
};

const fechaHoy = () => aISO(new Date());
const fechaHaceTreintaDias = () => {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() - 29);
    return aISO(fecha);
};

const validarFiltros = (desde, hasta) => {
    if (!desde || !hasta) return "Seleccioná ambas fechas.";
    if (hasta < desde) {
        return "La fecha final no puede ser anterior a la inicial.";
    }
    return "";
};

export default function Informes() {
    const [tipo, setTipo] = useState("ventas");
    const [desde, setDesde] = useState(fechaHaceTreintaDias);
    const [hasta, setHasta] = useState(fechaHoy);
    const [metodo, setMetodo] = useState("todos");
    const [informe, setInforme] = useState(null);
    const [cargando, setCargando] = useState(false);
    const [exportando, setExportando] = useState(false);
    const [error, setError] = useState("");

    const usaMetodo = tipo === "ventas" || tipo === "caja";

    const consultar = useCallback(async (signal) => {
        const problema = validarFiltros(desde, hasta);
        if (problema) {
            setError(problema);
            return;
        }
        setCargando(true);
        setError("");
        try {
            const datos = await consultarInformeApi(
                {
                    tipo,
                    desde,
                    hasta,
                    metodo_pago: usaMetodo ? metodo : "todos",
                },
                signal,
            );
            if (!signal?.aborted) setInforme(datos);
        } catch (fallo) {
            if (fallo.name !== "AbortError") setError(fallo.message);
        } finally {
            if (!signal?.aborted) setCargando(false);
        }
    }, [tipo, desde, hasta, metodo, usaMetodo]);

    useEffect(() => {
        const controller = new AbortController();
        const id = window.setTimeout(() => consultar(controller.signal), 0);
        return () => {
            controller.abort();
            window.clearTimeout(id);
        };
        // Solo al montar: la consulta manual usa el botón.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const exportar = async () => {
        const problema = validarFiltros(desde, hasta);
        if (problema) {
            setError(problema);
            return;
        }
        setExportando(true);
        setError("");
        try {
            const { blob, filename } = await descargarInformePdfApi({
                tipo,
                desde,
                hasta,
                metodo_pago: usaMetodo ? metodo : "todos",
            });
            const url = URL.createObjectURL(blob);
            const enlace = document.createElement("a");
            enlace.href = url;
            enlace.download = filename;
            document.body.appendChild(enlace);
            enlace.click();
            enlace.remove();
            URL.revokeObjectURL(url);
        } catch (fallo) {
            setError(fallo.message);
        } finally {
            setExportando(false);
        }
    };

    return (
        <PageShell
            className={styles.pagina}
            header={
                <PageHeader
                    eyebrow="— PANEL DE ADMINISTRACIÓN"
                    title="Informes"
                    description="Consultá y exportá la información de la barbería por período."
                    image={IMAGENES.admin.compras}
                />
            }
        >
            <div className={styles.filtros}>
                <div className={styles.campo}>
                    <label htmlFor="informe-tipo">Informe</label>
                    <select
                        id="informe-tipo"
                        value={tipo}
                        onChange={(evento) => {
                            setTipo(evento.target.value);
                            setMetodo("todos");
                            setInforme(null);
                            setError("");
                        }}
                    >
                        {TIPOS.map((opcion) => (
                            <option key={opcion.value} value={opcion.value}>
                                {opcion.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div className={styles.campo}>
                    <label htmlFor="informe-desde">Desde</label>
                    <input
                        id="informe-desde"
                        type="date"
                        value={desde}
                        max={hasta || undefined}
                        onChange={(evento) => setDesde(evento.target.value)}
                    />
                </div>

                <div className={styles.campo}>
                    <label htmlFor="informe-hasta">Hasta</label>
                    <input
                        id="informe-hasta"
                        type="date"
                        value={hasta}
                        min={desde || undefined}
                        onChange={(evento) => setHasta(evento.target.value)}
                    />
                </div>

                {usaMetodo && (
                    <div className={styles.campo}>
                        <label htmlFor="informe-metodo">Método de pago</label>
                        <select
                            id="informe-metodo"
                            value={metodo}
                            onChange={(evento) => setMetodo(evento.target.value)}
                        >
                            {METODOS.map((opcion) => (
                                <option key={opcion.value} value={opcion.value}>
                                    {opcion.label}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                <div className={styles.acciones}>
                    <button
                        type="button"
                        className={styles.botonPrimario}
                        onClick={() => consultar()}
                        disabled={cargando}
                    >
                        <LuSearch aria-hidden="true" />
                        {cargando ? "Consultando..." : "Consultar"}
                    </button>
                    <button
                        type="button"
                        className={styles.botonSecundario}
                        onClick={exportar}
                        disabled={exportando || cargando}
                    >
                        <LuDownload aria-hidden="true" />
                        {exportando ? "Generando PDF..." : "Exportar PDF"}
                    </button>
                </div>
            </div>

            {error && <PageState tipo="error" mensaje={error} />}
            {cargando && <PageState tipo="loading" mensaje="Generando informe..." />}

            {!cargando && informe && (
                <>
                    <div className={styles.resumen}>
                        {informe.resumen.map((item) => (
                            <div className={styles.tarjetaResumen} key={item.label}>
                                <span>{item.label}</span>
                                <strong>{item.value}</strong>
                            </div>
                        ))}
                    </div>

                    <div className={styles.panel}>
                        <div className={styles.panelCabecera}>
                            <h2>{informe.titulo}</h2>
                            <span>{informe.total_filas} registros</span>
                        </div>

                        {informe.filas.length === 0 ? (
                            <p className={styles.vacio}>
                                No hay registros para el período seleccionado.
                            </p>
                        ) : (
                            <div className="table-responsive">
                                <table className={`table mb-0 ${styles.tabla}`}>
                                    <thead>
                                        <tr>
                                            {informe.columnas.map((columna) => (
                                                <th key={columna.key}>{columna.label}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {informe.filas.map((fila, indice) => (
                                            <tr key={indice}>
                                                {informe.columnas.map((columna) => (
                                                    <td key={columna.key}>
                                                        {fila[columna.key] ?? "—"}
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </>
            )}
        </PageShell>
    );
}
