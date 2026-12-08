import { useLocation } from 'react-router-dom';
import { WHATSAPP_URL } from '../constantes';

const MENSAJE = 'Hola, quería hacer una consulta sobre la barbería.';


export const BotonWhatsApp = () => {
  const { pathname } = useLocation();

  if (pathname.startsWith('/admin')) return null;

  return (
    <a
      href={`${WHATSAPP_URL}?text=${encodeURIComponent(MENSAJE)}`}
      target="_blank"
      rel="noreferrer"
      className="boton-whatsapp"
      aria-label="Escribinos por WhatsApp"
      title="Escribinos por WhatsApp"
    >
        <i className="bi bi-whatsapp fs-5" aria-hidden="true"></i>
      <span className="d-none d-sm-inline">WhatsApp</span>
    </a>
  );
};