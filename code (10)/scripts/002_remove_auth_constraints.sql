-- Remover constraints de foreign key que referenciam auth.users
-- Isso permite usar autenticação local sem precisar de usuários no Supabase Auth

-- Remover constraint de clients
ALTER TABLE public.clients 
DROP CONSTRAINT IF EXISTS clients_user_id_fkey;

-- Remover constraint de loans
ALTER TABLE public.loans 
DROP CONSTRAINT IF EXISTS loans_user_id_fkey;

-- Remover constraint de payments
ALTER TABLE public.payments 
DROP CONSTRAINT IF EXISTS payments_user_id_fkey;

-- Desabilitar RLS temporariamente para permitir operações com service role
ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.loans DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments DISABLE ROW LEVEL SECURITY;

-- Remover políticas RLS antigas
DROP POLICY IF EXISTS "Users can view their own clients" ON public.clients;
DROP POLICY IF EXISTS "Users can insert their own clients" ON public.clients;
DROP POLICY IF EXISTS "Users can update their own clients" ON public.clients;
DROP POLICY IF EXISTS "Users can delete their own clients" ON public.clients;

DROP POLICY IF EXISTS "Users can view their own loans" ON public.loans;
DROP POLICY IF EXISTS "Users can insert their own loans" ON public.loans;
DROP POLICY IF EXISTS "Users can update their own loans" ON public.loans;
DROP POLICY IF EXISTS "Users can delete their own loans" ON public.loans;

DROP POLICY IF EXISTS "Users can view their own payments" ON public.payments;
DROP POLICY IF EXISTS "Users can insert their own payments" ON public.payments;
DROP POLICY IF EXISTS "Users can update their own payments" ON public.payments;
DROP POLICY IF EXISTS "Users can delete their own payments" ON public.payments;

-- Criar políticas mais permissivas que permitem service role
CREATE POLICY "Allow service role full access to clients" ON public.clients
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow service role full access to loans" ON public.loans
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow service role full access to payments" ON public.payments
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Reabilitar RLS
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
