import { useState, useEffect, useContext } from 'react';
import { pedir } from '../utils/api';
import { AuthContext } from '../context/AuthContext.jsx';

export const BuscadorCliente = ({ id, cliente, alElegir, alQuitar, ayuda }) => {
  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState([]);
  const [error, setError] = useState('');
  const { sesionInvalida } = useContext(AuthContext);


  useEffect(() => {
    const texto = busqueda.trim();
    setError('');
    if (texto.length < 2) {
      setResultados([]);
      return;
    }
    const espera = setTimeout(async () => {
      try {
        const data = await pedir(`/usuarios?busqueda=${encodeURIComponent(texto)}`);
        setResultados(data.usuarios);
      } catch (err) {
        if (sesionInvalida(err)) return;
        setError(err.message);
      }
    }, 300);
    return () => clearTimeout(espera);
  }, [busqueda]);

  const elegir = (u) => {
    alElegir(u);
    setBusqueda('');
    setResultados([]);
  };

  if (cliente) {
    return (
      <div className="border border-light rounded p-2 d-flex justify-content-between align-items-center gap-2">
        <div>
          {cliente.nombre} {cliente.apellido}
          <div className="small text-white-50">{cliente.email}</div>
        </div>
        <button type="button" className="btn btn-outline-light btn-sm" onClick={alQuitar}>
          Quitar
        </button>
      </div>
    );
  }

  return (
    <div>
      <input
        id={id}
        type="text"
        className="form-control"
        placeholder="Nombre, apellido o email"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
      />
      {ayuda && <div className="form-text text-white-50">{ayuda}</div>}
      {error && <div className="alert alert-danger py-1 small mt-2 mb-0">{error}</div>}
      {resultados.length > 0 && (
        <div className="list-group mt-2">
          {resultados.map((u) => (
            <button
              key={u.id_usuario}
              type="button"
              className="list-group-item list-group-item-action"
              onClick={() => elegir(u)}
            >
              {u.nombre} {u.apellido}
              <div className="small text-muted">{u.email}</div>
            </button>
          ))}
        </div>
      )}
      {!error && busqueda.trim().length >= 2 && resultados.length === 0 && (
        <div className="small text-white-50 mt-2">No se encontraron clientes.</div>
      )}
    </div>
  );
};