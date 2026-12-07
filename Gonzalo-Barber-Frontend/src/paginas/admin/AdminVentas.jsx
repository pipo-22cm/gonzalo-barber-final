import { useState, useEffect, useContext } from 'react';
import { pedir } from '../../utils/api';
import { fechaHoy, sumarDias, formatearDia, formatearHora } from '../../utils/fechas';
import { formatearPrecio } from '../../utils/formatos.js';
import { VentaMostrador } from './VentaMostrador';
import { AuthContext } from '../../context/AuthContext.jsx';


const COLOR_ESTADO = {
  pendiente: 'bg-secondary',
  completado: 'bg-success',
  cancelado: 'bg-danger',
};

const FILTROS_INICIAL = { fecha: fechaHoy(), estado: '', tipo: '' };

const nombreCliente = (v) =>
  v.usuarios ? `${v.usuarios.nombre} ${v.usuarios.apellido}` : 'Sin cliente';

const ordenarPorFecha = (lista) =>
  [...lista].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

export const AdminVentas = () => {
  const [pedidos, setPedidos] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [totalCobrado, setTotalCobrado] = useState(0);
  const [filtros, setFiltros] = useState(FILTROS_INICIAL);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [procesando, setProcesando] = useState(null);
  const [recargar, setRecargar] = useState(0);
  const { sesionInvalida } = useContext(AuthContext);

  useEffect(() => {
    const cargar = async () => {
      try {
        const parametros = new URLSearchParams({ fecha: filtros.fecha });
        if (filtros.estado) parametros.append('estado', filtros.estado);
        if (filtros.tipo) parametros.append('tipo', filtros.tipo);

        const [dPedidos, dCaja] = await Promise.all([
          pedir('/ventas?estado=pendiente&tipo=web'),
          pedir(`/ventas?${parametros}`),
        ]);

        setPedidos(dPedidos.ventas);
        setVentas(dCaja.ventas);
        setTotalCobrado(dCaja.totalCobrado);
      } catch (err) {
        if (sesionInvalida(err)) return;
        setError(err.message);
      }
    };
    cargar();
  }, [filtros, recargar]);

  const cambiarFiltro = (e) => {
    const { name, value } = e.target;
    if (name === 'fecha' && !value) return;
    setFiltros({ ...filtros, [name]: value });
  };

  const moverDia = (dias) => {
    setFiltros({ ...filtros, fecha: sumarDias(filtros.fecha, dias) });
  };

  const accion = async (idVenta, ruta, pregunta) => {
    if (!window.confirm(pregunta)) return;
    setError('');
    setAviso('');
    setProcesando(idVenta);
    try {
      const data = await pedir(`/ventas/${idVenta}/${ruta}`, { metodo: 'PATCH' });
      setAviso(data.mensaje);
      setRecargar((r) => r + 1);
    } catch (err) {
      if (sesionInvalida(err)) return;
      setError(err.message);
    } finally {
      setProcesando(null);
    }
  };

  const pedidosOrdenados = ordenarPorFecha(pedidos);
  const ventasOrdenadas = ordenarPorFecha(ventas);

  const listaProductos = (v) => (
    <ul className="list-unstyled mb-0 small">
      {v.detalle_ventas.map((d) => (
        <li key={d.id_detalle_venta}>
          {d.cantidad} x {d.productos?.nombre}
        </li>
      ))}
    </ul>
  );

  return (
    <div>
      <h2 className="h4 mb-3">Ventas</h2>

      {error && <div className="alert alert-danger">{error}</div>}
      {aviso && <div className="alert alert-success">{aviso}</div>}
      <VentaMostrador alVender={() => setRecargar((r) => r + 1)} />

      <div className="panel mb-4">
        <h3 className="h5 mb-3">Pedidos web por cobrar</h3>

        {pedidosOrdenados.length === 0 ? (
          <p className="text-white-50 mb-0">No hay pedidos web por cobrar.</p>
        ) : (
          <div className="table-responsive">
            <table className="table table-dark table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Fecha</th>
                  <th>Cliente</th>
                  <th>Productos</th>
                  <th>Total</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {pedidosOrdenados.map((v) => (
                  <tr key={v.id_venta}>
                    <td>#{v.id_venta}</td>
                    <td>
                      {formatearDia(v.created_at)}
                      <div className="small text-white-50">{formatearHora(v.created_at)}</div>
                    </td>
                    <td>
                      {nombreCliente(v)}
                      {v.usuarios?.telefono && (
                        <div className="small text-white-50">{v.usuarios.telefono}</div>
                      )}
                    </td>
                    <td>{listaProductos(v)}</td>
                    <td>{formatearPrecio(v.total)}</td>
                    <td>
                      <div className="d-flex gap-1">
                        <button
                          className="btn btn-success btn-sm"
                          disabled={procesando === v.id_venta}
                          onClick={() =>
                            accion(v.id_venta, 'completar', `¿El cliente pagó el pedido #${v.id_venta}?`)
                          }
                        >
                          Completar
                        </button>
                        <button
                          className="btn btn-outline-danger btn-sm"
                          disabled={procesando === v.id_venta}
                          onClick={() =>
                            accion(v.id_venta, 'cancelar', `¿Cancelar el pedido #${v.id_venta}? El stock se devuelve.`)
                          }
                        >
                          Cancelar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="panel">
        <h3 className="h5 mb-3">Caja</h3>

        <div className="row g-3 align-items-end mb-3">
          <div className="col-12 col-md-5">
            <label htmlFor="fecha" className="form-label">Día</label>
            <div className="d-flex gap-1">
              <button className="btn btn-outline-light btn-sm" onClick={() => moverDia(-1)}>‹</button>
              <button
                className="btn btn-outline-light btn-sm"
                onClick={() => setFiltros({ ...filtros, fecha: fechaHoy() })}
              >
                Hoy
              </button>
              <button className="btn btn-outline-light btn-sm" onClick={() => moverDia(1)}>›</button>
              <input
                id="fecha"
                type="date"
                name="fecha"
                className="form-control"
                value={filtros.fecha}
                onChange={cambiarFiltro}
              />
            </div>
          </div>
          <div className="col-6 col-md-3">
            <label htmlFor="estado" className="form-label">Estado</label>
            <select id="estado" name="estado" className="form-select" value={filtros.estado} onChange={cambiarFiltro}>
              <option value="">Todos</option>
              <option value="pendiente">Pendiente</option>
              <option value="completado">Completado</option>
              <option value="cancelado">Cancelado</option>
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label htmlFor="tipo" className="form-label">Tipo</label>
            <select id="tipo" name="tipo" className="form-select" value={filtros.tipo} onChange={cambiarFiltro}>
              <option value="">Todos</option>
              <option value="web">Web</option>
              <option value="mostrador">Mostrador</option>
            </select>
          </div>
          <div className="col-12 col-md-2">
            <button className="btn btn-outline-light w-100" onClick={() => setFiltros(FILTROS_INICIAL)}>
              Limpiar
            </button>
          </div>
        </div>

        <p className="mb-3 text-capitalize">{formatearDia(`${filtros.fecha}T12:00:00`)}</p>

        <div className="border border-light rounded p-3 mb-3 d-flex justify-content-between flex-wrap gap-2">
          <span>Total cobrado ({ventasOrdenadas.length} {ventasOrdenadas.length === 1 ? 'venta' : 'ventas'})</span>
          <span className="fs-4 fw-bold">{formatearPrecio(totalCobrado)}</span>
        </div>

        {ventasOrdenadas.length === 0 ? (
          <p className="text-white-50 mb-0">No hay ventas con estos filtros.</p>
        ) : (
          <div className="table-responsive">
            <table className="table table-dark table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Hora</th>
                  <th>Venta</th>
                  <th>Cliente</th>
                  <th>Tipo</th>
                  <th>Productos</th>
                  <th>Total</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {ventasOrdenadas.map((v) => (
                  <tr key={v.id_venta} className={v.estado === 'cancelado' ? 'opacity-50' : ''}>
                    <td>{formatearHora(v.created_at)}</td>
                    <td>#{v.id_venta}</td>
                    <td>{nombreCliente(v)}</td>
                    <td className="text-capitalize">{v.tipo_venta}</td>
                    <td>{listaProductos(v)}</td>
                    <td>{formatearPrecio(v.total)}</td>
                    <td>
                      <span className={`badge ${COLOR_ESTADO[v.estado]}`}>{v.estado}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};