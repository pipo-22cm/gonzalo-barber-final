import { useState, useEffect, useContext } from 'react';
import { pedir } from '../../utils/api';
import { formatearPrecio } from '../../utils/formatos';
import { calcularTotal } from '../../utils/carrito';
import { BuscadorCliente } from '../../componentes/BuscadorCliente.jsx';
import { AuthContext } from '../../context/AuthContext.jsx';

export const VentaMostrador = ({ alVender }) => {
  const [productos, setProductos] = useState([]);
  const [productoElegido, setProductoElegido] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [carrito, setCarrito] = useState([]);
  const [cliente, setCliente] = useState(null);
  const [stockBajo, setStockBajo] = useState([]);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [vendiendo, setVendiendo] = useState(false);
  const [recargarProductos, setRecargarProductos] = useState(0);
  const { sesionInvalida } = useContext(AuthContext);


  //Productos activos (con su stock) para el select
  useEffect(() => {
    const cargar = async () => {
      try {
        const data = await pedir('/productos');
        setProductos(data.productos);
      } catch (err) {
        if (sesionInvalida(err)) return;
        setError(err.message);
      }
    };
    cargar();
  }, [recargarProductos]);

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
      if (sesionInvalida(err)) return;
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
          <div className="mb-3">
            <BuscadorCliente
              id="buscarCliente"
              cliente={cliente}
              alElegir={setCliente}
              alQuitar={() => setCliente(null)}
              ayuda='Escribí al menos 2 letras. Si no elegís a nadie, queda "Sin cliente".'
            />
        </div>

        <div className="border border-light rounded p-3 mb-3 d-flex justify-content-between align-items-center">
            <span>Total</span>
            <span className="fs-4 fw-bold">{formatearPrecio(total)}</span>
          </div>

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