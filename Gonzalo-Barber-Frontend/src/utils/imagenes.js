import { API_URL, BACKEND_URL } from '../constantes';

export const urlImagen = (ruta) => (ruta.startsWith('http') ? ruta : `${BACKEND_URL}${ruta}`);

export const enviarFormData = async (ruta, metodo, datos) => {
  const res = await fetch(`${API_URL}${ruta}`, {
    method: metodo,
    credentials: 'include',
    body: datos,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.mensaje);
  return data;
};