import { useCallback, useMemo, useState } from "react";

/**
 * Valida un formulario a partir de reglas por campo.
 *
 * reglas: {
 *   campo: {
 *     sanitize?: (valor) => valorLimpio,
 *     validate?: (valor, valores) => mensaje | "",
 *   },
 * }
 */
export function useValidacionFormulario({ inicial, reglas }) {
    const [valores, setValores] = useState(inicial);
    const [tocados, setTocados] = useState({});
    const [intento, setIntento] = useState(false);

    const errores = useMemo(() => {
        const resultado = {};
        Object.entries(reglas).forEach(([nombre, regla]) => {
            if (!regla?.validate) return;
            const mensaje = regla.validate(valores[nombre], valores);
            if (mensaje) resultado[nombre] = mensaje;
        });
        return resultado;
    }, [reglas, valores]);

    const setCampo = useCallback(
        (nombre, valor) => {
            const regla = reglas[nombre];
            const limpio = regla?.sanitize ? regla.sanitize(valor) : valor;
            setValores((previos) => ({ ...previos, [nombre]: limpio }));
            setTocados((previos) => ({ ...previos, [nombre]: true }));
        },
        [reglas],
    );

    const tocarCampo = useCallback((nombre) => {
        setTocados((previos) => ({ ...previos, [nombre]: true }));
    }, []);

    const marcarIntento = useCallback(() => setIntento(true), []);

    const claseCampo = useCallback(
        (nombre) => {
            if (!reglas[nombre]?.validate) return "";
            if (!tocados[nombre] && !intento) return "";
            return errores[nombre] ? "is-invalid" : "is-valid";
        },
        [errores, intento, reglas, tocados],
    );

    const valido = Object.keys(errores).length === 0;
    const primerError = Object.values(errores)[0] || "";

    return {
        valores,
        setValores,
        setCampo,
        tocarCampo,
        marcarIntento,
        errores,
        valido,
        primerError,
        claseCampo,
        intento,
    };
}
