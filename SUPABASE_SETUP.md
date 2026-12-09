# KALYRA STATICS — Supabase / Etapa 4

## Proyecto
- Supabase URL: https://gmhuftkrmlmkounqaefh.supabase.co
- URL y clave pública (publishable): los clientes del frontend usan estos valores; la clave debe ser publishable y nunca `service_role`.
- Nunca guardar una clave secreta/service_role en este repositorio ni en el navegador.

## Primera configuración
1. Abre el proyecto KALYRA STATICS en Supabase.
2. Ve a SQL Editor y crea una consulta nueva.
3. Copia y ejecuta el contenido de `supabase/etapa-4-schema.sql`.
4. Ejecuta después `supabase/solicitudes-pedido-migracion.sql`. Esta migración agrega los campos de cliente y el hash del enlace privado, y permite que `user_id` quede vacío en pedidos de invitados. Es necesaria para que funcione el endpoint de pedidos; el esquema base por sí solo no admite pedidos de invitados.
5. Comprueba en Table Editor que aparezcan `profiles`, `addresses`, `orders` y `order_items`, y que `orders` incluya los campos añadidos por la migración.
6. En Authentication > URL Configuration, configura `https://kalyrastatics.page.dev` como URL del sitio y añádela a las redirect URLs antes de habilitar confirmación por correo.
7. En Cloudflare Pages > Settings > Variables and Secrets, configura `SUPABASE_SERVICE_ROLE_KEY` como secreto requerido por los endpoints de pedidos y administración. Configura `BREVO_API_KEY` como secreto para habilitar las notificaciones por correo; si no está disponible, los pedidos se guardarán, pero el cliente deberá conservar el enlace privado de consulta que se muestra tras el envío.

## Seguridad
- RLS está activado en las cuatro tablas.
- Cada cliente solo puede leer y modificar su perfil y sus direcciones.
- Cada cliente solo puede consultar sus pedidos y los artículos de sus pedidos.
- Los pedidos de invitados se consultan mediante un enlace privado aleatorio; el servidor guarda su hash y usa la clave de servicio exclusivamente en Cloudflare Pages.
- No hay datos de tarjetas ni métodos de pago en este esquema.
- Los precios del pedido se obtienen del catálogo del servidor. El inventario y los pagos no están habilitados; los pedidos son solicitudes pendientes de confirmación.

## Flujo actual
El catálogo, el carrito, las cuentas de cliente, el historial y las solicitudes de pedido usan estos endpoints y tablas. Ejecuta ambas consultas SQL antes de habilitar solicitudes de pedido en el sitio.
