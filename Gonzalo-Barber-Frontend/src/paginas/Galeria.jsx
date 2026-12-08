import { useState, useEffect } from 'react';
import { Encabezado } from '../componentes/Encabezado';
import { PiePagina } from '../componentes/PiePagina';
import { pedir } from '../utils/api';
import { urlImagen } from '../utils/imagenes';

export const Galeria = () => {
  const [imagenes, setImagenes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [fotoAbierta, setFotoAbierta] = useState(null);

  useEffect(() => {
    const cargar = async () => {
      try {
        const data = await pedir('/galeria');
        setImagenes(data.imagenes);
      } catch (err) {
        setError(err.message);
      } finally {
        setCargando(false);
      }
    };
    cargar();
  }, []);

 
  useEffect(() => {
    if (!fotoAbierta) return;
    const alApretarTecla = (e) => {
      if (e.key === 'Escape') setFotoAbierta(null);
    };
    window.addEventListener('keydown', alApretarTecla);
    return () => window.removeEventListener('keydown', alApretarTecla);
  }, [fotoAbierta]);

  return (
    <div className="pagina">
      <Encabezado />

      <main className="flex-grow-1 container my-4">
        <div className="tarjeta">
          <h1 className="h3 mb-1">Nuestros trabajos</h1>
          <p className="text-white-50 mb-4">Algunos de los cortes que hicimos en la barbería.</p>

          {error && <div className="alert alert-danger">{error}</div>}

          {cargando ? (
            <p className="mb-0">Cargando fotos...</p>
          ) : imagenes.length === 0 ? (
            !error && <p className="mb-0">Todavía no hay trabajos publicados.</p>
          ) : (
            <div className="row g-3">
              {imagenes.map((img) => (
                <div key={img.id_imagen} className="col-6 col-md-4 col-lg-3">
                  <button
                    type="button"
                    className="p-0 border-0 bg-transparent w-100 text-start"
                    onClick={() => setFotoAbierta(img)}
                  >
                    <img
                      src={urlImagen(img.imagen_url)}
                      alt={img.descripcion || 'Trabajo de la barbería'}
                      className="rounded w-100 foto-galeria"
                      loading="lazy"
                    />
                  </button>
                  {img.descripcion && <p className="small text-white-50 mt-1 mb-0">{img.descripcion}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <PiePagina />

      {fotoAbierta && (
        <div className="visor-foto" onClick={() => setFotoAbierta(null)}>
          <button
            type="button"
            className="btn btn-outline-light btn-sm visor-cerrar"
            aria-label="Cerrar"
          >
            Cerrar
          </button>
          <img
            src={urlImagen(fotoAbierta.imagen_url)}
            alt={fotoAbierta.descripcion || 'Trabajo de la barbería'}
            className="rounded"
          />
          {fotoAbierta.descripcion && <p className="mt-3 mb-0 text-center">{fotoAbierta.descripcion}</p>}
        </div>
      )}
    </div>
  );
};