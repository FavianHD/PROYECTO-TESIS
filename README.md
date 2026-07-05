# Sistema para Embarazadas

Una aplicación web Next.js diseñada para apoyar a mujeres embarazadas con información, seguimiento y comunidad.

## Estructura del Proyecto (MVC)

- **Models** (`src/models/`): Definiciones de datos como Pregnancy y User.
- **Views** (`src/views/components/`): Componentes de UI, páginas en `src/app/`.
- **Controllers** (`src/controllers/`): Lógica de negocio, como cálculos de embarazo.
- **Lib** (`src/lib/`): Utilidades y configuraciones.

## Instalación

1. Instala las dependencias:
   ```bash
   npm install
   ```

2. Ejecuta el servidor de desarrollo:
   ```bash
   npm run dev
   ```

3. Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

## Construcción

Para construir la aplicación para producción:
```bash
npm run build
```

## Rutas importantes

- `/` - Página de inicio
- `/login` - Pantalla de inicio de sesión (formulario y sección hero).
- `/register` - Formulario de registro de nuevo usuario con validación de contraseña.
- `/forgot-password` - Formulario para recuperar contraseña (ingresa DNI o correo).
- `/dashboard` - Panel principal después de iniciar sesión (solo para usuarios autenticados).
- `/dashboard/profile` - Página de perfil de la doctora con información personal, profesional y de contacto.
- `/admin/users` - Panel de gestión de usuarios y roles (solo para administradores).

## Tecnologías

- Next.js 14
- TypeScript
- Tailwind CSS
- ESLint