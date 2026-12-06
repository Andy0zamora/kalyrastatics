# KALYRA STATICS — Supabase / Etapa 4

## Proyecto
- Supabase URL: https://gmhuftkrmlmkounqaefh.supabase.co
- Clave pública: configurar en el entorno del frontend como SUPABASE_PUBLISHABLE_KEY.
- Nunca guardar una clave secreta/service_role en este repositorio ni en el navegador.

## Primera configuración
1. Abre el proyecto KALYRA STATICS en Supabase.
2. Ve a SQL Editor y crea una consulta nueva.
3. Copia y ejecuta el contenido de `supabase/etapa-4-schema.sql`.
4. Comprueba en Table Editor que aparezcan: profiles, addresses, orders y order_items.
5. En Authentication > URL Configuration, configura la URL real de tu sitio y sus redirect URLs antes de habilitar confirmación por correo.

## Seguridad
- RLS está activado en las cuatro tablas.
- Cada cliente solo puede leer y modificar su perfil y sus direcciones.
- Cada cliente solo puede consultar sus pedidos y los artículos de sus pedidos.
- No hay datos de tarjetas ni métodos de pago en este esquema.
- Los totales/precios deben validarse del lado servidor antes de aceptar pedidos reales. El navegador nunca es fuente confiable de precios.

## Próxima integración
Conectar el catálogo y carrito actuales con Supabase Auth, páginas de cuenta/carrito y flujo de confirmación. No publicar pedidos reales hasta implementar validación server-side de precios e inventario.
