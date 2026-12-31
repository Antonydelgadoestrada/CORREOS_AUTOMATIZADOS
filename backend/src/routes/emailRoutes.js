const express = require('express');
const router = express.Router();
const { enviarCorreoController, enviarCorreoAutomaticamente, obtenerCorreosEnviados, obtenerCorreo, obtenerFirma, actualizarFirma } = require('../controllers/emailController');
const { obtenerOpciones, agregarOpcion, eliminarOpcion, obtenerContactosAuditores, actualizarContactoAuditor } = require('../controllers/opcionesController');
const { crearPlanificacion, obtenerEventosInspecciones, obtenerInspeccionesPorMes, reprogramarInspeccion } = require('../controllers/eventosController');

// Ruta para enviar correo (solo guardar)
router.post('/enviar-correo', enviarCorreoController);

// Ruta para enviar correo automáticamente por SendGrid
router.post('/enviar-correo-automatico', enviarCorreoAutomaticamente);

// Ruta para obtener correos enviados
router.get('/correos-enviados', obtenerCorreosEnviados);
router.get('/correos-enviados/:id', obtenerCorreo);

// Ruta para obtener eventos de inspecciones
router.get('/eventos-inspecciones', obtenerEventosInspecciones);

// Ruta para obtener inspecciones de un mes específico
router.get('/inspecciones-por-mes', obtenerInspeccionesPorMes);

// Ruta para reprogramar una inspección
router.put('/eventos-inspecciones/:id/reprogramar', reprogramarInspeccion);

// Ruta para registrar una planificación (inspección, normas y correos)
router.post('/planificaciones', crearPlanificacion);

// Rutas para opciones
router.get('/opciones', obtenerOpciones);
router.post('/opciones', agregarOpcion);
router.delete('/opciones', eliminarOpcion);

// Rutas para teléfono y correo de los auditores
router.get('/auditores/contactos', obtenerContactosAuditores);
router.put('/auditores/contactos', actualizarContactoAuditor);

// Rutas para firma empresa
router.get('/firma', obtenerFirma);
router.post('/firma', actualizarFirma);

module.exports = router;
