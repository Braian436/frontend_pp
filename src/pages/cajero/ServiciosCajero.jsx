import PageHeader from "../../components/pageLayout/PageHeader.jsx";
import PageShell from "../../components/pageLayout/PageShell.jsx";
import PageState from "../../components/pageLayout/PageState.jsx";
import { IMAGENES } from "../../datos.js";
import { useCajaApi } from "./cajaApi.js";
import { dinero } from "./cajaData.js";
import styles from "./ServiciosCajero.module.css";

export default function ServiciosCajero() {
    const { servicios, error } = useCajaApi();

    return (
        <PageShell
            className={styles.pagina}
            header={
                <PageHeader
                    eyebrow="Panel de caja"
                    title="Servicios"
                    description="Consultá los servicios disponibles y sus precios."
                    image={IMAGENES.cajero.servicios}
                    actions={<span className={styles.contador}>{servicios.length} servicios</span>}
                />
            }
        >
            {error && <PageState tipo="error" mensaje={error} />}

            {servicios.length === 0 ? (
                <PageState tipo="empty" mensaje="No hay servicios cargados." />
            ) : (
                <div className="row g-3">
                    {servicios.map((servicio) => (
                        <div className="col-12 col-md-6 col-xl-3" key={servicio.id}>
                            <article className={styles.servicio}>
                                <span className={styles.categoria}>Servicio</span>
                                <h2>{servicio.nombre}</h2>
                                <p>{servicio.descripcion || "Sin descripción."}</p>
                                <div className={styles.pieServicio}>
                                    <span className={styles.detalle}>Precio</span>
                                    <strong className={styles.precio}>
                                        {dinero(servicio.precio)}
                                    </strong>
                                </div>
                            </article>
                        </div>
                    ))}
                </div>
            )}
        </PageShell>
    );
}
