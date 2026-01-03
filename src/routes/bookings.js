const express = require('express');
const {
  getBookings,
  getBooking,
  createBooking,
  updateBooking,
  cancelBooking,
  confirmBooking,
  getMyBookings,
  updateBookingStatus,
  addMessage,
  getMessages,
  uploadDocument
} = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/auth');
const { validate, validateBooking } = require('../utils/validation');

const router = express.Router();

// Todas las rutas requieren autenticación
router.use(protect);

// Rutas generales
router.get('/', getBookings);
router.get('/my-bookings', getMyBookings);
router.get('/:id', getBooking);

// Crear reserva (solo inquilinos)
router.post('/', authorize('tenant'), validate(validateBooking), createBooking);

// Gestión de reservas
router.put('/:id', updateBooking);
router.delete('/:id/cancel', cancelBooking);
router.put('/:id/confirm', authorize('landlord', 'admin'), confirmBooking);
router.put('/:id/status', authorize('landlord', 'admin'), updateBookingStatus);

// Mensajes
router.get('/:id/messages', getMessages);
router.post('/:id/messages', addMessage);

// Documentos
router.post('/:id/documents', uploadDocument);

module.exports = router;