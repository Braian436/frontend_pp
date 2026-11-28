import CardHomeBienvenida from "../../components/cardHomeBienvenida/CardHomeBienvenida.jsx";
import ListaTurno from "../../components/cardListaTurno/ListaTurno.jsx";
import { IMAGENES } from "../../datos.js";

import styles from "./HomeBarber.module.css";
export default function AgendaBarbero() {
  return (
    <div className={styles.contenedorPrincipal}>
      <CardHomeBienvenida
        variante="panel"
        titulo="PANEL DEL BARBERO"
        descripcion="MI AGENDA"
        detalle="Consultá tus turnos"
        imagenFondo={IMAGENES.barbero.agenda}
      />

      <ListaTurno />
    </div>
  );
}