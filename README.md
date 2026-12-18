# Sunset Sessions Mza

Web de convocatoria de DJs para los sunsets de verano (enero a marzo) en la finca de Terranea, Maipú.

- Los DJs se registran con tres fotos, biografía y los datos de su equipo (mínimo: 500 W, parlantes de 15 pulgadas, mezcladora o PC).
- Su perfil se muestra en la landing; teléfono, correo y equipo los ve solo la organización en el panel.
- Cada DJ recibe un código personal que, junto con su correo, le permite postularse a las fechas del calendario.
- La organización define la tarifa por hora; se paga solo el horario del evento (el armado y la prueba de sonido no se computan).

## Variables de entorno

Ver `.env.example`. Obligatorias: `ADMIN_USER`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `SITE_URL`. Opcionales: Turnstile.

## Despliegue

Docker (`Dockerfile`), puerto 3001, volumen `/data` (base SQLite `app.db`).

## Desarrollo

```
npm ci
npm run dev
```

## Panel

En `/admin`: cartera de DJs (contacto, equipo, código, ocultar o eliminar), fechas, tarifa por hora y postulaciones, con confirmación del DJ de cada fecha.
