import multer from 'multer'

// Extensión que le ponemos al archivo según su tipo
const EXTENSIONES = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp'
}

// 1.Con qué nombre se guarda: fecha en milisegundos + número al azar + extensión según el tipo
const generarNombre = (req, file, cb) => {
  const nombre = `${Date.now()}-${Math.round(Math.random() * 1000)}`;
  cb(null, nombre + EXTENSIONES[file.mimetype]);
};

// 2. Qué formatos se aceptan
const fileFilter = (req, file, cb) => {
    if (EXTENSIONES[file.mimetype]) {            // ¿el tipo del archivo está en EXTENSIONES?
        cb(null, true)    // se acepta
    } else {
        const error = new Error('La imagen tiene que ser JPG, PNG o WEBP')
        error.status = 400
        cb(error)         // se rechaza
    }
}


// 3. Arma el middleware de multer para la carpeta que le pases
const crearSubida = (carpeta) =>
  multer({
    storage: multer.diskStorage({
      destination: carpeta,      // dónde se guarda
      filename: generarNombre,   // con qué nombre
    }),
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 },   // 5 MB, en bytes
  }).single('imagen');

export const subirImagen = crearSubida('uploads/galeria');            // galería: igual que antes
export const subirImagenProducto = crearSubida('uploads/productos');  // fotos de productos