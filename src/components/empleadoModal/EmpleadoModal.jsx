
import { useEffect, useState } from "react";
import ImagePicker from "../imagePicker/ImagePicker";
import { apiRequest } from "../../api/apiRequest.js";
import {
    esDniValido,
    esNombreValido,
    esTelefonoValido,
    limpiarDniEmpleado,
    limpiarNombreEmpleado,
    validarCuentaEmpleado,
} from "../../pages/administrador/adminCrudHelpers.js";
import styles from "./EmpleadoModal.module.css";

export default function EmpleadoModal({
    empleado,
    cerrar,
    guardar,
    saving,
    error: apiError,
    grupos = [],
}) {
    const [form, setForm] = useState({
        nombre: empleado?.nombre || "",
        apellido: empleado?.apellido || "",
        dni: empleado?.dni || "",
        telefono: empleado?.telefono || "",
        estado: empleado?.estado || "activo",
        comision: empleado?.comision ?? 15,
        usuario: "",
        contrasena: "",
        confirmarContrasena: "",
        grupoUsuario: "",
    });

    const [errorFormulario, setErrorFormulario] = useState("");
    const [estadoDni, setEstadoDni] = useState(
        /^\d{7,8}$/.test(String(empleado?.dni ?? "")) ? "verificando" : "inicial",
    );
    const [camposTocados, setCamposTocados] = useState({});
    const [intentoGuardar, setIntentoGuardar] = useState(false);
    const [fotoActual, setFotoActual] = useState(empleado?.foto || "");
    const [fotoArchivo, setFotoArchivo] = useState(null);
    const [fotoQuitar, setFotoQuitar] = useState(false);

    const cambiarFoto = ({ file, url }) => {
        setFotoArchivo(file);
        setFotoActual(file ? url : "");
        setFotoQuitar(!file && Boolean(empleado?.foto));
    };

    const marcarTocado = (name) =>
        setCamposTocados((anterior) => ({ ...anterior, [name]: true }));

    const cambiar = (e) => {
        const { name } = e.target;
        let value = e.target.value;
        if (name === "nombre" || name === "apellido") {
            value = limpiarNombreEmpleado(value);
        } else if (name === "dni") {
            value = limpiarDniEmpleado(value);
            setEstadoDni(/^\d{7,8}$/.test(value) ? "verificando" : "inicial");
        } else if (name === "telefono") {
            value = value.replace(/\D/g, "").slice(0, 16);
        }
        setErrorFormulario("");
        marcarTocado(name);

        setForm((anterior) => ({
        ...anterior,
        [name]: value,
        }));
    };

    useEffect(() => {
        const dni = form.dni.trim();
        if (!/^\d{7,8}$/.test(dni)) return undefined;

        const controlador = new AbortController();
        const temporizador = setTimeout(async () => {
            try {
                const parametros = new URLSearchParams({ dni });
                if (empleado?.id) {
                    parametros.set("id_empleado", String(empleado.id));
                }
                const respuesta = await apiRequest(
                    `/empleados/verificar-dni/?${parametros.toString()}`,
                    { signal: controlador.signal },
                );
                if (!controlador.signal.aborted) {
                    setEstadoDni(respuesta?.disponible ? "disponible" : "duplicado");
                }
            } catch (fallo) {
                if (fallo.name !== "AbortError" && !controlador.signal.aborted) {
                    setEstadoDni("inicial");
                }
            }
        }, 350);

        return () => {
            clearTimeout(temporizador);
            controlador.abort();
        };
    }, [form.dni, empleado?.id]);

    const nombreValido = esNombreValido(form.nombre);
    const apellidoValido = esNombreValido(form.apellido);
    const dniFormatoValido = esDniValido(form.dni);
    const telefonoValido = form.telefono ? esTelefonoValido(form.telefono) : null;

    const claseCampo = (valido, name, requerido = true) => {
        if (valido === null) return "";
        if (valido) return styles.inputOk;
        if (requerido && !form[name] && !camposTocados[name] && !intentoGuardar) return "";
        return styles.inputError;
    };

    const claseNombre = claseCampo(nombreValido, "nombre");
    const claseApellido = claseCampo(apellidoValido, "apellido");
    const claseTelefono = claseCampo(telefonoValido, "telefono", false);
    const claseDni = estadoDni === "disponible"
        ? styles.inputOk
        : estadoDni === "duplicado" ||
            ((camposTocados.dni || intentoGuardar) && !dniFormatoValido)
            ? styles.inputError
            : "";

    const requisitosContrasena = [
        { texto: "Mínimo 8 caracteres", cumple: form.contrasena.length >= 8 },
        { texto: "Una letra mayúscula", cumple: /[A-Z]/.test(form.contrasena) },
        { texto: "Un número", cumple: /\d/.test(form.contrasena) },
        {
            texto: "Un carácter especial",
            cumple: /[^\p{L}\p{N}\s]/u.test(form.contrasena),
        },
    ];
    const contrasenaCompleta = requisitosContrasena.every((requisito) => requisito.cumple);
    const confirmacionValida = !form.contrasena || form.confirmarContrasena === form.contrasena;

    const enviar = (e) => {
        e.preventDefault();
        setIntentoGuardar(true);

        if (!nombreValido) {
            setErrorFormulario("Completá el nombre del empleado sin números.");
            return;
        }
        if (!apellidoValido) {
            setErrorFormulario("Completá el apellido del empleado sin números.");
            return;
        }
        if (!dniFormatoValido) {
            setErrorFormulario("Ingresá 7 u 8 números sin puntos en el DNI.");
            return;
        }
        if (telefonoValido === false) {
            setErrorFormulario("El teléfono debe tener entre 7 y 16 dígitos.");
            return;
        }
        if (estadoDni === "duplicado") {
            setErrorFormulario("Ya existe un empleado con ese DNI.");
            return;
        }

        if (form.contrasena || form.confirmarContrasena) {
            if (!contrasenaCompleta) {
                setErrorFormulario("La contraseña no cumple todos los requisitos.");
                return;
            }
            if (!form.confirmarContrasena) {
                setErrorFormulario("Confirmá la contraseña.");
                return;
            }
            if (!confirmacionValida) {
                setErrorFormulario("Las contraseñas no coinciden.");
                return;
            }
        }

        const errorCuenta = validarCuentaEmpleado(form, empleado?.tieneCuenta);
        if (errorCuenta) {
            setErrorFormulario(errorCuenta);
            return;
        }

        guardar({
        ...form,
        comision: Number(form.comision),
        fotoArchivo,
        fotoQuitar,
        });
    };

    return (
        <div className={styles.overlay}>
        <div
            className={`modal show d-block ${styles.modal}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="tituloEmpleado"
        >
            <div className={`modal-dialog modal-dialog-centered modal-lg ${styles.dialogo}`}>

            <div className={`modal-content ${styles.contenido}`}>

                {/* ENCABEZADO */}
                <div className={`modal-header ${styles.header}`}>

                <div>
                    <h5
                    id="tituloEmpleado"
                    className="modal-title fw-bold"
                    >
                    {empleado ? "Editar empleado" : "Nuevo empleado"}
                    </h5>

                    <p className="mb-0 mt-1 small text-secondary">
                    {empleado
                        ? "Actualizá los datos del empleado"
                        : "Completá los datos para sumar un empleado al equipo"}
                    </p>
                </div>

                <button
                    type="button"
                    className="btn-close btn-close-white"
                    onClick={cerrar}
                    aria-label="Cerrar"
                />
                </div>

                {/* FORMULARIO */}
                <form onSubmit={enviar} className={styles.formulario}>

                <div className={`modal-body p-4 scrollbar-app ${styles.cuerpo}`}>

                    <div className="row g-3">

                    <div className="col-12">
                        <ImagePicker
                            id="fotoEmpleado"
                            label="Foto del empleado"
                            value={fotoActual}
                            onChange={cambiarFoto}
                        />
                    </div>

                    {/* NOMBRE */}
                    <div className="col-12 col-md-6">
                        <label
                        htmlFor="nombreEmpleado"
                        className="form-label"
                        >
                        Nombre <span className="obligatorio">*</span>
                        </label>

                        <input
                        id="nombreEmpleado"
                        type="text"
                        name="nombre"
                        className={`form-control ${styles.input} ${claseNombre}`}
                        placeholder="Ej. Enzo"
                        maxLength={99}
                        aria-invalid={claseNombre === styles.inputError}
                        value={form.nombre}
                        onChange={cambiar}
                        onBlur={() => marcarTocado("nombre")}
                        required
                        />
                        <small className="text-secondary">
                        Solo letras, hasta 99 caracteres.
                        </small>
                        {claseNombre === styles.inputError && (
                        <small className={styles.campoError}>
                            Completá el nombre del empleado.
                        </small>
                        )}
                    </div>

                    <div className="col-12 col-md-6">
                        <label
                        htmlFor="apellidoEmpleado"
                        className="form-label"
                        >
                        Apellido <span className="obligatorio">*</span>
                        </label>

                        <input
                        id="apellidoEmpleado"
                        type="text"
                        name="apellido"
                        className={`form-control ${styles.input} ${claseApellido}`}
                        placeholder="Ej. Figueroa"
                        maxLength={99}
                        aria-invalid={claseApellido === styles.inputError}
                        value={form.apellido}
                        onChange={cambiar}
                        onBlur={() => marcarTocado("apellido")}
                        required
                        />
                        <small className="text-secondary">
                        Solo letras, hasta 99 caracteres.
                        </small>
                        {claseApellido === styles.inputError && (
                        <small className={styles.campoError}>
                            Completá el apellido del empleado.
                        </small>
                        )}
                    </div>

                    {/* DNI */}
                    <div className="col-12 col-md-6">
                        <label
                        htmlFor="dniEmpleado"
                        className="form-label"
                        >
                            DNI <span className="obligatorio">*</span>
                        </label>

                        <input
                        id="dniEmpleado"
                        type="text"
                        name="dni"
                        className={`form-control ${styles.input} ${claseDni}`}
                        placeholder="Ej. 30123456"
                        inputMode="numeric"
                        maxLength={8}
                        pattern="[0-9]{7,8}"
                        title="Ingresá 7 u 8 números sin puntos"
                        aria-invalid={claseDni === styles.inputError}
                        value={form.dni}
                        onChange={cambiar}
                        onBlur={() => marcarTocado("dni")}
                        required
                        />

                        <small className="text-secondary">
                            7 u 8 números, sin puntos.
                        </small>
                        {(camposTocados.dni || intentoGuardar) && !dniFormatoValido && (
                        <small className={styles.campoError}>
                            Ingresá 7 u 8 números, sin puntos.
                        </small>
                        )}
                        {estadoDni === "verificando" && (
                        <small className="text-secondary d-block">
                            Verificando DNI...
                        </small>
                        )}
                        {estadoDni === "disponible" && (
                        <small className={styles.dniDisponible}>
                            DNI disponible.
                        </small>
                        )}
                        {estadoDni === "duplicado" && (
                        <small className={styles.confirmacionError}>
                            Ya existe un empleado con ese DNI.
                        </small>
                        )}
                    </div>

                    <div className="col-12 col-md-6">
                        <label htmlFor="telefonoEmpleado" className="form-label">
                            Teléfono (opcional)
                        </label>
                        <input
                            id="telefonoEmpleado"
                            type="tel"
                            name="telefono"
                            className={`form-control ${styles.input} ${claseTelefono}`}
                            placeholder="Ej. 3871234567"
                            inputMode="numeric"
                            maxLength={16}
                            aria-invalid={claseTelefono === styles.inputError}
                            value={form.telefono}
                            onChange={cambiar}
                            onBlur={() => marcarTocado("telefono")}
                        />
                        <small className="text-secondary">
                            Solo números, entre 7 y 16 dígitos.
                        </small>
                        {claseTelefono === styles.inputError && (
                        <small className={styles.campoError}>
                            Ingresá entre 7 y 16 dígitos.
                        </small>
                        )}
                    </div>

                    <div className="col-12 col-md-6">
                        <label htmlFor="grupoUsuarioEmpleado" className="form-label">
                            Grupo de acceso
                        </label>
                        <select
                            id="grupoUsuarioEmpleado"
                            name="grupoUsuario"
                            className={`form-select ${styles.input}`}
                            value={form.grupoUsuario}
                            onChange={cambiar}
                        >
                            <option value="">
                                {empleado?.tieneCuenta ? "Sin cambios" : "Seleccioná un grupo"}
                            </option>
                            {grupos.map((grupo) => (
                                <option key={grupo.id} value={grupo.name}>
                                    {grupo.name}
                                </option>
                            ))}
                        </select>
                        {empleado?.tieneCuenta && (
                            <small className={styles.cuentaAyuda}>
                                Grupo actual: {empleado.grupoUsuario || "Sin grupo"}
                            </small>
                        )}
                        {grupos.length === 0 && (
                            <small className={styles.cuentaAyuda}>
                                No hay grupos de Django disponibles.
                            </small>
                        )}
                    </div>

                    <div className={`col-12 ${styles.cuentaZona}`}>
                        <div>
                            <h6 className={styles.cuentaTitulo}>Acceso al sistema (opcional)</h6>
                            {empleado?.tieneCuenta && (
                                <p className={styles.cuentaAyuda}>
                                    Usuario actual: {empleado.usuario || "Sin usuario"}
                                </p>
                            )}
                            <p className={styles.cuentaAyuda}>
                                {empleado?.tieneCuenta
                                    ? "Completá solo los campos que quieras cambiar; dejalos vacíos para no modificar la cuenta."
                                    : "Usuario y contraseña son opcionales. Si los completás, elegí también un grupo."}
                            </p>
                        </div>

                        <div className="row g-3">
                            <div className="col-12 col-md-6">
                                <label htmlFor="usuarioEmpleado" className="form-label">
                                    {empleado?.tieneCuenta ? "Nuevo usuario" : "Usuario"}
                                </label>
                                <input
                                    id="usuarioEmpleado"
                                    type="text"
                                    name="usuario"
                                    autoComplete="username"
                                    className={`form-control ${styles.input}`}
                                    value={form.usuario}
                                    placeholder={empleado?.tieneCuenta ? "Dejar vacío para conservarlo" : ""}
                                    onChange={cambiar}
                                />
                            </div>

                            <div className="col-12 col-md-6">
                                <label htmlFor="contrasenaEmpleado" className="form-label">
                                    {empleado?.tieneCuenta ? "Nueva contraseña" : "Contraseña"}
                                </label>
                                <input
                                    id="contrasenaEmpleado"
                                    type="password"
                                    name="contrasena"
                                    autoComplete="new-password"
                                    className={`form-control ${styles.input}`}
                                    placeholder={empleado?.tieneCuenta ? "Dejar vacía para conservarla" : ""}
                                    value={form.contrasena}
                                    onChange={cambiar}
                                />
                                <ul className={styles.requisitos}>
                                    {requisitosContrasena.map((requisito) => (
                                        <li
                                            key={requisito.texto}
                                            className={requisito.cumple ? styles.requisitoOk : styles.requisitoError}
                                        >
                                            {requisito.cumple ? "✓" : "•"} {requisito.texto}
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="col-12 col-md-6">
                                <label htmlFor="confirmarContrasenaEmpleado" className="form-label">
                                    Confirmar contraseña
                                </label>
                                <input
                                    id="confirmarContrasenaEmpleado"
                                    type="password"
                                    name="confirmarContrasena"
                                    autoComplete="new-password"
                                    className={`form-control ${styles.input} ${form.confirmarContrasena && !confirmacionValida ? styles.inputError : ""}`}
                                    placeholder={empleado?.tieneCuenta ? "Repetí la nueva contraseña" : "Repetí la contraseña"}
                                    value={form.confirmarContrasena}
                                    onChange={cambiar}
                                />
                                {form.confirmarContrasena && !confirmacionValida && (
                                    <small className={styles.confirmacionError}>
                                        Las contraseñas no coinciden.
                                    </small>
                                )}
                            </div>

                        </div>
                    </div>

                    {/* ESTADO */}
                    <div className="col-12">
                        <label className="form-label d-block">
                        Estado
                        </label>

                        <div className="row g-2">

                        {["activo", "suspendido", "inactivo"].map(
                            (estado) => (
                            <div
                                className="col-12 col-sm-4"
                                key={estado}
                            >
                                <button
                                type="button"
                                aria-pressed={form.estado === estado}
                                className={`btn w-100 ${styles.botonEstado} ${
                                    form.estado === estado
                                    ? styles.estadoActivo
                                    : ""
                                }`}
                                onClick={() =>
                                    setForm((anterior) => ({
                                    ...anterior,
                                    estado,
                                    }))
                                }
                                >
                                <span className={styles[estado]}>
                                    ●
                                </span>
                                {" "}
                                {estado}
                                </button>
                            </div>
                            )
                        )}

                        </div>
                    </div>

                    <div className="col-12 col-md-6">
                        <label htmlFor="comisionEmpleado" className="form-label">
                            Porcentaje de comisión <span className="obligatorio">*</span>
                        </label>

                        <div className="d-flex align-items-center gap-3">
                            <input
                                id="comisionEmpleado"
                                type="range"
                                name="comision"
                                min="0"
                                max="100"
                                className={`form-range mb-0 ${styles.rango}`}
                                value={form.comision}
                                onChange={cambiar}
                            />

                            <span className={styles.porcentaje}>
                                {form.comision}%
                            </span>
                        </div>
                    </div>

                    {/* FECHA DE ALTA */}
                    <div className="col-12 col-md-6">
                        <label
                        htmlFor="fechaAltaEmpleado"
                        className="form-label"
                        >
                        Fecha de alta
                        </label>

                        <input
                        id="fechaAltaEmpleado"
                        type="text"
                        className={`form-control ${styles.input}`}
                        value={
                            empleado?.fechaAlta ||
                            "Automática al crear"
                        }
                        readOnly
                        />

                        <small className="text-secondary">
                        La fecha se asigna automáticamente.
                        </small>
                    </div>

                    </div>
                </div>

                {(errorFormulario || apiError) && <p className="text-danger px-4 mb-0" role="alert">{errorFormulario || apiError}</p>}

                {/* BOTONES INFERIORES */}
                <div className={`modal-footer ${styles.footerBotones}`}>

                    <button
                    type="button"
                    className={`btn ${styles.botonCancelar}`}
                    onClick={cerrar}
                    >
                    Cancelar
                    </button>

                    <button
                    type="submit"
                    className={`btn ${styles.botonGuardar}`}
                    disabled={saving}
                    >
                    {saving ? "Guardando..." : empleado
                        ? "Guardar cambios"
                        : "Crear empleado"}
                    </button>

                </div>

                </form>
            </div>
            </div>
        </div>
        </div>
    );
}
