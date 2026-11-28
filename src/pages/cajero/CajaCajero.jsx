import { useState } from "react";
import {
    LuArrowDownToLine,
    LuArrowUpFromLine,
    LuBanknote,
    LuLock,
    LuWallet,
} from "react-icons/lu";
import { IMAGENES } from "../../datos.js";
import PageHeader from "../../components/pageLayout/PageHeader.jsx";
import PageShell from "../../components/pageLayout/PageShell.jsx";
import PageState from "../../components/pageLayout/PageState.jsx";
import MovimientoCajaModal from "../../components/movimientoCajaModal/MovimientoCajaModal.jsx";
import CierreCajaModal from "../../components/cierreCajaModal/CierreCajaModal.jsx";
import IndicadoresCaja from "../../components/indicadoresCaja/IndicadoresCaja.jsx";
import TablaMovimientosCaja from "../../components/tablaMovimientosCaja/TablaMovimientosCaja.jsx";
import { useCajaApi } from "./cajaApi.js";
import { dinero } from "./cajaData.js";
import styles from "./CajaCajero.module.css";

export default function CajaCajero({ rol = "cajero" }) {
    const {
        caja,
        estado,
        movimientos,
        resumen,
        registrarMovimiento,
        cerrarCaja,
        abrirCaja,
        error,
        procesando,
        usuarioSesion,
        limpiarError,
        cargando,
    } = useCajaApi();
    const [modal, setModal] = useState(null);
    const cerrada = estado === "cerrada";

    const indicadores = [
        {
            titulo: "Apertura",
            valor: dinero(resumen.apertura),
            detalle: caja?.fechaInicio
                ? `A las ${caja.fechaInicio} hs`
                : "Sin apertura",
            icono: LuBanknote,
        },
        {
            titulo: "Ingresos",
            valor: dinero(resumen.ingresos),
            detalle: "Efectivo, tarjeta y transferencia",
            icono: LuArrowUpFromLine,
            color: "verde",
        },
        {
            titulo: "Egresos",
            valor: dinero(resumen.egresos),
            detalle: "Salidas de caja",
            icono: LuArrowDownToLine,
            color: resumen.egresos > 0 ? "rojo" : "",
        },
        {
            titulo: "Saldo en cajón",
            valor: dinero(resumen.efectivoEnCajon),
            detalle: "Efectivo disponible",
            icono: LuWallet,
            color: "verde",
        },
    ];

    const registrar = async (datos) => {
        const ok =
            modal === "apertura"
                ? await abrirCaja(datos)
                : await registrarMovimiento({
                      tipo: modal,
                      monto: datos.monto,
                      concepto: datos.concepto,
                      metodo: datos.metodo,
                      montoRecibido: datos.montoRecibido,
                  });
        if (ok) {
            limpiarError();
            setModal(null);
        }
    };

    const confirmarCierre = async (datos) => {
        const ok = await cerrarCaja(datos);
        if (ok) {
            limpiarError();
            setModal(null);
        }
    };

    return (
        <PageShell
            className={styles.pagina}
            header={
                <PageHeader
                    eyebrow="Panel de caja"
                    title="Caja"
                    description="Controlá los ingresos, egresos y el saldo del turno."
                    image={IMAGENES[rol].caja}
                    actions={
                        <span className={`${styles.estado} ${cerrada ? styles.cerrada : ""}`}>
                            <span />{" "}
                            {cargando ? "Cargando..." : cerrada ? "Caja cerrada" : "Caja abierta"}
                        </span>
                    }
                />
            }
        >
            {error && <PageState tipo="error" mensaje={error} />}

            <IndicadoresCaja indicadores={indicadores} />

            <div className={styles.acciones}>
                {cerrada ? (
                    <button
                        type="button"
                        className={styles.boton}
                        onClick={() => setModal("apertura")}
                    >
                        <LuWallet aria-hidden="true" /> Abrir caja
                    </button>
                ) : (
                    <>
                        <button
                            type="button"
                            className={styles.boton}
                            onClick={() => setModal("ingreso")}
                        >
                            <LuArrowUpFromLine aria-hidden="true" /> Nuevo ingreso
                        </button>
                        <button
                            type="button"
                            className={styles.boton}
                            onClick={() => setModal("egreso")}
                        >
                            <LuArrowDownToLine aria-hidden="true" /> Nuevo egreso
                        </button>
                        <button
                            type="button"
                            className={styles.cerrar}
                            onClick={() => setModal("cierre")}
                        >
                            <LuLock aria-hidden="true" /> Cerrar caja
                        </button>
                    </>
                )}
            </div>

            <TablaMovimientosCaja movimientos={movimientos} />

            {["ingreso", "egreso", "apertura"].includes(modal) && (
                <MovimientoCajaModal
                    tipo={modal}
                    onCerrar={() => setModal(null)}
                    onRegistrar={registrar}
                    procesando={procesando}
                    error={error}
                    usuarioSesion={usuarioSesion}
                />
            )}
            {modal === "cierre" && (
                <CierreCajaModal
                    resumen={resumen}
                    onCerrar={() => setModal(null)}
                    onConfirmar={confirmarCierre}
                    procesando={procesando}
                    error={error}
                    usuarioSesion={usuarioSesion}
                />
            )}
        </PageShell>
    );
}
