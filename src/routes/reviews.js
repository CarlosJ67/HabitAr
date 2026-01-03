const express = require('express');
const {
  getReviews,
  getReview,
  createReview,
  updateReview,
  deleteReview,
  getPropertyReviews,
  getUserReviews,
  flagReview,
  respondToReview,
  markHelpful
} = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/auth');
const { validate, validateReview } = require('../utils/validation');

const router = express.Router();

// Rutas públicas
router.get('/', getReviews);
router.get('/property/:propertyId', getPropertyReviews);
router.get('/user/:userId', getUserReviews);
router.get('/:id', getReview);

// Rutas protegidas
router.use(protect);

// CRUD de reseñas
router.post('/', validate(validateReview), createReview);
router.put('/:id', updateReview);
router.delete('/:id', deleteReview);

// Interacciones con reseñas
router.post('/:id/flag', flagReview);
router.post('/:id/respond', respondToReview);
router.post('/:id/helpful', markHelpful);

module.exports = router;