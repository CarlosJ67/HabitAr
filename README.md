# HabitAr - Sistema de Gestión de Rentas

Un sistema completo de gestión de rentas de habitaciones para estudiantes y personas que buscan alojamiento temporal.

## 🚀 Características

- **Autenticación y autorización** completa con JWT
- **Gestión de usuarios** (inquilinos, arrendadores, administradores)
- **Catálogo de propiedades** con búsqueda avanzada y filtros
- **Sistema de reservas** con gestión de pagos
- **Sistema de reseñas** y calificaciones
- **Mensajería** entre inquilinos y arrendadores
- **Subida de imágenes** y documentos
- **API RESTful** completamente documentada
- **Validación robusta** de datos
- **Manejo de errores** centralizado
- **Seguridad** con rate limiting y sanitización

## 📋 Tecnologías

- **Node.js** - Runtime de JavaScript
- **Express.js** - Framework web
- **MongoDB** - Base de datos NoSQL
- **Mongoose** - ODM para MongoDB
- **JWT** - Autenticación y autorización
- **Joi** - Validación de esquemas
- **Bcrypt** - Encriptación de contraseñas
- **Multer** - Manejo de archivos
- **Cloudinary** - Almacenamiento de imágenes
- **Nodemailer** - Envío de emails

## 🛠️ Instalación

1. **Clonar el repositorio**
```bash
git clone <repository-url>
cd HabitAr
```

2. **Instalar dependencias**
```bash
npm install
```

3. **Configurar variables de entorno**
```bash
cp .env.example .env
# Editar .env con tus configuraciones
```

4. **Configurar MongoDB**
- Instalar MongoDB localmente o usar MongoDB Atlas
- Actualizar `MONGODB_URI` en el archivo `.env`

5. **Iniciar el servidor**
```bash
# Desarrollo
npm run dev

# Producción
npm start
```

## 📁 Estructura del Proyecto

```
src/
├── controllers/        # Lógica de negocio de los endpoints
│   ├── authController.js
│   ├── userController.js
│   ├── propertyController.js
│   ├── bookingController.js
│   └── reviewController.js
├── models/            # Modelos de datos de MongoDB
│   ├── User.js
│   ├── Property.js
│   ├── Booking.js
│   └── Review.js
├── routes/            # Definición de rutas de la API
│   ├── auth.js
│   ├── users.js
│   ├── properties.js
│   ├── bookings.js
│   └── reviews.js
├── middleware/        # Middleware personalizado
│   ├── auth.js
│   ├── errorHandler.js
│   └── notFound.js
├── utils/             # Utilidades y helpers
│   └── validation.js
├── config/            # Configuraciones
│   └── database.js
└── app.js             # Punto de entrada de la aplicación
```

## 🔐 API Endpoints

### Autenticación
```
POST /api/auth/register          # Registrar usuario
POST /api/auth/login            # Iniciar sesión
POST /api/auth/logout           # Cerrar sesión
GET  /api/auth/profile          # Obtener perfil
POST /api/auth/forgot-password  # Solicitar reset de contraseña
PUT  /api/auth/reset-password   # Reset de contraseña
```

### Usuarios
```
GET    /api/users               # Obtener usuarios (admin)
GET    /api/users/:id           # Obtener usuario por ID
PUT    /api/users/:id           # Actualizar usuario (admin)
DELETE /api/users/:id           # Eliminar usuario (admin)
PUT    /api/users/profile       # Actualizar perfil propio
```

### Propiedades
```
GET    /api/properties          # Obtener propiedades
GET    /api/properties/:id      # Obtener propiedad por ID
POST   /api/properties          # Crear propiedad (arrendador)
PUT    /api/properties/:id      # Actualizar propiedad
DELETE /api/properties/:id      # Eliminar propiedad
GET    /api/properties/search   # Buscar propiedades
POST   /api/properties/:id/favorite  # Alternar favorito
```

### Reservas
```
GET    /api/bookings            # Obtener reservas
GET    /api/bookings/:id        # Obtener reserva por ID
POST   /api/bookings            # Crear reserva (inquilino)
PUT    /api/bookings/:id        # Actualizar reserva
DELETE /api/bookings/:id/cancel # Cancelar reserva
PUT    /api/bookings/:id/confirm # Confirmar reserva (arrendador)
```

### Reseñas
```
GET    /api/reviews             # Obtener reseñas
GET    /api/reviews/:id         # Obtener reseña por ID
POST   /api/reviews             # Crear reseña
PUT    /api/reviews/:id         # Actualizar reseña
DELETE /api/reviews/:id         # Eliminar reseña
```

## 👤 Roles de Usuario

### Inquilino (tenant)
- Buscar y ver propiedades
- Crear reservas
- Enviar mensajes a arrendadores
- Escribir reseñas de propiedades
- Gestionar su perfil

### Arrendador (landlord)
- Crear y gestionar propiedades
- Confirmar/rechazar reservas
- Comunicarse con inquilinos
- Responder a reseñas
- Ver estadísticas de sus propiedades

### Administrador (admin)
- Acceso completo al sistema
- Gestión de usuarios
- Moderación de contenido
- Estadísticas generales

## 🔧 Configuración

### Variables de Entorno Requeridas

```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/habitar
JWT_SECRET=tu_jwt_secret_super_secreto_aqui
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3001
```

### Variables Opcionales

```env
# Cloudinary (subida de imágenes)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Email (Nodemailer)
EMAIL_HOST=
EMAIL_PORT=
EMAIL_USER=
EMAIL_PASS=

# Rate limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## 🧪 Testing

```bash
# Ejecutar tests
npm test

# Ejecutar tests en modo watch
npm run test:watch
```

## 📝 Scripts Disponibles

```bash
npm start          # Iniciar en producción
npm run dev        # Iniciar en desarrollo con nodemon
npm test           # Ejecutar tests
npm run lint       # Linter
npm run lint:fix   # Arreglar problemas de linting automáticamente
```

## 🔒 Seguridad

- **Autenticación JWT** con tokens seguros
- **Rate limiting** para prevenir abuso
- **Sanitización** de datos de entrada
- **Validación robusta** con Joi
- **Encriptación** de contraseñas con bcrypt
- **Headers de seguridad** con Helmet
- **Protección CORS** configurada

## 📈 Próximas Características

- [ ] Sistema de pagos con Stripe
- [ ] Notificaciones push
- [ ] Chat en tiempo real
- [ ] Geolocalización avanzada
- [ ] Sistema de reportes
- [ ] Dashboard de analytics
- [ ] API de recomendaciones
- [ ] Integración con redes sociales

## 🤝 Contribuir

1. Fork el proyecto
2. Crear una branch para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la branch (`git push origin feature/AmazingFeature`)
5. Abrir un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver el archivo `LICENSE` para más detalles.

## 👨‍💻 Autor

Creado con ❤️ para facilitar el acceso a vivienda para estudiantes.

---

¿Necesitas ayuda? Abre un issue o contacta al equipo de desarrollo.