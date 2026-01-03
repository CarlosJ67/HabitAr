const express = require('express');
const {
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  updateProfile,
  uploadAvatar
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Rutas protegidas - solo usuarios autenticados
router.use(protect);

// Rutas para perfil personal
router.get('/profile', getUserById);
router.put('/profile', updateProfile);
router.post('/upload-avatar', uploadAvatar);

// Rutas administrativas
router.get('/', authorize('admin'), getUsers);
router.get('/:id', getUserById);
router.put('/:id', authorize('admin'), updateUser);
router.delete('/:id', authorize('admin'), deleteUser);

module.exports = router;