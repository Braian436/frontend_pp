import { useCallback, useEffect, useState } from "react";
import { crearClienteApi, editarClienteApi, listarClientesApi } from "../../api/clientesApi.js";
import PageHeader from "../../components/pageLayout/PageHeader.jsx";
import PageShell from "../../components/pageLayout/PageShell.jsx";
import PageState from "../../components/pageLayout/PageState.jsx";
import { IMAGENES } from "../../datos.js";
import AdminCatalogModal from "../../components/adminCatalogModal/AdminCatalogModal";
import styles from "./Administrador.module.css";
import { extraerFilas } from "./adminCrud";
import {
    MENSAJES,
    esFechaNoFutura,
    esNombrePersona,
    esTelefono,
    limpiarNombrePersona,
    limpiarTelefono,
} from "../../validacion/campos.js";

export default function Clientes() {
    const [clientes, setClientes] = useState([]);
    const [busqueda, setBusqueda] = useState("");
    const [cliente, setCliente] = useState(null);
    const [abierto, setAbierto] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const cargar = useCallback(async (signal) => {
        try {
            const resp = await listarClientesApi(signal);
            setClientes(extraerFilas(resp, "clientes"));
            setError("");
        } catch (fallo) {
            if (fallo.name !== "AbortError") setError(fallo.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        listarClientesApi(controller.signal).then((resp) => {
            setClientes(extraerFilas(resp, "clientes"));
            setError("");
        }).catch((fallo) => {
            if (fallo.name !== "AbortError") setError(fallo.message);
        }).finally(() => {
            if (!controller.signal.aborted) setLoading(false);
        });
        return () => controller.abort();
    }, []);

    const texto = busqueda.toLowerCase().trim();
    const clientesFiltrados = clientes.filter((c) => {
        if (!texto) return true;
        const nombre = String(c.nombre ?? "").toLowerCase();
        const apellido = String(c.apellido ?? "").toLowerCase();
        const telefono = String(c.telefono ?? "").toLowerCase();
        return nombre.includes(texto) || apellido.includes(texto) || `${nombre} ${apellido}`.includes(texto) || telefono.includes(texto);
    });

    const campos = [
        {
            name: "nombre",
            label: "Nombre",
            required: true,
            value: "",
            maxLength: 80,
            sanitize: (valor) => limpiarNombrePersona(valor, 80),
            validate: (valor) => esNombrePersona(valor, 80) ? "" : MENSAJES.nombre,
        },
        {
            name: "apellido",
            label: "Apellido",
            required: true,
            value: "",
            maxLength: 50,
            sanitize: (valor) => limpiarNombrePersona(valor, 50),
            validate: (valor) => esNombrePersona(valor, 50) ? "" : MENSAJES.apellido,
        },
        {
            name: "telefono",
            label: "Teléfono",
            required: true,
            value: "",
            maxLength: 16,
            inputMode: "numeric",
            sanitize: limpiarTelefono,
            validate: (valor) => esTelefono(valor, { obligatorio: true }) ? "" : MENSAJES.telefono,
        },
        {
            name: "fecha_nacimiento",
            label: "Fecha de nacimiento",
            type: "date",
            value: "",
            validate: (valor) => !valor || esFechaNoFutura(valor) ? "" : MENSAJES.fechaFutura,
        },
    ];

    const guardar = async (body) => {
        setSaving(true);
        setError("");
        try {
            const payload = {
                nombre: body.nombre.trim(),
                apellido: body.apellido.trim(),
                telefono: body.telefono.trim(),
                fecha_nacimiento: body.fecha_nacimiento || null,
            };
            if (cliente) await editarClienteApi(cliente.id_cliente, payload);
            else await crearClienteApi(payload);
            setAbierto(false);
            await cargar();
        } catch (fallo) {
            setError(fallo.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <PageShell
            header={
                <PageHeader
                    eyebrow="— PANEL DE ADMINISTRACIÓN"
                    title="Clientes"
                    image={IMAGENES.admin.clientes}
                    actions={
                        <button type="button" className={`btn ${styles.botonNuevo}`} onClick={() => { setCliente(null); setError(""); setAbierto(true); }}>
                            + Nuevo cliente
                        </button>
                    }
                />
            }
        >
            <div className={styles.filtros}>
                <input
                    type="search"
                    className={`form-control ${styles.buscador}`}
                    placeholder="Buscar por nombre, apellido o teléfono..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    aria-label="Buscar clientes"
                />
            </div>

            {loading && <PageState tipo="loading" mensaje="Cargando clientes..." />}
            {error && !abierto && <PageState tipo="error" mensaje={error} />}

            <p className={styles.cantidad}>{clientesFiltrados.length} CLIENTES</p>

                <div className="row g-4">
                    {clientesFiltrados.map((item) => {
                        const nombreCompleto = `${item.nombre ?? ""} ${item.apellido ?? ""}`.trim();
                        const iniciales = nombreCompleto.split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
                        return (
                            <div key={item.id_cliente} className="col-12 col-md-6 col-lg-4">
                                <div className={`card h-100 ${styles.card}`}>
                                    <div className={styles.portada}>
                                        <div className={styles.avatar}><span>{iniciales}</span></div>
                                    </div>
                                    <div className="card-body d-flex flex-column">
                                        <h5 className={styles.nombre}>{nombreCompleto}</h5>
                                        <div className="row g-2 mb-3">
                                            <div className="col-6">
                                                <div className={styles.dato}>
                                                    <small>TELÉFONO</small>
                                                    <strong>{item.telefono}</strong>
                                                </div>
                                            </div>
                                            <div className="col-6">
                                                <div className={styles.dato}>
                                                    <small>NACIMIENTO</small>
                                                    <strong>{item.fecha_nacimiento || "Sin definir"}</strong>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="d-flex gap-2 mt-auto">
                                            <button type="button" className={`btn flex-fill ${styles.botonEditar}`} onClick={() => { setCliente(item); setError(""); setAbierto(true); }}>
                                                Editar
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

            {!loading && !clientesFiltrados.length && <PageState tipo="empty" mensaje="No hay clientes para mostrar." />}

            {abierto && (
                <AdminCatalogModal
                    titulo={cliente ? "Editar cliente" : "Nuevo cliente"}
                    item={cliente}
                    campos={campos}
                    guardar={guardar}
                    cerrar={() => setAbierto(false)}
                    saving={saving}
                    error={error}
                />
            )}
        </PageShell>
    );
}
