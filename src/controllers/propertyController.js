const Property = require('../models/Property');

// @desc    Obtener todas las propiedades
// @route   GET /api/properties
// @access  Public
const getProperties = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;
    
    // Filtros
    let query = { status: 'published' };
    
    if (req.query.city) {
      query['location.city'] = new RegExp(req.query.city, 'i');
    }
    
    if (req.query.propertyType) {
      query.propertyType = req.query.propertyType;
    }
    
    if (req.query.roomType) {
      query.roomType = req.query.roomType;
    }
    
    if (req.query.minPrice || req.query.maxPrice) {
      query['pricing.monthlyRent'] = {};
      if (req.query.minPrice) {
        query['pricing.monthlyRent'].$gte = parseInt(req.query.minPrice);
      }
      if (req.query.maxPrice) {
        query['pricing.monthlyRent'].$lte = parseInt(req.query.maxPrice);
      }
    }
    
    // Ordenamiento
    let sort = {};
    if (req.query.sortBy) {
      const parts = req.query.sortBy.split(':');
      sort[parts[0]] = parts[1] === 'desc' ? -1 : 1;
    } else {
      sort = { createdAt: -1 };
    }
    
    const properties = await Property.find(query)
      .populate('landlord', 'firstName lastName avatar rating')
      .sort(sort)
      .skip(skip)
      .limit(limit);
    
    const total = await Property.countDocuments(query);
    
    res.json({
      success: true,
      data: properties,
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

// @desc    Obtener una propiedad por ID
// @route   GET /api/properties/:id
// @access  Public
const getProperty = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id)
      .populate('landlord', 'firstName lastName avatar rating phone email')
      .populate({
        path: 'favorites',
        select: 'firstName lastName'
      });
    
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Propiedad no encontrada'
      });
    }
    
    // Incrementar contador de vistas
    property.views += 1;
    await property.save();
    
    res.json({
      success: true,
      data: property
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Crear nueva propiedad
// @route   POST /api/properties
// @access  Private (Landlords)
const createProperty = async (req, res) => {
  try {
    req.body.landlord = req.user._id;
    
    const property = await Property.create(req.body);
    
    res.status(201).json({
      success: true,
      message: 'Propiedad creada exitosamente',
      data: property
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Actualizar propiedad
// @route   PUT /api/properties/:id
// @access  Private (Owner/Admin)
const updateProperty = async (req, res) => {
  try {
    let property = await Property.findById(req.params.id);
    
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Propiedad no encontrada'
      });
    }
    
    // Verificar permisos
    if (property.landlord.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para actualizar esta propiedad'
      });
    }
    
    property = await Property.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    res.json({
      success: true,
      message: 'Propiedad actualizada exitosamente',
      data: property
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Eliminar propiedad
// @route   DELETE /api/properties/:id
// @access  Private (Owner/Admin)
const deleteProperty = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Propiedad no encontrada'
      });
    }
    
    // Verificar permisos
    if (property.landlord.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para eliminar esta propiedad'
      });
    }
    
    await property.deleteOne();
    
    res.json({
      success: true,
      message: 'Propiedad eliminada exitosamente'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Subir imágenes de propiedad
// @route   POST /api/properties/:id/images
// @access  Private (Owner/Admin)
const uploadPropertyImages = async (req, res) => {
  try {
    // TODO: Implementar subida de imágenes con multer y cloudinary
    res.json({
      success: true,
      message: 'Funcionalidad de subida de imágenes por implementar'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Buscar propiedades
// @route   GET /api/properties/search
// @access  Public
const searchProperties = async (req, res) => {
  try {
    const { q, city, university, minPrice, maxPrice, amenities } = req.query;
    
    let query = { status: 'published' };
    
    if (q) {
      query.$or = [
        { title: new RegExp(q, 'i') },
        { description: new RegExp(q, 'i') },
        { 'location.address': new RegExp(q, 'i') }
      ];
    }
    
    if (city) {
      query['location.city'] = new RegExp(city, 'i');
    }
    
    if (university) {
      query['location.nearbyUniversities'] = new RegExp(university, 'i');
    }
    
    if (minPrice || maxPrice) {
      query['pricing.monthlyRent'] = {};
      if (minPrice) query['pricing.monthlyRent'].$gte = parseInt(minPrice);
      if (maxPrice) query['pricing.monthlyRent'].$lte = parseInt(maxPrice);
    }
    
    if (amenities) {
      const amenityList = amenities.split(',');
      amenityList.forEach(amenity => {
        query[`amenities.${amenity}`] = true;
      });
    }
    
    const properties = await Property.find(query)
      .populate('landlord', 'firstName lastName avatar rating')
      .sort({ createdAt: -1 })
      .limit(20);
    
    res.json({
      success: true,
      data: properties,
      count: properties.length
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Obtener propiedades destacadas
// @route   GET /api/properties/featured
// @access  Public
const getFeaturedProperties = async (req, res) => {
  try {
    const properties = await Property.find({
      status: 'published',
      'rating.average': { $gte: 4.0 }
    })
      .populate('landlord', 'firstName lastName avatar')
      .sort({ 'rating.average': -1, views: -1 })
      .limit(6);
    
    res.json({
      success: true,
      data: properties
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Obtener mis propiedades
// @route   GET /api/properties/user/my-properties
// @access  Private (Landlords)
const getMyProperties = async (req, res) => {
  try {
    const properties = await Property.find({ landlord: req.user._id })
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: properties,
      count: properties.length
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Alternar favorito
// @route   POST /api/properties/:id/favorite
// @access  Private
const toggleFavorite = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Propiedad no encontrada'
      });
    }
    
    const userId = req.user._id;
    const isFavorite = property.favorites.includes(userId);
    
    if (isFavorite) {
      property.favorites = property.favorites.filter(id => id.toString() !== userId.toString());
    } else {
      property.favorites.push(userId);
    }
    
    await property.save();
    
    res.json({
      success: true,
      message: isFavorite ? 'Eliminado de favoritos' : 'Agregado a favoritos',
      isFavorite: !isFavorite
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

// @desc    Obtener favoritos del usuario
// @route   GET /api/properties/user/favorites
// @access  Private
const getFavorites = async (req, res) => {
  try {
    const properties = await Property.find({
      favorites: req.user._id,
      status: 'published'
    })
      .populate('landlord', 'firstName lastName avatar')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: properties,
      count: properties.length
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
};