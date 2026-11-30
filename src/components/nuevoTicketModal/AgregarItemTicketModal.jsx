import { useEffect, useState } from "react";
import { LuPlus } from "react-icons/lu";
import CajaModal from "../cajaModal/CajaModal.jsx";
import { apiRequest } from "../../api/apiRequest.js";
import { normalizarFilas } from "../../pages/cajero/cajaData.js";
import styles from "./NuevoTicketModal.module.css";

export default function AgregarItemTicketModal({ ticket, onCerrar, onConfirmar, procesando = false, error = "" }) {
    const [cargando, setCargando] = useState(true);
    const [servicios, setServicios] = useState([]);
    const [productos, setProductos] = useState([]);
    const [tipo, setTipo] = useState("servicio");
    const [idItem, setIdItem] = useState("");
    const [cantidad, setCantidad] = useState(1);
    const [precio, setPrecio] = useState("");
    const [localError, setLocalError] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        const cargar = async () => {
            const pedir = (r) => apiRequest(r, { signal: controller.signal }).catch(() => []);
            const rutaServicios = ticket?.idBarbero
                ? `/servicios/?id_empleado=${encodeURIComponent(ticket.idBarbero)}`
                : "/servicios/";
            const [servs, prods, precios] = await Promise.all([pedir(rutaServicios), pedir("/productos/"), pedir("/productos/precios/")]);
            if (controller.signal.aborted) return;
            const filasPrecios = normalizarFilas(precios, ["precios"]);
            const mapa = new Map(filasPrecios.map((p) => [String(p.id_producto), p.precio_ultima_venta]));
            setServicios(normalizarFilas(servs, ["servicios"]));
            setProductos(normalizarFilas(prods, ["productos"]).map((p) => {
                const precioVenta = p.precio_venta ?? mapa.get(String(p.id_producto ?? p.id)) ?? null;
                return { ...p, precio: precioVenta };
            }));
            setCargando(false);
        };
        void cargar();
        return () => controller.abort();
    }, [ticket]);

    const opciones = tipo === "servicio" ? servicios : productos;

    const elegir = (valor) => {
        setIdItem(valor);
        if (tipo === "producto") {
            const producto = productos.find((p) => String(p.id_producto ?? p.id) === String(valor));
            setPrecio(producto?.precio != null ? String(producto.precio) : "");
        }
    };

    const cambiarTipo = (nuevo) => {
        setTipo(nuevo);
        setIdItem("");
        setPrecio("");
        setLocalError("");
    };

    const confirmar = () => {
        if (!idItem) { setLocalError("Seleccioná un ítem."); return; }
        const cant = Math.max(1, Number(cantidad) || 1);
        if (tipo === "producto" && (precio === "" || Number(precio) < 0 || Number.isNaN(Number(precio)))) {
            setLocalError("Indicá el precio de venta del producto.");
            return;
        }
        setLocalError("");
        onConfirmar({
            tipo,
            id_item: Number(idItem),
            cantidad: cant,
            ...(tipo === "producto" ? { precio_unitario: Number(precio) } : {}),
        });
    };

    return (
        <CajaModal
            titulo="Agregar al ticket"
            descripcion={`Ticket #${ticket.id} · ${ticket.cliente}${ticket.barbero ? ` · ${ticket.barbero}` : ""}`}
            icono={LuPlus}
            onCerrar={onCerrar}
            onConfirmar={confirmar}
            textoConfirmar="Agregar"
            procesando={procesando || cargando}
            error={localError || error}
        >
            {cargando ? <p className={styles.aviso}>Cargando...</p> : (
                <>
                    <div className={styles.seccion}>
                        <div className={styles.etiqueta}>Tipo</div>
                        <div className={styles.pestanas}>
                            <button type="button" className={`${styles.pestana} ${tipo === "servicio" ? styles.activa : ""}`} onClick={() => cambiarTipo("servicio")}>Servicio</button>
                            <button type="button" className={`${styles.pestana} ${tipo === "producto" ? styles.activa : ""}`} onClick={() => cambiarTipo("producto")}>Producto</button>
                        </div>
                    </div>
                    <div className={styles.seccion}>
                        <label className={styles.etiqueta} htmlFor="agregar-item">Ítem</label>
                        <select id="agregar-item" className={styles.input} value={idItem} onChange={(e) => elegir(e.target.value)}>
                            <option value="">Seleccionar...</option>
                            {opciones.length === 0 && tipo === "producto" && (
                                <option value="" disabled>No hay productos activos</option>
                            )}
                            {opciones.map((o) => {
                                const id = o.id_servicio ?? o.id_producto ?? o.id;
                                const nombre = o.nombre;
                                const valor = o.precio;
                                const stock = tipo === "producto" ? ` · stock ${o.stock_actual ?? 0}` : "";
                                return <option key={id} value={id}>{nombre} {valor != null ? `- $${Number(valor).toLocaleString("es-AR")}` : " - Sin precio"}{stock}</option>;
                            })}
                        </select>
                    </div>
                    {tipo === "producto" && (
                        <div className={styles.seccion}>
                            <label className={styles.etiqueta} htmlFor="agregar-precio">Precio unitario</label>
                            <input id="agregar-precio" className={styles.input} type="number" min="0" step="0.01" inputMode="decimal" value={precio} onChange={(e) => setPrecio(e.target.value)} placeholder="Precio de venta" />
                        </div>
                    )}
                    <div className={styles.seccion}>
                        <label className={styles.etiqueta} htmlFor="agregar-cantidad">Cantidad</label>
                        <input id="agregar-cantidad" className={styles.input} type="number" min="1" value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
                    </div>
                </>
            )}
        </CajaModal>
    );
}