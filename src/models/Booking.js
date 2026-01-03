const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  landlord: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  property: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: true
  },
  
  // Fechas de la reserva
  checkIn: {
    type: Date,
    required: [true, 'La fecha de entrada es requerida']
  },
  checkOut: {
    type: Date,
    required: [true, 'La fecha de salida es requerida']
  },
  
  // Información financiera
  pricing: {
    monthlyRent: {
      type: Number,
      required: true
    },
    totalMonths: {
      type: Number,
      required: true
    },
    deposit: {
      type: Number,
      default: 0
    },
    utilitiesCost: {
      type: Number,
      default: 0
    },
    serviceFee: {
      type: Number,
      default: 0
    },
    totalAmount: {
      type: Number,
      required: true
    }
  },
  
  // Estado de la reserva
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'active', 'completed', 'cancelled', 'rejected'],
    default: 'pending'
  },
  
  // Pagos
  payments: [{
    amount: {
      type: Number,
      required: true
    },
    type: {
      type: String,
      enum: ['deposit', 'rent', 'utilities', 'service_fee'],
      required: true
    },
    dueDate: {
      type: Date,
      required: true
    },
    paidDate: Date,
    status: {
      type: String,
      enum: ['pending', 'paid', 'overdue', 'refunded'],
      default: 'pending'
    },
    paymentMethod: {
      type: String,
      enum: ['transfer', 'card', 'cash', 'other']
    },
    transactionId: String,
    notes: String
  }],
  
  // Comunicación entre arrendador e inquilino
  messages: [{
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    message: {
      type: String,
      required: true,
      maxlength: [1000, 'El mensaje no puede exceder 1000 caracteres']
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    isRead: {
      type: Boolean,
      default: false
    }
  }],
  
  // Documentos
  documents: [{
    name: {
      type: String,
      required: true
    },
    url: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['contract', 'identification', 'proof_of_income', 'references', 'other']
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Notas adicionales
  notes: {
    tenant: String,
    landlord: String,
    admin: String
  },
  
  // Información de cancelación
  cancellation: {
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    cancelledAt: Date,
    reason: String,
    refundAmount: Number,
    refundStatus: {
      type: String,
      enum: ['pending', 'processed', 'rejected']
    }
  }
}, {
  timestamps: true
});

// Índices para consultas eficientes
bookingSchema.index({ tenant: 1, status: 1 });
bookingSchema.index({ landlord: 1, status: 1 });
bookingSchema.index({ property: 1, status: 1 });
bookingSchema.index({ checkIn: 1, checkOut: 1 });

// Middleware para validar fechas
bookingSchema.pre('save', function(next) {
  if (this.checkOut <= this.checkIn) {
    return next(new Error('La fecha de salida debe ser posterior a la fecha de entrada'));
  }
  
  // Calcular el número total de meses
  const monthsDiff = Math.ceil((this.checkOut - this.checkIn) / (1000 * 60 * 60 * 24 * 30));
  this.pricing.totalMonths = monthsDiff;
  
  // Calcular el monto total
  this.pricing.totalAmount = 
    (this.pricing.monthlyRent * this.pricing.totalMonths) +
    this.pricing.deposit +
    (this.pricing.utilitiesCost * this.pricing.totalMonths) +
    this.pricing.serviceFee;
  
  next();
});

// Método para generar los pagos mensuales
bookingSchema.methods.generatePayments = function() {
  const payments = [];
  let currentDate = new Date(this.checkIn);
  
  // Pago de depósito
  if (this.pricing.deposit > 0) {
    payments.push({
      amount: this.pricing.deposit,
      type: 'deposit',
      dueDate: new Date(this.checkIn),
      status: 'pending'
    });
  }
  
  // Pagos mensuales de renta
  for (let i = 0; i < this.pricing.totalMonths; i++) {
    payments.push({
      amount: this.pricing.monthlyRent,
      type: 'rent',
      dueDate: new Date(currentDate.getFullYear(), currentDate.getMonth() + i, currentDate.getDate()),
      status: 'pending'
    });
    
    // Pagos de servicios si no están incluidos
    if (this.pricing.utilitiesCost > 0) {
      payments.push({
        amount: this.pricing.utilitiesCost,
        type: 'utilities',
        dueDate: new Date(currentDate.getFullYear(), currentDate.getMonth() + i, currentDate.getDate()),
        status: 'pending'
      });
    }
  }
  
  this.payments = payments;
  return payments;
};

module.exports = mongoose.model('Booking', bookingSchema);