import { Link } from 'react-router-dom';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

export const Encabezado = () => {
  const { usuario } = useContext(AuthContext);
  return (
    <header className="container py-3">
      <nav className="encabezado-menu d-flex flex-wrap justify-content-center justify-content-md-end gap-4">
        <Link to="/">Inicio</Link>
        <span className="separador" aria-hidden="true">·</span>
        <Link to="/reservar">Turnos</Link>
        <span className="separador" aria-hidden="true">·</span>
        <Link to="/galeria">Trabajos</Link>
        <span className="separador" aria-hidden="true">·</span>
        <Link to="/productos">Productos</Link>
        <span className="separador" aria-hidden="true">·</span>
        <a href="#contacto">Contacto</a>
        <span className="separador" aria-hidden="true">·</span>
        {!usuario ? (
          <Link to="/login">Ingresar</Link>
        ) : usuario.rol === 'admin' ? (
          <Link to="/admin">Panel</Link>
        ) : (
          <Link to="/perfil">Mi perfil</Link>
        )}
      </nav>
    </header>
  );
};