import { useCallback, useEffect, useState } from "react";
import { cargarDatosProductos, crearProductoApi, editarProductoApi } from "../../api/productosApi.js";
import PageHeader from "../../components/pageLayout/PageHeader.jsx";
import PageShell from "../../components/pageLayout/PageShell.jsx";
import PageState from "../../components/pageLayout/PageState.jsx";
import { IMAGENES } from "../../datos.js";
import CardProducto from "../../components/cardProducto/CardProducto";
import AdminCatalogModal from "../../components/adminCatalogModal/AdminCatalogModal";
import styles from "./Administrador.module.css";
import { construirProducto } from "./adminCrud";

export default function GestionProductos() {
    const [datos, setDatos] = useState({ productos: [], marcas: [], categorias: [], descuentos: [], precios: [] });
    const [producto, setProducto] = useState(null);
    const [abierto, setAbierto] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const cargar = useCallback(async () => {
        try {
            const respuesta = await cargarDatosProductos();
            setDatos(respuesta);
            setError("");
        } catch (fallo) {
            setError(fallo.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        cargarDatosProductos().then((respuesta) => {
            setDatos(respuesta);
            setError("");
        }).catch((fallo) => {
            setError(fallo.message);
        }).finally(() => {
            setLoading(false);
        });
    }, []);

    const precios = new Map(datos.precios.map((item) => [item.id_producto, item]));
    const productos = datos.productos.map((item) => ({
        ...item,
        ...precios.get(item.id_producto),
    }));
    const campos = [
        { name: "nombre", label: "Nombre", required: true, value: "" },
        { name: "descripcion", label: "Descripción", value: "" },
        { name: "stock_actual", label: "Stock actual", type: "number", min: 0, required: true, value: "" },
        { name: "stock_minimo", label: "Stock mínimo", type: "number", min: 0, value: "" },
        { name: "estado", label: "Estado", options: [{ value: "true", label: "Activo" }, { value: "false", label: "Inactivo" }], value: "true" },
        { name: "id_marca", label: "Marca", required: true, options: datos.marcas.map(({ id_marca, nombre }) => ({ value: String(id_marca), label: nombre })), value: "" },
        { name: "id_categoria", label: "Categoría", required: true, options: datos.categorias.map(({ id_categoria, nombre }) => ({ value: String(id_categoria), label: nombre })), value: "" },
        { name: "id_descuento", label: "Descuento", required: true, options: datos.descuentos.map(({ id_descuento, nombre, mayorista, cantidad }) => ({ value: String(id_descuento), label: `${nombre} · ${mayorista ? "Mayorista" : "Minorista"} · ${cantidad ?? "Sin cantidad"}` })), value: "" },
    ];
    const guardar = async (body) => {
        const payload = construirProducto(body);
        setSaving(true);
        setError("");
        try {
            if (producto) await editarProductoApi(producto.id_producto, payload);
            else await crearProductoApi(payload);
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
            await editarProductoApi(item.id_producto, { estado });
            await cargar();
        } catch (fallo) {
            setError(fallo.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <PageShell
            header={
                <PageHeader
                    eyebrow="— PANEL DE ADMINISTRACIÓN"
                    title="Productos"
                    image={IMAGENES.admin.productos}
                    actions={
                        <button className={`btn ${styles.botonNuevo}`} onClick={() => { setProducto(null); setAbierto(true); }}>
                            + Nuevo Producto
                        </button>
                    }
                />
            }
        >
            {loading && <PageState tipo="loading" mensaje="Cargando productos..." />}
            {error && <PageState tipo="error" mensaje={error} />}

            <div className="row g-4">
                {productos.map((prod) => (
                    <div className="col-12 col-md-6 col-lg-4" key={prod.id_producto}>
                        <CardProducto
                            producto={prod}
                            onEditar={() => { setProducto(prod); setAbierto(true); }}
                            onCambioEstado={(estado) => cambiarEstado(prod, estado)}
                        />
                    </div>
                ))}
            </div>

            {!loading && !productos.length && <PageState tipo="empty" mensaje="No hay productos." />}

            {abierto && <AdminCatalogModal titulo={producto ? "Editar producto" : "Nuevo producto"} item={producto} campos={campos} guardar={guardar} cerrar={() => setAbierto(false)} saving={saving} error={error} />}
        </PageShell>
    );
}