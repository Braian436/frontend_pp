import { useState } from "react";
import { LuPlus, LuSearch } from "react-icons/lu";
import AgregarItemTicketModal from "../../components/nuevoTicketModal/AgregarItemTicketModal.jsx";
import AnularTicketModal from "../../components/anularTicketModal/AnularTicketModal.jsx";
import CobroTicketModal from "../../components/cobroTicketModal/CobroTicketModal.jsx";
import NuevoTicketModal from "../../components/nuevoTicketModal/NuevoTicketModal.jsx";
import PageHeader from "../../components/pageLayout/PageHeader.jsx";
import PageShell from "../../components/pageLayout/PageShell.jsx";
import PageState from "../../components/pageLayout/PageState.jsx";
import TicketCajero from "../../components/ticketCajero/TicketCajero.jsx";
import { IMAGENES } from "../../datos.js";
import { useCajaApi } from "./cajaApi.js";
import { dinero } from "./cajaData.js";
import styles from "./TicketsCajero.module.css";

export default function TicketsCajero({ rol = "cajero" }) {
    const {
        estado,
        tickets,
        resumen,
        cobrarTicket,
        crearTicket,
        anularTicket,
        agregarItemTicket,
        cancelarTicket,
        error,
        procesando,
        limpiarError,
    } = useCajaApi();
    const [filtro, setFiltro] = useState("todos");
    const [busqueda, setBusqueda] = useState("");
    const [fecha, setFecha] = useState("");
    const [ticketACobrar, setTicketACobrar] = useState(null);
    const [nuevoTicket, setNuevoTicket] = useState(false);
    const [ticketEditar, setTicketEditar] = useState(null);
    const [ticketAccion, setTicketAccion] = useState(null);
    const cerrada = estado === "cerrada";
    const texto = busqueda.trim().toLowerCase();

    const esAnulada = (ticket) =>
        ticket.estado === "anulada" || ticket.estado === "cancelada";

    const filtrados = [...tickets]
        .sort(
            (a, b) =>
                (b.marcaTiempo ?? 0) - (a.marcaTiempo ?? 0) ||
                Number(b.id) - Number(a.id)
        )
        .filter((ticket) => {
            const coincideFiltro =
                filtro === "todos" ||
                (filtro === "anulada" ? esAnulada(ticket) : ticket.estado === filtro);
            const coincideBusqueda =
                !texto ||
                ticket.cliente.toLowerCase().includes(texto) ||
                ticket.barbero.toLowerCase().includes(texto);
            const coincideFecha = !fecha || ticket.fechaISO === fecha;

            return coincideFiltro && coincideBusqueda && coincideFecha;
        });

    const ticketsEnFecha = fecha
        ? tickets.filter((ticket) => ticket.fechaISO === fecha)
        : tickets;

    const contar = (valor) => {
        if (valor === "todos") return ticketsEnFecha.length;
        if (valor === "anulada") return ticketsEnFecha.filter(esAnulada).length;
        return ticketsEnFecha.filter((ticket) => ticket.estado === valor).length;
    };

    const confirmarAccion = async (datos) => {
        if (!ticketAccion) return;
        const ok =
            ticketAccion.modo === "anular"
                ? await anularTicket(ticketAccion.ticket.id, datos)
                : await cancelarTicket(ticketAccion.ticket.id, datos);
        if (ok) {
            limpiarError();
            setTicketAccion(null);
        }
    };

    return (
        <PageShell
            className={styles.pagina}
            header={
                <PageHeader
                    eyebrow="Panel de caja"
                    title="Tickets de atención"
                    description="Cobrá los servicios pendientes y revisá el historial del turno."
                    image={IMAGENES[rol].tickets}
                    actions={
                        <span className={`${styles.estado} ${cerrada ? styles.cerrada : ""}`}>
                            <span /> {cerrada ? "Caja cerrada" : "Caja abierta"}
                        </span>
                    }
                />
            }
        >
            <div className={styles.acciones}>
                <button
                    type="button"
                    className={styles.nuevo}
                    onClick={() => setNuevoTicket(true)}
                >
                    <LuPlus aria-hidden="true" /> Nuevo ticket
                </button>
            </div>

            {error && <PageState tipo="error" mensaje={error} />}

                <div className={styles.filtros}>
                    <label className={styles.buscador}>
                        <LuSearch aria-hidden="true" />
                        <input
                            type="search"
                            placeholder="Buscar por cliente o barbero"
                            value={busqueda}
                            onChange={(evento) => setBusqueda(evento.target.value)}
                        />
                    </label>

                    <div className={styles.fechaFiltro}>
                        <label htmlFor="filtro-fecha">Fecha</label>
                        <input
                            id="filtro-fecha"
                            type="date"
                            value={fecha}
                            onChange={(evento) => setFecha(evento.target.value)}
                        />
                        {fecha && (
                            <button
                                type="button"
                                className={styles.limpiarFecha}
                                onClick={() => setFecha("")}
                            >
                                Limpiar
                            </button>
                        )}
                    </div>

                    <div className="d-flex flex-wrap gap-2">
                        {[
                            ["todos", "Todos"],
                            ["pendiente", "Pendientes"],
                            ["cobrado", "Cobrados"],
                            ["anulada", "Anuladas"],
                        ].map(([valor, etiqueta]) => (
                            <button
                                type="button"
                                key={valor}
                                className={`${styles.filtro} ${
                                    filtro === valor ? styles.activo : ""
                                }`}
                                onClick={() => setFiltro(valor)}
                            >
                                {etiqueta} <span>{contar(valor)}</span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className={styles.panel}>
                    <div className={styles.panelCabecera}>
                        <h2>
                            {filtro === "todos"
                                ? "Todos los tickets"
                                : filtro === "pendiente"
                                  ? "Tickets pendientes"
                                  : filtro === "cobrado"
                                    ? "Tickets cobrados"
                                    : "Tickets anulados o cancelados"}
                        </h2>
                        <span>{filtrados.length} resultados</span>
                    </div>

                    {filtrados.length === 0 ? (
                        <p className={styles.vacio}>
                            No encontramos tickets con esos filtros.
                        </p>
                    ) : (
                        <ul className="list-unstyled mb-0">
                            {filtrados.map((ticket) => (
                                <TicketCajero
                                    key={ticket.id}
                                    ticket={ticket}
                                    onCobrar={setTicketACobrar}
                                    onAgregar={setTicketEditar}
                                    onAnular={(seleccionado) =>
                                        setTicketAccion({ ticket: seleccionado, modo: "anular" })
                                    }
                                    onCancelar={(seleccionado) =>
                                        setTicketAccion({ ticket: seleccionado, modo: "cancelar" })
                                    }
                                    deshabilitado={cerrada}
                                />
                            ))}
                        </ul>
                    )}

                    <div className={styles.pie}>
                        <p>
                            Pendiente <strong>{dinero(resumen.totalPendiente)}</strong>
                        </p>
                        <p>
                            Cobrado en el turno{" "}
                            <strong>{dinero(resumen.totalCobrado)}</strong>
                        </p>
                        {resumen.totalAnulado > 0 && (
                            <p>
                                Anulado{" "}
                                <strong>{dinero(resumen.totalAnulado)}</strong>
                            </p>
                        )}
                    </div>
                </div>

            {ticketACobrar && (
                <CobroTicketModal
                    ticket={ticketACobrar}
                    onCerrar={() => setTicketACobrar(null)}
                    onConfirmar={async (datos) => {
                        const ok = await cobrarTicket(ticketACobrar.id, datos);
                        if (ok) {
                            limpiarError();
                            setTicketACobrar(null);
                        }
                    }}
                    procesando={procesando}
                    error={error}
                />
            )}
            {nuevoTicket && (
                <NuevoTicketModal
                    onCerrar={() => setNuevoTicket(false)}
                    onConfirmar={async (datos) => {
                        const ok = await crearTicket(datos);
                        if (ok) { limpiarError(); setNuevoTicket(false); }
                    }}
                    procesando={procesando}
                    error={error}
                    puedeEditarPrecio={rol === "admin"}
                />
            )}
            {ticketEditar && (
                <AgregarItemTicketModal
                    ticket={ticketEditar}
                    onCerrar={() => { setTicketEditar(null); limpiarError(); }}
                    onConfirmar={async (datos) => {
                        const ok = await agregarItemTicket(ticketEditar.id, datos);
                        if (ok) { limpiarError(); setTicketEditar(null); }
                    }}
                    procesando={procesando}
                    error={error}
                    puedeEditarPrecio={rol === "admin"}
                />
            )}
            {ticketAccion && (
                <AnularTicketModal
                    ticket={ticketAccion.ticket}
                    modo={ticketAccion.modo}
                    onCerrar={() => {
                        setTicketAccion(null);
                        limpiarError();
                    }}
                    onConfirmar={confirmarAccion}
                    procesando={procesando}
                    error={error}
                />
            )}
        </PageShell>
    );
}
