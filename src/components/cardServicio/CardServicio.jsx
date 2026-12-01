import { useState } from "react";
import { urlArchivo } from "../../api/media.js";
import styles from "./CardServicio.module.css";

const monto = (valor) => new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
}).format(Number(valor) || 0);

export default function CardServicio({
    nombre,
    descripcion,
    precio,
    foto,
    comision = null,
    className = "",
    compacta = false,
    barberos = [],
    barberosDisponibles = [],
    administracion,
    onEditar,
    onEliminar,
    onAgregarBarbero,
}) {
    const [barberoId, setBarberoId] = useState("");
    const porcentaje = Number(comision) || 0;
    const recibe = comision == null ? null : (Number(precio) || 0) * porcentaje / 100;

    const asignar = (e) => {
        e.preventDefault();
        if (!barberoId || !onAgregarBarbero) return;
        onAgregarBarbero(barberoId);
        setBarberoId("");
    };

    return (
        <div className={`${styles.card} ${compacta ? styles.compacta : ""} ${className}`.trim()}>
            <div className={styles.imagen}>
                {foto ? (
                    <img src={urlArchivo(foto)} alt={nombre || "Servicio"} className={styles.imagenFoto} />
                ) : (
                    <span className={styles.imagenTexto}>Imagen próximamente</span>
                )}
            </div>

            <div className={styles.contenido}>
                <h3 className={styles.nombre}>{nombre}</h3>
                <p className={styles.descripcion}>{descripcion}</p>

                {recibe != null && (
                    <p className={styles.recibe}>
                        Recibís <strong>{monto(recibe)}</strong> por servicio
                        {porcentaje > 0 ? ` (${porcentaje.toLocaleString("es-AR")}% comisión)` : ""}
                    </p>
                )}

                {(barberos.length > 0 || administracion) && (
                    <div className={styles.barberosBloque}>
                        <div className={styles.barberos}>
                            {barberos.length > 0 ? barberos.map((b) => {
                                const etiqueta = typeof b === "string" ? b : b.nombre;
                                const key = typeof b === "string" ? b : b.id_empleado_servicio;
                                return (
                                    <span key={key} className={styles.barberoTag}>
                                        {etiqueta}
                                    </span>
                                );
                            }) : <span className={styles.sinBarberos}>Sin barberos asignados</span>}
                        </div>

                        {administracion && onAgregarBarbero && barberosDisponibles.length > 0 && (
                            <form className={styles.asignarForm} onSubmit={asignar}>
                                <select
                                    className={styles.selectBarbero}
                                    value={barberoId}
                                    onChange={(e) => setBarberoId(e.target.value)}
                                    aria-label={`Añadir barbero a ${nombre}`}
                                >
                                    <option value="">Añadir barbero...</option>
                                    {barberosDisponibles.map((b) => (
                                        <option key={b.id} value={b.id}>{b.nombre}</option>
                                    ))}
                                </select>
                                <button type="submit" className={styles.botonAsignar} disabled={!barberoId}>
                                    + Añadir
                                </button>
                            </form>
                        )}
                    </div>
                )}

                <div className={`${styles.footer} ${administracion ? "" : styles.footerSoloPrecio}`}>
                    <span className={styles.precio}>{monto(precio)}</span>

                    {administracion && (
                        <div className={styles.adminAcciones}>
                            <button type="button" className={styles.boton} onClick={onEditar}>Editar</button>
                            {onEliminar && (
                                <button type="button" className={`${styles.boton} ${styles.botonEliminar}`} onClick={onEliminar}>Eliminar</button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
