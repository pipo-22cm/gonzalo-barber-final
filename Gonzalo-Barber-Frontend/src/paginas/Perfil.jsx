import { useContext, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import { Encabezado } from '../componentes/Encabezado.jsx';
import { PiePagina } from '../componentes/PiePagina.jsx';
import { pedir } from '../utils/api';
import { formatearPrecio } from '../utils/formatos';
import './Perfil.css';


const formatearDia = (fechaHora) =>
  new Date(fechaHora).toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

const formatearHora = (fechaHora) =>
  new Date(fechaHora).toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

const COLOR_COMPRA = {
  pendiente: 'bg-secondary',
  completado: 'bg-success',
  cancelado: 'bg-danger',
};

const TEXTO_TIPO = {
  web: 'Pedido web',
  mostrador: 'Compra en el local',
};

export const Perfil = () => {
  const { usuario, setUsuario, cerrarSesion, sesionInvalida } = useContext(AuthContext);
  const [perfil, setPerfil] = useState(null);
  const [error, setError] = useState('');
  const [turnos, setTurnos] = useState([]);
  const [errorTurnos, setErrorTurnos] = useState('');
  const [avisoTurnos, setAvisoTurnos] = useState('');      
  const [cancelando, setCancelando] = useState(null);      
  const [recargarTurnos, setRecargarTurnos] = useState(0);
  const [compras, setCompras] = useState([]);
  const [recargarCompras, setRecargarCompras] = useState(0);
  const [cancelandoCompra, setCancelandoCompra] = useState(null);
  const [avisoCompra, setAvisoCompra] = useState('');
  const [errorCompra, setErrorCompra] = useState('');
  const [editandoDatos, setEditandoDatos] = useState(null);
  const [guardandoDatos, setGuardandoDatos] = useState(false);
  const [avisoDatos, setAvisoDatos] = useState('');
  const [errorDatos, setErrorDatos] = useState('');

  useEffect(() => {
    const cargarPerfil = async () => {
      try {
        const respuesta = await fetch('http://localhost:3000/gonzaloBarber/usuarios/perfil', {
          credentials: 'include'
        });

        if (!respuesta.ok) {
          setError('No pudimos cargar tu perfil.');
          return;
        }

        const data = await respuesta.json();
        setPerfil(data.usuario);
      } catch (err) {
        console.error('Error al cargar el perfil:', err);
        setError('No se pudo conectar con el servidor.');
      }
    };

    cargarPerfil();
  }, []);

  useEffect(() => {
    if (usuario?.rol !== 'cliente') return;

    const cargarTurnos = async () => {
      try {
        const res = await fetch('http://localhost:3000/gonzaloBarber/turnos/mis-turnos', {
          credentials: 'include', 
        });
        const data = await res.json();

        if (!res.ok) {
          setErrorTurnos(data.mensaje);
          return;
        }

        setTurnos(data.turnos);
      } catch (err) {
        console.error(err);
        setErrorTurnos('No se pudieron cargar los turnos');
      }
    };

    cargarTurnos();
  }, [usuario, recargarTurnos]);

useEffect(() => {
  if (usuario?.rol !== 'cliente') return;
  const cargarCompras = async () => {
    try {
      const data = await pedir('/ventas/mis-compras');
      setCompras(data.ventas);
    } catch (err) {
      if (sesionInvalida(err)) return;
      setErrorCompra(err.message);
    }
  };
  cargarCompras();
}, [usuario, recargarCompras]);


const cancelarTurno = async (idTurno) => {
  if (!window.confirm('¿Seguro que querés cancelar este turno?')) return;
  setCancelando(idTurno);
  setErrorTurnos('');
  setAvisoTurnos('');
  try {
    const res = await fetch(
      `http://localhost:3000/gonzaloBarber/turnos/${idTurno}/cancelar`,
      { method: 'PATCH', credentials: 'include' }
    );
    const data = await res.json();
    if (!res.ok) {
      setErrorTurnos(data.mensaje);
      return;
    }
    setAvisoTurnos(data.mensaje);
    setRecargarTurnos((r) => r + 1);
  } catch (err) {
    console.error(err);
    setErrorTurnos('No se pudo conectar con el servidor');
  } finally {
    setCancelando(null);
  }
};

const cancelarCompra = async (idVenta) => {
  if (!window.confirm('¿Desea cancelar este pedido?')) return;
  setCancelandoCompra(idVenta);
  setAvisoCompra('');
  setErrorCompra('');
  try {
    const data = await pedir(`/ventas/${idVenta}/cancelar`, { metodo: 'PATCH' });
    setAvisoCompra(data.mensaje);
    setRecargarCompras((r) => r + 1);
  } catch (err) {
    if (sesionInvalida(err)) return;
    setErrorCompra(err.message);
  } finally {
    setCancelandoCompra(null);
  }
};

const abrirEdicion = () => {
  setEditandoDatos({
    nombre: perfil.nombre,
    apellido: perfil.apellido,
    telefono: perfil.telefono ?? '',
  });
  setAvisoDatos('');
  setErrorDatos('');
};

const cambiarDato = (e) => {
  setEditandoDatos({ ...editandoDatos, [e.target.name]: e.target.value });
};

const guardarDatos = async (e) => {
  e.preventDefault();
  setGuardandoDatos(true);
  setAvisoDatos('');
  setErrorDatos('');

  const cuerpo = {
    nombre: editandoDatos.nombre.trim(),
    apellido: editandoDatos.apellido.trim(),
  };
  const telefono = editandoDatos.telefono.trim();
  if (telefono) cuerpo.telefono = telefono;

  try {
    const data = await pedir('/usuarios/perfil', { metodo: 'PATCH', cuerpo });
    setPerfil({ ...perfil, ...data.usuario });
    setUsuario({ ...usuario, ...data.usuario });
    setAvisoDatos(data.mensaje);
    setEditandoDatos(null);
  } catch (err) {
    if (sesionInvalida(err)) return;
    setErrorDatos(err.message);
  } finally {
    setGuardandoDatos(false);
  }
};

if (error) {
  return <p className="text-white text-center mt-5">{error}</p>;
}

if (!perfil) {
  return <p className="text-white text-center mt-5">Cargando...</p>;
}

const ahora = new Date();
const proximos = turnos
  .filter((t) =>
    (t.estado === 'pendiente' || t.estado === 'confirmado') &&
    new Date(t.fecha_hora) > ahora
  )
  .sort((a, b) => new Date(a.fecha_hora) - new Date(b.fecha_hora));

const historial = turnos
  .filter((t) => t.estado === 'completado')
  .sort((a, b) => new Date(b.fecha_hora) - new Date(a.fecha_hora));

  

  return (
    <div className="pagina">
      <Encabezado />

      <main className="container py-5 flex-grow-1">
        <div className="tarjeta">
          <h1 className="mb-1">Hola, {perfil.nombre}</h1>
          <p className="text-white-50 mb-4">Este es tu perfil en Gonzalo Barbershop.</p>

          <div className="row g-4">
            <div className="col-12 col-md-4">
              <div className="perfil-puntos">
                <span className="perfil-puntos-numero">{perfil.puntos}</span>
                <span>puntos acumulados</span>
              </div>
            </div>

            <div className="col-12 col-md-8">
    <h2 className="h5 mb-3">Tus datos</h2>

    {avisoDatos && <div className="alert alert-success">{avisoDatos}</div>}
    {errorDatos && <div className="alert alert-danger">{errorDatos}</div>}

    {editandoDatos ? (
      <form onSubmit={guardarDatos} className="border border-warning rounded p-3 mb-4">
        <div className="row g-2">
          <div className="col-12 col-sm-6">
            <label htmlFor="pf-nombre" className="form-label">Nombre</label>
            <input id="pf-nombre" name="nombre" className="form-control" required maxLength={100}
              value={editandoDatos.nombre} onChange={cambiarDato} />
          </div>
          <div className="col-12 col-sm-6">
            <label htmlFor="pf-apellido" className="form-label">Apellido</label>
            <input id="pf-apellido" name="apellido" className="form-control" required maxLength={100}
              value={editandoDatos.apellido} onChange={cambiarDato} />
          </div>
        </div>
    
        <div className="mt-2">
          <label htmlFor="pf-telefono" className="form-label">Teléfono</label>
          <input id="pf-telefono" name="telefono" type="tel" inputMode="numeric" className="form-control"
            pattern="\d{8,15}" title="Solo números, entre 8 y 15 dígitos, sin espacios ni guiones"
            required={Boolean(perfil.telefono)}
            value={editandoDatos.telefono} onChange={cambiarDato} />
          <div className="form-text text-white-50">
            Solo números, sin espacios ni guiones (por ejemplo 1123456789).
            {perfil.telefono && ' Podés cambiarlo, pero no dejarlo vacío.'}
          </div>
        </div>
    
        <p className="small text-white-50 mt-2 mb-3">
          Tu email ({perfil.email}) no se puede cambiar: es tu usuario para entrar.
        </p>
    
        <div className="d-flex gap-2">
          <button type="submit" className="btn btn-marca" disabled={guardandoDatos}>
            {guardandoDatos ? 'Guardando...' : 'Guardar'}
          </button>
          <button type="button" className="btn btn-outline-light"
            onClick={() => setEditandoDatos(null)} disabled={guardandoDatos}>
            Cancelar
          </button>
        </div>
      </form>
    ) : (
    <>
      <p className="mb-1">{perfil.nombre} {perfil.apellido}</p>
      <p className="mb-1">{perfil.email}</p>
      <p className="mb-2">{perfil.telefono || 'Sin teléfono cargado'}</p>
      <button type="button" className="btn btn-outline-light btn-sm mb-4" onClick={abrirEdicion}>
        Editar mis datos
      </button>
    </>
  )}

  <div className="d-flex flex-wrap gap-2">
      
        {usuario.rol === 'admin' ? (
          <Link to="/admin" className="btn btn-marca">
            Volver al panel
          </Link>
        ) : (
          <Link to="/reservar" className="btn btn-marca">
            Reservar turno
          </Link>
        )}
        <button className="btn btn-outline-light" onClick={cerrarSesion}>
          Cerrar sesión
        </button>
      </div>
    </div>
  </div>
          {usuario.rol === 'cliente' && (
            <>
              <h2 className="h5 mt-4 mb-3">Próximos turnos</h2>

              {errorTurnos && <div className="alert alert-danger">{errorTurnos}</div>}
              {avisoTurnos && <div className="alert alert-success">{avisoTurnos}</div>}

              {proximos.length === 0 ? (
                <p>
                  No tenés turnos próximos.{' '}
                  <Link to="/reservar" className="link-light">Reservá uno</Link>
                </p>
              ) : (
                proximos.map((t) => (
                  <div key={t.id_turno} className="border rounded p-3 mb-2 d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <p className="mb-1 fw-bold">
                      {formatearDia(t.fecha_hora)} · {formatearHora(t.fecha_hora)} hs
                    </p>
                    <div>
                      <p className="mb-0">
                        {t.servicios?.nombre}{' '}
                        <span className={`badge ms-2 ${t.estado === 'confirmado' ? 'bg-success' : 'bg-secondary'}`}>
                        {t.estado}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline-light btn-sm"
                      onClick={() => cancelarTurno(t.id_turno)}
                      disabled={cancelando === t.id_turno}
                    >
                      {cancelando === t.id_turno ? 'Cancelando...' : 'Cancelar'}
                    </button>
                  </div>
                ))
              )}

              <h2 className="h5 mt-4 mb-3">Historial</h2>

              {historial.length === 0 ? (
                <p>Todavía no tenés cortes registrados.</p>
              ) : (
                historial.map((t) => (
                  <div key={t.id_turno} className="border rounded p-3 mb-2">
                    <p className="mb-1 fw-bold">{formatearDia(t.fecha_hora)}</p>
                    <p className="mb-0">{t.servicios?.nombre}</p>
                  </div>
                ))
              )}
             <h2 className="h5 mt-4 mb-3">Mis compras</h2>

              {avisoCompra && <div className="alert alert-success">{avisoCompra}</div>}
              {errorCompra && <div className="alert alert-danger">{errorCompra}</div>}
                
              {compras.length === 0 ? (
                <p>
                  Todavía no hiciste compras.{' '}
                  <Link to="/productos" className="link-light">Ver productos</Link>
                </p>
              ) : (
                compras.map((v) => (
                  <div
                    key={v.id_venta}
                    className={`border rounded p-3 mb-2 ${v.estado === 'cancelado' ? 'opacity-50' : ''}`}
                  >
                    <div className="d-flex justify-content-between flex-wrap gap-2">
                      <div>
                        <strong>Pedido #{v.id_venta}</strong>
                        <div className="small text-white-50">
                          {formatearDia(v.created_at)} · {TEXTO_TIPO[v.tipo_venta]}
                        </div>
                      </div>
                      <div>
                        <span className={`badge ${COLOR_COMPRA[v.estado]}`}>{v.estado}</span>
                      </div>
                    </div>
                
                    <ul className="list-unstyled small my-2">
                      {v.detalle_ventas.map((d) => (
                        <li key={d.producto_id}>
                          {d.cantidad} x {d.productos?.nombre}
                        </li>
                      ))}
                    </ul>
                    
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                      <span className="fw-bold">{formatearPrecio(v.total)}</span>
                    
                      {v.estado === 'pendiente' && (
                        <button
                          type="button"
                          className="btn btn-outline-light btn-sm"
                          onClick={() => cancelarCompra(v.id_venta)}
                          disabled={cancelandoCompra === v.id_venta}
                        >
                          {cancelandoCompra === v.id_venta ? 'Cancelando...' : 'Cancelar pedido'}
                        </button>
                      )}
                    </div>
                    
                    {v.estado === 'pendiente' && (
                      <p className="small text-white-50 mt-2 mb-0">
                        Pasá a retirarlo por la barbería y lo pagás en efectivo.
                      </p>
                    )}
                  </div>
                ))
              )}
            </>
          )}
        </div>
      </main>

      <PiePagina />
    </div>
  );
};