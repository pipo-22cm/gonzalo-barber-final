import { createContext, useState, useEffect } from "react";
import { useNavigate, useLocation  } from 'react-router-dom';
import { pedir } from '../utils/api';

export const AuthContext = createContext();

export function AuthProvider ({ children }) {
  
  const [usuario, setUsuario] = useState(null)
  const [cargando, setCargando] = useState(true)
  const navigate = useNavigate()
  const location = useLocation()

  const cerrarSesion = async () => {
    try {
      await pedir('/auth/logout', { metodo: 'POST' });
    } catch (err) {
      console.error('No se pudo cerrar la sesión en el servidor:', err);
    } finally {
      sessionStorage.removeItem('carrito');
      setUsuario(null);
      navigate('/');
    }
  };

const sesionInvalida = (error) => {
  if (error.status === 401 || error.status === 403) {
    if (error.status === 401) setUsuario(null);
        navigate('/login', { replace: true, state: { desde: location.pathname } });
    return true;
  }
  return false;
};


  useEffect(() => {
    const verificarSesion = async () => {
      try {
        const data = await pedir('/usuarios/perfil');
        setUsuario(data.usuario);
      } catch (error) {
        if (error.status !== 401) console.error('No se pudo verificar la sesión:', error);
      } finally {
        setCargando(false);
      }
    }

    verificarSesion()
  }, [])

   return (
    <AuthContext.Provider value={{ usuario, setUsuario, cargando, cerrarSesion, sesionInvalida }}>
      {children}
    </AuthContext.Provider>
  )
}