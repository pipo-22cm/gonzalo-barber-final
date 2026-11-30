import { useState, useEffect } from 'react';
import { pedir } from '../../utils/api';
import { formatearPrecio } from '../../utils/formatos';

//Sacar centavos exactos
const calcularTotal = (carrito) =>
  carrito.reduce((suma, item) => suma + Math.round(item.precio * 100) * item.cantidad, 0) / 100;

export const VentaMostrador = ({ alVender }) => {
  const [productos, setProductos] = useState([]);
  const [productoElegido, setProductoElegido] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [carrito, setCarrito] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState([]);
  const [cliente, setCliente] = useState(null);
  const [stockBajo, setStockBajo] = useState([]);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [vendiendo, setVendiendo] = useState(false);
  const [recargarProductos, setRecargarProductos] = useState(0);

  //Productos activos (con su stock) para el select
  useEffect(() => {
    const cargar = async () => {
      try {
        const data = await pedir('/productos');
        setProductos(data.productos);
      } catch (err) {
        setError(err.message);
      }
    };
    cargar();
  }, [recargarProductos]);

  // Buscador de clientes: espera 300 ms después de la última tecla
  useEffect(() => {
    const texto = busqueda.trim();
    if (texto.length < 2) {
      setResultados([]);
      return;
    }
    const espera = setTimeout(async () => {
      try {
        const data = await pedir(`/usuarios?busqueda=${encodeURIComponent(texto)}`);
        setResultados(data.usuarios);
      } catch (err) {
        setError(err.message);
      }
    }, 300);
    return () => clearTimeout(espera);
  }, [busqueda]);

  const agregar = () => {
    const producto = productos.find((p) => p.id_producto === Number(productoElegido));
    if (!producto) return;
    const cant = Number(cantidad);

    setCarrito((actual) => {
      const yaEsta = actual.find((item) => item.producto_id === producto.id_producto);
      if (yaEsta) {
        return actual.map((item) =>
          item.producto_id === producto.id_producto
            ? { ...item, cantidad: item.cantidad + cant }
            : item
        );
      }
      return [
        ...actual,
        {
          producto_id: producto.id_producto,
          nombre: producto.nombre,
          precio: Number(producto.precio),
          cantidad: cant,
        },
      ];
    });

    setProductoElegido('');
    setCantidad('1');
  };

  const quitar = (idProducto) => {
    setCarrito((actual) => actual.filter((item) => item.producto_id !== idProducto));
  };

  const elegirCliente = (u) => {
    setCliente(u);
    setBusqueda('');
    setResultados([]);
  };

  const total = calcularTotal(carrito);

  const vender = async () => {
    if (!window.confirm(`¿Confirmar la venta por ${formatearPrecio(total)}?`)) return;
    setError('');
    setAviso('');
    setStockBajo([]);
    setVendiendo(true);
    try {
      const cuerpo = {
        productos: carrito.map(({ producto_id, cantidad }) => ({ producto_id, cantidad })),
      };
      if (cliente) cuerpo.usuario_id = cliente.id_usuario;

      const data = await pedir('/ventas/mostrador', { metodo: 'POST', cuerpo });

      setAviso(data.mensaje);
      setStockBajo(data.stockBajo);
      setCarrito([]);
      setCliente(null);
      setRecargarProductos((r) => r + 1);
      alVender();
    } catch (err) {
      setError(err.message);
    } finally {
      setVendiendo(false);
    }
  };

  return (
    <div className="panel mb-4">
      <h3 className="h5 mb-3">Venta de mostrador</h3>

      {error && <div className="alert alert-danger">{error}</div>}
      {aviso && <div className="alert alert-success">{aviso}</div>}

      {stockBajo.length > 0 && (
        <div className="panel border border-danger mb-3">
          <p className="fw-bold mb-2">Quedaron con stock bajo:</p>
          <ul className="mb-0">
            {stockBajo.map((p) => (
              <li key={p.id_producto}>
                {p.nombre}: <span className="badge bg-danger">{p.stock}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="row g-4">
        {/* Izquierda: productos y carrito */}
        <div className="col-12 col-lg-7">
          <div className="row g-2 align-items-end mb-3">
            <div className="col-12 col-md-7">
              <label htmlFor="producto" className="form-label">Producto</label>
              <select
                id="producto"
                className="form-select"
                value={productoElegido}
                onChange={(e) => setProductoElegido(e.target.value)}
              >
                <option value="">Elegí un producto</option>
                {productos.map((p) => (
                  <option key={p.id_producto} value={p.id_producto} disabled={p.stock === 0}>
                    {p.nombre} ({formatearPrecio(p.precio)}) {p.stock === 0 ? '- sin stock' : `- quedan ${p.stock}`}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-2">
              <label htmlFor="cantidad" className="form-label">Cant.</label>
              <input
                id="cantidad"
                type="number"
                min="1"
                step="1"
                className="form-control"
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
              />
            </div>
            <div className="col-6 col-md-3">
              <button
                type="button"
                className="btn btn-outline-light w-100"
                onClick={agregar}
                disabled={!productoElegido || Number(cantidad) < 1}
              >
                Agregar
              </button>
            </div>
          </div>

          {carrito.length === 0 ? (
            <p className="text-white-50 mb-0">Todavía no agregaste productos.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-dark table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Cant.</th>
                    <th>Precio</th>
                    <th>Subtotal</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {carrito.map((item) => (
                    <tr key={item.producto_id}>
                      <td>{item.nombre}</td>
                      <td>{item.cantidad}</td>
                      <td>{formatearPrecio(item.precio)}</td>
                      <td>{formatearPrecio(item.precio * item.cantidad)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => quitar(item.producto_id)}
                        >
                          Quitar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Derecha: cliente, total y vender */}
        <div className="col-12 col-lg-5">
          <label htmlFor="buscarCliente" className="form-label">Cliente (opcional)</label>

          {cliente ? (
            <div className="border border-light rounded p-2 d-flex justify-content-between align-items-center gap-2 mb-3">
              <div>
                {cliente.nombre} {cliente.apellido}
                <div className="small text-white-50">{cliente.email}</div>
              </div>
              <button type="button" className="btn btn-outline-light btn-sm" onClick={() => setCliente(null)}>
                Quitar
              </button>
            </div>
          ) : (
            <div className="mb-3">
              <input
                id="buscarCliente"
                type="text"
                className="form-control"
                placeholder="Nombre, apellido o email"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
              <div className="form-text text-white-50">
                Escribí al menos 2 letras. Si no elegís a nadie, queda "Sin cliente".
              </div>
              {resultados.length > 0 && (
                <div className="list-group mt-2">
                  {resultados.map((u) => (
                    <button
                      key={u.id_usuario}
                      type="button"
                      className="list-group-item list-group-item-action"
                      onClick={() => elegirCliente(u)}
                    >
                      {u.nombre} {u.apellido}
                      <div className="small text-muted">{u.email}</div>
                    </button>
                  ))}
                </div>
              )}
              {busqueda.trim().length >= 2 && resultados.length === 0 && (
                <div className="small text-white-50 mt-2">No se encontraron clientes.</div>
              )}
            </div>
          )}

          <div className="border border-light rounded p-3 mb-3 d-flex justify-content-between align-items-center">
            <span>Total</span>
            <span className="fs-4 fw-bold">{formatearPrecio(total)}</span>
          </div>

          <button
            type="button"
            className="btn btn-marca w-100"
            onClick={vender}
            disabled={carrito.length === 0 || vendiendo}
          >
            {vendiendo ? 'Registrando...' : 'Registrar venta'}
          </button>
        </div>
      </div>
    </div>
  );
};