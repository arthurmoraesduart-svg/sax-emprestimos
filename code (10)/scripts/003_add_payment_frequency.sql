-- Adiciona campo de frequência de pagamento na tabela loans
ALTER TABLE loans ADD COLUMN IF NOT EXISTS payment_frequency TEXT DEFAULT 'month';

-- Atualiza os empréstimos existentes para terem frequência mensal por padrão
UPDATE loans SET payment_frequency = 'month' WHERE payment_frequency IS NULL;

-- Adiciona comentário explicativo
COMMENT ON COLUMN loans.payment_frequency IS 'Frequência de pagamento: day, week, month, year';
