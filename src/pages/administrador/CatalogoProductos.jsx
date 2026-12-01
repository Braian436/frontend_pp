import { useCallback, useEffect, useState } from "react";
import { crearCatalogoApi, editarCatalogoApi, listarCatalogoApi } from "../../api/productosApi.js";
import PageHeader from "../../components/pageLayout/PageHeader.jsx";
import PageShell from "../../components/pageLayout/PageShell.jsx";
import PageState from "../../components/pageLayout/PageState.jsx";
import { IMAGENES } from "../../datos.js";
import CardProducto from "../../components/cardProducto/CardProducto";
import AdminCatalogModal from "../../components/adminCatalogModal/AdminCatalogModal";
import styles from "./Administrador.module.css";
import { extraerFilas, formatearPorcentaje } from "./adminCrud";
import {
    MENSAJES,
    esPorcentaje,
    limpiarDecimal,
    limpiarTexto,
} from "../../validacion/campos.js";

const CONFIGS = {
    marcas: {
        titulo: "Marcas",
        boton: "+ Nueva Marca",
        pk: "id_marca",
        conEstado: true,
        campos: [
            {
                name: "nombre",
                label: "Nombre",
                required: true,
                value: "",
                maxLength: 80,
                sanitize: (valor) => limpiarTexto(valor, 80),
                validate: (valor) => String(valor ?? "").trim() ? "" : "Completá el nombre.",
            },
            { name: "estado", label: "Estado", options: [{ value: "true", label: "Activo" }, { value: "false", label: "Inactivo" }], value: "true" },
        ],
        payload: (b) => ({ nombre: b.nombre.trim(), estado: b.estado === "true" || b.estado === true }),
        tarjeta: (x) => ({ nombre: x.nombre, descripcion: `Marca #${x.id_marca}`, estado: x.estado }),
    },
    categorias: {
        titulo: "Categorías",
        boton: "+ Nueva Categoría",
        pk: "id_categoria",
        conEstado: true,
        campos: [
            {
                name: "nombre",
                label: "Nombre",
                required: true,
                value: "",
                maxLength: 80,
                sanitize: (valor) => limpiarTexto(valor, 80),
                validate: (valor) => String(valor ?? "").trim() ? "" : "Completá el nombre.",
            },
            {
                name: "descripcion",
                label: "Descripción",
                value: "",
                maxLength: 80,
                sanitize: (valor) => limpiarTexto(valor, 80),
            },
            { name: "estado", label: "Estado", options: [{ value: "true", label: "Activo" }, { value: "false", label: "Inactivo" }], value: "true" },
        ],
        payload: (b) => ({ nombre: b.nombre.trim(), descripcion: b.descripcion?.trim() ?? "", estado: b.estado === "true" || b.estado === true }),
        tarjeta: (x) => ({ nombre: x.nombre, descripcion: x.descripcion || "Sin descripción", estado: x.estado }),
    },
    descuentos: {
        titulo: "Descuentos",
        boton: "+ Nuevo Descuento",
        pk: "id_descuento",
        conEstado: true,
        campos: [
            {
                name: "nombre",
                label: "Nombre",
                required: true,
                value: "",
                maxLength: 80,
                sanitize: (valor) => limpiarTexto(valor, 80),
                validate: (valor) => String(valor ?? "").trim() ? "" : "Completá el nombre.",
            },
            { name: "mayorista", label: "Tipo", options: [{ value: "false", label: "Minorista" }, { value: "true", label: "Mayorista" }], value: "false" },
            {
                name: "cantidad",
                label: "Porcentaje de descuento",
                type: "number",
                min: 0,
                max: 100,
                step: "0.01",
                required: true,
                value: "",
                inputMode: "decimal",
                sanitize: limpiarDecimal,
                validate: (valor) => esPorcentaje(valor) ? "" : MENSAJES.porcentaje,
                help: "0.50 = 50%. Si el descuento es 2x1, se aplica solo con cantidades pares.",
            },
            { name: "estado", label: "Estado", options: [{ value: "true", label: "Activo" }, { value: "false", label: "Inactivo" }], value: "true" },
        ],
        payload: (b) => ({ nombre: b.nombre.trim(), mayorista: b.mayorista === "true" || b.mayorista === true, cantidad: Number(b.cantidad), estado: b.estado === "true" || b.estado === true }),
        tarjeta: (x) => ({ nombre: x.nombre, descripcion: x.mayorista ? "Mayorista" : "Minorista", precios: [["Descuento", formatearPorcentaje(x.cantidad)]], estado: x.estado }),
    },
};

export default function CatalogoProductos({ tipo }) {
    const cfg = CONFIGS[tipo];
    const [items, setItems] = useState([]);
    const [actual, setActual] = useState(null);
    const [abierto, setAbierto] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const cargar = useCallback(async (signal) => {
        try {
            setItems(extraerFilas(await listarCatalogoApi(tipo, signal, { include_inactive: 1 })));
            setError("");
        } catch (fallo) {
            if (fallo.name !== "AbortError") setError(fallo.message);
        } finally {
            setLoading(false);
        }
    }, [tipo]);

    useEffect(() => {
        const controller = new AbortController();
        listarCatalogoApi(tipo, controller.signal, { include_inactive: 1 }).then((resp) => {
            setItems(extraerFilas(resp));
            setError("");
        }).catch((fallo) => {
            if (fallo.name !== "AbortError") setError(fallo.message);
        }).finally(() => {
            if (!controller.signal.aborted) setLoading(false);
        });
        return () => controller.abort();
    }, [tipo]);

    const guardar = async (body) => {
        setSaving(true);
        setError("");
        try {
            const payload = cfg.payload(body);
            if (actual) await editarCatalogoApi(tipo, actual[cfg.pk], payload);
            else await crearCatalogoApi(tipo, payload);
            setAbierto(false);
            await cargar();
        } catch (fallo) {
            setError(fallo.message);
        } finally {
            setSaving(false);
        }
    };

    const cambiarEstado = async (item, estado) => {
        setLoading(true);
        try {
            await editarCatalogoApi(tipo, item[cfg.pk], { estado });
            await cargar();
        } catch (fallo) {
            setError(fallo.message);
            setLoading(false);
        }
    };

    return (
        <PageShell
            header={
                <PageHeader
                    eyebrow="— PANEL DE ADMINISTRACIÓN"
                    title={cfg.titulo}
                    image={IMAGENES.admin[tipo]}
                    actions={
                        <button className={`btn ${styles.botonNuevo}`} onClick={() => { setActual(null); setError(""); setAbierto(true); }}>
                            {cfg.boton}
                        </button>
                    }
                />
            }
        >
            {loading && <PageState tipo="loading" mensaje={`Cargando ${cfg.titulo.toLowerCase()}...`} />}
            {error && !abierto && <PageState tipo="error" mensaje={error} />}

            <div className="row g-4">
                {items.map((item) => (
                    <div className="col-12 col-md-6 col-lg-4" key={item[cfg.pk]}>
                        <CardProducto
                            tarjeta={cfg.tarjeta(item)}
                            conFoto={false}
                            onEditar={() => { setActual(item); setError(""); setAbierto(true); }}
                            onCambioEstado={cfg.conEstado ? (estado) => cambiarEstado(item, estado) : undefined}
                        />
                    </div>
                ))}
            </div>

            {!loading && !items.length && <PageState tipo="empty" mensaje={`No hay ${cfg.titulo.toLowerCase()}.`} />}

            {abierto && (
                <AdminCatalogModal
                    titulo={actual ? `Editar ${cfg.titulo.slice(0, -1).toLowerCase()}` : cfg.boton.replace("+ ", "")}
                    item={actual}
                    campos={cfg.campos}
                    guardar={guardar}
                    cerrar={() => setAbierto(false)}
                    saving={saving}
                    error={error}
                />
            )}
        </PageShell>
    );
}
