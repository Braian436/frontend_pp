import CardHomeBienvenida from "../cardHomeBienvenida/CardHomeBienvenida.jsx";

export default function PageHeader({
    eyebrow,
    title,
    description,
    image,
    actions,
    size = "normal",
    children,
    className = "",
}) {
    return (
        <CardHomeBienvenida
            variante="panel"
            tamano={size}
            etiqueta={eyebrow}
            descripcion={title}
            subtitulo={description}
            imagenFondo={image}
            derecha={actions}
            className={className}
        >
            {children}
        </CardHomeBienvenida>
    );
}
