import { useState, useEffect, useRef} from 'react';
import { Link } from 'react-router-dom';
import { Encabezado } from '../componentes/Encabezado.jsx';
import { PiePagina } from '../componentes/PiePagina.jsx';
import { pedir } from '../utils/api';
import { formatearPrecio } from '../utils/formatos';
import './Inicio.css';
import logo from '../assets/logo.jpg';


export const Inicio = () => {
  
const [servicios, setServicios] = useState([]);

const refCarrusel = useRef(null);

  const mover = (direccion) => {
    const carrusel = refCarrusel.current;
    carrusel.scrollBy({ left: direccion * carrusel.clientWidth * 0.8, behavior: 'smooth' });
};

useEffect(() => {
  const cargar = async () => {
    try {
      const data = await pedir('/servicios');
      setServicios(data.servicios);
    } catch (err) {
      console.error('No se pudieron cargar los servicios:', err);
    }
  };
  cargar();
}, []);
  return (
    <div className="inicio text-white">
      <Encabezado />

      <main className="inicio-hero py-5">
        <div className="container">
          <div className="row align-items-center g-4">
            <div className="col-12 col-md-4">
              <img src={logo} alt="Logo de Gonzalo Barbershop" className="inicio-logo" />
            </div>

            <div className="col-12 col-md-8">
              <div className="inicio-cartel">
                <h1 className="display-5 mb-3">Expertos en Estilo y Tradición</h1>
                <p className="mb-4">
                  Reserva tu servicio hoy mismo y vive la experiencia en Gonzalo Barbershop.
                </p>
                <Link to="/login" className="btn btn-marca btn-lg px-5">
                  INGRESAR
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
      {servicios.length > 0 && (
      <section className="container pb-5">
        <div className="tarjeta">
          <div className="d-flex justify-content-between align-items-end mb-4 gap-3">
            <div>
              <h2 className="h3 mb-1">Nuestros servicios</h2>
              <p className="text-white-50 mb-0">Elegí el tuyo y reservá en pocos pasos.</p>
            </div>
            {servicios.length > 3 && (
              <div className="d-none d-md-flex gap-2">
                <button type="button" className="btn btn-outline-light btn-sm" onClick={() => mover(-1)} aria-label="Ver servicios anteriores">
                  <i className="bi bi-chevron-left" aria-hidden="true"></i>
                </button>
                <button type="button" className="btn btn-outline-light btn-sm" onClick={() => mover(1)} aria-label="Ver más servicios">
                  <i className="bi bi-chevron-right" aria-hidden="true"></i>
                </button>
              </div>
            )}
          </div>
          <div className="row g-3 flex-nowrap overflow-auto servicios-carrusel" ref={refCarrusel} tabIndex={0} aria-label="Servicios">
            {servicios.map((s) => (
              <div className="col-10 col-sm-6 col-lg-4" key={s.id_servicio}>
                <div className="border border-secondary rounded p-3 h-100 d-flex flex-column">
                  <h3 className="h5 mb-1">{s.nombre}</h3>
                  {s.descripcion && <p className="small text-white-50 mb-2">{s.descripcion}</p>}
                  <p className="small mb-3">
                    <i className="bi bi-clock me-1" aria-hidden="true"></i>
                    {s.duracion} min
                  </p>
                  <div className="mt-auto">
                    <p className="fs-4 fw-bold mb-2">{formatearPrecio(s.precio)}</p>
                    <Link to="/reservar" className="btn btn-outline-light btn-sm w-100">
                      Reservar
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}
      <PiePagina />
    </div>
  );
};