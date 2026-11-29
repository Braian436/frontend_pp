import { useEffect, useRef, useState } from "react";
import { LuCamera, LuImagePlus, LuX } from "react-icons/lu";

import styles from "./ImagePicker.module.css";

/**
 * Selector de imágenes reutilizable.
 *
 * Uso:
 *   <ImagePicker
 *     label="Foto"
 *     value={foto}
 *     onChange={({ file, url }) => setFoto(url)}
 *   />
 *
 * Devuelve `{ file, url }`, donde `url` es un Object URL listo para previsualizar.
 * Si tu backend espera un archivo, usá `file` para armar el FormData.
 */
export default function ImagePicker({
    id = "image-picker",
    label = "Imagen",
    value = "",
    onChange,
    accept = "image/*",
    help = "PNG, JPG o WebP. Máximo 5 MB.",
    maxSizeMB = 5,
    disabled = false,
    permitirCamara = true,
    className = "",
}) {
    const inputRef = useRef(null);
    const camaraRef = useRef(null);
    const objectUrlRef = useRef(null);
    const [preview, setPreview] = useState("");
    const [error, setError] = useState("");
    const mostrado = preview || value || "";

    useEffect(
        () => () => {
            if (objectUrlRef.current) {
                URL.revokeObjectURL(objectUrlRef.current);
                objectUrlRef.current = null;
            }
        },
        []
    );

    const elegir = (evento) => {
        const archivo = evento.target.files?.[0];
        evento.target.value = "";
        if (!archivo) return;

        if (!archivo.type.startsWith("image/")) {
            setError("El archivo debe ser una imagen.");
            return;
        }

        if (maxSizeMB && archivo.size > maxSizeMB * 1024 * 1024) {
            setError(`La imagen supera los ${maxSizeMB} MB.`);
            return;
        }

        setError("");
        if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
        const url = URL.createObjectURL(archivo);
        objectUrlRef.current = url;
        setPreview(url);
        onChange?.({ file: archivo, url });
    };

    const quitar = () => {
        if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
            objectUrlRef.current = null;
        }
        setPreview("");
        setError("");
        onChange?.({ file: null, url: "" });
    };

    return (
        <div className={`${styles.picker} ${className}`.trim()}>
            <label className={styles.label} htmlFor={id}>
                {label}
            </label>

            <div className={styles.caja}>
                {mostrado ? (
                    <img src={mostrado} alt="Vista previa" className={styles.preview} />
                ) : (
                    <span className={styles.vacio}>
                        <LuImagePlus aria-hidden="true" />
                        Sin imagen
                    </span>
                )}

                <div className={styles.acciones}>
                    <button
                        type="button"
                        className={styles.boton}
                        onClick={() => inputRef.current?.click()}
                        disabled={disabled}
                    >
                        {mostrado ? "Cambiar imagen" : "Elegir imagen"}
                    </button>

                    {permitirCamara && (
                        <button
                            type="button"
                            className={styles.boton}
                            onClick={() => camaraRef.current?.click()}
                            disabled={disabled}
                        >
                            <LuCamera aria-hidden="true" /> Tomar foto
                        </button>
                    )}

                    {mostrado && (
                        <button
                            type="button"
                            className={styles.quitar}
                            onClick={quitar}
                            disabled={disabled}
                            aria-label="Quitar imagen"
                        >
                            <LuX aria-hidden="true" />
                        </button>
                    )}
                </div>
            </div>

            <input
                ref={inputRef}
                id={id}
                type="file"
                accept={accept}
                className={styles.input}
                onChange={elegir}
                disabled={disabled}
            />

            {permitirCamara && (
                <input
                    ref={camaraRef}
                    id={`${id}-camara`}
                    type="file"
                    accept={accept}
                    capture="environment"
                    className={styles.input}
                    onChange={elegir}
                    disabled={disabled}
                    tabIndex={-1}
                    aria-hidden="true"
                />
            )}

            {error ? (
                <small className={styles.error} role="alert">
                    {error}
                </small>
            ) : (
                help && <small className={styles.ayuda}>{help}</small>
            )}
        </div>
    );
}
