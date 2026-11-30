import { useEffect, useState } from "react";

import { useAuth } from "../../auth/useAuth.js";
import CardServicio from "../../components/cardServicio/CardServicio.jsx";
import PageHeader from "../../components/pageLayout/PageHeader.jsx";
import PageSection from "../../components/pageLayout/PageSection.jsx";
import PageShell from "../../components/pageLayout/PageShell.jsx";
import { IMAGENES } from "../../datos.js";
import { listarServiciosBarbero } from "./barberoApi.js";

export default function ServiciosBarbero() {
    const { idEmpleado, comision } = useAuth();
    const [servicios, setServicios] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!idEmpleado) return undefined;

        const controller = new AbortController();
        const cargar = async () => {
            setCargando(true);
            setError("");
            try {
                const datos = await listarServiciosBarbero({
                    empleado: idEmpleado,
                    signal: controller.signal,
                });
                if (!controller.signal.aborted) setServicios(datos);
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
                    eyebrow="PANEL DEL BARBERO"
                    title="MIS SERVICIOS"
                    description="Servicios que realizás y lo que recibís por cada uno."
                    image={IMAGENES.barbero.servicios}
                />
            }
        >
            <PageSection
                title="Servicios que prestás"
                description={
                    comision > 0
                        ? `Tu comisión asignada es del ${comision.toLocaleString("es-AR")}%.`
                        : "Consultá con el administrador si no ves tu comisión."
                }
            >
                {!idEmpleado && (
                    <p className="mb-0 text-secondary">
                        Tu usuario no tiene un barbero vinculado.
                    </p>
                )}
                {idEmpleado && cargando && <p className="mb-0 text-secondary">Cargando servicios...</p>}
                {!cargando && error && <p className="mb-0 text-danger" role="alert">{error}</p>}
                {idEmpleado && !cargando && !error && servicios.length === 0 && (
                    <p className="mb-0 text-secondary">No tenés servicios asignados.</p>
                )}
                {idEmpleado && !cargando && !error && servicios.length > 0 && (
                    <div className="row g-4">
                        {servicios.map((servicio) => (
                            <div className="col-12 col-md-6" key={servicio.id_servicio}>
                                <CardServicio
                                    className="h-100"
                                    nombre={servicio.nombre}
                                    descripcion={servicio.descripcion}
                                    precio={servicio.precio}
                                    foto={servicio.foto}
                                    comision={comision}
                                />
                            </div>
                        ))}
                    </div>
                )}
            </PageSection>
        </PageShell>
    );
}
