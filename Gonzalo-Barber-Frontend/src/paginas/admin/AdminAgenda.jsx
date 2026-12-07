import { useState, useEffect, useContext } from 'react';
import { pedir } from '../../utils/api';
import { BuscadorCliente } from '../../componentes/BuscadorCliente.jsx';
import { fechaHoy, sumarDias, formatearDia, formatearHora } from '../../utils/fechas';
import { AuthContext } from '../../context/AuthContext.jsx';

const COLOR_ESTADO = {
  pendiente: 'bg-secondary',
  confirmado: 'bg-success',
  completado: 'bg-primary',
  cancelado: 'bg-danger',
};

export const AdminAgenda = () => {
  const [fecha, setFecha] = useState(fechaHoy());
  const [turnos, setTurnos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [procesando, setProcesando] = useState(null);
  const [reagendar, setReagendar] = useState(null);
  const [servicios, setServicios] = useState([]);
  const [horariosLibres, setHorariosLibres] = useState([]);
  const [errorReagendar, setErrorReagendar] = useState('');
  const [recargar, setRecargar] = useState(0);
  const [nuevo, setNuevo] = useState(null);
  const [horariosNuevo, setHorariosNuevo] = useState([]);
  const [errorNuevo, setErrorNuevo] = useState('');
  const [guardandoNuevo, setGuardandoNuevo] = useState(false);
  const [recargarHorarios, setRecargarHorarios] = useState(0);
  const { sesionInvalida } = useContext(AuthContext);

  useEffect(() => {
    const cargar = async () => {
      setCargando(true);
      setError('');
      try {
        const data = await pedir(`/turnos?fecha=${fecha}`);
        const ordenados = [...data.turnos].sort(
          (a, b) => new Date(a.fecha_hora) - new Date(b.fecha_hora)
        );
        setTurnos(ordenados);
      } catch (err) {
        if (sesionInvalida(err)) return;
        console.error(err);
        setError(err.message || 'No se pudieron cargar los turnos');
      } finally {
        setCargando(false);
      }
    };

    cargar();
  }, [fecha, recargar]);


useEffect(() => {
  const cargarServicios = async () => {
    try {
      const data = await pedir('/servicios');
      setServicios(data.servicios);
    } catch (err) {
      setErrorReagendar(err.message);
    }
  };
  cargarServicios();
}, []);


useEffect(() => {
  if (!reagendar) return;
  const buscarHorarios = async () => {
    try {
      const data = await pedir(
        `/turnos/disponibilidad?fecha=${reagendar.fecha}&servicio_id=${reagendar.servicio_id}`
      );
      setHorariosLibres(data.horarios);
    } catch (err) {
      setErrorReagendar(err.message);
    }
  };
  buscarHorarios();
}, [reagendar?.fecha, reagendar?.servicio_id,recargarHorarios]);

useEffect(() => {
  if (!nuevo?.servicio_id) {
    setHorariosNuevo([]);
    return;
  }
  const buscarHorarios = async () => {
    try {
      const data = await pedir(
        `/turnos/disponibilidad?fecha=${nuevo.fecha}&servicio_id=${nuevo.servicio_id}`
      );
      setHorariosNuevo(data.horarios);
    } catch (err) {
      setErrorNuevo(err.message);
    }
  };
  buscarHorarios();
}, [nuevo?.fecha, nuevo?.servicio_id, recargarHorarios]);
  
  const cambiarDia = (nuevaFecha) => {
    setError('');
    setAviso('');
    setFecha(nuevaFecha);
  };

  const accion = async (idTurno, ruta, cuerpo, pregunta) => {
    if (pregunta && !window.confirm(pregunta)) return;

    setProcesando(idTurno);
    setError('');
    setAviso('');

    try {
      const data = await pedir(ruta, { metodo: 'PATCH', cuerpo });
      setAviso(data.mensaje);
      setRecargar((r) => r + 1);
    } catch (err){
      if (sesionInvalida(err)) return;
      setError(err.message);
    } finally {
      setProcesando(null);
    }
  };

  const abrirReagendar = (t) => {
  setNuevo(null);
  setErrorReagendar('');
  setReagendar({
    id: t.id_turno,              
    cliente: `${t.usuarios?.nombre} ${t.usuarios?.apellido}`,
    fecha,                        
    servicio_id: t.servicio_id,
    hora: '',
  });
};

const cambiarReagendar = (e) => {
  setReagendar({ ...reagendar, [e.target.name]: e.target.value, hora: '' });
};

const guardarReagendar = async () => {
  setErrorReagendar('');
  try {
    const data = await pedir(`/turnos/${reagendar.id}`, {
      metodo: 'PATCH',
      cuerpo: {
        fecha: reagendar.fecha,
        hora: reagendar.hora,
        servicio_id: Number(reagendar.servicio_id),
      },
    });
    setAviso(data.mensaje);       
    setFecha(reagendar.fecha);   
    setReagendar(null);
    setRecargar((r) => r + 1);
  } catch (err) {
    if (sesionInvalida(err)) return;
    setErrorReagendar(err.message);
    setReagendar({ ...reagendar, hora: '' });
    setRecargarHorarios((r) => r + 1);
  }
};

const abrirNuevo = () => {
  setReagendar(null);
  setErrorNuevo('');
  setNuevo({
    cliente: null,
    fecha: fecha < fechaHoy() ? fechaHoy() : fecha,
    servicio_id: '',
    hora: '',
  });
};

const cambiarNuevo = (e) => {
  setNuevo({ ...nuevo, [e.target.name]: e.target.value, hora: '' });
};

const guardarNuevo = async () => {
  setErrorNuevo('');
  setGuardandoNuevo(true);
  try {
    const data = await pedir('/turnos/admin', {
      metodo: 'POST',
      cuerpo: {
        usuario_id: nuevo.cliente.id_usuario,
        servicio_id: Number(nuevo.servicio_id),
        fecha: nuevo.fecha,
        hora: nuevo.hora,
      },
    });
    setError('');
    setAviso(data.mensaje);
    setFecha(nuevo.fecha);
    setNuevo(null);
    setRecargar((r) => r + 1);
  } catch (err) {
    if (sesionInvalida(err)) return;
    setErrorNuevo(err.message);
    setNuevo({ ...nuevo, hora: '' });
    setRecargarHorarios((r) => r + 1);
  } finally {
    setGuardandoNuevo(false);
  }
};

  return (
    
    <div className="panel">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h4 mb-0">
          Agenda · {formatearDia(`${fecha}T12:00:00`)}
        </h1>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <button type="button" className="btn btn-outline-light btn-sm" onClick={() => cambiarDia(sumarDias(fecha, -1))}>
            ‹
          </button>
          <button type="button" className="btn btn-outline-light btn-sm" onClick={() => cambiarDia(fechaHoy())}>
            Hoy
          </button>
          <button type="button" className="btn btn-outline-light btn-sm" onClick={() => cambiarDia(sumarDias(fecha, 1))}>
            ›
          </button>
          <input
            type="date"
            className="form-control form-control-sm w-auto"
            value={fecha}
            onChange={(e) => e.target.value && cambiarDia(e.target.value)}
          />
          <button type="button" className="btn btn-marca btn-sm" onClick={abrirNuevo}>
            Nuevo turno
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {aviso && <div className="alert alert-success">{aviso}</div>}
      {reagendar && (
          <div className="panel border border-warning mb-4">
            <h5 className="mb-3">Reagendar turno de {reagendar.cliente}</h5>

            {errorReagendar && <div className="alert alert-danger">{errorReagendar}</div>}

            <div className="row g-3 mb-3">
              <div className="col-12 col-md-6">
                <label htmlFor="re-fecha" className="form-label">Día</label>
                <input id="re-fecha" type="date" name="fecha" className="form-control"
                  min={fechaHoy()} value={reagendar.fecha} onChange={cambiarReagendar} />
              </div>
              <div className="col-12 col-md-6">
                <label htmlFor="re-servicio" className="form-label">Servicio</label>
                <select id="re-servicio" name="servicio_id" className="form-select"
                  value={reagendar.servicio_id} onChange={cambiarReagendar}>
                  {servicios.map((s) => (
                    <option key={s.id_servicio} value={s.id_servicio}>
                      {s.nombre} ({s.duracion} min)
                    </option>
                  ))}
                </select>
              </div>
            </div>
                
            <p className="mb-2">Horarios libres:</p>
            {horariosLibres.length === 0 ? (
              <p className="text-white-50">No hay horarios libres ese día.</p>
            ) : (
              <div className="d-flex flex-wrap gap-2 mb-3">
                {horariosLibres.map((h) => (
                  <button key={h} type="button"
                    className={`btn btn-sm ${reagendar.hora === h ? 'btn-marca' : 'btn-outline-light'}`}
                    onClick={() => setReagendar({ ...reagendar, hora: h })}>
                    {h}
                  </button>
                ))}
              </div>
            )}

            <div className="d-flex gap-2">
              <button className="btn btn-marca" disabled={!reagendar.hora} onClick={guardarReagendar}>
                Guardar
              </button>
              <button className="btn btn-outline-light" onClick={() => setReagendar(null)}>
                Cerrar
              </button>
            </div>
          </div>
      )}
      {nuevo && (
        <div className="panel border border-warning mb-4">
          <h5 className="mb-3">Nuevo turno</h5>

          {errorNuevo && <div className="alert alert-danger">{errorNuevo}</div>}

          <div className="row g-3 mb-3">
            <div className="col-12 col-lg-4">
              <label htmlFor="nt-cliente" className="form-label">Cliente</label>
              <BuscadorCliente
                id="nt-cliente"
                cliente={nuevo.cliente}
                alElegir={(u) => setNuevo({ ...nuevo, cliente: u })}
                alQuitar={() => setNuevo({ ...nuevo, cliente: null })}
                ayuda="Escribí al menos 2 letras. Tiene que tener cuenta en el sistema."
              />
            </div>
            <div className="col-12 col-md-6 col-lg-4">
              <label htmlFor="nt-servicio" className="form-label">Servicio</label>
              <select id="nt-servicio" name="servicio_id" className="form-select"
                value={nuevo.servicio_id} onChange={cambiarNuevo}>
                <option value="">Elegí un servicio</option>
                {servicios.map((s) => (
                  <option key={s.id_servicio} value={s.id_servicio}>
                    {s.nombre} ({s.duracion} min)
                  </option>
                ))}
              </select>
            </div>
            <div className="col-12 col-md-6 col-lg-4">
              <label htmlFor="nt-fecha" className="form-label">Día</label>
              <input id="nt-fecha" type="date" name="fecha" className="form-control"
                min={fechaHoy()} value={nuevo.fecha} onChange={cambiarNuevo} />
            </div>
          </div>

          {nuevo.servicio_id && (
            <>
              <p className="mb-2">Horarios libres:</p>
              {horariosNuevo.length === 0 ? (
                <p className="text-white-50">No hay horarios libres ese día.</p>
              ) : (
                <div className="d-flex flex-wrap gap-2 mb-3">
                  {horariosNuevo.map((h) => (
                    <button key={h} type="button"
                      className={`btn btn-sm ${nuevo.hora === h ? 'btn-marca' : 'btn-outline-light'}`}
                      onClick={() => setNuevo({ ...nuevo, hora: h })}>
                      {h}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          <div className="d-flex gap-2">
            <button type="button" className="btn btn-marca"
              disabled={!nuevo.cliente || !nuevo.hora || guardandoNuevo} onClick={guardarNuevo}>
              {guardandoNuevo ? 'Guardando...' : 'Guardar turno'}
            </button>
            <button type="button" className="btn btn-outline-light" onClick={() => setNuevo(null)}>
              Cerrar
            </button>
          </div>
        </div>
      )}
      {cargando ? (
        <p className="mb-0">Cargando turnos...</p>
      ) : turnos.length === 0 ? (
        <p className="mb-0">No hay turnos este día.</p>
      ) : (
        <div className="table-responsive">
          <table className="table table-dark table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Hora</th>
                <th>Cliente</th>
                <th>Teléfono</th>
                <th>Servicio</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {turnos.map((t) => {
                const activo = t.estado === 'pendiente' || t.estado === 'confirmado';
                const ocupado = procesando === t.id_turno;

                return (
                  <tr key={t.id_turno} className={t.estado === 'cancelado' ? 'opacity-50' : ''}>
                    <td>{formatearHora(t.fecha_hora)}</td>
                    <td>{t.usuarios?.nombre} {t.usuarios?.apellido}</td>
                    <td>{t.usuarios?.telefono || '-'}</td>
                    <td>{t.servicios?.nombre}</td>
                    <td><span className={`badge ${COLOR_ESTADO[t.estado]}`}>{t.estado}</span></td>
                    <td>
                      {activo && (
                        <div className="d-flex flex-wrap gap-1">
                          {t.estado === 'pendiente' && (
                            <button
                              type="button"
                              className="btn btn-outline-success btn-sm"
                              disabled={ocupado}
                              onClick={() => accion(t.id_turno, `/turnos/${t.id_turno}/estado`, { estado: 'confirmado' })}
                            >
                              Confirmar
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            disabled={ocupado}
                            onClick={() =>
                              accion(
                                t.id_turno,
                                `/turnos/${t.id_turno}/completar`,
                                undefined,
                                '¿Marcar el turno como completado? Se le suman los puntos al cliente.'
                              )
                            }
                          >
                            Completar
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            disabled={ocupado}
                            onClick={() =>
                              accion(t.id_turno, `/turnos/${t.id_turno}/estado`, { estado: 'cancelado' }, '¿Cancelar este turno?')
                            }
                          >
                            Cancelar
                          </button>
                          <button className="btn btn-outline-light btn-sm" onClick={() => abrirReagendar(t)}>
                            Reagendar
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};