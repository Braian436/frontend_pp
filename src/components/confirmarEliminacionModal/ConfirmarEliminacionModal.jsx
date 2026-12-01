import { createPortal } from "react-dom";
import { LuTrash2 } from "react-icons/lu";

import CajaModal from "../cajaModal/CajaModal.jsx";
import styles from "./ConfirmarEliminacionModal.module.css";

export default function ConfirmarEliminacionModal({
    titulo = "Eliminar registro",
    entidad,
    detalle = "Esta acción no se puede deshacer.",
    onCancelar,
    onConfirmar,
    procesando = false,
    error = "",
}) {
    return createPortal(
        <CajaModal
            titulo={titulo}
            descripcion={detalle}
            icono={LuTrash2}
            onCerrar={onCancelar}
            onConfirmar={onConfirmar}
            textoConfirmar="Eliminar"
            procesando={procesando}
            error={error}
            peligro
        >
            <p className={styles.mensaje}>
                ¿Seguro que querés eliminar{" "}
                <strong>{entidad || "este registro"}</strong>?
            </p>
        </CajaModal>,
        document.body
    );
}
