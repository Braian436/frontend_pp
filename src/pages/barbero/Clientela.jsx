import { useEffect, useState } from "react";

import { useAuth } from "../../auth/useAuth.js";
import PageHeader from "../../components/pageLayout/PageHeader.jsx";
import PageSection from "../../components/pageLayout/PageSection.jsx";
import PageShell from "../../components/pageLayout/PageShell.jsx";
import { IMAGENES } from "../../datos.js";
import { obtenerClientela } from "./barberoApi.js";
import styles from "./Clientela.module.css";

const fechaCorta = (iso) => {
    if (!iso) return "";
    const [anio, mes, dia] = String(iso).split("-");
    return dia && mes && anio ? `${dia}/${mes}/${anio}` : iso;
};

export default function Clientela() {
    const { idEmpleado, rol } = useAuth();
    const esAdmin = rol === "Administrador";
    const [filas, setFilas] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!idEmpleado) return undefined;

        const controller = new AbortController();
        const cargar = async () => {
            setCargando(true);
            setError("");
            try {
                const datos = await obtenerClientela({
                    empleado: idEmpleado,
                    signal: controller.signal,
                });
                if (!controller.signal.aborted) setFilas(datos);
            } catch (fallo) {
                if (fallo.name !== "AbortError") setError(fallo.message);
            } finally {
                if (!controller.signal.aborted) setCargando(false);
            }
        };

        void cargar();
        return () => controller.abort();
    }, [idEmpleado]);

    return (
        <PageShell
            header={
                <PageHeader
                    eyebrow={esAdmin ? "PANEL DE ADMINISTRACIÓN" : "PANEL DEL BARBERO"}
                    title="CLIENTELA"
                    description="Historial de clientes atendidos, con fecha, hora y servicio realizado."
                    image={IMAGENES[esAdmin ? "admin" : "barbero"].clientela}
                />
            }
        >
            <PageSection
                title="Historial de clientes"
                description="Turnos y servicios express finalizados."
                aside={!cargando && !error ? `${filas.length} registros` : undefined}
            >
                {!idEmpleado && (
                    <p className="mb-0 text-secondary">
                        Tu usuario no tiene un barbero vinculado.
                    </p>
                )}
                {idEmpleado && cargando && (
                    <p className="mb-0 text-secondary">Cargando historial...</p>
                )}
                {!cargando && error && <p className="mb-0 text-danger" role="alert">{error}</p>}
                {idEmpleado && !cargando && !error && filas.length === 0 && (
                    <p className="mb-0 text-secondary">
                        Todavía no hay clientes atendidos para mostrar.
                    </p>
                )}
                {idEmpleado && !cargando && !error && filas.length > 0 && (
                    <div className="table-responsive">
                        <table className={`table mb-0 ${styles.tabla}`}>
                            <thead>
                                <tr>
                                    <th>Fecha</th>
                                    <th>Hora</th>
                                    <th>Cliente</th>
                                    <th>Servicio</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filas.map((fila) => (
                                    <tr key={fila.id}>
                                        <td>{fechaCorta(fila.fecha)}</td>
                                        <td>{fila.hora}</td>
                                        <td>{fila.cliente}</td>
                                        <td>{fila.servicio}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </PageSection>
        </PageShell>
    );
}
