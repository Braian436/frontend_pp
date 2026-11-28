import { useEffect, useState } from "react";
import ConfirmarEliminacionModal from "../../components/confirmarEliminacionModal/ConfirmarEliminacionModal.jsx";
import PageHeader from "../../components/pageLayout/PageHeader.jsx";
import PageShell from "../../components/pageLayout/PageShell.jsx";
import PageState from "../../components/pageLayout/PageState.jsx";
import { IMAGENES } from "../../datos.js";
import EmpleadoCard from "../../components/empleadoCard/EmpleadoCard";
import EmpleadoFiltros from "../../components/empleadoFiltro/EmpleadoFiltro";
import EmpleadoModal from "../../components/empleadoModal/EmpleadoModal";
import { apiRequest } from "../../api/apiRequest.js";
import styles from "./Administrador.module.css";
import { construirEmpleado, extraerFilas, normalizarEmpleado, useCrudApi } from "./adminCrud.js";

export default function Empleados() {
  const crud = useCrudApi("/empleados/", "empleados");
  const empleados = crud.items.map(normalizarEmpleado);

  const [gruposUsuario, setGruposUsuario] = useState([]);
  const [errorOpciones, setErrorOpciones] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState("todos");

  const [mostrarModal, setMostrarModal] = useState(false);
  const [empleadoEditar, setEmpleadoEditar] = useState(null);
  const [empleadoAEliminar, setEmpleadoAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState("");

  useEffect(() => {
    let activo = true;
    const cargarOpciones = async () => {
      try {
        const gruposData = await apiRequest("/grupos/");
        if (!activo) return;
        setGruposUsuario(extraerFilas(gruposData, "groups"));
      } catch (fallo) {
        if (activo) setErrorOpciones(fallo.message);
      }
    };

    void cargarOpciones();
    return () => {
      activo = false;
    };
  }, []);

  const empleadosFiltrados = empleados.filter((empleado) => {
    const texto = busqueda.toLowerCase().trim();

    const nombreCompleto = `${empleado.nombre} ${empleado.apellido}`.toLowerCase();
    const coincideBusqueda = nombreCompleto.includes(texto) ||
      String(empleado.dni).includes(texto);

    const coincideEstado =
      filtro === "todos" || empleado.estado === filtro;

    return coincideBusqueda && coincideEstado;
  });

  const nuevoEmpleado = () => {
    setEmpleadoEditar(null);
    setMostrarModal(true);
  };

  const editarEmpleado = (empleado) => {
    setEmpleadoEditar(empleado);
    setMostrarModal(true);
  };

  const cerrarModal = () => {
    setMostrarModal(false);
    setEmpleadoEditar(null);
  };

  const guardarEmpleado = async (datos) => {
    const { archivoFoto, ...body } = datos;
    void archivoFoto;
    const payload = construirEmpleado(body);
    const ok = empleadoEditar
      ? await crud.editar(empleadoEditar, payload)
      : await crud.crear(payload);
    if (ok) cerrarModal();
  };

  const abrirEliminar = (empleado) => {
    setErrorEliminar("");
    setEmpleadoAEliminar(empleado);
  };

  const confirmarEliminar = async () => {
    if (!empleadoAEliminar) return;
    setEliminando(true);
    setErrorEliminar("");
    const ok = await crud.eliminar(empleadoAEliminar);
    if (ok) {
      setEmpleadoAEliminar(null);
    } else {
      setErrorEliminar("No se pudo eliminar el empleado.");
    }
    setEliminando(false);
  };

  return (
    <PageShell
      header={
        <PageHeader
          eyebrow="— PANEL DE ADMINISTRACIÓN"
          title="Empleados"
          image={IMAGENES.admin.empleados}
          actions={
            <button
              type="button"
              className={`btn ${styles.botonNuevo}`}
              onClick={nuevoEmpleado}
            >
              + Nuevo empleado
            </button>
          }
        />
      }
    >
      <EmpleadoFiltros
        busqueda={busqueda}
        setBusqueda={setBusqueda}
        filtro={filtro}
        setFiltro={setFiltro}
        empleados={empleados}
      />

      {errorOpciones && <PageState tipo="error" mensaje={errorOpciones} />}
      {crud.loading && <PageState tipo="loading" mensaje="Cargando empleados..." />}
      {crud.error && <PageState tipo="error" mensaje={crud.error} />}

      <p className={styles.cantidad}>
        {empleadosFiltrados.length} EMPLEADOS
      </p>

      <div className="row g-4">
        {empleadosFiltrados.map((empleado) => (
          <div
            key={empleado.id}
            className="col-12 col-md-6 col-lg-4"
          >
            <EmpleadoCard
              empleado={empleado}
              onEditar={editarEmpleado}
              onEliminar={abrirEliminar}
            />
          </div>
        ))}
      </div>

      {empleadosFiltrados.length === 0 && (
        <PageState tipo="empty" mensaje="No se encontraron empleados." />
      )}

      {mostrarModal && (
        <EmpleadoModal
          key={empleadoEditar?.id ?? "nuevo"}
          empleado={empleadoEditar}
          cerrar={cerrarModal}
          guardar={guardarEmpleado}
          saving={crud.saving}
          error={crud.error}
          grupos={gruposUsuario}
        />
      )}

      {empleadoAEliminar && (
        <ConfirmarEliminacionModal
          titulo="Eliminar empleado"
          entidad={`${empleadoAEliminar.nombre} ${empleadoAEliminar.apellido}`.trim()}
          onCancelar={() => setEmpleadoAEliminar(null)}
          onConfirmar={confirmarEliminar}
          procesando={eliminando}
          error={errorEliminar}
        />
      )}
    </PageShell>
  );
}
