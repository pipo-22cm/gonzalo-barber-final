import { createContext, useState, useEffect } from "react";
import { useNavigate, useLocation  } from 'react-router-dom';


export const AuthContext = createContext();

export function AuthProvider ({ children }) {
  
  const [usuario, setUsuario] = useState(null)
  const [cargando, setCargando] = useState(true)
  const navigate = useNavigate()
  const location = useLocation()

  const cerrarSesion = async () => {
    await fetch('http://localhost:3000/gonzaloBarber/auth/logout', {
      method: 'POST',
      credentials: 'include'
    });
    sessionStorage.removeItem('carrito');
    setUsuario(null);
    navigate('/');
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
        const respuesta = await fetch('http://localhost:3000/gonzaloBarber/usuarios/perfil', {
          credentials: 'include'
        })

        if (respuesta.ok) {
          const data = await respuesta.json()
          setUsuario(data.usuario)
        }
      } catch (error) {
        console.error('No se pudo verificar la sesión:', error)
      } finally {
        setCargando(false)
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