import { useState, useEffect } from 'react';
import { Encabezado } from '../componentes/Encabezado';
import { PiePagina } from '../componentes/PiePagina';
import { pedir } from '../utils/api';
import { urlImagen } from '../utils/imagenes';
import { formatearPrecio } from '../utils/formatos';

export const Catalogo = () => {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const cargarCategorias = async () => {
      try {
        const data = await pedir('/categorias');
        setCategorias(data.categorias);
      } catch (err) {
        setError(err.message);
      }
    };
    cargarCategorias();
  }, []);

  useEffect(() => {
    const espera = setTimeout(async () => {
      setCargando(true);
      setError('');

      const parametros = new URLSearchParams();
      const texto = busqueda.trim();
      if (texto) parametros.append('nombre', texto);
      if (categoriaId) parametros.append('categoria_id', categoriaId);

      try {
        const data = await pedir(`/productos?${parametros}`);
        setProductos(data.productos);
      } catch (err) {
        setError(err.message);
      } finally {
        setCargando(false);
      }
    }, 300);

    return () => clearTimeout(espera);
  }, [busqueda, categoriaId]);

  const hayFiltros = busqueda.trim() !== '' || categoriaId !== '';

  const limpiarFiltros = () => {
    setBusqueda('');
    setCategoriaId('');
  };

  return (
    <div className="pagina">
      <Encabezado />

      <main className="flex-grow-1 container my-4">
        <div className="tarjeta">
          <h1 className="h3 mb-1">Productos</h1>
          <p className="text-white-50 mb-4">
            Los productos que vendemos en la barbería, hacé tu pedido y lo pagás cuando venís.
          </p>

          <div className="row g-2 align-items-end mb-4">
            <div className="col-12 col-md-6">
              <label htmlFor="busqueda" className="form-label">Buscar</label>
              <input
                id="busqueda"
                type="search"
                className="form-control"
                placeholder="Nombre del producto"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                maxLength={100}
              />
            </div>
            <div className="col-8 col-md-4">
              <label htmlFor="categoria" className="form-label">Categoría</label>
              <select
                id="categoria"
                className="form-select"
                value={categoriaId}
                onChange={(e) => setCategoriaId(e.target.value)}
              >
                <option value="">Todas</option>
                {categorias.map((c) => (
                  <option key={c.id_categoria} value={c.id_categoria}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-4 col-md-2">
              <button
                type="button"
                className="btn btn-outline-light w-100"
                onClick={limpiarFiltros}
                disabled={!hayFiltros}
              >
                Limpiar
              </button>
            </div>
          </div>

          {error && <div className="alert alert-danger">{error}</div>}

          {cargando ? (
            <p className="mb-0">Buscando productos...</p>
          ) : productos.length === 0 ? (
            !error && (
              <p className="mb-0">
                {hayFiltros
                  ? 'No encontramos productos con esa búsqueda.'
                  : 'Todavía no hay productos a la venta.'}
              </p>
            )
          ) : (
            <div className="row g-3">
              {productos.map((p) => (
                <div key={p.id_producto} className="col-6 col-md-4 col-lg-3">
                  <div
                    className={`border border-secondary rounded p-2 h-100 d-flex flex-column ${
                      p.stock === 0 ? 'opacity-50' : ''
                    }`}
                  >
                    {p.imagen_url ? (
                      <img
                        src={urlImagen(p.imagen_url)}
                        alt={p.nombre}
                        className="rounded w-100 foto-producto"
                        loading="lazy"
                      />
                    ) : (
                      <div className="rounded w-100 foto-producto foto-producto-vacia">Sin foto</div>
                    )}

                    <h2 className="h6 mt-2 mb-1">{p.nombre}</h2>
                    <p className="small text-white-50 mb-1">{p.categorias?.nombre}</p>
                    {p.descripcion && <p className="small mb-2">{p.descripcion}</p>}

                    <div className="mt-auto d-flex justify-content-between align-items-center">
                      <span className="fw-bold">{formatearPrecio(p.precio)}</span>
                      {p.stock === 0 && <span className="badge bg-secondary">Sin stock</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <PiePagina />
    </div>
  );
};