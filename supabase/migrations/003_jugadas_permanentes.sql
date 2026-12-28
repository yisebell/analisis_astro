-- ============================================================================
-- Astro Analytics Pro - Tabla de Jugadas Permanentes por Usuario y Lotería
-- ============================================================================
-- Almacena los números fijos/permanentes de cada usuario separados por lotería
-- ('luna' o 'sol'), editables y eliminables, listos para enviarse diariamente
-- a public.jugadas_usuario.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.jugadas_permanentes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    loteria TEXT NOT NULL CHECK (loteria IN ('luna', 'sol')),
    numero CHAR(4) NOT NULL CHECK (numero ~ '^[0-9]{4}$'),
    signo TEXT NOT NULL CHECK (signo IN (
        'TODOS', 'Aries', 'Tauro', 'Geminis', 'Cancer', 'Leo', 'Virgo',
        'Libra', 'Escorpion', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis'
    )),
    valor INTEGER NOT NULL DEFAULT 1000 CHECK (valor >= 100 AND valor <= 10000000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_jugadas_permanentes_user_lot_num_sig UNIQUE (user_id, loteria, numero, signo)
);

CREATE INDEX IF NOT EXISTS idx_jugadas_permanentes_user_lot
    ON public.jugadas_permanentes (user_id, loteria, created_at DESC);

REVOKE ALL ON public.jugadas_permanentes FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.jugadas_permanentes TO authenticated;

ALTER TABLE public.jugadas_permanentes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "jugadas_perm_select_own" ON public.jugadas_permanentes;
CREATE POLICY "jugadas_perm_select_own"
    ON public.jugadas_permanentes
    FOR SELECT
    TO authenticated
    USING ((select auth.uid()) = user_id AND private.is_active_user());

DROP POLICY IF EXISTS "jugadas_perm_insert_own" ON public.jugadas_permanentes;
CREATE POLICY "jugadas_perm_insert_own"
    ON public.jugadas_permanentes
    FOR INSERT
    TO authenticated
    WITH CHECK ((select auth.uid()) = user_id AND private.is_active_user());

DROP POLICY IF EXISTS "jugadas_perm_update_own" ON public.jugadas_permanentes;
CREATE POLICY "jugadas_perm_update_own"
    ON public.jugadas_permanentes
    FOR UPDATE
    TO authenticated
    USING ((select auth.uid()) = user_id AND private.is_active_user())
    WITH CHECK ((select auth.uid()) = user_id AND private.is_active_user());

DROP POLICY IF EXISTS "jugadas_perm_delete_own" ON public.jugadas_permanentes;
CREATE POLICY "jugadas_perm_delete_own"
    ON public.jugadas_permanentes
    FOR DELETE
    TO authenticated
    USING ((select auth.uid()) = user_id AND private.is_active_user());
