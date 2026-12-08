import { useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';

export const RutaProtegida = ({ children, rol }) => {
  const { usuario } = useContext(AuthContext);
  const location = useLocation();


  if (!usuario) {
    return <Navigate to="/login" replace state={{ desde: location.pathname }} />;
  }

  if (rol && usuario.rol !== rol) {
    return <Navigate to="/" replace />;
  }

  return children;
};