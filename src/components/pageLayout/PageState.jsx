import styles from "./pageLayout.module.css";

const MENSAJES = {
    loading: "Cargando...",
    error: "Ocurrió un error.",
    empty: "No hay datos para mostrar.",
};

export default function PageState({ tipo = "empty", mensaje, className = "" }) {
    return (
        <p
            className={`${styles.state} ${styles[tipo] ?? ""} ${className}`.trim()}
            role={tipo === "error" ? "alert" : tipo === "loading" ? "status" : undefined}
            aria-busy={tipo === "loading" ? "true" : undefined}
        >
            {mensaje ?? MENSAJES[tipo] ?? MENSAJES.empty}
        </p>
    );
}
