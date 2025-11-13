-- Adiciona campo para dia específico da semana
ALTER TABLE loans ADD COLUMN IF NOT EXISTS weekly_day integer;

COMMENT ON COLUMN loans.weekly_day IS 'Dia da semana para pagamento semanal (0=domingo, 1=segunda, ..., 6=sábado)';
