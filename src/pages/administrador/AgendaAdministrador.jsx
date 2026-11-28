import ListaTurno from "../../components/cardListaTurno/ListaTurno.jsx";
import PageHeader from "../../components/pageLayout/PageHeader.jsx";
import PageShell from "../../components/pageLayout/PageShell.jsx";
import { IMAGENES } from "../../datos.js";

export default function AgendaAdministrador() {
  return (
    <PageShell
      header={
        <PageHeader
          eyebrow="PANEL DE ADMINISTRACIÓN"
          title="MI AGENDA"
          description="Consultá y gestioná tus turnos"
          image={IMAGENES.admin.agenda}
        />
      }
    >
      <ListaTurno />
    </PageShell>
  );
}
