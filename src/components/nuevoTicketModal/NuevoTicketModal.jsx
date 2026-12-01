import { useEffect, useState } from "react";
import { LuTicket } from "react-icons/lu";
import CajaModal from "../cajaModal/CajaModal.jsx";
import { apiRequest } from "../../api/apiRequest.js";
import { dinero, normalizarFilas } from "../../pages/cajero/cajaData.js";
import {
    MENSAJES,
    esNombrePersona,
    esTelefono,
    limpiarDecimal,
    limpiarNombrePersona,
    limpiarTelefono,
} from "../../validacion/campos.js";
import styles from "./NuevoTicketModal.module.css";

const idDe = (fila) => String(fila?.id_servicio ?? fila?.id_producto ?? fila?.id ?? "");

const soloDigitos = (valor) => String(valor ?? "").replace(/\D/g, "");

const descuentoDe = (producto, cantidad) => {
    const valor = Number(producto?.descuento_cantidad ?? 0);
    if (!valor) return 0;
    const porcentaje = valor > 1 ? valor / 100 : valor;
    const nombre = String(producto?.descuento_nombre ?? "").replace(/\s/g, "").toLowerCase();
    if (nombre.includes("2x1") && cantidad % 2 !== 0) return 0;
    return Math.min(porcentaje, 1);
};

export default function NuevoTicketModal({
    onCerrar,
    onConfirmar,
    procesando = false,
    error = "",
    puedeEditarPrecio = false,
}) {
    const [cargando, setCargando] = useState(true);
    const [clientes, setClientes] = useState([]);
    const [servicios, setServicios] = useState([]);
    const [productos, setProductos] = useState([]);
    const [barberos, setBarberos] = useState([]);
    const [asignaciones, setAsignaciones] = useState([]);
    const [barbero, setBarbero] = useState("");
    const [errorLocal, setErrorLocal] = useState("");

    const [modoCliente, setModoCliente] = useState("existente");
    const [busqueda, setBusqueda] = useState("");
    const [clienteSeleccionado, setClienteSeleccionado] = useState("");
    const [clienteNuevo, setClienteNuevo] = useState({
        nombre: "",
        apellido: "",
        telefono: "",
    });
    const [intentoCliente, setIntentoCliente] = useState(false);
    const [serviciosSeleccionados, setServiciosSeleccionados] = useState({});
    const [cantProductos, setCantProductos] = useState({});
    const [preciosProductos, setPreciosProductos] = useState({});

    useEffect(() => {
        const controller = new AbortController();
        let activo = true;

        const cargar = async () => {
            const pedir = (ruta) =>
                apiRequest(ruta, { signal: controller.signal }).catch(() => null);

            const [clientesData, serviciosData, productosData, preciosData, barberosData, asignacionesData] =
                await Promise.all([
                    pedir("/clientes/"),
                    pedir("/servicios/"),
                    pedir("/productos/"),
                    pedir("/productos/precios/"),
                    pedir("/barberos/"),
                    pedir("/empleados-servicios/"),
                ]);

            if (!activo) return;

            setClientes(normalizarFilas(clientesData ?? [], ["clientes"]));
            setServicios(normalizarFilas(serviciosData ?? [], ["servicios"]));
            setBarberos(normalizarFilas(barberosData ?? [], ["barberos"]));
            setAsignaciones(normalizarFilas(asignacionesData ?? [], ["asignaciones"]));

            const filasProductos = normalizarFilas(productosData ?? [], ["productos"]);
            const filasPrecios = normalizarFilas(preciosData ?? [], ["precios"]);
            const precios = new Map(
                filasPrecios.map((p) => [String(p.id_producto), p.precio_ultima_venta])
            );
            const productosMapeados = filasProductos.map((p) => {
                const precio = p.precio_venta ?? precios.get(String(p.id_producto ?? p.id)) ?? null;
                return { ...p, precio };
            });
            setProductos(productosMapeados);
            setPreciosProductos(Object.fromEntries(
                productosMapeados.map((p) => [idDe(p), p.precio != null ? String(p.precio) : ""])
            ));

            setCargando(false);
        };

        void cargar();

        return () => {
            activo = false;
            controller.abort();
        };
    }, []);

    const clientesFiltrados = clientes.filter((c) => {
        const texto = busqueda.trim().toLowerCase();
        if (!texto) return true;
        const completo = `${c.nombre ?? ""} ${c.apellido ?? ""}`.toLowerCase();
        const telefono = String(c.telefono ?? "");
        const digitosBuscados = soloDigitos(busqueda);
        const coincideTelefono = digitosBuscados.length > 0 &&
            soloDigitos(telefono).includes(digitosBuscados);
        return completo.includes(texto) || telefono.toLowerCase().includes(texto) || coincideTelefono;
    });

    const serviciosDelBarbero = barbero
        ? servicios.filter((s) => asignaciones.some(
            (a) => String(a.id_empleado) === String(barbero) &&
                String(a.id_servicio) === String(idDe(s))
        ))
        : [];

    const serviciosElegidos = serviciosDelBarbero.filter(
        (s) => Boolean(serviciosSeleccionados[idDe(s)])
    );
    const productosElegidos = productos.filter(
        (p) => (cantProductos[idDe(p)] ?? 0) > 0
    );

    const totalServicios = serviciosElegidos.reduce(
        (suma, s) => suma + Number(s.precio),
        0
    );
    const totalProductos = productosElegidos.reduce((suma, p) => {
        const cantidad = cantProductos[idDe(p)] ?? 0;
        const precio = Number(preciosProductos[idDe(p)]) || 0;
        return suma + precio * cantidad * (1 - descuentoDe(p, cantidad));
    }, 0);
    const subtotal = totalServicios + totalProductos;
    const total = subtotal;

    const cambiarCantidad = (setCantidades, id, cantidad) => {
        setCantidades((previas) => ({
            ...previas,
            [id]: Math.max(0, Math.min(999, Math.floor(Number(cantidad) || 0))),
        }));
    };

    const errorCliente = (campo) => {
        if (!intentoCliente || modoCliente !== "nuevo") return "";
        if (campo === "nombre" && !esNombrePersona(clienteNuevo.nombre, 80)) return MENSAJES.nombre;
        if (campo === "apellido" && !esNombrePersona(clienteNuevo.apellido, 50)) return MENSAJES.apellido;
        if (campo === "telefono" && !esTelefono(clienteNuevo.telefono, { obligatorio: true })) return MENSAJES.telefono;
        return "";
    };

    const alternarServicio = (id) => {
        setServiciosSeleccionados((previos) => ({
            ...previos,
            [id]: !previos[id],
        }));
        setErrorLocal("");
    };

    const confirmar = () => {
        let datosCliente;
        if (modoCliente === "existente") {
            if (!clienteSeleccionado) {
                setErrorLocal("Elegí un cliente.");
                return;
            }
            datosCliente = { id_cliente: Number(clienteSeleccionado) };
        } else {
            setIntentoCliente(true);
            const { nombre, apellido, telefono } = clienteNuevo;
            if (!esNombrePersona(nombre, 80)) {
                setErrorLocal(MENSAJES.nombre);
                return;
            }
            if (!esNombrePersona(apellido, 50)) {
                setErrorLocal(MENSAJES.apellido);
                return;
            }
            if (!esTelefono(telefono, { obligatorio: true })) {
                setErrorLocal(MENSAJES.telefono);
                return;
            }
            datosCliente = {
                cliente: {
                    nombre: nombre.trim(),
                    apellido: apellido.trim(),
                    telefono: telefono.trim(),
                },
            };
        }

        const listaServicios = serviciosElegidos.map((s) => ({
            id_servicio: Number(s.id_servicio ?? s.id),
            cantidad: 1,
        }));
        const sinPrecio = productosElegidos.filter((p) => {
            const valor = preciosProductos[idDe(p)];
            return valor === "" || valor == null || Number.isNaN(Number(valor)) || Number(valor) < 0;
        });
        if (sinPrecio.length) {
            const nombres = sinPrecio.map((p) => p.nombre).join(", ");
            setErrorLocal(
                puedeEditarPrecio
                    ? `Indicá el precio de venta de: ${nombres}.`
                    : `El administrador debe configurar el precio de venta de: ${nombres}.`
            );
            return;
        }
        const listaProductos = productosElegidos.map((p) => ({
            id_producto: Number(p.id_producto ?? p.id),
            cantidad: cantProductos[idDe(p)],
            ...(puedeEditarPrecio
                ? { precio_unitario: Number(preciosProductos[idDe(p)]) }
                : {}),
        }));

        if (!listaServicios.length && !listaProductos.length) {
            setErrorLocal("Agregá al menos un servicio o producto.");
            return;
        }

        if (listaServicios.length && !barbero) {
            setErrorLocal("Elegí el barbero que va a realizar el servicio.");
            return;
        }

        setErrorLocal("");
        onConfirmar({
            ...datosCliente,
            ...(barbero ? { id_empleado: Number(barbero) } : {}),
            servicios: listaServicios,
            productos: listaProductos,
        });
    };

    return (
        <CajaModal
            titulo="Nuevo ticket"
            descripcion="Elegí el cliente y agregá servicios o productos."
            icono={LuTicket}
            onCerrar={onCerrar}
            onConfirmar={confirmar}
            textoConfirmar="Crear ticket"
            procesando={procesando || cargando}
            error={errorLocal || error}
        >
            {cargando ? (
                <p className={styles.aviso}>Cargando opciones...</p>
            ) : (
                <>
                    <div className={styles.seccion}>
                        <div className={styles.etiqueta}>Cliente</div>
                        <div className={styles.pestanas}>
                            <button
                                type="button"
                                className={`${styles.pestana} ${
                                    modoCliente === "existente" ? styles.activa : ""
                                }`}
                                onClick={() => setModoCliente("existente")}
                            >
                                Cliente existente
                            </button>
                            <button
                                type="button"
                                className={`${styles.pestana} ${
                                    modoCliente === "nuevo" ? styles.activa : ""
                                }`}
                                onClick={() => setModoCliente("nuevo")}
                            >
                                Cliente nuevo
                            </button>
                        </div>

                        {modoCliente === "existente" ? (
                            <>
                                <input
                                    className={styles.input}
                                    type="search"
                                    placeholder="Buscar por nombre o teléfono"
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)}
                                />
                                <select
                                    className={styles.input}
                                    value={clienteSeleccionado}
                                    onChange={(e) => {
                                        setClienteSeleccionado(e.target.value);
                                        setErrorLocal("");
                                    }}
                                >
                                    <option value="">
                                        {clientesFiltrados.length
                                            ? "Seleccioná un cliente"
                                            : "No se encontraron clientes"}
                                    </option>
                                    {clientesFiltrados.map((c) => (
                                        <option
                                            key={c.id_cliente ?? c.id}
                                            value={c.id_cliente ?? c.id}
                                        >
                                            {c.nombre} {c.apellido} · {c.telefono}
                                        </option>
                                    ))}
                                </select>
                            </>
                        ) : (
                            <div className={styles.gridCliente}>
                                <div>
                                    <input
                                        className={`${styles.input} ${errorCliente("nombre") ? "is-invalid" : ""}`}
                                        placeholder="Nombre"
                                        maxLength={80}
                                        aria-invalid={Boolean(errorCliente("nombre"))}
                                        value={clienteNuevo.nombre}
                                        onChange={(e) =>
                                            setClienteNuevo((v) => ({
                                                ...v,
                                                nombre: limpiarNombrePersona(e.target.value, 80),
                                            }))
                                        }
                                    />
                                    {errorCliente("nombre") && <small className="text-danger d-block">{errorCliente("nombre")}</small>}
                                </div>
                                <div>
                                    <input
                                        className={`${styles.input} ${errorCliente("apellido") ? "is-invalid" : ""}`}
                                        placeholder="Apellido"
                                        maxLength={50}
                                        aria-invalid={Boolean(errorCliente("apellido"))}
                                        value={clienteNuevo.apellido}
                                        onChange={(e) =>
                                            setClienteNuevo((v) => ({
                                                ...v,
                                                apellido: limpiarNombrePersona(e.target.value, 50),
                                            }))
                                        }
                                    />
                                    {errorCliente("apellido") && <small className="text-danger d-block">{errorCliente("apellido")}</small>}
                                </div>
                                <div>
                                    <input
                                        className={`${styles.input} ${errorCliente("telefono") ? "is-invalid" : ""}`}
                                        placeholder="Teléfono"
                                        maxLength={16}
                                        inputMode="numeric"
                                        aria-invalid={Boolean(errorCliente("telefono"))}
                                        value={clienteNuevo.telefono}
                                        onChange={(e) =>
                                            setClienteNuevo((v) => ({
                                                ...v,
                                                telefono: limpiarTelefono(e.target.value),
                                            }))
                                        }
                                    />
                                    {errorCliente("telefono") && <small className="text-danger d-block">{errorCliente("telefono")}</small>}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className={styles.seccion}>
                        <label className={styles.etiqueta} htmlFor="ticket-barbero">
                            Barbero {serviciosElegidos.length > 0
                                ? <span className="obligatorio">*</span>
                                : "(opcional)"}
                        </label>
                        <select
                            id="ticket-barbero"
                            className={styles.input}
                            value={barbero}
                            onChange={(e) => {
                                setBarbero(e.target.value);
                                setServiciosSeleccionados({});
                                setErrorLocal("");
                            }}
                        >
                            <option value="">
                                {serviciosElegidos.length > 0
                                    ? "Elegí un barbero"
                                    : "Sin barbero (solo productos)"}
                            </option>
                            {barberos.map((b) => (
                                <option key={b.id_empleado ?? b.id} value={b.id_empleado ?? b.id}>
                                    {[b.nombre, b.apellido].filter(Boolean).join(" ")}
                                </option>
                            ))}
                        </select>
                        {serviciosElegidos.length > 0 && (
                            <p className={styles.aviso}>Obligatorio para tickets con servicios.</p>
                        )}
                    </div>

                    <div className={styles.seccion}>
                        <div className={styles.etiqueta}>Servicios</div>
                        {!barbero ? (
                            <p className={styles.aviso}>Elegí un barbero para ver los servicios que realiza.</p>
                        ) : serviciosDelBarbero.length === 0 ? (
                            <p className={styles.aviso}>Este barbero no tiene servicios asignados.</p>
                        ) : (
                            <ul className={`${styles.lista} scrollbar-app`}>
                                {serviciosDelBarbero.map((s) => {
                                    const id = idDe(s);
                                    const seleccionado = Boolean(serviciosSeleccionados[id]);
                                    return (
                                        <li key={id}>
                                            <button
                                                type="button"
                                                className={`${styles.item} ${styles.itemServicio} ${seleccionado ? styles.itemSeleccionado : ""}`}
                                                aria-pressed={seleccionado}
                                                onClick={() => alternarServicio(id)}
                                            >
                                                <div>
                                                    <strong>{s.nombre}</strong>
                                                    <span>{dinero(s.precio)}</span>
                                                </div>
                                                {seleccionado && <span className={styles.seleccion}>Seleccionado</span>}
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>

                    <div className={styles.seccion}>
                        <div className={styles.etiqueta}>Productos</div>
                        {productos.length === 0 ? (
                            <p className={styles.aviso}>No hay productos cargados.</p>
                        ) : (
                            <ul className={`${styles.lista} scrollbar-app`}>
                                {productos.map((p) => {
                                    const id = idDe(p);
                                    const sinStock = Number(p.stock_actual) <= 0;
                                    const precioTexto = preciosProductos[id];
                                    const sinPrecio =
                                        !puedeEditarPrecio &&
                                        (precioTexto === "" || precioTexto == null);
                                    return (
                                        <li key={id} className={styles.item}>
                                            <div>
                                                <strong>{p.nombre}</strong>
                                                <span>Stock {p.stock_actual}</span>
                                            </div>
                                            <div className={styles.accionesProducto}>
                                                {puedeEditarPrecio ? (
                                                    <input
                                                        className={styles.precioItem}
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        inputMode="decimal"
                                                        placeholder="Precio"
                                                        aria-label={`Precio de venta de ${p.nombre}`}
                                                        value={precioTexto ?? ""}
                                                        onChange={(e) =>
                                                            setPreciosProductos((previos) => ({
                                                                ...previos,
                                                                [id]: limpiarDecimal(e.target.value),
                                                            }))
                                                        }
                                                    />
                                                ) : (
                                                    <span className={styles.precioFijo}>
                                                        {sinPrecio
                                                            ? "Sin precio"
                                                            : dinero(Number(precioTexto))}
                                                    </span>
                                                )}
                                                <input
                                                    className={styles.cantidad}
                                                    type="number"
                                                    min="0"
                                                    disabled={sinStock || sinPrecio}
                                                    title={
                                                        sinPrecio
                                                            ? "El administrador debe configurar el precio de venta"
                                                            : undefined
                                                    }
                                                    aria-label={`Cantidad de ${p.nombre}`}
                                                    value={cantProductos[id] ?? 0}
                                                    onChange={(e) =>
                                                        cambiarCantidad(
                                                            setCantProductos,
                                                            id,
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>

                    <p className={styles.total}>
                        Total <strong>{dinero(total)}</strong>
                    </p>
                </>
            )}
        </CajaModal>
    );
}
