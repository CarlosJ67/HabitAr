const Joi = require('joi');

// Validación para registro de usuario
const validateRegister = (data) => {
  const schema = Joi.object({
    firstName: Joi.string().min(2).max(50).required().messages({
      'string.empty': 'El nombre es requerido',
      'string.min': 'El nombre debe tener al menos 2 caracteres',
      'string.max': 'El nombre no puede exceder 50 caracteres'
    }),
    lastName: Joi.string().min(2).max(50).required().messages({
      'string.empty': 'El apellido es requerido',
      'string.min': 'El apellido debe tener al menos 2 caracteres',
      'string.max': 'El apellido no puede exceder 50 caracteres'
    }),
    email: Joi.string().email().required().messages({
      'string.email': 'Email inválido',
      'string.empty': 'El email es requerido'
    }),
    password: Joi.string().min(6).required().messages({
      'string.empty': 'La contraseña es requerida',
      'string.min': 'La contraseña debe tener al menos 6 caracteres'
    }),
    role: Joi.string().valid('tenant', 'landlord').default('tenant'),
    phone: Joi.string().pattern(/^[\+]?[1-9][\d]{0,15}$/).messages({
      'string.pattern.base': 'Número de teléfono inválido'
    }),
    dateOfBirth: Joi.date().max('now')
  });
  
  return schema.validate(data);
};

// Validación para inicio de sesión
const validateLogin = (data) => {
  const schema = Joi.object({
    email: Joi.string().email().required().messages({
      'string.email': 'Email inválido',
      'string.empty': 'El email es requerido'
    }),
    password: Joi.string().required().messages({
      'string.empty': 'La contraseña es requerida'
    })
  });
  
  return schema.validate(data);
};

// Validación para crear propiedad
const validateProperty = (data) => {
  const schema = Joi.object({
    title: Joi.string().min(10).max(100).required().messages({
      'string.empty': 'El título es requerido',
      'string.min': 'El título debe tener al menos 10 caracteres',
      'string.max': 'El título no puede exceder 100 caracteres'
    }),
    description: Joi.string().min(50).max(2000).required().messages({
      'string.empty': 'La descripción es requerida',
      'string.min': 'La descripción debe tener al menos 50 caracteres',
      'string.max': 'La descripción no puede exceder 2000 caracteres'
    }),
    location: Joi.object({
      address: Joi.string().required(),
      city: Joi.string().required(),
      state: Joi.string().required(),
      zipCode: Joi.string().required(),
      coordinates: Joi.object({
        latitude: Joi.number(),
        longitude: Joi.number()
      }),
      nearbyUniversities: Joi.array().items(Joi.string())
    }).required(),
    propertyType: Joi.string().valid('habitacion', 'apartamento', 'casa', 'estudio').required(),
    roomType: Joi.string().valid('individual', 'compartida', 'suite').required(),
    capacity: Joi.number().min(1).max(10).required(),
    pricing: Joi.object({
      monthlyRent: Joi.number().min(0).required(),
      deposit: Joi.number().min(0),
      utilities: Joi.object({
        included: Joi.boolean(),
        cost: Joi.number().min(0)
      }),
      currency: Joi.string().default('MXN')
    }).required(),
    availability: Joi.object({
      availableFrom: Joi.date().required(),
      availableUntil: Joi.date(),
      minimumStay: Joi.number().min(1),
      maximumStay: Joi.number()
    }).required(),
    amenities: Joi.object().pattern(Joi.string(), Joi.boolean()),
    houseRules: Joi.object().pattern(Joi.string(), Joi.any())
  });
  
  return schema.validate(data);
};

// Validación para crear reserva
const validateBooking = (data) => {
  const schema = Joi.object({
    property: Joi.string().required(),
    checkIn: Joi.date().min('now').required().messages({
      'date.min': 'La fecha de entrada debe ser futura'
    }),
    checkOut: Joi.date().greater(Joi.ref('checkIn')).required().messages({
      'date.greater': 'La fecha de salida debe ser posterior a la fecha de entrada'
    }),
    notes: Joi.object({
      tenant: Joi.string().max(500)
    })
  });
  
  return schema.validate(data);
};

// Validación para crear reseña
const validateReview = (data) => {
  const schema = Joi.object({
    property: Joi.string().required(),
    booking: Joi.string().required(),
    reviewType: Joi.string().valid('property', 'tenant', 'landlord').required(),
    rating: Joi.number().min(1).max(5).required(),
    ratings: Joi.object({
      cleanliness: Joi.number().min(1).max(5),
      communication: Joi.number().min(1).max(5),
      location: Joi.number().min(1).max(5),
      valueForMoney: Joi.number().min(1).max(5),
      amenities: Joi.number().min(1).max(5),
      safety: Joi.number().min(1).max(5)
    }),
    title: Joi.string().max(100),
    comment: Joi.string().min(10).max(1000).required().messages({
      'string.min': 'El comentario debe tener al menos 10 caracteres',
      'string.max': 'El comentario no puede exceder 1000 caracteres'
    }),
    pros: Joi.array().items(Joi.string()),
    cons: Joi.array().items(Joi.string()),
    isAnonymous: Joi.boolean().default(false)
  });
  
  return schema.validate(data);
};

// Middleware de validación
const validate = (validationFunction) => {
  return (req, res, next) => {
    const { error, value } = validationFunction(req.body);
    
    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({
        success: false,
        message: 'Error de validación',
        errors: errors
      });
    }
    
    req.body = value;
    next();
  };
};

module.exports = {
  validateRegister,
  validateLogin,
  validateProperty,
  validateBooking,
  validateReview,
  validate
};