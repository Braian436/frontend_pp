import CardHomeBienvenida from "../../components/cardHomeBienvenida/CardHomeBienvenida.jsx";
import ListaTurno from "../../components/cardListaTurno/ListaTurno.jsx";
import { IMAGENES } from "../../datos.js";

import styles from "../barbero/HomeBarber.module.css";

export default function AgendaAdministrador() {
  return (
    <div className={styles.contenedorPrincipal}>
      <CardHomeBienvenida
        variante="panel"
        titulo="PANEL DE ADMINISTRACIÓN"
        descripcion="MI AGENDA"
        detalle="Consultá y gestioná tus turnos"
        imagenFondo={IMAGENES.admin.agenda}
      />

      <ListaTurno />
    </div>
  );
}
