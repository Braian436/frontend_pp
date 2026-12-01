import { useEffect, useMemo, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { FaCheckCircle, FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { apiRequest } from "../../api/apiRequest.js";
import ReservaTurnoModal from "../../components/reservaTurnoModal/ReservaTurnoModal.jsx";
import fondo from "../../assets/facha1.png";
import logo from "../../assets/logo_barber.png";
import { HORAS_POR_PAGINA, diasSinDomingo, horasReservables } from "./horariosDisponibles.js";
import styles from "./TurnosDisponibles.module.css";

const horas = Array.from({ length: 13 }, (_, i) => `${String(i + 10).padStart(2, "0")}:00`);
const fechaLocal = (fecha) => `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}-${String(fecha.getDate()).padStart(2, "0")}`;

export default function TurnosDisponibles() {
    const request = apiRequest;
    const { state } = useLocation();
    const [inicio, setInicio] = useState(() => { const hoy = new Date(); hoy.setHours(12, 0, 0, 0); return hoy; });
    const [ahora, setAhora] = useState(() => new Date());
    const [seleccion, setSeleccion] = useState(null);
    const [indices, setIndices] = useState({});
    const [formAbierto, setFormAbierto] = useState(false);
    const [confirmado, setConfirmado] = useState(false);
    const [disponibilidad, setDisponibilidad] = useState({});
    const [servicios, setServicios] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [errorDisponibilidad, setErrorDisponibilidad] = useState("");
    const [actualizar, setActualizar] = useState(0);
    const empleado = state?.barberoId || "";
    const barbero = state?.barberoNombre || "Barbero";
    const servicioParam = state?.servicioId || "";

    const dias = useMemo(() => diasSinDomingo(inicio).map((fecha) => ({
        fecha,
        clave: fechaLocal(fecha),
        nombre: new Intl.DateTimeFormat("es-AR", { weekday: "long" }).format(fecha),
        corta: new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "numeric" }).format(fecha),
        completa: new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(fecha),
    })), [inicio]);

    // Sólo se renderizan horarios libres y con margen suficiente.
    const horasPorDia = useMemo(
        () => Object.fromEntries(dias.map((dia) => [
            dia.clave,
            horasReservables({ dia: dia.clave, horas, disponibilidad, ahora }),
        ])),
        [dias, disponibilidad, ahora]
    );

    useEffect(() => {
        const controller = new AbortController();
        const cargar = async () => {
            setCargando(true); setErrorDisponibilidad(""); setDisponibilidad({});
            if (!empleado) { setErrorDisponibilidad("No se encontró el empleado seleccionado."); setCargando(false); return; }
            const consulta = new URLSearchParams({
                empleado,
                desde: fechaLocal(dias[0].fecha),
                hasta: fechaLocal(dias[dias.length - 1].fecha),
            });
            horas.forEach((hora) => consulta.append("horas", hora));
            try {
                const [disp, servs] = await Promise.all([
                    request(`/turnos/disponibilidad/?${consulta}`, { signal: controller.signal }),
                    request(`/servicios/?id_empleado=${encodeURIComponent(empleado)}`, { signal: controller.signal }).catch(() => []),
                ]);
                const slots = disp?.slots;
                if (!Array.isArray(slots)) throw new Error("Respuesta de disponibilidad inválida.");
                setDisponibilidad(Object.fromEntries(slots.map(({ fecha, hora, disponible }) => [`${fecha}T${String(hora).slice(0, 5)}`, disponible])));
                const filasServ = Array.isArray(servs) ? servs : servs?.results ?? [];
                setServicios(filasServ);
            } catch (error) {
                if (error.name !== "AbortError") setErrorDisponibilidad(error.message);
            } finally { if (!controller.signal.aborted) setCargando(false); }
        };
        cargar();
        return () => controller.abort();
    }, [empleado, inicio, actualizar, request, dias]);

    useEffect(() => {
        if (!confirmado) return;
        const timer = setTimeout(() => { setConfirmado(false); setFormAbierto(false); setSeleccion(null); }, 5000);
        return () => clearTimeout(timer);
    }, [confirmado]);

    // Con la página abierta, un horario que cruza el margen deja de mostrarse.
    useEffect(() => {
        const timer = setInterval(() => setAhora(new Date()), 60_000);
        return () => clearInterval(timer);
    }, []);

    const seleccionValida = Boolean(seleccion)
        && (horasPorDia[seleccion.clave] ?? []).includes(seleccion.hora);

    const limiteInicio = useMemo(() => {
        const limite = new Date();
        limite.setHours(12, 0, 0, 0);
        limite.setDate(limite.getDate() + 7);
        return limite;
    }, []);

    const moverSemana = (cantidad) => {
        const nueva = new Date(inicio); nueva.setDate(nueva.getDate() + cantidad * 7);
        const hoy = new Date(); hoy.setHours(12, 0, 0, 0);
        if (fechaLocal(nueva) < fechaLocal(hoy)) return;
        if (fechaLocal(nueva) > fechaLocal(limiteInicio)) return;
        setInicio(nueva); setSeleccion(null); setFormAbierto(false);
    };
    const moverHorarios = (clave, cantidad, total) => setIndices((prev) => ({
        ...prev,
        [clave]: Math.max(0, Math.min(Math.max(0, total - HORAS_POR_PAGINA), (prev[clave] || 0) + cantidad)),
    }));
    const abrirReserva = (dia, hora) => {
        setSeleccion({ ...dia, hora });
        setFormAbierto(true);
    };
    const hoy = new Date(); hoy.setHours(12, 0, 0, 0);
    const semanaActual = fechaLocal(inicio) === fechaLocal(hoy);
    const semanaLimite = fechaLocal(inicio) >= fechaLocal(limiteInicio);

    if (!empleado) return <Navigate to="/registrar-turno" replace />;

    return (
        <section className={styles.seccion} style={{ "--fondo-turnos": `url(${fondo})` }}>
            <div className={`container ${styles.contenedor}`}>
                <header className={styles.encabezado}><h1 className="h4 mb-0 fw-bold">Horarios disponibles</h1></header>
                <p className={styles.aclaracion}>Sólo horarios disponibles, con al menos 5 minutos de anticipación.</p>
                <div className={`d-flex align-items-center justify-content-center ${styles.navegacionSemana}`}>
                    <button className={`btn ${styles.botonNavegacion}`} onClick={() => moverSemana(-1)} disabled={semanaActual} aria-label="Semana anterior"><FaChevronLeft /></button>
                    <p className="mb-0 text-center">{new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long" }).format(dias[0].fecha)}{" - "}{new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric" }).format(dias[5].fecha)}</p>
                    <button className={`btn ${styles.botonNavegacion}`} onClick={() => moverSemana(1)} disabled={semanaLimite} aria-label="Semana siguiente"><FaChevronRight /></button>
                </div>
                {errorDisponibilidad && <p role="alert" className="text-center text-warning">{errorDisponibilidad}</p>}
                {formAbierto && !seleccionValida && !confirmado && <p role="alert" className="text-center text-warning">Ese horario ya no está disponible. Elegí otro.</p>}
                <div className="d-flex flex-column gap-3">
                    {dias.map((dia) => {
                        const visibles = horasPorDia[dia.clave] ?? [];
                        const indice = Math.min(indices[dia.clave] || 0, Math.max(0, visibles.length - HORAS_POR_PAGINA));
                        const pagina = visibles.slice(indice, indice + HORAS_POR_PAGINA);
                        return (
                            <div className={`row g-3 align-items-center ${styles.filaDia}`} key={dia.clave}>
                                <div className="col-12 col-md-3 col-lg-2"><div className={`d-flex flex-column align-items-center justify-content-center ${styles.etiquetaDia}`}><span>{dia.nombre}</span><span>{dia.corta}</span></div></div>
                                <div className="col-12 col-md-9 col-lg-10"><div className={`d-flex align-items-center justify-content-center flex-wrap gap-2 ${styles.listaHorarios}`}>
                                    {visibles.length > HORAS_POR_PAGINA && <button className={`btn ${styles.botonNavegacion}`} onClick={() => moverHorarios(dia.clave, -1, visibles.length)} disabled={indice === 0} aria-label={`Horarios anteriores, ${dia.nombre}`}><FaChevronLeft /></button>}
                                    {cargando
                                        ? <span className={styles.cargandoDia} role="status" aria-label="Cargando horarios"><img src={logo} alt="" className={styles.logoCargando} /></span>
                                        : errorDisponibilidad
                                            ? null
                                            : visibles.length === 0
                                                ? <p className={styles.sinHorarios}>Sin horarios disponibles</p>
                                                : pagina.map((hora) => <button type="button" key={hora} className={`btn ${styles.botonHorario} ${seleccion?.clave === dia.clave && seleccion?.hora === hora ? styles.horarioSeleccionado : ""}`} onClick={() => abrirReserva(dia, hora)}>{hora}</button>)}
                                    {visibles.length > HORAS_POR_PAGINA && <button className={`btn ${styles.botonNavegacion}`} onClick={() => moverHorarios(dia.clave, 1, visibles.length)} disabled={indice >= visibles.length - HORAS_POR_PAGINA} aria-label={`Horarios siguientes, ${dia.nombre}`}><FaChevronRight /></button>}
                                </div></div>
                            </div>
                        );
                    })}
                </div>
            </div>
            {formAbierto && seleccionValida && empleado && (
                <ReservaTurnoModal
                    empleado={empleado}
                    fecha={fechaLocal(seleccion.fecha)}
                    hora={seleccion.hora}
                    servicios={servicios}
                    servicioInicial={servicioParam}
                    onCerrar={() => setFormAbierto(false)}
                    onReservado={() => {
                        setActualizar((n) => n + 1);
                        setFormAbierto(false);
                        setConfirmado(true);
                    }}
                    onConflicto={() => setActualizar((n) => n + 1)}
                />
            )}
            {confirmado && <div className={`modal show d-block ${styles.modalExito}`} role="dialog" aria-modal="true" aria-labelledby="tituloConfirmado">
                <div className={`modal-dialog modal-dialog-centered ${styles.dialogoExito}`}><div className={`modal-content ${styles.modalContent} p-3`}>
                    <h2 id="tituloConfirmado" className={`d-flex align-items-center justify-content-between fs-6 fw-bold ${styles.tituloExito}`}>TURNO CONFIRMADO <FaCheckCircle /></h2>
                    <p className="mb-2 fw-bold">{seleccion?.nombre} · {seleccion?.completa} · HS: {seleccion?.hora}</p>
                    <p className="mb-0">Barbero: <strong>{barbero}</strong></p>
                </div></div>
            </div>}
        </section>
    );
}
