# Pola DJ Booking

DJs y sonido para eventos en Mendoza: web de reservas con cotización por correo y panel de gestión.

## Desarrollo

    npm install
    cp .env.example .env    # completar ADMIN_PASSWORD
    npm run dev             # http://localhost:5173  ·  panel en /admin

Sin `SMTP_PASS`, los correos se muestran en la consola.

## Publicación en Coolify

1. Nueva aplicación desde el repositorio privado, con Build Pack **Dockerfile** y puerto **3001**.
2. Volumen persistente montado en **/data** (ahí vive la base de datos, con las fotos).
3. Variables de entorno: las de `.env.example`.
4. Dominio `pola.puma-code.com`, apuntado por el túnel de Cloudflare.
5. En Cloudflare Turnstile, crear un widget para `pola.puma-code.com` y cargar sus dos claves.
6. `SMTP_PASS` es una contraseña de aplicación de Google (requiere verificación en dos pasos).

## Imágenes

En `client/public/img/`: `logo.png`, `logo-completo.png`, `portada.jpg`, `sunset.jpg`, `after.jpg`, `fiesta.jpg`,
`bodega.jpg`, `finca.jpg`, `empresa.jpg`. Falta `casamiento.jpg`; al agregarla aparece sola al volver a publicar. Conviene que cada una pese menos de 300 KB.

## Guía para Paula

El panel está en **pola.puma-code.com/admin**.

- **Cargar un DJ:** Cartera → DJs → Agregar DJ. Nombre, foto, estilos, Instagram (usuario o enlace), descripción, equipo y tarifas. Desde la lista se puede editar o eliminar. Para que salga en la web, dejar marcado "Mostrar en la web".
- **Otros proveedores:** elegir la categoría (o crear una con "+ Categoría") y agregar el proveedor.
- **Cotizar:** Solicitudes → abrir el pedido → sumar DJ y costos → revisar el margen o escribir el precio → Enviar al cliente.
- **Confirmar:** cuando el cliente acepta, cambiar el estado a "confirmada".
- **Bloquear fechas:** Calendario → tocar el día → Bloquear fecha.
- **Tarifas sugeridas:** pestaña Tarifas. Los cambios se copian a los DJs que se carguen desde ese momento.
