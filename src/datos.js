import aceiteParaBarba from "./assets/AceiteParaBarba.png";
import adminProductos from "./assets/adminproductos.jpg";
import adminProductos2 from "./assets/adminproductos2.jpg";
import barba from "./assets/barba.png";
import cejas from "./assets/cejas.png";
import ceraMate from "./assets/CeraMate.png";
import corte from "./assets/corte.png";
import facha1 from "./assets/facha1.png";
import facha2 from "./assets/facha2.png";
import facha4 from "./assets/facha4.png";
import fachero3 from "./assets/fachero3.png";
import fondoServicio from "./assets/fondoservicio1.jpg";
import footerImagen from "./assets/Footer_imagen.png";
import imagenFondo from "./assets/imagen_fondo.png";
import pomadaBrillo from "./assets/PomadaBrillo.png";
import slide1 from "./assets/slide1.png";
import slide2 from "./assets/slide2.png";
import slide3 from "./assets/slide3.png";

/**
 * Imágenes de fondo de la card de bienvenida por rol y vista.
 * Cada vista pasa su URL por props: <CardHomeBienvenida imagenFondo={IMAGENES.admin.home} />
 */
export const IMAGENES = {
    admin: {
        home: fachero3,
        agenda: facha2,
        servicios: fondoServicio,
        empleados: adminProductos2,
        clientes: imagenFondo,
        compras: adminProductos,
        productos: slide1,
        marcas: ceraMate,
        categorias: aceiteParaBarba,
        descuentos: pomadaBrillo,
        liquidaciones: slide2,
        caja: facha1,
        tickets: slide3,
        asistencias: footerImagen,
        clientela: slide1,
    },
    cajero: {
        home: facha4,
        caja: facha1,
        tickets: slide3,
        servicios: fondoServicio,
        asistencias: facha2,
    },
    barbero: {
        home: corte,
        agenda: barba,
        servicios: fondoServicio,
        clientela: slide2,
    },
};

export const obtenerImagen = (rol, vista) => IMAGENES[rol]?.[vista] ?? cejas;
