import { useEffect, useState } from "react";

import styles from "./RelojHeader.module.css";

const formatearHora = (fecha) => new Intl.DateTimeFormat("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
}).format(fecha);

export default function RelojHeader({ className = "" }) {
    const [ahora, setAhora] = useState(() => new Date());

    useEffect(() => {
        const intervalo = setInterval(() => setAhora(new Date()), 30_000);
        return () => clearInterval(intervalo);
    }, []);

    return (
        <time
            className={`${styles.reloj} ${className}`.trim()}
            dateTime={ahora.toISOString()}
            aria-label="Hora actual"
        >
            {formatearHora(ahora)}
        </time>
    );
}
