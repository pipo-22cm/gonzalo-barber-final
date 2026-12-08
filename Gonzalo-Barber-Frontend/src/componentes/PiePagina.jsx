import { INSTAGRAM_URL } from '../constantes';
import logo from '../assets/logo.jpg';

const anio = new Date().getFullYear();

export const PiePagina = () => {
  return (
    <footer id="contacto" className="pie">
      <div className="container">
        <div className="row g-4 text-center text-md-start">
          <div className="col-12 col-md-4">
            <div className="d-flex align-items-center justify-content-center justify-content-md-start gap-3">
              <img src={logo} alt="" className="pie-logo" />
              <div>
                <p className="pie-marca mb-0">Gonzalo Barbershop</p>
                <p className="small text-white-50 mb-0">Expertos en estilo y tradición</p>
              </div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <h2 className="pie-titulo">Horarios</h2>
            <p className="mb-1">Martes a sábado</p>
            <p className="mb-1">9 a 12 hs y 15 a 21 hs</p>
            <p className="small text-white-50 mb-0">Domingo y lunes cerrado</p>
          </div>
          <div className="col-12 col-md-4">
            <h2 className="pie-titulo">Dónde estamos</h2>
            <p className="d-flex align-items-center justify-content-center justify-content-md-start gap-2 mb-3">
              <i className="bi bi-geo-alt" aria-hidden="true"></i>
              Calle entre Rios - Juan B Alberdi - Tucumán
            </p>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noreferrer"
              className="pie-instagram"
              title="Seguinos en Instagram"
            >
              <span className="pie-instagram-icono">
                <i className="bi bi-instagram fs-5" aria-hidden="true"></i>
              </span>
              Instagram
            </a>
          </div>
        </div>

        <div className="pie-copy text-center small text-white-50">
          © {anio} Gonzalo Barbershop
        </div>
      </div>
    </footer>
  );
};