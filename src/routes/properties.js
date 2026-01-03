const express = require('express');
const {
  getProperties,
  getProperty,
  createProperty,
  updateProperty,
  deleteProperty,
  uploadPropertyImages,
  searchProperties,
  getFeaturedProperties,
  getMyProperties,
  toggleFavorite,
  getFavorites
} = require('../controllers/propertyController');
const { protect, authorize } = require('../middleware/auth');
const { validate, validateProperty } = require('../utils/validation');

const router = express.Router();

// Rutas públicas
router.get('/', getProperties);
router.get('/search', searchProperties);
router.get('/featured', getFeaturedProperties);
router.get('/:id', getProperty);

// Rutas protegidas
router.use(protect);

// Favoritos
router.post('/:id/favorite', toggleFavorite);
router.get('/user/favorites', getFavorites);

// Mis propiedades (solo inquilinos y arrendadores)
router.get('/user/my-properties', authorize('landlord', 'admin'), getMyProperties);

// CRUD de propiedades (solo arrendadores y admins)
router.post('/', authorize('landlord', 'admin'), validate(validateProperty), createProperty);
router.put('/:id', authorize('landlord', 'admin'), updateProperty);
router.delete('/:id', authorize('landlord', 'admin'), deleteProperty);
router.post('/:id/images', authorize('landlord', 'admin'), uploadPropertyImages);

module.exports = router;