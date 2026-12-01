import { useCallback, useEffect, useState } from "react";
import { cargarDatosProductos, crearProductoApi, editarProductoApi } from "../../api/productosApi.js";
import { urlArchivo } from "../../api/media.js";
import PageHeader from "../../components/pageLayout/PageHeader.jsx";
import PageShell from "../../components/pageLayout/PageShell.jsx";
import PageState from "../../components/pageLayout/PageState.jsx";
import { IMAGENES } from "../../datos.js";
import CardProducto from "../../components/cardProducto/CardProducto";
import AdminCatalogModal from "../../components/adminCatalogModal/AdminCatalogModal";
import styles from "./Administrador.module.css";
import { construirFormData, construirProducto, formatearPorcentaje } from "./adminCrud";
import {
    MENSAJES,
    esDecimalNoNegativo,
    esEnteroPositivo,
    limpiarDecimal,
    limpiarEntero,
    limpiarTexto,
} from "../../validacion/campos.js";

export default function GestionProductos({ soloLectura = false }) {
    const [datos, setDatos] = useState({ productos: [], marcas: [], categorias: [], descuentos: [], precios: [] });
    const [producto, setProducto] = useState(null);
    const [abierto, setAbierto] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const cargar = useCallback(async () => {
        try {
            const respuesta = await cargarDatosProductos(
                undefined,
                soloLectura ? {} : { include_inactive: 1 },
            );
            setDatos(respuesta);
            setError("");
        } catch (fallo) {
            setError(fallo.message);
        } finally {
            setLoading(false);
        }
    }, [soloLectura]);

    useEffect(() => {
        cargarDatosProductos(undefined, soloLectura ? {} : { include_inactive: 1 }).then((respuesta) => {
            setDatos(respuesta);
            setError("");
        }).catch((fallo) => {
            setError(fallo.message);
        }).finally(() => {
            setLoading(false);
        });
    }, [soloLectura]);

    const precios = new Map(datos.precios.map((item) => [item.id_producto, item]));
    const productos = datos.productos.map((item) => ({
        ...item,
        ...precios.get(item.id_producto),
    }));
    const opcionCatalogo = (item, id, nombre, actualId) => {
        const activo = item.estado !== false;
        const seleccionado = String(actualId ?? "") === String(id);
        if (!activo && !seleccionado) return null;
        return { value: String(id), label: activo ? nombre : `${nombre} (inactivo)`, disabled: !activo };
    };

    const campos = [
        {
            name: "nombre",
            label: "Nombre",
            required: true,
            value: "",
            maxLength: 100,
            sanitize: (valor) => limpiarTexto(valor, 100),
            validate: (valor) => String(valor ?? "").trim() ? "" : "Completá el nombre.",
        },
        {
            name: "descripcion",
            label: "Descripción",
            value: "",
            maxLength: 255,
            sanitize: (valor) => limpiarTexto(valor, 255),
        },
        {
            name: "stock_actual",
            label: "Stock actual",
            type: "number",
            min: 0,
            required: true,
            value: "",
            inputMode: "numeric",
            sanitize: limpiarEntero,
            validate: (valor) => esEnteroPositivo(valor, { min: 0 }) ? "" : MENSAJES.entero,
        },
        {
            name: "stock_minimo",
            label: "Stock mínimo",
            type: "number",
            min: 0,
            value: "",
            inputMode: "numeric",
            sanitize: limpiarEntero,
            validate: (valor) => String(valor ?? "").trim() === "" || esEnteroPositivo(valor, { min: 0 }) ? "" : MENSAJES.entero,
        },
        {
            name: "precio_venta",
            label: "Precio de venta",
            type: "number",
            min: 0,
            step: "0.01",
            value: "",
            inputMode: "decimal",
            sanitize: limpiarDecimal,
            validate: (valor) => String(valor ?? "").trim() === "" || esDecimalNoNegativo(valor) ? "" : MENSAJES.decimalNoNegativo,
        },
        { name: "estado", label: "Estado", options: [{ value: "true", label: "Activo" }, { value: "false", label: "Inactivo" }], value: "true" },
        { name: "id_marca", label: "Marca", required: true, options: datos.marcas.map((m) => opcionCatalogo(m, m.id_marca, m.nombre, producto?.id_marca)).filter(Boolean), value: "" },
        { name: "id_categoria", label: "Categoría", required: true, options: datos.categorias.map((c) => opcionCatalogo(c, c.id_categoria, c.nombre, producto?.id_categoria)).filter(Boolean), value: "" },
        { name: "id_descuento", label: "Descuento", required: true, options: datos.descuentos.map((d) => opcionCatalogo(d, d.id_descuento, `${d.nombre} · ${d.mayorista ? "Mayorista" : "Minorista"} · ${formatearPorcentaje(d.cantidad)}`, producto?.id_descuento)).filter(Boolean), value: "" },
    ];
    const guardar = async (entrada) => {
        const { fotoArchivo, fotoQuitar, ...body } = entrada;
        const payload = construirProducto(body);
        const datosEnvio = fotoArchivo || fotoQuitar
            ? construirFormData(payload, { archivo: fotoArchivo, campo: "foto", quitar: fotoQuitar })
            : payload;
        setSaving(true);
        setError("");
        try {
            if (producto) await editarProductoApi(producto.id_producto, datosEnvio);
            else await crearProductoApi(datosEnvio);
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
                    eyebrow={soloLectura ? "— PANEL DE CAJA" : "— PANEL DE ADMINISTRACIÓN"}
                    title="Productos"
                    image={IMAGENES.admin.productos}
                    actions={soloLectura ? undefined : (
                        <button className={`btn ${styles.botonNuevo}`} onClick={() => { setProducto(null); setAbierto(true); }}>
                            + Nuevo Producto
                        </button>
                    )}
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
                            onEditar={soloLectura ? undefined : () => { setProducto(prod); setAbierto(true); }}
                            onCambioEstado={soloLectura ? undefined : (estado) => cambiarEstado(prod, estado)}
                        />
                    </div>
                ))}
            </div>

            {!loading && !productos.length && <PageState tipo="empty" mensaje="No hay productos." />}

            {abierto && <AdminCatalogModal titulo={producto ? "Editar producto" : "Nuevo producto"} item={producto} campos={campos} guardar={guardar} cerrar={() => setAbierto(false)} saving={saving} error={error} conFoto fotoActual={urlArchivo(producto?.foto)} />}
        </PageShell>
    );
}