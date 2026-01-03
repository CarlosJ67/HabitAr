const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'El título es requerido'],
    trim: true,
    maxlength: [100, 'El título no puede exceder 100 caracteres']
  },
  description: {
    type: String,
    required: [true, 'La descripción es requerida'],
    maxlength: [2000, 'La descripción no puede exceder 2000 caracteres']
  },
  landlord: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Información de ubicación
  location: {
    address: {
      type: String,
      required: [true, 'La dirección es requerida']
    },
    city: {
      type: String,
      required: [true, 'La ciudad es requerida']
    },
    state: {
      type: String,
      required: [true, 'El estado es requerido']
    },
    zipCode: {
      type: String,
      required: [true, 'El código postal es requerido']
    },
    coordinates: {
      latitude: Number,
      longitude: Number
    },
    nearbyUniversities: [String]
  },
  
  // Detalles de la propiedad
  propertyType: {
    type: String,
    enum: ['habitacion', 'apartamento', 'casa', 'estudio'],
    required: true
  },
  roomType: {
    type: String,
    enum: ['individual', 'compartida', 'suite'],
    required: true
  },
  capacity: {
    type: Number,
    required: [true, 'La capacidad es requerida'],
    min: [1, 'La capacidad mínima es 1'],
    max: [10, 'La capacidad máxima es 10']
  },
  
  // Precios
  pricing: {
    monthlyRent: {
      type: Number,
      required: [true, 'El precio mensual es requerido'],
      min: [0, 'El precio no puede ser negativo']
    },
    deposit: {
      type: Number,
      default: 0
    },
    utilities: {
      included: { type: Boolean, default: false },
      cost: { type: Number, default: 0 }
    },
    currency: {
      type: String,
      default: 'MXN'
    }
  },
  
  // Características y servicios
  amenities: {
    wifi: { type: Boolean, default: false },
    parking: { type: Boolean, default: false },
    laundry: { type: Boolean, default: false },
    kitchen: { type: Boolean, default: false },
    airConditioning: { type: Boolean, default: false },
    heating: { type: Boolean, default: false },
    furnished: { type: Boolean, default: false },
    privateBathroom: { type: Boolean, default: false },
    balcony: { type: Boolean, default: false },
    gym: { type: Boolean, default: false },
    pool: { type: Boolean, default: false },
    security: { type: Boolean, default: false },
    elevator: { type: Boolean, default: false },
    petFriendly: { type: Boolean, default: false }
  },
  
  // Reglas de la casa
  houseRules: {
    smokingAllowed: { type: Boolean, default: false },
    partiesAllowed: { type: Boolean, default: false },
    petsAllowed: { type: Boolean, default: false },
    quietHours: {
      start: String,
      end: String
    },
    guestPolicy: {
      type: String,
      enum: ['no_guests', 'limited_guests', 'guests_allowed'],
      default: 'limited_guests'
    },
    additionalRules: [String]
  },
  
  // Imágenes
  images: [{
    url: String,
    caption: String,
    isMain: { type: Boolean, default: false }
  }],
  
  // Disponibilidad
  availability: {
    available: { type: Boolean, default: true },
    availableFrom: { type: Date, required: true },
    availableUntil: Date,
    minimumStay: {
      type: Number,
      default: 1,
      min: [1, 'La estancia mínima es 1 mes']
    },
    maximumStay: {
      type: Number,
      default: 12
    }
  },
  
  // Estado y estadísticas
  status: {
    type: String,
    enum: ['draft', 'published', 'rented', 'maintenance', 'inactive'],
    default: 'draft'
  },
  views: {
    type: Number,
    default: 0
  },
  favorites: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // Calificaciones
  rating: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

// Índices para búsquedas eficientes
propertySchema.index({ 'location.city': 1, 'location.state': 1 });
propertySchema.index({ 'pricing.monthlyRent': 1 });
propertySchema.index({ propertyType: 1, roomType: 1 });
propertySchema.index({ 'availability.available': 1, 'availability.availableFrom': 1 });
propertySchema.index({ landlord: 1 });

// Middleware para actualizar el rating promedio
propertySchema.methods.updateRating = function() {
  // Esta función se llamará cuando se agreguen/actualicen reseñas
  return this.constructor.aggregate([
    { $match: { _id: this._id } },
    {
      $lookup: {
        from: 'reviews',
        localField: '_id',
        foreignField: 'property',
        as: 'reviews'
      }
    },
    {
      $project: {
        averageRating: { $avg: '$reviews.rating' },
        reviewCount: { $size: '$reviews' }
      }
    }
  ]);
};

module.exports = mongoose.model('Property', propertySchema);