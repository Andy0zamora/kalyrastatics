-- KALYRA STATICS — Solicitudes de pedido para clientes invitados
-- Ejecutar después de supabase/etapa-4-schema.sql y antes de habilitar el endpoint /api/orders.
-- Ejecutar una sola vez en Supabase > SQL Editor.
-- No habilita pagos: todos los pedidos quedan pendientes de confirmación.

alter table public.orders
  alter column user_id drop not null,
  add column if not exists customer_name text,
  add column if not exists customer_email text,
  add column if not exists customer_phone text,
  add column if not exists country text,
  add column if not exists department text,
  add column if not exists city text,
  add column if not exists address_line text,
  add column if not exists address_extra text,
  add column if not exists postal_code text,
  add column if not exists delivery_notes text,
  add column if not exists access_token_hash text unique;

create index if not exists orders_access_token_hash_idx
  on public.orders(access_token_hash);

-- Los pedidos de invitados no se exponen mediante políticas públicas.
-- El servidor los consulta usando la clave secreta, nunca el navegador.
