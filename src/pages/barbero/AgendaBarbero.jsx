import ListaTurno from "../../components/cardListaTurno/ListaTurno.jsx";
import PageHeader from "../../components/pageLayout/PageHeader.jsx";
import PageShell from "../../components/pageLayout/PageShell.jsx";
import { IMAGENES } from "../../datos.js";

export default function AgendaBarbero() {
  return (
    <PageShell
      header={
        <PageHeader
          eyebrow="PANEL DEL BARBERO"
          title="MI AGENDA"
          description="Iniciá tus turnos. El cajero los finaliza al cobrar."
          image={IMAGENES.barbero.agenda}
        />
      }
    >
      <ListaTurno />
    </PageShell>
  );
}
