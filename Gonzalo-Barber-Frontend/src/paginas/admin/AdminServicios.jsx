import { useState, useEffect, useContext } from 'react';
import { pedir } from '../../utils/api';
import { AuthContext } from '../../context/AuthContext.jsx';


const FORM_INICIAL = { nombre: '', descripcion: '', precio: '', duracion: '' };

export const AdminServicios = () => {
  const [servicios, setServicios] = useState([]);
  const [form, setForm] = useState(FORM_INICIAL);
  const [editando, setEditando] = useState(null); 
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [procesando, setProcesando] = useState(null);
  const [recargar, setRecargar] = useState(0);
  const { sesionInvalida } = useContext(AuthContext);

  useEffect(() => {
    const cargarServicios = async () => {
      try {
        const data = await pedir('/servicios/todos');
        setServicios(data.servicios);
      } catch (err) {
        if (sesionInvalida(err)) return;
        setError(err.message);
      }
    };
    cargarServicios();
  }, [recargar]);

  
  const ordenados = [...servicios].sort(
    (a, b) => b.estado - a.estado || a.nombre.localeCompare(b.nombre)
  );

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const empezarEdicion = (s) => {
    setError('');
    setAviso('');
    setEditando(s.id_servicio);
    setForm({
      nombre: s.nombre,
      descripcion: s.descripcion ?? '',
      precio: s.precio,
      duracion: s.duracion,
    });
  };

  const cancelarEdicion = () => {
    setEditando(null);
    setForm(FORM_INICIAL);
  };

  const guardar = async (e) => {
    e.preventDefault();
    setError('');
    setAviso('');
    setGuardando(true);

    const cuerpo = {
      nombre: form.nombre.trim(),
      descripcion: form.descripcion.trim(),
      precio: Number(form.precio),
      duracion: Number(form.duracion),
    };
    if (form.descripcion.trim()) cuerpo.descripcion = form.descripcion.trim();

    try {
      const data = editando
        ? await pedir(`/servicios/${editando}`, { metodo: 'PATCH', cuerpo })
        : await pedir('/servicios', { metodo: 'POST', cuerpo });
      setAviso(data.mensaje);
      cancelarEdicion();
      setRecargar((r) => r + 1);
    } catch (err) {
      if (sesionInvalida(err)) return;
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (s) => {
    if (s.estado && !window.confirm(`¿Dar de baja "${s.nombre}"? Los clientes ya no lo van a ver.`)) return;

    setError('');
    setAviso('');
    setProcesando(s.id_servicio);
    const ruta = s.estado ? 'baja' : 'reactivar';

    try {
      const data = await pedir(`/servicios/${s.id_servicio}/${ruta}`, { metodo: 'PATCH' });
      setAviso(data.mensaje);
      setRecargar((r) => r + 1);
    } catch (err) {
      if (sesionInvalida(err)) return;
      setError(err.message);
    } finally {
      setProcesando(null);
    }
  };

  return (
    <div>
      <h2 className="h4 mb-3">Servicios</h2>

      {aviso && <div className="alert alert-success">{aviso}</div>}
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="row g-4">
        <div className="col-12 col-lg-5">
          <div className={`panel ${editando ? 'border border-warning' : ''}`}>
            <h5 className="mb-3">{editando ? 'Editar servicio' : 'Nuevo servicio'}</h5>

            <form onSubmit={guardar}>
              <div className="mb-3">
                <label htmlFor="sv-nombre" className="form-label">Nombre</label>
                <input id="sv-nombre" name="nombre" className="form-control" required maxLength={100}
                  value={form.nombre} onChange={handleChange} />
              </div>

              <div className="mb-3">
                <label htmlFor="sv-descripcion" className="form-label">Descripción (opcional)</label>
                <textarea id="sv-descripcion" name="descripcion" className="form-control" rows={2}
                  value={form.descripcion} onChange={handleChange} />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-6">
                  <label htmlFor="sv-precio" className="form-label">Precio ($)</label>
                  <input id="sv-precio" name="precio" type="number" className="form-control" required
                    min="0.01" step="0.01" value={form.precio} onChange={handleChange} />
                </div>
                <div className="col-6">
                  <label htmlFor="sv-duracion" className="form-label">Duración (min)</label>
                  <input id="sv-duracion" name="duracion" type="number" className="form-control" required
                    min="1" step="1" value={form.duracion} onChange={handleChange} />
                </div>
              </div>

              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-marca" disabled={guardando}>
                  {guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Crear servicio'}
                </button>
                {editando && (
                  <button type="button" className="btn btn-outline-light" onClick={cancelarEdicion}>
                    Cancelar edición
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        {/* Tabla con todos los servicios */}
        <div className="col-12 col-lg-7">
          <div className="panel">
            <h5 className="mb-3">Todos los servicios</h5>

            {ordenados.length === 0 ? (
              <p className="text-white-50">Todavía no hay servicios cargados.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-dark table-hover align-middle">
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>Duración</th>
                      <th>Precio</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordenados.map((s) => (
                      <tr key={s.id_servicio}>
                        <td>
                          {s.nombre}
                          {s.descripcion && <div className="small text-white-50">{s.descripcion}</div>}
                        </td>
                        <td>{s.duracion} min</td>
                        <td>${Number(s.precio).toLocaleString('es-AR')}</td>
                        <td>
                          <span className={`badge ${s.estado ? 'bg-success' : 'bg-secondary'}`}>
                            {s.estado ? 'Activo' : 'Dado de baja'}
                          </span>
                        </td>
                        <td>
                          <div className="d-flex gap-1">
                            <button className="btn btn-outline-light btn-sm" onClick={() => empezarEdicion(s)}>
                              Editar
                            </button>
                            <button
                              className={`btn btn-sm ${s.estado ? 'btn-outline-danger' : 'btn-outline-success'}`}
                              disabled={procesando === s.id_servicio}
                              onClick={() => cambiarEstado(s)}
                            >
                              {s.estado ? 'Dar de baja' : 'Reactivar'}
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