import { Router } from 'express';
import { TurnoController } from '../controllers/turnoController.js';
import { esAdmin } from '../middlewares/adminMiddlewares.js';
import { authMiddlewares } from '../middlewares/authMiddlewares.js';
import { crearTurnoSchema, cambiarEstadoSchema, actualizarTurnoSchema, turnoAdminSchema} from '../schemas/turnoSchema.js'
import { validarSchemas } from '../middlewares/validarSchemas.js'


const router = Router();


router.get('/',authMiddlewares, esAdmin, TurnoController.listarPorFecha);
router.get('/mis-turnos',authMiddlewares, TurnoController.misTurnos);
router.get('/disponibilidad', TurnoController.disponibilidad);
router.get('/sin-completar', authMiddlewares, esAdmin, TurnoController.turnosSinCompletar);
router.post('/',authMiddlewares,validarSchemas(crearTurnoSchema), TurnoController.crearTurno);
router.post('/admin', authMiddlewares, esAdmin, validarSchemas(turnoAdminSchema), TurnoController.crearTurnoAdmin);
router.patch('/:id/cancelar', authMiddlewares, TurnoController.cancelarMiTurno);
router.patch('/:id/estado', authMiddlewares, esAdmin, validarSchemas(cambiarEstadoSchema), TurnoController.cambiarEstado);
router.patch('/:id/completar', authMiddlewares, esAdmin, TurnoController.completarTurno);
router.patch('/:id', authMiddlewares, esAdmin, validarSchemas(actualizarTurnoSchema), TurnoController.actualizarTurno)



export const turnoRoutes = router;


