import { useMemo, useState } from "react";
import ImagePicker from "../imagePicker/ImagePicker";
import { useValidacionFormulario } from "../../validacion/useValidacionFormulario.js";
import styles from "./AdminCatalogModal.module.css";

export default function AdminCatalogModal({
    titulo,
    item,
    campos,
    guardar,
    cerrar,
    saving,
    error: apiError,
    conFoto = false,
    fotoActual = "",
}) {
    const inicial = useMemo(() => Object.fromEntries(campos.map(({ name, value, options, multiple }) => {
        const valorInicial = item?.[name] ?? item?.[value] ?? value;
        if (multiple) return [name, Array.isArray(valorInicial) ? valorInicial.map(String) : []];
        return [name, options ? String(valorInicial) : (valorInicial ?? "")];
    })), [campos, item]);

    const reglas = useMemo(() => Object.fromEntries(campos.map((campo) => {
        const validate = (valor) => {
            const texto = String(valor ?? "").trim();
            if (campo.required && (campo.multiple ? !valor?.length : texto === "")) {
                return `Completá ${campo.label.toLowerCase()}.`;
            }
            if (campo.min !== undefined && texto !== "" && (Number.isNaN(Number(texto)) || Number(texto) < campo.min)) {
                return `${campo.label} debe ser válido.`;
            }
            return campo.validate ? campo.validate(valor) : "";
        };
        return [campo.name, { sanitize: campo.sanitize, validate }];
    })), [campos]);

    const {
        valores,
        setValores,
        setCampo,
        tocarCampo,
        marcarIntento,
        errores,
        valido,
        primerError,
        claseCampo,
    } = useValidacionFormulario({ inicial, reglas });

    const [error, setError] = useState("");
    const [fotoUrl, setFotoUrl] = useState(fotoActual || "");
    const [fotoArchivo, setFotoArchivo] = useState(null);
    const [fotoQuitar, setFotoQuitar] = useState(false);

    const cambiarFoto = ({ file, url }) => {
        setFotoArchivo(file);
        setFotoUrl(file ? url : "");
        setFotoQuitar(!file && Boolean(fotoActual));
    };

    const cambiarCampo = (name, valor) => {
        setError("");
        setCampo(name, valor);
    };

    const toggleMulti = (name, val) => setValores((prev) => {
        const actuales = prev[name] ?? [];
        return { ...prev, [name]: actuales.includes(val) ? actuales.filter((x) => x !== val) : [...actuales, val] };
    });

    const submit = (evento) => {
        evento.preventDefault();
        marcarIntento();
        if (!valido) {
            setError(primerError || "Revisá los campos marcados.");
            return;
        }
        setError("");
        guardar({ ...valores, fotoArchivo, fotoQuitar });
    };

    return (
        <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="catalogo-modal-title">
            <div className={`modal show d-block ${styles.modal}`}>
                <div className={`modal-dialog modal-dialog-centered ${styles.dialogo}`}>
                    <form className={`modal-content ${styles.contenido}`} onSubmit={submit}>
                        <div className={`modal-header ${styles.header}`}>
                            <h2 id="catalogo-modal-title" className="modal-title fs-5">{titulo}</h2>
                            <button type="button" className="btn-close btn-close-white" onClick={cerrar} aria-label="Cerrar" />
                        </div>
                        <div className={`modal-body scrollbar-app ${styles.cuerpo}`}>
                            {conFoto && (
                                <div className="mb-3">
                                    <ImagePicker
                                        id="catalogo-foto"
                                        label="Foto"
                                        value={fotoUrl}
                                        onChange={cambiarFoto}
                                    />
                                </div>
                            )}
                            {campos.map((campo) => {
                                const mensaje = errores[campo.name];
                                const clase = claseCampo(campo.name);
                                return (
                                    <div className="mb-3" key={campo.name}>
                                        <label className="form-label" htmlFor={`catalogo-${campo.name}`}>
                                            {campo.label}
                                            {campo.required && <span className="obligatorio"> *</span>}
                                        </label>
                                        {campo.multiple ? (
                                            <div className={styles.multiLista}>
                                                {campo.options.length ? campo.options.map((option) => {
                                                    const val = String(typeof option === "object" ? option.value : option);
                                                    const lbl = typeof option === "object" ? option.label : option;
                                                    const activo = valores[campo.name]?.includes(val);
                                                    return (
                                                        <label key={val} className={`${styles.multiItem} ${activo ? styles.multiItemActivo : ""}`}>
                                                            <input type="checkbox" checked={activo} onChange={() => toggleMulti(campo.name, val)} />
                                                            <span>{lbl}</span>
                                                        </label>
                                                    );
                                                }) : <span className={styles.vacio}>Sin opciones disponibles</span>}
                                            </div>
                                        ) : campo.options ? (
                                            <select
                                                id={`catalogo-${campo.name}`}
                                                className={`form-select ${styles.input} ${clase}`}
                                                value={valores[campo.name]}
                                                onChange={(e) => cambiarCampo(campo.name, e.target.value)}
                                                onBlur={() => tocarCampo(campo.name)}
                                                required={campo.required}
                                                aria-invalid={clase === "is-invalid"}
                                            >
                                                <option value="">Seleccionar...</option>
                                                {campo.options.map((option) => (
                                                    <option
                                                        key={typeof option === "object" ? option.value : option}
                                                        value={typeof option === "object" ? option.value : option}
                                                        disabled={typeof option === "object" ? Boolean(option.disabled) : false}
                                                    >
                                                        {typeof option === "object" ? option.label : option}
                                                    </option>
                                                ))}
                                            </select>
                                        ) : (
                                            <input
                                                id={`catalogo-${campo.name}`}
                                                className={`form-control ${styles.input} ${clase}`}
                                                type={campo.type || "text"}
                                                min={campo.min}
                                                step={campo.step}
                                                maxLength={campo.maxLength}
                                                inputMode={campo.inputMode}
                                                value={valores[campo.name]}
                                                onChange={(e) => cambiarCampo(campo.name, e.target.value)}
                                                onBlur={() => tocarCampo(campo.name)}
                                                required={campo.required}
                                                aria-invalid={clase === "is-invalid"}
                                            />
                                        )}
                                        {campo.help && <small className={styles.ayuda}>{campo.help}</small>}
                                        {mensaje && <small className="text-danger d-block">{mensaje}</small>}
                                    </div>
                                );
                            })}
                            {error && <p className={styles.error} role="alert">{error}</p>}
                            {apiError && <p className={styles.error} role="alert">{apiError}</p>}
                        </div>
                        <div className={`modal-footer ${styles.footer}`}>
                            <button type="button" className={`btn ${styles.cancelar}`} onClick={cerrar}>Cancelar</button>
                            <button type="submit" className={`btn ${styles.guardar}`} disabled={saving}>{saving ? "Guardando..." : "Guardar"}</button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
