import { useState, useEffect, useContext } from 'react';
import { Encabezado } from '../componentes/Encabezado';
import { PiePagina } from '../componentes/PiePagina';
import { pedir } from '../utils/api';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { calcularTotal } from '../utils/carrito';
import { urlImagen } from '../utils/imagenes';
import { formatearPrecio } from '../utils/formatos';

const CLAVE_CARRITO = 'carrito';

export const Catalogo = () => {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [carrito, setCarrito] = useState(() => {
    try {
      const guardado = sessionStorage.getItem(CLAVE_CARRITO);
      return guardado ? JSON.parse(guardado) : [];
    } catch {
      return [];
    }
  });;
  const [enviando, setEnviando] = useState(false);
  const [errorPedido, setErrorPedido] = useState('');
  const [pedidoHecho, setPedidoHecho] = useState(null);
  const [recargar, setRecargar] = useState(0);
  const { usuario, sesionInvalida } = useContext(AuthContext);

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
    try {
      sessionStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
    } catch (err) {
      console.warn('No se pudo guardar el carrito:', err);
    }
  }, [carrito]);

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
  }, [busqueda, categoriaId, recargar]);

  const hayFiltros = busqueda.trim() !== '' || categoriaId !== '';

  const limpiarFiltros = () => {
    setBusqueda('');
    setCategoriaId('');
  };

const total = calcularTotal(carrito);

  const cantidadEnCarrito = (idProducto) =>
    carrito.find((i) => i.producto_id === idProducto)?.cantidad ?? 0;

  const agregar = (p) => {
    setErrorPedido('');
    setCarrito((actual) => {
      const yaEsta = actual.find((i) => i.producto_id === p.id_producto);
      if (yaEsta) {
        return actual.map((i) =>
          i.producto_id === p.id_producto ? { ...i, cantidad: i.cantidad + 1 } : i
        );
      }
      return [
        ...actual,
        { producto_id: p.id_producto, nombre: p.nombre, precio: Number(p.precio), cantidad: 1 },
      ];
    });
  };

  const cambiarCantidad = (idProducto, cambio) => {
    setErrorPedido('');
    setCarrito((actual) =>
      actual
        .map((i) => (i.producto_id === idProducto ? { ...i, cantidad: i.cantidad + cambio } : i))
        .filter((i) => i.cantidad > 0)
    );
  };

  const quitar = (idProducto) => {
    setErrorPedido('');
    setCarrito((actual) => actual.filter((i) => i.producto_id !== idProducto));
  };

  const confirmarPedido = async () => {
    const pregunta = `¿Confirmás el pedido por ${formatearPrecio(total)}? Lo pagás en efectivo cuando lo retirás.`;
    if (!window.confirm(pregunta)) return;

    setEnviando(true);
    setErrorPedido('');
    try {
      const cuerpo = {
        productos: carrito.map(({ producto_id, cantidad }) => ({ producto_id, cantidad })),
      };
      const data = await pedir('/ventas', { metodo: 'POST', cuerpo });
      setPedidoHecho({ mensaje: data.mensaje, venta: data.venta, items: carrito });
      setCarrito([]);
    } catch (err) {
      if (sesionInvalida(err)) return;
      setErrorPedido(err.message);
    } finally {
      setEnviando(false);
      setRecargar((r) => r + 1);
    }
};

if (pedidoHecho) {
    return (
      <div className="pagina">
        <Encabezado />
        <main className="flex-grow-1 container my-4 d-flex justify-content-center align-items-start">
          <div className="tarjeta w-100" style={{ maxWidth: '480px' }}>
            <h1 className="h3 mb-3">¡Pedido recibido!</h1>
            <div className="alert alert-success">{pedidoHecho.mensaje}</div>

            <p className="mb-2">
              Pedido <strong>#{pedidoHecho.venta.id_venta}</strong>
            </p>
            <ul className="list-unstyled mb-3">
              {pedidoHecho.items.map((i) => (
                <li key={i.producto_id}>
                  {i.cantidad} x {i.nombre}
                </li>
              ))}
            </ul>

            <div className="border border-light rounded p-3 mb-3">
              <div className="small text-white-50">Total a pagar en la barbería</div>
              <div className="fs-4 fw-bold">{formatearPrecio(pedidoHecho.venta.total)}</div>
            </div>
            <p className="small text-white-50">Pasá a retirarlo por la barbería y lo pagás en efectivo.</p>

            <div className="d-flex flex-wrap gap-2">
              <Link to="/perfil" className="btn btn-marca">Ir a mi perfil</Link>
              <button type="button" className="btn btn-outline-light" onClick={() => setPedidoHecho(null)}>
                Seguir comprando
              </button>
            </div>
          </div>
        </main>
        <PiePagina />
      </div>
    );
}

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

          <div className="row g-4">
            {/* Carrito: arriba en el celular, a la derecha en la compu */}
            <div className="col-12 col-lg-4 order-first order-lg-last">
              <div className="border border-light rounded p-3 carrito">
                <h2 className="h5 mb-3">Tu pedido</h2>
                {errorPedido && <div className="alert alert-danger py-2 small">{errorPedido}</div>}

                {carrito.length === 0 ? (
                  <p className="small text-white-50 mb-0">Todavía no agregaste productos.</p>
                ) : (
                  <>
                    <ul className="list-unstyled mb-3">
                      {carrito.map((i) => (
                        <li key={i.producto_id} className="border-bottom border-secondary py-2">
                          <div className="d-flex justify-content-between gap-2">
                            <span>{i.nombre}</span>
                            <span className="text-nowrap">{formatearPrecio(i.precio * i.cantidad)}</span>
                          </div>
                          <div className="d-flex align-items-center gap-1 mt-1">
                            <button
                              type="button"
                              className="btn btn-outline-light btn-sm"
                              onClick={() => cambiarCantidad(i.producto_id, -1)}
                              aria-label="Uno menos"
                            >
                              −
                            </button>
                            <span className="px-2">{i.cantidad}</span>
                            <button
                              type="button"
                              className="btn btn-outline-light btn-sm"
                              onClick={() => cambiarCantidad(i.producto_id, 1)}
                              aria-label="Uno más"
                            >
                              +
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm ms-auto"
                              onClick={() => quitar(i.producto_id)}
                            >
                              Quitar
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>

                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span>Total</span>
                      <span className="fs-4 fw-bold">{formatearPrecio(total)}</span>
                    </div>

                    {usuario ? (
                      <button
                        type="button"
                        className="btn btn-marca w-100"
                        onClick={confirmarPedido}
                        disabled={enviando}
                      >
                        {enviando ? 'Enviando...' : 'Confirmar pedido'}
                      </button>
                    ) : (
                      <p className="small mb-0">
                        Para hacer el pedido tenés que{' '}
                        <Link to="/login" state={{ desde: '/productos' }} className="link-light">iniciar sesión</Link> o{' '}
                        <Link to="/registro" state={{ desde: '/productos' }} className="link-light">registrarte</Link>.
                      </p>
                    )}
                    <p className="small text-white-50 mt-2 mb-0">
                      Lo pagás en efectivo cuando lo retirás en la barbería.
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Productos */}
            <div className="col-12 col-lg-8">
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
                    <div key={p.id_producto} className="col-6 col-md-4">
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

                        <div className="mt-auto">
                          <div className="d-flex justify-content-between align-items-center">
                            <span className="fw-bold">{formatearPrecio(p.precio)}</span>
                            {p.stock === 0 && <span className="badge bg-secondary">Sin stock</span>}
                          </div>
                          {p.stock > 0 && (
                            <button
                              type="button"
                              className="btn btn-outline-light btn-sm w-100 mt-2"
                              onClick={() => agregar(p)}
                            >
                              {cantidadEnCarrito(p.id_producto) > 0
                                ? `Agregar otro (${cantidadEnCarrito(p.id_producto)})`
                                : 'Agregar'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <PiePagina />
    </div>
  );
};