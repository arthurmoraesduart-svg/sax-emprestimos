"use server"

import { createAdminClient } from "@/lib/supabase/server"
import { FIXED_USER_ID } from "@/lib/db-user"

export type ClientData = {
  name: string
  cpf: string
  phone: string
  address: string
  loanAmount: string
  interestRate: string
  installments: string
}

type PaymentFrequency = "daily" | "weekly" | "monthly" | "yearly"

function calculateNextDate(baseDate: Date, frequency: PaymentFrequency, increment: number): Date {
  const newDate = new Date(baseDate)

  switch (frequency) {
    case "daily":
      newDate.setDate(newDate.getDate() + increment)
      break
    case "weekly":
      newDate.setDate(newDate.getDate() + increment * 7)
      break
    case "monthly":
      newDate.setMonth(newDate.getMonth() + increment)
      break
    case "yearly":
      newDate.setFullYear(newDate.getFullYear() + increment)
      break
  }

  return newDate
}

export async function createClientWithLoan(
  clientData: ClientData,
  paymentFrequency: PaymentFrequency = "monthly",
  firstPaymentDate: string,
  weeklyDay?: number,
) {
  console.log("[v0] Iniciando createClientWithLoan", { clientData, paymentFrequency, firstPaymentDate, weeklyDay })

  try {
    const supabase = createAdminClient()

    if (!clientData.name || !clientData.cpf || !clientData.phone) {
      console.error("[v0] Dados incompletos:", clientData)
      return { success: false, error: "Dados do cliente incompletos" }
    }

    if (!clientData.loanAmount || !clientData.interestRate || !clientData.installments) {
      console.error("[v0] Dados do empréstimo incompletos:", clientData)
      return { success: false, error: "Dados do empréstimo incompletos" }
    }

    // Criar cliente
    const clientInsert = {
      name: clientData.name,
      cpf: clientData.cpf,
      phone: clientData.phone,
      address: clientData.address || null,
      user_id: FIXED_USER_ID,
    }

    console.log("[v0] Inserindo cliente:", clientInsert)

    const { data: client, error: clientError } = await supabase.from("clients").insert(clientInsert).select().single()

    if (clientError) {
      console.error("[v0] Erro ao criar cliente:", clientError)
      return { success: false, error: `Erro ao criar cliente: ${clientError.message}` }
    }

    console.log("[v0] Cliente criado com sucesso:", client.id)

    // Calcular valores
    const amount = Number.parseFloat(clientData.loanAmount)
    const interestRate = Number.parseFloat(clientData.interestRate)
    const installments = Number.parseInt(clientData.installments)

    if (isNaN(amount) || isNaN(interestRate) || isNaN(installments)) {
      console.error("[v0] Valores inválidos:", { amount, interestRate, installments })
      return { success: false, error: "Valores numéricos inválidos" }
    }

    const totalAmount = amount * (1 + interestRate / 100)
    const installmentValue = totalAmount / installments

    console.log("[v0] Valores calculados:", { amount, totalAmount, installmentValue })

    const frequencyMap = {
      daily: "day",
      weekly: "week",
      monthly: "month",
      yearly: "year",
    }

    const loanData: any = {
      client_id: client.id,
      user_id: FIXED_USER_ID,
      amount,
      interest_rate: interestRate,
      total_amount: totalAmount,
      installments,
      paid_installments: 0,
      status: "active",
      payment_frequency: frequencyMap[paymentFrequency],
    }

    if (paymentFrequency === "weekly" && weeklyDay !== undefined) {
      loanData.weekly_day = weeklyDay
    }

    console.log("[v0] Inserindo empréstimo:", loanData)

    const { data: loan, error: loanError } = await supabase.from("loans").insert(loanData).select().single()

    if (loanError) {
      console.error("[v0] Erro ao criar empréstimo:", loanError)
      return { success: false, error: `Erro ao criar empréstimo: ${loanError.message}` }
    }

    console.log("[v0] Empréstimo criado com sucesso:", loan.id)

    // Criar parcelas
    const payments = []
    const startDate = new Date(firstPaymentDate)

    console.log("[v0] Gerando", installments, "parcelas a partir de", firstPaymentDate)

    for (let i = 0; i < installments; i++) {
      const dueDate = calculateNextDate(startDate, paymentFrequency, i)

      payments.push({
        loan_id: loan.id,
        client_id: client.id,
        user_id: FIXED_USER_ID,
        installment_number: i + 1,
        amount: installmentValue,
        due_date: dueDate.toISOString().split("T")[0],
        status: "pending",
      })
    }

    console.log("[v0] Inserindo", payments.length, "parcelas")

    const { error: paymentsError } = await supabase.from("payments").insert(payments)

    if (paymentsError) {
      console.error("[v0] Erro ao criar parcelas:", paymentsError)
      return { success: false, error: `Erro ao criar parcelas: ${paymentsError.message}` }
    }

    console.log("[v0] Parcelas criadas com sucesso")
    console.log("[v0] Cliente cadastrado completamente com sucesso!")

    return { success: true, clientId: client.id }
  } catch (error) {
    console.error("[v0] Exceção na action createClientWithLoan:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro desconhecido ao cadastrar",
    }
  }
}

export async function getClients() {
  try {
    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from("clients")
      .select("*")
      .eq("user_id", FIXED_USER_ID)
      .order("created_at", { ascending: false })

    if (error) throw error
    return { success: true, data }
  } catch (error) {
    console.error("[v0] Erro ao buscar clientes:", error)
    return { success: false, error: "Erro ao buscar clientes", data: [] }
  }
}

export async function getClientWithPayments(clientId: string) {
  try {
    const supabase = createAdminClient()

    const { data: client, error: clientError } = await supabase
      .from("clients")
      .select("*")
      .eq("id", clientId)
      .eq("user_id", FIXED_USER_ID)
      .single()

    if (clientError) throw clientError

    const { data: loans, error: loansError } = await supabase
      .from("loans")
      .select("*")
      .eq("client_id", clientId)
      .eq("user_id", FIXED_USER_ID)

    if (loansError) throw loansError

    const { data: payments, error: paymentsError } = await supabase
      .from("payments")
      .select("*")
      .eq("client_id", clientId)
      .eq("user_id", FIXED_USER_ID)
      .order("installment_number", { ascending: true })

    if (paymentsError) throw paymentsError

    return { success: true, client, loans, payments }
  } catch (error) {
    console.error("[v0] Erro ao buscar cliente:", error)
    return { success: false, error: "Erro ao buscar cliente", client: null, loans: [], payments: [] }
  }
}

export async function deleteAllClients() {
  console.log("[v0] Deletando todos os clientes")

  try {
    const supabase = createAdminClient()

    const { error: paymentsError } = await supabase.from("payments").delete().eq("user_id", FIXED_USER_ID)

    if (paymentsError) {
      console.error("[v0] Erro ao deletar pagamentos:", paymentsError)
      return { success: false, error: `Erro ao deletar pagamentos: ${paymentsError.message}` }
    }

    const { error: loansError } = await supabase.from("loans").delete().eq("user_id", FIXED_USER_ID)

    if (loansError) {
      console.error("[v0] Erro ao deletar empréstimos:", loansError)
      return { success: false, error: `Erro ao deletar empréstimos: ${loansError.message}` }
    }

    const { error: clientsError } = await supabase.from("clients").delete().eq("user_id", FIXED_USER_ID)

    if (clientsError) {
      console.error("[v0] Erro ao deletar clientes:", clientsError)
      return { success: false, error: `Erro ao deletar clientes: ${clientsError.message}` }
    }

    console.log("[v0] Todos os clientes foram deletados com sucesso")
    return { success: true }
  } catch (error) {
    console.error("[v0] Erro ao deletar todos os clientes:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro desconhecido",
    }
  }
}
