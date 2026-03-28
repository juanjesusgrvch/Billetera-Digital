<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# 💰 Mi Billetera Inteligente

Una aplicación inteligente de gestión de finanzas personales impulsada por IA para ayudarte a rastrear tus ingresos y gastos con reconocimiento de voz.

**[English](./README.md)**

## ✨ Características

- 🎤 **Reconocimiento de Voz**: Registra tus transacciones simplemente hablando. La aplicación utiliza tecnología avanzada de voz a texto para entender tus actividades financieras.
- 🤖 **Análisis Impulsado por IA**: Google Gemini analiza tu entrada de voz para categorizar y organizar automáticamente tus transacciones.
- 📅 **Reconocimiento Inteligente de Fechas**: La IA entiende fechas relativas como "ayer", "hace 3 días", "mañana", etc. Si no se especifica una fecha, usa automáticamente la de hoy.
- 💳 **Soporte Multi-Cuenta**: Administra múltiples cuentas (efectivo, banco, tarjetas de crédito) simultáneamente.
- ✏️ **Edición de Transacciones**:
  - Edita el texto transcrito antes del análisis
  - Modifica detalles de transacciones individuales después del análisis
  - Cambia montos, categorías, cuentas y fechas
- 📊 **Panel de Control**: Visualiza todas tus transacciones en un panel organizado con capacidades de filtrado y búsqueda.
- 🏆 **Categorías Inteligentes**: Categorización automática basada en el tipo de transacción (ingreso o gasto) con categorías predefinidas.
- 🔐 **Integración Firebase**: Almacenamiento seguro de datos con Firestore y Autenticación Firebase.
- 📱 **Diseño Responsivo**: Funciona perfectamente en dispositivos de escritorio y móviles.

## 🚀 Comenzando

### Requisitos Previos

- Node.js (v16 o superior)
- npm o yarn
- Proyecto Firebase con Firestore y Autenticación habilitados
- Clave API de Google Gemini

### Instalación

1. **Clonar el repositorio**

   ```bash
   git clone https://github.com/juanjesusgrvch/mi-billetera-inteligente.git
   cd mi-billetera-inteligente
   ```

2. **Instalar dependencias**

   ```bash
   npm install
   ```

3. **Configurar variables de entorno**
   Crea un archivo `.env.local` en el directorio raíz:

   ```env
   VITE_FIREBASE_API_KEY=tu_clave_api_firebase
   VITE_FIREBASE_AUTH_DOMAIN=tu_proyecto.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=tu_id_proyecto
   VITE_FIREBASE_STORAGE_BUCKET=tu_proyecto.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
   VITE_FIREBASE_APP_ID=tu_app_id
   VITE_GEMINI_API_KEY=tu_clave_api_gemini
   ```

4. **Iniciar el servidor de desarrollo**

   ```bash
   npm run dev
   ```

5. **Compilar para producción**
   ```bash
   npm run build
   ```

## 🏗️ Estructura del Proyecto

```
mi-billetera-inteligente/
├── src/
│   ├── components/
│   │   ├── VoiceButton.tsx        # Entrada de voz y modal de análisis
│   │   ├── Dashboard.tsx          # Vista del panel principal
│   │   ├── TransactionForm.tsx    # Formulario de creación manual
│   │   ├── TransactionList.tsx    # Visualización historial
│   │   ├── AccountsView.tsx       # Gestión de cuentas
│   │   ├── Login.tsx              # Autenticación
│   │   ├── Onboarding.tsx         # Configuración de primer uso
│   │   ├── Navigation.tsx         # Navegación de la aplicación
│   │   └── ErrorBoundary.tsx      # Manejo de errores
│   ├── services/
│   │   ├── gemini.ts             # Servicio de análisis IA
│   │   ├── firebase.ts           # Configuración de Firebase
│   │   └── storage.ts            # Persistencia de datos
│   ├── types.ts                  # Interfaces TypeScript
│   ├── App.tsx                   # Componente principal
│   └── index.tsx                 # Punto de entrada
├── firebase.json                 # Configuración Firebase
├── firestore.rules              # Reglas de seguridad
├── storage.rules                # Reglas de almacenamiento
└── vite.config.ts              # Configuración de Vite
```

## 🎯 Cómo Usar

### 1. Entrada de Voz

Haz clic en el botón flotante del micrófono para comenzar a grabar. Habla naturalmente sobre tus transacciones:

- "Gasté 2000 en supermercado ayer"
- "Recibí mi sueldo de 5000 hoy en mi cuenta bancaria"
- "Pagué 50 en transporte, 30 en comida"

### 2. Revisar Transacciones

Después de la entrada de voz, la IA analiza tu discurso y presenta las transacciones identificadas:

- **Editar Texto**: Haz clic en el icono de lápiz junto al texto transcrito para corregirlo antes de re-analizar
- **Editar Transacciones**: Pasa el mouse sobre cualquier transacción para ver el botón de edición
  - Modifica el monto
  - Cambia el tipo de transacción (ingreso/gasto)
  - Actualiza la categoría desde el desplegable relevante
  - Ajusta la fecha usando el selector de fechas
  - Edita la asignación de cuenta
  - Agrega o modifica notas

### 3. Confirmar

Revisa todas las transacciones y haz clic en "Confirmar" para guardarlas en tu cuenta.

### 4. Panel de Control

Visualiza tu historial completo de transacciones, saldos de cuentas y resumen financiero en el panel principal.

## 🤖 Capacidades de IA

La aplicación utiliza Google Gemini para:

- Entender lenguaje natural sobre transacciones financieras
- Extraer montos, tipos (ingreso/gasto) y categorías
- Identificar a qué cuenta pertenecen las transacciones
- Procesar referencias relativas de fechas ("ayer", "hace 3 días", etc.)
- Generar notas inteligentes sobre transacciones
- Manejar múltiples transacciones en una sola entrada de voz

## 📚 Categorías Soportadas

### Ingresos

- 💰 Otros Ingresos
- 💼 Sueldo
- 📈 Ventas
- 🛠️ Trabajos Extra
- 💹 Inversiones
- 🎁 Regalos

### Gastos

- 💸 Otros Gastos
- 🏠 Vivienda
- 🛒 Supermercado
- 🍽️ Comida Fuera
- 💡 Servicios
- 🚌 Transporte
- 💊 Salud
- 🎉 Ocio
- 📚 Educación
- 👕 Ropa
- 🏦 Impuestos
- 🔧 Mantenimiento
- 🐾 Mascotas

## 🔐 Seguridad

- Autenticación Firebase para gestión de usuarios
- Reglas de seguridad de Firestore para garantizar privacidad
- Todos los datos están encriptados en tránsito
- Solo los usuarios autenticados pueden acceder a sus transacciones

## 🛠️ Stack Tecnológico

- **Frontend**: React + TypeScript
- **Estilos**: Tailwind CSS + PostCSS
- **Herramienta de Construcción**: Vite
- **IA**: Google Generative AI (Gemini)
- **Backend**: Firebase (Firestore, Autenticación)
- **Iconos**: Lucide React
- **Animaciones**: Lottie
- **Componentes UI**: Componentes React personalizados

## 📦 Dependencias

Las dependencias clave incluyen:

- `react` & `react-dom` - Framework UI
- `typescript` - Seguridad de tipos
- `@google/generative-ai` - API Gemini
- `firebase` - Servicios de backend
- `tailwindcss` - Estilos
- `lucide-react` - Iconos
- `vite` - Herramienta de construcción

## 🤝 Contribuciones

¡Las contribuciones son bienvenidas! Siéntete libre de enviar un Pull Request.

1. Fork el repositorio
2. Crea tu rama de características (`git checkout -b feature/MiCaracteristica`)
3. Confirma tus cambios (`git commit -m 'Agregar MiCaracteristica'`)
4. Push a la rama (`git push origin feature/MiCaracteristica`)
5. Abre un Pull Request

## 📝 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo LICENSE para más detalles.

## 👨‍💻 Autor

**Juan Jesús Pérez Gurevich**

- GitHub: [@juanjesusgrvch](https://github.com/juanjesusgrvch)

## 🙏 Agradecimientos

- Google por la API de IA Generativa
- Firebase por la infraestructura de backend
- Comunidades de React y TypeScript
- Tailwind CSS por CSS orientado a utilidades

## 📞 Soporte

Si encuentras algún problema o tienes preguntas:

- Abre un issue en GitHub
- Verifica issues existentes para soluciones
- Contacta al autor

---

**Hecho con ❤️ para facilitar la gestión de finanzas personales**
