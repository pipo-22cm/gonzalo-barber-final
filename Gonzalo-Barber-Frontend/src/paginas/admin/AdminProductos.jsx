import { useState, useEffect } from 'react';
import { pedir } from '../../utils/api';
import { STOCK_MINIMO } from '../../constantes';


const FORM_INICIAL = {
  categoria_id: '',
  nombre: '',
  descripcion: '',
  precio: '',
  stock: '',
  imagen_url: '',
};


const esStockBajo = (p) => p.estado && p.stock < STOCK_MINIMO;

export const AdminProductos = () => {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [form, setForm] = useState(FORM_INICIAL);
  const [editando, setEditando] = useState(null); 
  const [nombreCategoria, setNombreCategoria] = useState('');
  const [editandoCategoria, setEditandoCategoria] = useState(null); 
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [procesando, setProcesando] = useState(null);
  const [recargar, setRecargar] = useState(0);

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        const [dProductos, dCategorias] = await Promise.all([
          pedir('/productos/todos'),
          pedir('/categorias'),
        ]);
        setProductos(dProductos.productos);
        setCategorias(dCategorias.categorias);
      } catch (err) {
        setError(err.message);
      }
    };
    cargarDatos();
  }, [recargar]);

  
  const ordenados = [...productos].sort(
    (a, b) => b.estado - a.estado || a.nombre.localeCompare(b.nombre)
  );
  const cantidadStockBajo = productos.filter(esStockBajo).length;

  const limpiarMensajes = () => {
    setError('');
    setAviso('');
  };

//Productos
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const empezarEdicion = (p) => {
    limpiarMensajes();
    setEditando(p.id_producto);
    setForm({
      categoria_id: p.categoria_id,
      nombre: p.nombre,
      descripcion: p.descripcion ?? '',
      precio: p.precio,
      stock: p.stock,
      imagen_url: p.imagen_url ?? '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelarEdicion = () => {
    setEditando(null);
    setForm(FORM_INICIAL);
  };

  const guardar = async (e) => {
    e.preventDefault();
    limpiarMensajes();
    setGuardando(true);

    const cuerpo = {
      categoria_id: Number(form.categoria_id),
      nombre: form.nombre.trim(),
      precio: Number(form.precio),
      stock: Number(form.stock),
    };
    if (form.descripcion.trim()) cuerpo.descripcion = form.descripcion.trim();
    if (form.imagen_url.trim()) cuerpo.imagen_url = form.imagen_url.trim();

    try {
      const data = editando
        ? await pedir(`/productos/${editando}`, { metodo: 'PATCH', cuerpo })
        : await pedir('/productos', { metodo: 'POST', cuerpo });
      setAviso(data.mensaje);
      cancelarEdicion();
      setRecargar((r) => r + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (p) => {
    if (p.estado && !window.confirm(`¿Dar de baja "${p.nombre}"? Los clientes ya no lo van a ver.`)) return;

    limpiarMensajes();
    setProcesando(p.id_producto);
    const ruta = p.estado ? 'baja' : 'reactivar';

    try {
      const data = await pedir(`/productos/${p.id_producto}/${ruta}`, { metodo: 'PATCH' });
      setAviso(data.mensaje);
      setRecargar((r) => r + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcesando(null);
    }
  };

  //Categorias
  const empezarEdicionCategoria = (c) => {
    limpiarMensajes();
    setEditandoCategoria(c.id_categoria);
    setNombreCategoria(c.nombre);
  };

  const cancelarEdicionCategoria = () => {
    setEditandoCategoria(null);
    setNombreCategoria('');
  };

  const guardarCategoria = async (e) => {
    e.preventDefault();
    limpiarMensajes();
    const cuerpo = { nombre: nombreCategoria.trim() };

    try {
      const data = editandoCategoria
        ? await pedir(`/categorias/${editandoCategoria}`, { metodo: 'PATCH', cuerpo })
        : await pedir('/categorias', { metodo: 'POST', cuerpo });
      setAviso(data.mensaje);
      cancelarEdicionCategoria();
      setRecargar((r) => r + 1); 
    } catch (err) {
      setError(err.message); 
    }
  };

  const borrarCategoria = async (c) => {
    if (!window.confirm(`¿Borrar la categoría "${c.nombre}"?`)) return;
    limpiarMensajes();

    try {
      const data = await pedir(`/categorias/${c.id_categoria}`, { metodo: 'DELETE' });
      setAviso(data.mensaje);
      setRecargar((r) => r + 1);
    } catch (err) {
      setError(err.message); 
    }
  };

  return (
    <div>
      <h2 className="h4 mb-3">Productos</h2>

      {aviso && <div className="alert alert-success">{aviso}</div>}
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="row g-4">
        <div className="col-12 col-lg-4">
          <div className={`panel mb-4 ${editando ? 'border border-warning' : ''}`}>
            <h5 className="mb-3">{editando ? 'Editar producto' : 'Nuevo producto'}</h5>

            <form onSubmit={guardar}>
              <div className="mb-3">
                <label htmlFor="pr-categoria" className="form-label">Categoría</label>
                <select id="pr-categoria" name="categoria_id" className="form-select" required
                  value={form.categoria_id} onChange={handleChange}>
                  <option value="">Elegí una categoría</option>
                  {categorias.map((c) => (
                    <option key={c.id_categoria} value={c.id_categoria}>{c.nombre}</option>
                  ))}
                </select>
                {categorias.length === 0 && (
                  <div className="form-text text-white-50">Primero creá una categoría (abajo).</div>
                )}
              </div>

              <div className="mb-3">
                <label htmlFor="pr-nombre" className="form-label">Nombre</label>
                <input id="pr-nombre" name="nombre" className="form-control" required maxLength={100}
                  value={form.nombre} onChange={handleChange} />
              </div>

              <div className="mb-3">
                <label htmlFor="pr-descripcion" className="form-label">Descripción (opcional)</label>
                <textarea id="pr-descripcion" name="descripcion" className="form-control" rows={2}
                  value={form.descripcion} onChange={handleChange} />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-6">
                  <label htmlFor="pr-precio" className="form-label">Precio ($)</label>
                  <input id="pr-precio" name="precio" type="number" className="form-control" required
                    min="0.01" step="0.01" value={form.precio} onChange={handleChange} />
                </div>
                <div className="col-6">
                  <label htmlFor="pr-stock" className="form-label">Stock</label>
                  <input id="pr-stock" name="stock" type="number" className="form-control" required
                    min="0" step="1" value={form.stock} onChange={handleChange} />
                </div>
              </div>

              <div className="mb-3">
                <label htmlFor="pr-imagen" className="form-label">Dirección de la imagen (opcional)</label>
                <input id="pr-imagen" name="imagen_url" className="form-control"
                  value={form.imagen_url} onChange={handleChange} />
              </div>

              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-marca" disabled={guardando}>
                  {guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Crear producto'}
                </button>
                {editando && (
                  <button type="button" className="btn btn-outline-light" onClick={cancelarEdicion}>
                    Cancelar edición
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Categorías */}
          <div className={`panel ${editandoCategoria ? 'border border-warning' : ''}`}>
            <h5 className="mb-3">Categorías</h5>

            <form onSubmit={guardarCategoria} className="d-flex gap-2 mb-3">
              <input className="form-control" required maxLength={100}
                placeholder={editandoCategoria ? 'Nuevo nombre' : 'Nueva categoría'}
                value={nombreCategoria} onChange={(e) => setNombreCategoria(e.target.value)} />
              <button type="submit" className="btn btn-marca">
                {editandoCategoria ? 'Guardar' : 'Crear'}
              </button>
              {editandoCategoria && (
                <button type="button" className="btn btn-outline-light" onClick={cancelarEdicionCategoria}>
                  ✕
                </button>
              )}
            </form>

            {categorias.length === 0 ? (
              <p className="text-white-50 mb-0">Todavía no hay categorías.</p>
            ) : (
              <ul className="list-unstyled mb-0">
                {categorias.map((c) => (
                  <li key={c.id_categoria}
                    className="d-flex justify-content-between align-items-center border-bottom border-secondary py-2">
                    <span>{c.nombre}</span>
                    <div className="d-flex gap-1">
                      <button className="btn btn-outline-light btn-sm" onClick={() => empezarEdicionCategoria(c)}>
                        Editar
                      </button>
                      <button className="btn btn-outline-danger btn-sm" onClick={() => borrarCategoria(c)}>
                        Borrar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="col-12 col-lg-8">
          {cantidadStockBajo > 0 && (
            <div className="panel border border-danger mb-4">
              ⚠ {cantidadStockBajo === 1 ? 'Hay 1 producto' : `Hay ${cantidadStockBajo} productos`} con
              stock bajo (menos de {STOCK_MINIMO} unidades).
            </div>
          )}

          <div className="panel">
            <h5 className="mb-3">Todos los productos</h5>

            {ordenados.length === 0 ? (
              <p className="text-white-50">Todavía no hay productos cargados.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-dark table-hover align-middle">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Categoría</th>
                      <th>Precio</th>
                      <th>Stock</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordenados.map((p) => (
                      <tr key={p.id_producto}>
                        <td>
                          {p.nombre}
                          {p.descripcion && <div className="small text-white-50">{p.descripcion}</div>}
                        </td>
                        <td>{p.categorias?.nombre}</td>
                        <td>${Number(p.precio).toLocaleString('es-AR')}</td>
                        <td>
                          {esStockBajo(p)
                            ? <span className="badge bg-danger">{p.stock}</span>
                            : p.stock}
                        </td>
                        <td>
                          <span className={`badge ${p.estado ? 'bg-success' : 'bg-secondary'}`}>
                            {p.estado ? 'Activo' : 'Dado de baja'}
                          </span>
                        </td>
                        <td>
                          <div className="d-flex gap-1">
                            <button className="btn btn-outline-light btn-sm" onClick={() => empezarEdicion(p)}>
                              Editar
                            </button>
                            <button
                              className={`btn btn-sm ${p.estado ? 'btn-outline-danger' : 'btn-outline-success'}`}
                              disabled={procesando === p.id_producto}
                              onClick={() => cambiarEstado(p)}
                            >
                              {p.estado ? 'Dar de baja' : 'Reactivar'}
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
        </div>
      </div>
    </div>
  );
};