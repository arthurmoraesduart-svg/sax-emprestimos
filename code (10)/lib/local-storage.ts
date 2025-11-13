// Sistema de armazenamento local para persistir dados entre alterações de código
// Todos os dados ficam salvos no localStorage do navegador

export type Client = {
  id: string
  name: string
  cpf: string
  phone: string
  address?: string
  created_at: string
}

export type Loan = {
  id: string
  client_id: string
  amount: number
  interest_rate: number
  installments: number
  payment_frequency: "daily" | "weekly" | "monthly" | "yearly"
  weekly_day?: number
  first_payment_date: string
  status: "active" | "completed"
  created_at: string
}

export type Payment = {
  id: string
  loan_id: string
  amount: number
  due_date: string
  paid: boolean
  paid_date?: string
  installment_number: number
  created_at: string
  partial_payments?: { amount: number; date: string }[]
  amount_paid?: number
  renewed?: boolean
  is_interest_only?: boolean
}

// Chaves para localStorage
const STORAGE_KEYS = {
  CLIENTS: "loan_app_clients",
  LOANS: "loan_app_loans",
  PAYMENTS: "loan_app_payments",
}

// Gera UUID simples
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

// Clientes
export function getClients(): Client[] {
  if (typeof window === "undefined") return []
  const data = localStorage.getItem(STORAGE_KEYS.CLIENTS)
  return data ? JSON.parse(data) : []
}

export function saveClient(client: Omit<Client, "id" | "created_at">): Client {
  const clients = getClients()
  const newClient: Client = {
    ...client,
    id: generateId(),
    created_at: new Date().toISOString(),
  }
  clients.push(newClient)
  localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(clients))
  return newClient
}

export function getClientById(id: string): Client | null {
  const clients = getClients()
  return clients.find((c) => c.id === id) || null
}

// Empréstimos
export function getLoans(): Loan[] {
  if (typeof window === "undefined") return []
  const data = localStorage.getItem(STORAGE_KEYS.LOANS)
  return data ? JSON.parse(data) : []
}

export function saveLoan(loan: Omit<Loan, "id" | "created_at">): Loan {
  const loans = getLoans()
  const newLoan: Loan = {
    ...loan,
    id: generateId(),
    created_at: new Date().toISOString(),
  }
  loans.push(newLoan)
  localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(loans))
  return newLoan
}

export function getLoansByClientId(clientId: string): Loan[] {
  const loans = getLoans()
  return loans.filter((l) => l.client_id === clientId)
}

// Pagamentos
export function getPayments(): Payment[] {
  if (typeof window === "undefined") return []
  const data = localStorage.getItem(STORAGE_KEYS.PAYMENTS)
  return data ? JSON.parse(data) : []
}

export function savePayment(payment: Omit<Payment, "id" | "created_at">): Payment {
  const payments = getPayments()
  const newPayment: Payment = {
    ...payment,
    id: generateId(),
    created_at: new Date().toISOString(),
  }
  payments.push(newPayment)
  localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(payments))
  return newPayment
}

export function getPaymentsByLoanId(loanId: string): Payment[] {
  const payments = getPayments()
  return payments.filter((p) => p.loan_id === loanId)
}

export function markPaymentAsPaid(paymentId: string): boolean {
  const payments = getPayments()
  const payment = payments.find((p) => p.id === paymentId)
  if (!payment) return false

  payment.paid = true
  payment.paid_date = new Date().toISOString()
  localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(payments))
  return true
}

export function addPartialPayment(paymentId: string, amount: number): boolean {
  const payments = getPayments()
  const payment = payments.find((p) => p.id === paymentId)
  if (!payment) return false

  if (!payment.partial_payments) {
    payment.partial_payments = []
  }
  if (!payment.amount_paid) {
    payment.amount_paid = 0
  }

  payment.partial_payments.push({
    amount,
    date: new Date().toISOString().split("T")[0],
  })
  payment.amount_paid += amount

  // Se o valor pago atingir ou ultrapassar o valor total, marca como pago
  if (payment.amount_paid >= payment.amount) {
    payment.paid = true
    payment.paid_date = new Date().toISOString()
  }

  localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(payments))
  return true
}

export function generatePaymentsForLoan(loan: Loan): Payment[] {
  if (!loan || !loan.id) {
    throw new Error("Empréstimo inválido")
  }

  if (loan.installments <= 0 || loan.amount <= 0) {
    throw new Error("Valores de empréstimo inválidos")
  }

  const payments: Payment[] = []
  const installmentAmount = (loan.amount * (1 + loan.interest_rate / 100)) / loan.installments

  const currentDate = new Date(loan.first_payment_date)

  if (isNaN(currentDate.getTime())) {
    throw new Error("Data de pagamento inválida")
  }

  for (let i = 1; i <= loan.installments; i++) {
    const payment: Omit<Payment, "id" | "created_at"> = {
      loan_id: loan.id,
      amount: installmentAmount,
      due_date: currentDate.toISOString().split("T")[0],
      paid: false,
      installment_number: i,
    }

    const savedPayment = savePayment(payment)
    payments.push(savedPayment)

    // Calcular próxima data baseado na frequência
    if (loan.payment_frequency === "daily") {
      currentDate.setDate(currentDate.getDate() + 1)
    } else if (loan.payment_frequency === "weekly") {
      currentDate.setDate(currentDate.getDate() + 7)
    } else if (loan.payment_frequency === "monthly") {
      currentDate.setMonth(currentDate.getMonth() + 1)
    } else if (loan.payment_frequency === "yearly") {
      currentDate.setFullYear(currentDate.getFullYear() + 1)
    }
  }

  return payments
}

export function initializeDemoData() {
  // Só inicializa se não houver dados - agora começa vazio
  if (getClients().length > 0) return

  console.log("[v0] Sistema pronto - sem dados de demonstração")
  // Não adiciona mais clientes de exemplo automaticamente
}

// Limpar todos os dados (útil para reset)
export function clearAllData() {
  localStorage.removeItem(STORAGE_KEYS.CLIENTS)
  localStorage.removeItem(STORAGE_KEYS.LOANS)
  localStorage.removeItem(STORAGE_KEYS.PAYMENTS)
}

export function renewLoan(loanId: string, additionalInterestRate: number): boolean {
  try {
    if (!loanId) {
      throw new Error("ID do empréstimo inválido")
    }

    if (isNaN(additionalInterestRate) || additionalInterestRate < 0) {
      throw new Error("Taxa de juros inválida")
    }

    const loans = getLoans()
    const loan = loans.find((l) => l.id === loanId)

    if (!loan) {
      throw new Error("Empréstimo não encontrado")
    }

    const allPayments = getPayments()
    const unpaidPayments = allPayments.filter(
      (p) => p.loan_id === loanId && !p.paid && !p.renewed && !p.is_interest_only,
    )

    if (unpaidPayments.length === 0) {
      throw new Error("Nenhuma parcela pendente para renovar")
    }

    const totalPending = unpaidPayments.reduce((sum, p) => {
      const remaining = p.amount - (p.amount_paid || 0)
      return sum + remaining
    }, 0)

    const interestAmount = totalPending * (additionalInterestRate / 100)
    const lastDueDate = unpaidPayments.reduce((latest, p) => {
      return p.due_date > latest ? p.due_date : latest
    }, unpaidPayments[0].due_date)

    const numberOfInterestPayments = unpaidPayments.length
    const interestPerPayment = interestAmount / numberOfInterestPayments

    const nextDate = new Date(lastDueDate)

    // Avança para a próxima data
    if (loan.payment_frequency === "daily") {
      nextDate.setDate(nextDate.getDate() + 1)
    } else if (loan.payment_frequency === "weekly") {
      nextDate.setDate(nextDate.getDate() + 7)
    } else if (loan.payment_frequency === "monthly") {
      nextDate.setMonth(nextDate.getMonth() + 1)
    } else if (loan.payment_frequency === "yearly") {
      nextDate.setFullYear(nextDate.getFullYear() + 1)
    }

    const maxInstallmentNumber = Math.max(
      ...allPayments.filter((p) => p.loan_id === loanId).map((p) => p.installment_number),
      0,
    )

    // Cria as parcelas de juros
    for (let i = 0; i < numberOfInterestPayments; i++) {
      const interestPayment: Omit<Payment, "id" | "created_at"> = {
        loan_id: loanId,
        amount: interestPerPayment,
        due_date: nextDate.toISOString().split("T")[0],
        paid: false,
        installment_number: maxInstallmentNumber + i + 1,
        is_interest_only: true,
      }

      savePayment(interestPayment)

      // Avança para a próxima data
      if (loan.payment_frequency === "daily") {
        nextDate.setDate(nextDate.getDate() + 1)
      } else if (loan.payment_frequency === "weekly") {
        nextDate.setDate(nextDate.getDate() + 7)
      } else if (loan.payment_frequency === "monthly") {
        nextDate.setMonth(nextDate.getMonth() + 1)
      } else if (loan.payment_frequency === "yearly") {
        nextDate.setFullYear(nextDate.getFullYear() + 1)
      }
    }

    // Força persistência imediata
    ensureDataPersistence()

    return true
  } catch (error) {
    console.error("Erro na renovação:", error)
    alert(`Erro ao renovar: ${(error as Error).message}`)
    return false
  }
}

export function ensureDataPersistence() {
  if (typeof window === "undefined") return

  try {
    const clients = getClients()
    const loans = getLoans()
    const payments = getPayments()

    localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(clients))
    localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(loans))
    localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(payments))

    // Verifica se realmente salvou
    const savedClients = localStorage.getItem(STORAGE_KEYS.CLIENTS)
    const savedLoans = localStorage.getItem(STORAGE_KEYS.LOANS)
    const savedPayments = localStorage.getItem(STORAGE_KEYS.PAYMENTS)

    if (!savedClients || !savedLoans || !savedPayments) {
      throw new Error("Falha ao salvar dados no localStorage")
    }
  } catch (error) {
    console.error("Erro ao persistir dados:", error)
    alert("Erro ao salvar dados. Tente novamente.")
  }
}
