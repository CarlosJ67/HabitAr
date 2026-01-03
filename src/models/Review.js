const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  reviewer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  reviewee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  property: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: true
  },
  booking: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    required: true
  },
  
  // Tipo de reseña
  reviewType: {
    type: String,
    enum: ['property', 'tenant', 'landlord'],
    required: true
  },
  
  // Calificación general
  rating: {
    type: Number,
    required: [true, 'La calificación es requerida'],
    min: [1, 'La calificación mínima es 1'],
    max: [5, 'La calificación máxima es 5']
  },
  
  // Calificaciones específicas (para propiedades)
  ratings: {
    cleanliness: {
      type: Number,
      min: 1,
      max: 5
    },
    communication: {
      type: Number,
      min: 1,
      max: 5
    },
    location: {
      type: Number,
      min: 1,
      max: 5
    },
    valueForMoney: {
      type: Number,
      min: 1,
      max: 5
    },
    amenities: {
      type: Number,
      min: 1,
      max: 5
    },
    safety: {
      type: Number,
      min: 1,
      max: 5
    }
  },
  
  // Comentarios
  title: {
    type: String,
    maxlength: [100, 'El título no puede exceder 100 caracteres']
  },
  comment: {
    type: String,
    required: [true, 'El comentario es requerido'],
    maxlength: [1000, 'El comentario no puede exceder 1000 caracteres']
  },
  
  // Aspectos positivos y negativos
  pros: [String],
  cons: [String],
  
  // Estado de la reseña
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'flagged'],
    default: 'approved'
  },
  
  // Moderación
  flagged: {
    isFlagged: {
      type: Boolean,
      default: false
    },
    flaggedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    flaggedAt: Date,
    reason: String
  },
  
  // Respuesta del receptor
  response: {
    text: String,
    respondedAt: Date
  },
  
  // Utilidad de la reseña
  helpfulness: {
    helpful: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    notHelpful: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }]
  },
  
  // Metadatos
  isAnonymous: {
    type: Boolean,
    default: false
  },
  language: {
    type: String,
    default: 'es'
  }
}, {
  timestamps: true
});

// Índices para consultas eficientes
reviewSchema.index({ property: 1, status: 1 });
reviewSchema.index({ reviewer: 1 });
reviewSchema.index({ reviewee: 1 });
reviewSchema.index({ rating: 1 });
reviewSchema.index({ createdAt: -1 });

// Validación: un usuario solo puede reseñar una vez por reserva
reviewSchema.index({ reviewer: 1, booking: 1 }, { unique: true });

// Middleware para actualizar rating promedio de la propiedad
reviewSchema.post('save', async function() {
  if (this.reviewType === 'property') {
    const Property = mongoose.model('Property');
    const reviews = await this.constructor.find({ 
      property: this.property, 
      status: 'approved',
      reviewType: 'property'
    });
    
    if (reviews.length > 0) {
      const averageRating = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
      await Property.findByIdAndUpdate(this.property, {
        'rating.average': Math.round(averageRating * 10) / 10,
        'rating.count': reviews.length
      });
    }
  }
});

// Método para verificar si el usuario puede escribir una reseña
reviewSchema.statics.canUserReview = async function(userId, bookingId) {
  const existingReview = await this.findOne({
    reviewer: userId,
    booking: bookingId
  });
  
  return !existingReview;
};

// Método para obtener estadísticas de reseñas
reviewSchema.statics.getReviewStats = async function(propertyId) {
  const stats = await this.aggregate([
    {
      $match: {
        property: mongoose.Types.ObjectId(propertyId),
        status: 'approved',
        reviewType: 'property'
      }
    },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
        ratingsDistribution: {
          $push: '$rating'
        }
      }
    }
  ]);
  
  return stats[0] || {
    averageRating: 0,
    totalReviews: 0,
    ratingsDistribution: []
  };
};

module.exports = mongoose.model('Review', reviewSchema);