const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Property = require('../models/Property');

// @desc    Obtener todas las reseñas
// @route   GET /api/reviews
// @access  Public
const getReviews = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    const reviews = await Review.find({ status: 'approved' })
      .populate('reviewer', 'firstName lastName avatar')
      .populate('property', 'title location.city')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    
    const total = await Review.countDocuments({ status: 'approved' });
    
    res.json({
      success: true,
      data: reviews,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: limit
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Obtener una reseña por ID
// @route   GET /api/reviews/:id
// @access  Public
const getReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id)
      .populate('reviewer', 'firstName lastName avatar')
      .populate('reviewee', 'firstName lastName avatar')
      .populate('property', 'title location images')
      .populate('helpfulness.helpful', 'firstName lastName')
      .populate('helpfulness.notHelpful', 'firstName lastName');
    
    if (!review || review.status !== 'approved') {
      return res.status(404).json({
        success: false,
        message: 'Reseña no encontrada'
      });
    }
    
    res.json({
      success: true,
      data: review
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Crear nueva reseña
// @route   POST /api/reviews
// @access  Private
const createReview = async (req, res) => {
  try {
    const { property: propertyId, booking: bookingId, reviewType, rating, ratings, title, comment, pros, cons, isAnonymous } = req.body;
    
    // Verificar que la reserva existe y ha sido completada
    const booking = await Booking.findById(bookingId)
      .populate('property')
      .populate('tenant')
      .populate('landlord');
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Reserva no encontrada'
      });
    }
    
    if (booking.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Solo puedes reseñar reservas completadas'
      });
    }
    
    // Verificar que el usuario puede hacer esta reseña
    const userId = req.user._id.toString();
    let revieweeId;
    
    if (reviewType === 'property' || reviewType === 'landlord') {
      if (booking.tenant._id.toString() !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Solo el inquilino puede reseñar la propiedad o al arrendador'
        });
      }
      revieweeId = booking.landlord._id;
    } else if (reviewType === 'tenant') {
      if (booking.landlord._id.toString() !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Solo el arrendador puede reseñar al inquilino'
        });
      }
      revieweeId = booking.tenant._id;
    }
    
    // Verificar que no haya reseñado ya esta reserva
    const canReview = await Review.canUserReview(userId, bookingId);
    if (!canReview) {
      return res.status(400).json({
        success: false,
        message: 'Ya has reseñado esta reserva'
      });
    }
    
    const reviewData = {
      reviewer: userId,
      reviewee: revieweeId,
      property: propertyId,
      booking: bookingId,
      reviewType,
      rating,
      ratings,
      title,
      comment,
      pros,
      cons,
      isAnonymous: isAnonymous || false
    };
    
    const review = await Review.create(reviewData);
    
    // Poblar datos para respuesta
    await review.populate([
      { path: 'reviewer', select: 'firstName lastName avatar' },
      { path: 'reviewee', select: 'firstName lastName avatar' },
      { path: 'property', select: 'title location' }
    ]);
    
    res.status(201).json({
      success: true,
      message: 'Reseña creada exitosamente',
      data: review
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Actualizar reseña
// @route   PUT /api/reviews/:id
// @access  Private
const updateReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Reseña no encontrada'
      });
    }
    
    // Verificar que es el autor de la reseña
    if (review.reviewer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Solo puedes editar tus propias reseñas'
      });
    }
    
    // Solo permitir actualizar ciertos campos
    const allowedFields = ['rating', 'ratings', 'title', 'comment', 'pros', 'cons'];
    const updateData = {};
    
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });
    
    const updatedReview = await Review.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate([
      { path: 'reviewer', select: 'firstName lastName avatar' },
      { path: 'property', select: 'title location' }
    ]);
    
    res.json({
      success: true,
      message: 'Reseña actualizada exitosamente',
      data: updatedReview
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Eliminar reseña
// @route   DELETE /api/reviews/:id
// @access  Private
const deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Reseña no encontrada'
      });
    }
    
    // Verificar permisos
    if (review.reviewer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para eliminar esta reseña'
      });
    }
    
    await review.deleteOne();
    
    res.json({
      success: true,
      message: 'Reseña eliminada exitosamente'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Obtener reseñas de una propiedad
// @route   GET /api/reviews/property/:propertyId
// @access  Public
const getPropertyReviews = async (req, res) => {
  try {
    const { propertyId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    const reviews = await Review.find({
      property: propertyId,
      reviewType: 'property',
      status: 'approved'
    })
      .populate('reviewer', 'firstName lastName avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    
    const total = await Review.countDocuments({
      property: propertyId,
      reviewType: 'property',
      status: 'approved'
    });
    
    // Obtener estadísticas de las reseñas
    const stats = await Review.getReviewStats(propertyId);
    
    res.json({
      success: true,
      data: reviews,
      stats,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: limit
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Obtener reseñas de un usuario
// @route   GET /api/reviews/user/:userId
// @access  Public
const getUserReviews = async (req, res) => {
  try {
    const { userId } = req.params;
    const reviewType = req.query.type; // 'received' o 'written'
    
    let query = { status: 'approved' };
    
    if (reviewType === 'received') {
      query.reviewee = userId;
    } else {
      query.reviewer = userId;
    }
    
    const reviews = await Review.find(query)
      .populate('reviewer', 'firstName lastName avatar')
      .populate('reviewee', 'firstName lastName avatar')
      .populate('property', 'title location')
      .sort({ createdAt: -1 })
      .limit(20);
    
    res.json({
      success: true,
      data: reviews,
      count: reviews.length
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Marcar reseña como inapropiada
// @route   POST /api/reviews/:id/flag
// @access  Private
const flagReview = async (req, res) => {
  try {
    const { reason } = req.body;
    const review = await Review.findById(req.params.id);
    
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Reseña no encontrada'
      });
    }
    
    review.flagged = {
      isFlagged: true,
      flaggedBy: req.user._id,
      flaggedAt: new Date(),
      reason: reason || 'Contenido inapropiado'
    };
    
    await review.save();
    
    res.json({
      success: true,
      message: 'Reseña marcada para revisión'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Responder a una reseña
// @route   POST /api/reviews/:id/respond
// @access  Private
const respondToReview = async (req, res) => {
  try {
    const { text } = req.body;
    const review = await Review.findById(req.params.id);
    
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Reseña no encontrada'
      });
    }
    
    // Solo el receptor de la reseña puede responder
    if (review.reviewee.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Solo puedes responder a reseñas dirigidas a ti'
      });
    }
    
    review.response = {
      text: text,
      respondedAt: new Date()
    };
    
    await review.save();
    
    res.json({
      success: true,
      message: 'Respuesta agregada exitosamente'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Marcar reseña como útil/no útil
// @route   POST /api/reviews/:id/helpful
// @access  Private
const markHelpful = async (req, res) => {
  try {
    const { helpful } = req.body; // true para útil, false para no útil
    const review = await Review.findById(req.params.id);
    
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Reseña no encontrada'
      });
    }
    
    const userId = req.user._id;
    
    // Remover voto anterior si existe
    review.helpfulness.helpful = review.helpfulness.helpful.filter(
      id => id.toString() !== userId.toString()
    );
    review.helpfulness.notHelpful = review.helpfulness.notHelpful.filter(
      id => id.toString() !== userId.toString()
    );
    
    // Agregar nuevo voto
    if (helpful) {
      review.helpfulness.helpful.push(userId);
    } else {
      review.helpfulness.notHelpful.push(userId);
    }
    
    await review.save();
    
    res.json({
      success: true,
      message: 'Voto registrado exitosamente'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

module.exports = {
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
};