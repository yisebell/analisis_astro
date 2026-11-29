-- ============================================================================
-- Astro Analytics Pro - Tabla de Jugadas / Pronósticos Guardados por Usuario
-- ============================================================================
-- Soporta múltiples usuarios aislados por Row Level Security (RLS):
--  * Cada usuario solo ve, crea, edita y elimina sus propias jugadas.
--  * Acceso anónimo completamente revocado.
--  * Índice compuesto por (user_id, fecha_sorteo DESC, created_at DESC).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.jugadas_usuario (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    loteria TEXT NOT NULL CHECK (loteria IN ('luna', 'sol')),
    fecha_sorteo DATE NOT NULL,
    numero CHAR(4) NOT NULL CHECK (numero ~ '^[0-9]{4}$'),
    signo TEXT NOT NULL CHECK (signo IN (
        'TODOS', 'Aries', 'Tauro', 'Geminis', 'Cancer', 'Leo', 'Virgo',
        'Libra', 'Escorpion', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis'
    )),
    valor INTEGER NOT NULL DEFAULT 1000 CHECK (valor >= 100 AND valor <= 10000000),
    origen TEXT NOT NULL DEFAULT 'Manual',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_jugadas_usuario_user_fecha
    ON public.jugadas_usuario (user_id, fecha_sorteo DESC, created_at DESC);

REVOKE ALL ON public.jugadas_usuario FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.jugadas_usuario TO authenticated;

ALTER TABLE public.jugadas_usuario ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "jugadas_select_own" ON public.jugadas_usuario;
CREATE POLICY "jugadas_select_own"
    ON public.jugadas_usuario
    FOR SELECT
    TO authenticated
    USING ((select auth.uid()) = user_id AND private.is_active_user());

DROP POLICY IF EXISTS "jugadas_insert_own" ON public.jugadas_usuario;
CREATE POLICY "jugadas_insert_own"
    ON public.jugadas_usuario
    FOR INSERT
    TO authenticated
    WITH CHECK ((select auth.uid()) = user_id AND private.is_active_user());

DROP POLICY IF EXISTS "jugadas_update_own" ON public.jugadas_usuario;
CREATE POLICY "jugadas_update_own"
    ON public.jugadas_usuario
    FOR UPDATE
    TO authenticated
    USING ((select auth.uid()) = user_id AND private.is_active_user())
    WITH CHECK ((select auth.uid()) = user_id AND private.is_active_user());

DROP POLICY IF EXISTS "jugadas_delete_own" ON public.jugadas_usuario;
CREATE POLICY "jugadas_delete_own"
    ON public.jugadas_usuario
    FOR DELETE
    TO authenticated
    USING ((select auth.uid()) = user_id AND private.is_active_user());
