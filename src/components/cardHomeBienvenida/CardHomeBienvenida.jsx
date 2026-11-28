import styles from "./CardHomeBienvenida.module.css";

const ETIQUETAS = { h1: "h1", h2: "h2", h3: "h3", h4: "h4", p: "p", div: "div" };

export default function CardHomeBienvenida({
  titulo,
  descripcion,
  detalle,
  etiqueta,
  subtitulo,
  tituloTag = "h1",
  variante = "banner",
  tamano = "normal",
  imagenFondo,
  opacidadFondo = 0.58,
  posicionFondo,
  sinFondo = false,
  derecha,
  children,
  className = "",
  style: estilo,
  contenidoClassName = "",
  textoClassName = "",
  etiquetaClassName = "",
  tituloClassName = "",
  subtituloClassName = "",
  derechaClassName = "",
  sinMargen = false,
}) {
  const Titulo = ETIQUETAS[tituloTag] ?? "h1";
  const textoEtiqueta = etiqueta ?? titulo;
  const textoTitulo = descripcion;
  const textoSubtitulo = subtitulo ?? detalle;
  const esBanner = variante === "banner";

  const capaFondo =
    !sinFondo && imagenFondo
      ? `linear-gradient(rgba(0, 0, 0, ${opacidadFondo}), rgba(0, 0, 0, ${opacidadFondo})), url("${imagenFondo}")`
      : undefined;

  const estiloSeccion = {
    ...(capaFondo ? { backgroundImage: capaFondo } : null),
    ...(posicionFondo ? { backgroundPosition: posicionFondo } : null),
    ...estilo,
  };
  const margen = !esBanner || sinMargen ? "" : "mb-4";

  return (
    <div
      className={`${esBanner ? styles.banner : styles.panel} ${!esBanner && tamano === "grande" ? styles.panelGrande : ""} ${margen} ${className}`.trim()}
      style={estiloSeccion}
    >
      <div className={`${esBanner ? styles.bannerTexto : styles.panelTexto} ${textoClassName}`.trim()}>
        {textoEtiqueta != null && textoEtiqueta !== "" ? (
          <p className={`${esBanner ? styles.etiqueta : styles.etiquetaPanel} ${etiquetaClassName}`.trim()}>
            {textoEtiqueta}
          </p>
        ) : null}
        {textoTitulo != null && textoTitulo !== "" ? (
          <Titulo className={`${esBanner ? styles.titulo : styles.tituloPanel} ${tituloClassName}`.trim()}>
            {textoTitulo}
          </Titulo>
        ) : null}
        {textoSubtitulo != null && textoSubtitulo !== "" ? (
          <div className={`${esBanner ? styles.subtitulo : styles.subtituloPanel} ${subtituloClassName}`.trim()}>
            {textoSubtitulo}
          </div>
        ) : null}
        {children}
      </div>
      {derecha ? (
        <div className={`${esBanner ? styles.derechaBanner : styles.derechaPanel} ${derechaClassName} ${contenidoClassName}`.trim()}>
          {derecha}
        </div>
      ) : null}
    </div>
  );
}
