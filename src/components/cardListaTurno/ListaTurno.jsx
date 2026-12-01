import { useCallback, useEffect, useMemo, useState } from "react";

import { apiRequest } from "../../api/apiRequest.js";
import { urlArchivo } from "../../api/media.js";
import { useAuth } from "../../auth/useAuth.js";
import CardTurno from "../cardCardTurnoAgenda/CardTurno";
import ReservaTurnoModal from "../reservaTurnoModal/ReservaTurnoModal.jsx";
import {
  claveFecha,
  listarTurnosBarbero,
} from "../../pages/barbero/barberoApi.js";
import styles from "./ListaTurno.module.css";

const FILTROS = [
  { valor: "todos", texto: "todos" },
  { valor: "finalizado", texto: "finalizado" },
  { valor: "enCurso", texto: "en curso" },
  { valor: "pendiente", texto: "pendiente" },
];

export default function ListaTurno() {
  const { idEmpleado, nombre, usuario, rol } = useAuth();
  const empleado = idEmpleado || "";

  const [turnos, setTurnos] = useState([]);
  const [filtro, setFiltro] = useState("todos");
  const [fecha, setFecha] = useState(() => new Date());
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [foto, setFoto] = useState({ id: null, url: "" });

  const fechaClave = claveFecha(fecha);

  const consultar = useCallback(
    (signal) => listarTurnosBarbero({ empleado, fecha: fechaClave, signal }),
    [empleado, fechaClave]
  );

  useEffect(() => {
    if (!empleado) return undefined;

    const controller = new AbortController();
    apiRequest("/barberos/", { signal: controller.signal })
      .then((datos) => {
        const filas = Array.isArray(datos) ? datos : datos?.results ?? [];
        const propio = filas.find((b) => String(b.id_empleado) === String(empleado));
        setFoto({ id: empleado, url: propio?.foto_empleado ?? "" });
      })
      .catch(() => setFoto({ id: empleado, url: "" }));

    return () => controller.abort();
  }, [empleado]);

  useEffect(() => {
    const controller = new AbortController();

    const cargar = async () => {
      if (!empleado) {
        setTurnos([]);
        setError(
          rol === "Administrador"
            ? "Tu usuario no tiene un empleado vinculado. Vinculá tu cuenta en Empleados para usar la agenda."
            : "Tu usuario no tiene un barbero vinculado."
        );
        setCargando(false);
        return;
      }

      setCargando(true);
      setError("");
      try {
        setTurnos(await consultar(controller.signal));
      } catch (fallo) {
        if (fallo.name !== "AbortError") setError(fallo.message);
      } finally {
        if (!controller.signal.aborted) setCargando(false);
      }
    };

    void cargar();
    return () => controller.abort();
  }, [empleado, consultar, rol]);

  const recargar = useCallback(async () => {
    if (!empleado) return;
    setCargando(true);
    setError("");
    try {
      setTurnos(await consultar());
    } catch (fallo) {
      setError(fallo.message);
    } finally {
      setCargando(false);
    }
  }, [empleado, consultar]);

  // Cambia la fecha sumando o restando días
  const cambiarDia = (dias) => {
    const nueva = new Date(fecha);
    nueva.setDate(nueva.getDate() + dias);
    setFecha(nueva);
  };

  const iniciarTurno = async (turno) => {
    setError("");
    const ruta = turno.origen === "express"
      ? `/turnos-express/${turno.id}/iniciar/`
      : `/turnos/${turno.id}/iniciar/`;
    try {
      await apiRequest(ruta, { method: "POST" });
      await recargar();
    } catch (fallo) {
      setError(fallo.message);
    }
  };

  const finalizarTurno = async (id) => {
    setError("");
    try {
      await apiRequest(`/turnos/${id}/finalizar/`, { method: "POST" });
      await recargar();
    } catch (fallo) {
      setError(fallo.message);
    }
  };

  const turnosDelDia = useMemo(
    () => [...turnos].sort((a, b) => a.horaInicio.localeCompare(b.horaInicio)),
    [turnos]
  );

  const contar = (valor) =>
    valor === "todos"
      ? turnosDelDia.length
      : turnosDelDia.filter((t) => t.estado === valor).length;

  const turnosFiltrados =
    filtro === "todos"
      ? turnosDelDia
      : turnosDelDia.filter((t) => t.estado === filtro);

  // "martes, 24 de noviembre de 2026" con la primera letra en mayúscula
  const textoLargo = fecha.toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const fechaTexto = textoLargo.charAt(0).toUpperCase() + textoLargo.slice(1);

  const nombreProfesional = nombre || usuario || "Profesional";
  const inicial = nombreProfesional.trim().charAt(0).toUpperCase() || "P";
  const etiquetaRol = rol === "Administrador" ? "Administrador" : "Barbero profesional";
  // El barbero inicia el turno; el cajero lo finaliza al cobrar el ticket.
  const puedeFinalizar = rol !== "Barbero";

  return (
    <section className={styles.contenedor}>
      {/* Encabezado del profesional */}
      <div className={styles.encabezado}>
        <div className={styles.perfil}>
          <div className={styles.avatar}>
            {String(foto.id) === String(empleado) && foto.url
              ? <img src={urlArchivo(foto.url)} alt={nombreProfesional} />
              : inicial}
          </div>
          <div className="d-flex flex-column">
            <strong className={styles.nombre}>{nombreProfesional}</strong>
            <span className={styles.rol}>{etiquetaRol}</span>
          </div>
        </div>
        <button
          className={styles.botonReservar}
          onClick={() => setMostrarFormulario(true)}
          disabled={!empleado}
        >
          Reservar turno
        </button>
      </div>

      {/* Selector de fecha */}
      <div className={styles.selectorFecha}>
        <button className={styles.flecha} onClick={() => cambiarDia(-1)}>
          &lt;
        </button>
        <span className={styles.fecha}>{fechaTexto}</span>
        <button className={styles.flecha} onClick={() => cambiarDia(1)}>
          &gt;
        </button>
      </div>

      {/* Filtros */}
      <div className={styles.filtros}>
        {FILTROS.map((f) => (
          <button
            key={f.valor}
            className={`${styles.filtro} ${styles["filtro_" + f.valor]} ${
              filtro === f.valor ? styles.activo : ""
            }`}
            onClick={() => setFiltro(f.valor)}
          >
            {contar(f.valor)} {f.texto}
          </button>
        ))}
      </div>

      {/* Lista de turnos */}
      <div className="d-flex flex-column gap-2">
        {cargando && <p className={styles.vacio} role="status">Cargando turnos...</p>}
        {!cargando && error && <p className={styles.error} role="alert">{error}</p>}
        {!cargando && !error && turnosFiltrados.length === 0 ? (
          <p className={styles.vacio}>No hay turnos para mostrar</p>
        ) : (
          turnosFiltrados.map((turno) => (
            <CardTurno
              key={turno.id}
              horaInicio={turno.horaInicio}
              horaFin={turno.horaFin}
              cliente={turno.cliente}
              servicio={turno.servicio}
              estado={turno.estado}
              onIniciar={() => iniciarTurno(turno)}
              onFinalizar={
                puedeFinalizar && turno.origen !== "express"
                  ? () => finalizarTurno(turno.id)
                  : undefined
              }
            />
          ))
        )}
      </div>

      {/* Formulario para reservar (solo se ve si está abierto) */}
      {mostrarFormulario && empleado && (
        <ReservaTurnoModal
          empleado={empleado}
          fecha={fechaClave}
          fechaTexto={fechaTexto}
          onCerrar={() => setMostrarFormulario(false)}
          onReservado={() => {
            setMostrarFormulario(false);
            void recargar();
          }}
        />
      )}
    </section>
  );
}
