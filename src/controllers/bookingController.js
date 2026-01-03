const Booking = require('../models/Booking');
const Property = require('../models/Property');

// @desc    Obtener todas las reservas
// @route   GET /api/bookings
// @access  Private (Admin)
const getBookings = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para acceder a esta información'
      });
    }
    
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    const bookings = await Booking.find({})
      .populate('tenant', 'firstName lastName email')
      .populate('landlord', 'firstName lastName email')
      .populate('property', 'title location.address')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    
    const total = await Booking.countDocuments();
    
    res.json({
      success: true,
      data: bookings,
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

// @desc    Obtener una reserva por ID
// @route   GET /api/bookings/:id
// @access  Private
const getBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('tenant', 'firstName lastName email phone avatar')
      .populate('landlord', 'firstName lastName email phone avatar')
      .populate('property', 'title description location images amenities');
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Reserva no encontrada'
      });
    }
    
    // Verificar permisos
    const userId = req.user._id.toString();
    if (booking.tenant._id.toString() !== userId && 
        booking.landlord._id.toString() !== userId && 
        req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para acceder a esta reserva'
      });
    }
    
    res.json({
      success: true,
      data: booking
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Crear nueva reserva
// @route   POST /api/bookings
// @access  Private (Tenants)
const createBooking = async (req, res) => {
  try {
    const { property: propertyId, checkIn, checkOut, notes } = req.body;
    
    // Verificar que la propiedad existe y está disponible
    const property = await Property.findById(propertyId).populate('landlord');
    
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Propiedad no encontrada'
      });
    }
    
    if (!property.availability.available) {
      return res.status(400).json({
        success: false,
        message: 'La propiedad no está disponible'
      });
    }
    
    // Verificar fechas disponibles
    const existingBookings = await Booking.find({
      property: propertyId,
      status: { $in: ['confirmed', 'active'] },
      $or: [
        {
          $and: [
            { checkIn: { $lte: new Date(checkIn) } },
            { checkOut: { $gte: new Date(checkIn) } }
          ]
        },
        {
          $and: [
            { checkIn: { $lte: new Date(checkOut) } },
            { checkOut: { $gte: new Date(checkOut) } }
          ]
        },
        {
          $and: [
            { checkIn: { $gte: new Date(checkIn) } },
            { checkOut: { $lte: new Date(checkOut) } }
          ]
        }
      ]
    });
    
    if (existingBookings.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Las fechas seleccionadas no están disponibles'
      });
    }
    
    // Calcular precios
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    const months = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24 * 30));
    
    const bookingData = {
      tenant: req.user._id,
      landlord: property.landlord._id,
      property: propertyId,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      pricing: {
        monthlyRent: property.pricing.monthlyRent,
        totalMonths: months,
        deposit: property.pricing.deposit || 0,
        utilitiesCost: property.pricing.utilities.included ? 0 : property.pricing.utilities.cost || 0,
        serviceFee: Math.round(property.pricing.monthlyRent * 0.05), // 5% de comisión
      },
      notes: { tenant: notes?.tenant }
    };
    
    const booking = await Booking.create(bookingData);
    
    // Generar pagos
    booking.generatePayments();
    await booking.save();
    
    // Poblar datos para respuesta
    await booking.populate([
      { path: 'tenant', select: 'firstName lastName email' },
      { path: 'landlord', select: 'firstName lastName email' },
      { path: 'property', select: 'title location.address' }
    ]);
    
    res.status(201).json({
      success: true,
      message: 'Reserva creada exitosamente',
      data: booking
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Actualizar reserva
// @route   PUT /api/bookings/:id
// @access  Private
const updateBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Reserva no encontrada'
      });
    }
    
    // Verificar permisos
    const userId = req.user._id.toString();
    if (booking.tenant.toString() !== userId && 
        booking.landlord.toString() !== userId && 
        req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para actualizar esta reserva'
      });
    }
    
    // Solo permitir actualizar ciertos campos según el estado
    const allowedFields = ['notes'];
    const updateData = {};
    
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });
    
    const updatedBooking = await Booking.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate([
      { path: 'tenant', select: 'firstName lastName email' },
      { path: 'landlord', select: 'firstName lastName email' },
      { path: 'property', select: 'title location.address' }
    ]);
    
    res.json({
      success: true,
      message: 'Reserva actualizada exitosamente',
      data: updatedBooking
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Cancelar reserva
// @route   DELETE /api/bookings/:id/cancel
// @access  Private
const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Reserva no encontrada'
      });
    }
    
    // Verificar permisos
    const userId = req.user._id.toString();
    if (booking.tenant.toString() !== userId && 
        booking.landlord.toString() !== userId && 
        req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para cancelar esta reserva'
      });
    }
    
    // Solo permitir cancelación si está pendiente o confirmada
    if (!['pending', 'confirmed'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: 'No se puede cancelar una reserva en estado ' + booking.status
      });
    }
    
    booking.status = 'cancelled';
    booking.cancellation = {
      cancelledBy: req.user._id,
      cancelledAt: new Date(),
      reason: req.body.reason || 'Sin razón especificada'
    };
    
    await booking.save();
    
    res.json({
      success: true,
      message: 'Reserva cancelada exitosamente'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Confirmar reserva
// @route   PUT /api/bookings/:id/confirm
// @access  Private (Landlords)
const confirmBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Reserva no encontrada'
      });
    }
    
    // Verificar que es el arrendador
    if (booking.landlord.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Solo el arrendador puede confirmar la reserva'
      });
    }
    
    if (booking.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Solo se pueden confirmar reservas pendientes'
      });
    }
    
    booking.status = 'confirmed';
    await booking.save();
    
    res.json({
      success: true,
      message: 'Reserva confirmada exitosamente'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Obtener mis reservas
// @route   GET /api/bookings/my-bookings
// @access  Private
const getMyBookings = async (req, res) => {
  try {
    let query = {};
    
    if (req.user.role === 'tenant') {
      query.tenant = req.user._id;
    } else if (req.user.role === 'landlord') {
      query.landlord = req.user._id;
    } else if (req.user.role === 'admin') {
      // Los admins pueden ver todas las reservas
    }
    
    const bookings = await Booking.find(query)
      .populate('tenant', 'firstName lastName email avatar')
      .populate('landlord', 'firstName lastName email avatar')
      .populate('property', 'title location.address images')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: bookings,
      count: bookings.length
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Actualizar estado de reserva
// @route   PUT /api/bookings/:id/status
// @access  Private (Landlords/Admin)
const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const booking = await Booking.findById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Reserva no encontrada'
      });
    }
    
    // Verificar permisos
    if (booking.landlord.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para actualizar el estado de esta reserva'
      });
    }
    
    booking.status = status;
    await booking.save();
    
    res.json({
      success: true,
      message: 'Estado de reserva actualizado exitosamente'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Agregar mensaje a reserva
// @route   POST /api/bookings/:id/messages
// @access  Private
const addMessage = async (req, res) => {
  try {
    const { message } = req.body;
    const booking = await Booking.findById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Reserva no encontrada'
      });
    }
    
    // Verificar permisos
    const userId = req.user._id.toString();
    if (booking.tenant.toString() !== userId && 
        booking.landlord.toString() !== userId && 
        req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para enviar mensajes en esta reserva'
      });
    }
    
    booking.messages.push({
      sender: req.user._id,
      message: message,
      timestamp: new Date()
    });
    
    await booking.save();
    
    // Poblar el mensaje para la respuesta
    await booking.populate('messages.sender', 'firstName lastName avatar');
    
    const newMessage = booking.messages[booking.messages.length - 1];
    
    res.json({
      success: true,
      message: 'Mensaje enviado exitosamente',
      data: newMessage
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Obtener mensajes de reserva
// @route   GET /api/bookings/:id/messages
// @access  Private
const getMessages = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('messages.sender', 'firstName lastName avatar')
      .select('messages tenant landlord');
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Reserva no encontrada'
      });
    }
    
    // Verificar permisos
    const userId = req.user._id.toString();
    if (booking.tenant.toString() !== userId && 
        booking.landlord.toString() !== userId && 
        req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para ver los mensajes de esta reserva'
      });
    }
    
    res.json({
      success: true,
      data: booking.messages
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Subir documento a reserva
// @route   POST /api/bookings/:id/documents
// @access  Private
const uploadDocument = async (req, res) => {
  try {
    // TODO: Implementar subida de documentos
    res.json({
      success: true,
      message: 'Funcionalidad de subida de documentos por implementar'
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
};