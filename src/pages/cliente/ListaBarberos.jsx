import { useState, useEffect } from "react";
import CardBarbero from "../../components/cardBarbero/CardBarbero";
import { apiRequest } from "../../api/apiRequest.js";
import fondo from "../../assets/imagen_fondo.png";
import styles from "./ListaBarberos.module.css";

const filas = (data) => (Array.isArray(data) ? data : data?.results ?? []);

export default function ListaBarberos() {
    const request = apiRequest;
    const [barberos, setBarberos] = useState([]);
    const [servicios, setServicios] = useState([]);
    const [asignaciones, setAsignaciones] = useState([]);
    const [servicioSeleccionado, setServicioSeleccionado] = useState("todos");
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        const cargar = async () => {
            try {
                const [dataBarberos, dataServicios, dataAsignaciones] = await Promise.all([
                    request("/barberos/", { signal: controller.signal }),
                    request("/servicios/", { signal: controller.signal }).catch(() => []),
                    request("/empleados-servicios/", { signal: controller.signal }).catch(() => []),
                ]);
                setBarberos(filas(dataBarberos));
                setServicios(filas(dataServicios));
                setAsignaciones(filas(dataAsignaciones));
            } catch (fallo) {
                if (fallo.name !== "AbortError") setError(fallo.message);
            } finally {
                if (!controller.signal.aborted) setCargando(false);
            }
        };

        cargar();
        return () => controller.abort();
    }, [request]);

    const barberosFiltrados = servicioSeleccionado === "todos"
        ? barberos
        : barberos.filter((barbero) => asignaciones.some(
            (asignacion) =>
                String(asignacion.id_empleado) === String(barbero.id_empleado) &&
                String(asignacion.id_servicio) === String(servicioSeleccionado)
        ));

    return (
        <section className={styles.seccion} style={{ "--fondo-barberos": `url(${fondo})` }}>
            <div className={`container ${styles.contenedor}`}>
                <header className={styles.encabezado}>
                    <p className={styles.etiqueta}>REGISTRAR TURNO</p>
                    <h1 className={styles.titulo}>Elegí a tu barbero</h1>
                    <p className={styles.descripcion}>Seleccioná un profesional para ver sus horarios disponibles.</p>
                </header>

                {!cargando && !error && servicios.length > 0 && (
                    <div className={styles.filtrosServicios} role="group" aria-label="Filtrar barberos por servicio">
                        <button
                            type="button"
                            className={`btn ${styles.botonFiltro} ${servicioSeleccionado === "todos" ? styles.botonFiltroActivo : ""}`}
                            aria-pressed={servicioSeleccionado === "todos"}
                            onClick={() => setServicioSeleccionado("todos")}
                        >
                            TODOS
                        </button>
                        {servicios.map((servicio) => {
                            const id = servicio.id_servicio ?? servicio.id;
                            const activo = String(servicioSeleccionado) === String(id);
                            return (
                                <button
                                    key={id}
                                    type="button"
                                    className={`btn ${styles.botonFiltro} ${activo ? styles.botonFiltroActivo : ""}`}
                                    aria-pressed={activo}
                                    onClick={() => setServicioSeleccionado(String(id))}
                                >
                                    {servicio.nombre}
                                </button>
                            );
                        })}
                    </div>
                )}

                {cargando ? (
                    <p className="text-center text-light">Cargando lista de barberos...</p>
                ) : error ? (
                    <p className="text-center text-warning" role="alert">{error}</p>
                ) : barberosFiltrados.length === 0 ? (
                    <p className={styles.sinBarberos}>
                        {servicioSeleccionado === "todos"
                            ? "No se encontraron barberos disponibles."
                            : "No hay barberos que realicen este servicio."}
                    </p>
                ) : (
                    <div className="row g-4">
                        {barberosFiltrados.map((barbero) => (
                            <div className="col-12 col-lg-6" key={barbero.id_empleado}>
                                <CardBarbero
                                    id={barbero.id_empleado}
                                    nombre={
                                        barbero.nombre_empleado ||
                                        [barbero.nombre, barbero.apellido]
                                            .filter(Boolean)
                                            .join(" ")
                                    }
                                    foto={barbero.foto_empleado || barbero.foto}
                                    servicioId={servicioSeleccionado === "todos" ? undefined : servicioSeleccionado}
                                />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
