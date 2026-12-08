import { useState, useEffect, useRef, useContext } from 'react';
import { pedir } from '../../utils/api';
import { formatearDia } from '../../utils/fechas';
import { urlImagen, enviarFormData } from '../../utils/imagenes';
import { AuthContext } from '../../context/AuthContext.jsx';


export const AdminGaleria = () => {
  const [imagenes, setImagenes] = useState([]);
  const [archivos, setArchivos] = useState([]);
  const [vistasPrevias, setVistasPrevias] = useState([]);
  const [descripcion, setDescripcion] = useState('');
  const [editando, setEditando] = useState(null); 
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [subiendo, setSubiendo] = useState(false);
  const [procesando, setProcesando] = useState(null);
  const [recargar, setRecargar] = useState(0);
  const refArchivos = useRef(null);
  const { sesionInvalida } = useContext(AuthContext);

  useEffect(() => {
    const cargar = async () => {
      try {
        const data = await pedir('/galeria');
        setImagenes(data.imagenes);
      } catch (err) {
        if (sesionInvalida(err)) return;
        setError(err.message);
      }
    };
    cargar();
  }, [recargar]);

  const limpiarMensajes = () => {
    setError('');
    setAviso('');
  };

  const elegirArchivos = (e) => {
    const lista = Array.from(e.target.files);
    setArchivos(lista);
    setVistasPrevias(lista.map((archivo) => URL.createObjectURL(archivo)));
  };

  const vaciarFormulario = () => {
    setArchivos([]);
    setVistasPrevias([]);
    setDescripcion('');
    if (refArchivos.current) refArchivos.current.value = '';
  };

  const subir = async (e) => {
    e.preventDefault();
    if (archivos.length === 0) return;
    limpiarMensajes();
    setSubiendo(true);

    let subidas = 0;
    const fallas = [];

    for (const archivo of archivos) {
      const datos = new FormData();
      datos.append('imagen', archivo);
      if (descripcion.trim()) datos.append('descripcion', descripcion.trim());
      try {
        await enviarFormData('/galeria', 'POST', datos);
        subidas++;
      } catch (err) {
        if (sesionInvalida(err)) return;
        fallas.push(`${archivo.name}: ${err.message}`);
      }
    }

    if (subidas > 0) {
      setAviso(subidas === 1 ? 'Se subió 1 foto.' : `Se subieron ${subidas} fotos.`);
    }
    if (fallas.length > 0) {
      setError(`No se pudieron subir: ${fallas.join(' | ')}`);
    }

    vaciarFormulario();
    setRecargar((r) => r + 1);
    setSubiendo(false);
  };

  const guardarDescripcion = async () => {
    limpiarMensajes();
    setProcesando(editando.id);
    try {
      const data = await pedir(`/galeria/${editando.id}`, {
        metodo: 'PATCH',
        cuerpo: { descripcion: editando.texto.trim() },
      });
      setAviso(data.mensaje);
      setEditando(null);
      setRecargar((r) => r + 1);
    } catch (err) {
      if (sesionInvalida(err)) return;
      setError(err.message);
    } finally {
      setProcesando(null);
    }
  };

  const borrar = async (img) => {
    if (!window.confirm('¿Borrar esta foto? No se puede deshacer.')) return;
    limpiarMensajes();
    setProcesando(img.id_imagen);
    try {
      const data = await pedir(`/galeria/${img.id_imagen}`, { metodo: 'DELETE' });
      setAviso(data.mensaje);
      if (editando?.id === img.id_imagen) setEditando(null);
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
      <h2 className="h4 mb-3">Galería</h2>

      {error && <div className="alert alert-danger">{error}</div>}
      {aviso && <div className="alert alert-success">{aviso}</div>}

      <div className="row g-4">
        {/* Izquierda: subir fotos */}
        <div className="col-12 col-lg-4">
          <form className="panel" onSubmit={subir}>
            <h3 className="h5 mb-3">Subir fotos</h3>

            <div className="mb-3">
              <label htmlFor="fotos" className="form-label">Fotos</label>
              <input
                id="fotos"
                type="file"
                className="form-control"
                accept="image/jpeg,image/png,image/webp"
                multiple
                ref={refArchivos}
                onChange={elegirArchivos}
              />
              <div className="form-text text-white-50">
                JPG, PNG o WEBP, hasta 5 MB cada una. Podés elegir varias.
              </div>
            </div>

            {vistasPrevias.length > 0 && (
              <div className="d-flex flex-wrap gap-2 mb-3">
                {vistasPrevias.map((url, i) => (
                  <img
                    key={url}
                    src={url}
                    alt={`Vista previa ${i + 1}`}
                    className="rounded"
                    style={{ width: 80, height: 80, objectFit: 'cover' }}
                  />
                ))}
              </div>
            )}

            <div className="mb-3">
              <label htmlFor="descripcion" className="form-label">Descripción (opcional)</label>
              <textarea
                id="descripcion"
                className="form-control"
                rows="2"
                maxLength={255}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
              />
              {archivos.length > 1 && (
                <div className="form-text text-white-50">Se va a poner la misma descripción a todas.</div>
              )}
            </div>

            <button type="submit" className="btn btn-marca w-100" disabled={archivos.length === 0 || subiendo}>
              {subiendo
                ? 'Subiendo...'
                : archivos.length > 1
                  ? `Subir ${archivos.length} fotos`
                  : 'Subir foto'}
            </button>
          </form>
        </div>

        {/* Derecha: fotos subidas */}
        <div className="col-12 col-lg-8">
          <div className="panel">
            <h3 className="h5 mb-3">Fotos publicadas ({imagenes.length})</h3>

            {imagenes.length === 0 ? (
              <p className="text-white-50 mb-0">Todavía no hay fotos en la galería.</p>
            ) : (
              <div className="row g-3">
                {imagenes.map((img) => (
                  <div key={img.id_imagen} className="col-6 col-md-4">
                    <div
                      className={`border rounded p-2 h-100 d-flex flex-column ${
                        editando?.id === img.id_imagen ? 'border-warning' : 'border-secondary'
                      }`}
                    >
                      <img
                        src={urlImagen(img.imagen_url)}
                        alt={img.descripcion || 'Trabajo de la barbería'}
                        className="rounded w-100 mb-2"
                        style={{ aspectRatio: '1', objectFit: 'cover' }}
                      />

                      {editando?.id === img.id_imagen ? (
                        <>
                          <textarea
                            className="form-control form-control-sm mb-2"
                            rows="2"
                            maxLength={255}
                            value={editando.texto}
                            onChange={(e) => setEditando({ ...editando, texto: e.target.value })}
                          />
                          <div className="d-flex gap-1 mt-auto">
                            <button
                              type="button"
                              className="btn btn-marca btn-sm"
                              disabled={procesando === img.id_imagen}
                              onClick={guardarDescripcion}
                            >
                              Guardar
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-light btn-sm"
                              onClick={() => setEditando(null)}
                            >
                              ✕
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <p className="small mb-1">
                            {img.descripcion || <span className="text-white-50">Sin descripción</span>}
                          </p>
                          <p className="small text-white-50 mb-2">{formatearDia(img.created_at)}</p>
                          <div className="d-flex gap-1 mt-auto">
                            <button
                              type="button"
                              className="btn btn-outline-light btn-sm"
                              onClick={() => setEditando({ id: img.id_imagen, texto: img.descripcion ?? '' })}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              disabled={procesando === img.id_imagen}
                              onClick={() => borrar(img)}
                            >
                              Borrar
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};