import { useEffect, useState } from "react";

import { apiRequest } from "../../api/apiRequest.js";
import {
    MENSAJES,
    esFechaNoFutura,
    esNombrePersona,
    esTelefono,
    limpiarNombrePersona,
    limpiarTelefono,
} from "../../validacion/campos.js";
import styles from "./ReservaTurnoModal.module.css";

const campos = [["nombre", "NOMBRE"], ["apellido", "APELLIDO"], ["telefono", "TEL/CELULAR"]];
const fechaLocal = (fecha) => `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}-${String(fecha.getDate()).padStart(2, "0")}`;

const formularioInicial = ({ hora, servicioInicial }) => ({
    nombre: "",
    apellido: "",
    telefono: "",
    fecha_nacimiento: "",
    id_servicio: servicioInicial ? String(servicioInicial) : "",
    hora: hora || "",
});

export default function ReservaTurnoModal({
    empleado,
    fecha,
    hora = "",
    fechaTexto = "",
    servicios: serviciosProp,
    servicioInicial = "",
    onCerrar,
    onReservado,
    onConflicto,
}) {
    const [formulario, setFormulario] = useState(() => formularioInicial({ hora, servicioInicial }));
    const [servicios, setServicios] = useState(serviciosProp ?? []);
    const [cargandoServicios, setCargandoServicios] = useState(serviciosProp === undefined);
    const [errorServicios, setErrorServicios] = useState("");
    const [esCliente, setEsCliente] = useState(false);
    const [clienteEncontrado, setClienteEncontrado] = useState(false);
    const [buscandoCliente, setBuscandoCliente] = useState(false);
    const [reservando, setReservando] = useState(false);
    const [errorReserva, setErrorReserva] = useState("");
    const [intento, setIntento] = useState(false);
    const mostrarHora = !hora;

    useEffect(() => {
        if (serviciosProp !== undefined) return undefined;

        const controller = new AbortController();
        const cargar = async () => {
            setCargandoServicios(true);
            setErrorServicios("");
            try {
                const datos = await apiRequest(
                    `/servicios/?id_empleado=${encodeURIComponent(empleado)}`,
                    { signal: controller.signal },
                );
                const filas = Array.isArray(datos) ? datos : datos?.results ?? [];
                if (!controller.signal.aborted) setServicios(filas);
            } catch (fallo) {
                if (fallo.name !== "AbortError") setErrorServicios(fallo.message);
            } finally {
                if (!controller.signal.aborted) setCargandoServicios(false);
            }
        };

        void cargar();
        return () => controller.abort();
    }, [empleado, serviciosProp]);

    useEffect(() => {
        if (!esCliente) return undefined;

        const telefono = formulario.telefono.trim();
        if (!esTelefono(telefono, { obligatorio: true })) return undefined;

        let activo = true;
        const timer = setTimeout(async () => {
            try {
                const data = await apiRequest(`/clientes/?telefono=${encodeURIComponent(telefono)}`);
                const filas = Array.isArray(data) ? data : data?.results ?? [];
                if (!activo) return;
                if (!filas.length) {
                    setClienteEncontrado(false);
                    return;
                }
                const cliente = filas[0];
                setFormulario((previo) => ({
                    ...previo,
                    nombre: cliente.nombre ?? previo.nombre,
                    apellido: cliente.apellido ?? previo.apellido,
                    telefono: cliente.telefono ?? previo.telefono,
                    fecha_nacimiento: cliente.fecha_nacimiento ?? previo.fecha_nacimiento,
                }));
                setClienteEncontrado(true);
            } catch {
                if (activo) setClienteEncontrado(false);
            }
        }, 600);

        return () => {
            activo = false;
            clearTimeout(timer);
        };
    }, [esCliente, formulario.telefono]);

    const cambiarCampo = ({ target: { name, value } }) => {
        const limpio = name === "nombre"
            ? limpiarNombrePersona(value, 80)
            : name === "apellido"
                ? limpiarNombrePersona(value, 50)
                : name === "telefono"
                    ? limpiarTelefono(value)
                    : value;
        setFormulario((previo) => ({
            ...previo,
            [name]: limpio,
            ...(name === "telefono" && esCliente ? { nombre: "", apellido: "" } : {}),
        }));
        if (name === "telefono") {
            setClienteEncontrado(false);
            setErrorReserva("");
        }
    };

    const errorCampo = (name) => {
        if (!intento) return "";
        if (name === "nombre" && !esNombrePersona(formulario.nombre, 80)) return MENSAJES.nombre;
        if (name === "apellido" && !esNombrePersona(formulario.apellido, 50)) return MENSAJES.apellido;
        if (name === "telefono" && !esTelefono(formulario.telefono, { obligatorio: true })) return MENSAJES.telefono;
        if (name === "fecha_nacimiento" && formulario.fecha_nacimiento && !esFechaNoFutura(formulario.fecha_nacimiento)) return MENSAJES.fechaFutura;
        return "";
    };

    const buscarCliente = async () => {
        const telefono = formulario.telefono.trim();
        if (!telefono) {
            setErrorReserva("Ingresá el teléfono para buscarte.");
            return;
        }
        if (!esTelefono(telefono, { obligatorio: true })) {
            setErrorReserva(MENSAJES.telefono);
            return;
        }
        setBuscandoCliente(true);
        setErrorReserva("");
        try {
            const data = await apiRequest(`/clientes/?telefono=${encodeURIComponent(telefono)}`);
            const filas = Array.isArray(data) ? data : data?.results ?? [];
            if (!filas.length) {
                setClienteEncontrado(false);
                setErrorReserva("No encontramos un cliente con ese teléfono. Desmarcá “Ya soy cliente” para registrarlo.");
                return;
            }
            const cliente = filas[0];
            setFormulario((previo) => ({
                ...previo,
                nombre: cliente.nombre ?? previo.nombre,
                apellido: cliente.apellido ?? previo.apellido,
                telefono: cliente.telefono ?? previo.telefono,
                fecha_nacimiento: cliente.fecha_nacimiento ?? previo.fecha_nacimiento,
            }));
            setClienteEncontrado(true);
        } catch (fallo) {
            setErrorReserva(fallo.message);
        } finally {
            setBuscandoCliente(false);
        }
    };

    const confirmar = async (evento) => {
        evento.preventDefault();
        if (reservando) return;
        setIntento(true);

        if (!formulario.id_servicio) {
            setErrorReserva("Seleccioná un servicio.");
            return;
        }
        if (mostrarHora && !formulario.hora) {
            setErrorReserva("Seleccioná un horario.");
            return;
        }
        if (esCliente && !clienteEncontrado) {
            setErrorReserva("No encontramos un cliente con ese teléfono. Desmarcá “Ya soy cliente” para registrarlo.");
            return;
        }
        if (!esNombrePersona(formulario.nombre, 80)) {
            setErrorReserva(MENSAJES.nombre);
            return;
        }
        if (!esNombrePersona(formulario.apellido, 50)) {
            setErrorReserva(MENSAJES.apellido);
            return;
        }
        if (!esTelefono(formulario.telefono, { obligatorio: true })) {
            setErrorReserva(MENSAJES.telefono);
            return;
        }
        if (formulario.fecha_nacimiento && !esFechaNoFutura(formulario.fecha_nacimiento)) {
            setErrorReserva(MENSAJES.fechaFutura);
            return;
        }

        setReservando(true);
        setErrorReserva("");
        try {
            await apiRequest("/turnos/reservas/", {
                method: "POST",
                body: {
                    empleado,
                    fecha,
                    hora: hora || formulario.hora,
                    nombre: formulario.nombre,
                    apellido: formulario.apellido,
                    telefono: formulario.telefono,
                    fecha_nacimiento: formulario.fecha_nacimiento || null,
                    id_servicio: Number(formulario.id_servicio),
                },
            });
            onReservado?.();
        } catch (fallo) {
            if (fallo.data?.error?.code === "hora_no_disponible") {
                setErrorReserva("Ese horario ya pasó o está a menos de 5 minutos. Elegí otro.");
                onConflicto?.();
            } else if (fallo.status === 409 || fallo.data?.error?.code === "slot_unavailable") {
                setErrorReserva("Ese horario ya no está disponible. Elegí otro.");
                onConflicto?.();
            } else {
                setErrorReserva(fallo.message);
            }
        } finally {
            setReservando(false);
        }
    };

    return (
        <div className={`modal show d-block ${styles.modalOverlay}`} role="dialog" aria-modal="true" aria-labelledby="tituloReserva">
            <div className={`modal-dialog modal-dialog-centered ${styles.modalDialog}`}>
                <form className={`modal-content scrollbar-app ${styles.modalContent}`} onSubmit={confirmar}>
                    <div className="modal-header border-0 pb-2">
                        <div>
                            <h2 id="tituloReserva" className="modal-title fs-6">Para confirmar tu turno completá los siguientes campos</h2>
                            {fechaTexto && <p className={styles.fechaTexto}>{fechaTexto}</p>}
                        </div>
                        <button type="button" className="btn-close btn-close-white" onClick={onCerrar} aria-label="Cerrar" />
                    </div>
                    <div className="modal-body pt-2">
                        <label className={styles.checkCliente}>
                            <input
                                type="checkbox"
                                checked={esCliente}
                                onChange={(evento) => {
                                    setEsCliente(evento.target.checked);
                                    setClienteEncontrado(false);
                                    setErrorReserva("");
                                }}
                            />
                            Ya soy cliente
                        </label>
                        {esCliente && (
                            <div className={styles.buscarCliente}>
                                <button type="button" className={`btn ${styles.botonConfirmar}`} onClick={buscarCliente} disabled={buscandoCliente}>
                                    {buscandoCliente ? "Buscando..." : "Buscar por teléfono"}
                                </button>
                            </div>
                        )}
                        {campos.map(([name, label]) => {
                            const bloqueado = esCliente && (name === "nombre" || name === "apellido");
                            const mensaje = errorCampo(name);
                            return (
                                <div key={name}>
                                    <input
                                        className={`form-control mb-3 ${styles.campo} ${bloqueado ? styles.campoBloqueado : ""} ${mensaje ? "is-invalid" : ""}`}
                                        type="text"
                                        name={name}
                                        aria-label={label}
                                        placeholder={`${label}:`}
                                        value={formulario[name]}
                                        onChange={cambiarCampo}
                                        readOnly={bloqueado}
                                        aria-readonly={bloqueado}
                                        aria-invalid={Boolean(mensaje)}
                                        maxLength={name === "telefono" ? 16 : name === "nombre" ? 80 : 50}
                                        inputMode={name === "telefono" ? "numeric" : undefined}
                                        required
                                    />
                                    {mensaje && <small className="text-danger d-block mb-2">{mensaje}</small>}
                                </div>
                            );
                        })}
                        {!esCliente && (
                            <label className={styles.campoFecha} htmlFor="fechaNacimiento">
                                <span>FECHA DE NACIMIENTO</span>
                                <input
                                    id="fechaNacimiento"
                                    className={`form-control mb-3 ${styles.campo} ${styles.campoCalendario} ${errorCampo("fecha_nacimiento") ? "is-invalid" : ""}`}
                                    type="date"
                                    name="fecha_nacimiento"
                                    aria-label="Fecha de nacimiento"
                                    aria-invalid={Boolean(errorCampo("fecha_nacimiento"))}
                                    value={formulario.fecha_nacimiento}
                                    onChange={cambiarCampo}
                                    max={fechaLocal(new Date())}
                                />
                                {errorCampo("fecha_nacimiento") && (
                                    <small className="text-danger d-block mb-2">{errorCampo("fecha_nacimiento")}</small>
                                )}
                            </label>
                        )}
                        {mostrarHora && (
                            <label className={styles.campoFecha} htmlFor="horaReserva">
                                <span className={styles.etiqueta}>HORA</span>
                                <input
                                    id="horaReserva"
                                    className={`form-control mb-3 ${styles.campo} ${styles.campoCalendario}`}
                                    type="time"
                                    name="hora"
                                    aria-label="Hora"
                                    min="10:00"
                                    max="22:00"
                                    value={formulario.hora}
                                    onChange={cambiarCampo}
                                    required
                                />
                            </label>
                        )}
                        <select
                            className={`form-select mb-3 ${styles.campo} ${styles.selectServicio}`}
                            name="id_servicio"
                            aria-label="Servicio"
                            value={formulario.id_servicio}
                            onChange={cambiarCampo}
                            required
                            disabled={cargandoServicios || servicios.length === 0}
                        >
                            <option value="">{cargandoServicios ? "Cargando servicios..." : "SERVICIO:"}</option>
                            {servicios.map((servicio) => {
                                const id = servicio.id_servicio ?? servicio.id;
                                return (
                                    <option key={id} value={id}>
                                        {servicio.nombre} - ${Number(servicio.precio || 0).toLocaleString("es-AR")}
                                    </option>
                                );
                            })}
                        </select>
                        {!cargandoServicios && servicios.length === 0 && (
                            <p className="text-warning mb-3">El barbero no tiene servicios asignados.</p>
                        )}
                        {errorServicios && <p className="text-warning mb-3">{errorServicios}</p>}
                        {errorReserva && <p role="alert" className="text-warning mb-0">{errorReserva}</p>}
                    </div>
                    <div className="modal-footer border-0 justify-content-center pt-0">
                        <button type="submit" className={`btn ${styles.botonConfirmar}`} disabled={reservando || cargandoServicios || servicios.length === 0}>
                            {reservando ? "ENVIANDO..." : "CONFIRMAR"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
