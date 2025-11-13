"use server"

import { createAdminClient } from "@/lib/supabase/server"
import { FIXED_USER_ID } from "@/lib/db-user"

function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

function addWeeks(date: Date, weeks: number): Date {
  return addDays(date, weeks * 7)
}

function addMonths(date: Date, months: number): Date {
  const result = new Date(date)
  result.setMonth(result.getMonth() + months)
  return result
}

function addYears(date: Date, years: number): Date {
  const result = new Date(date)
  result.setFullYear(result.getFullYear() + years)
  return result
}

function getNextPaymentDate(lastPaymentDate: Date, frequency: string, weeklyDay?: number | null): Date {
  const nextDate = new Date(lastPaymentDate)

  switch (frequency) {
    case "day":
      return addDays(nextDate, 1)
    case "week":
      if (weeklyDay !== null && weeklyDay !== undefined) {
        // Se tem dia específico da semana, calcula próxima ocorrência
        const currentDay = nextDate.getDay()
        let daysToAdd = weeklyDay - currentDay
        if (daysToAdd <= 0) daysToAdd += 7
        return addDays(nextDate, daysToAdd)
      }
      return addWeeks(nextDate, 1)
    case "month":
      return addMonths(nextDate, 1)
    case "year":
      return addYears(nextDate, 1)
    default:
      return addMonths(nextDate, 1)
  }
}

export async function getTodayPayments() {
  try {
    const supabase = createAdminClient()

    console.log("[v0] ==========================================")
    console.log("[v0] INICIANDO BUSCA DE COBRANÇAS")
    console.log("[v0] Data completa:", new Date().toString())
    console.log("[v0] ==========================================")

    const today = new Date()
    const todayStr = today.toISOString().split("T")[0]
    console.log("[v0] 📅 Data formatada para busca:", todayStr)
    console.log("[v0] 👤 User ID:", FIXED_USER_ID)

    const { data: allPendingPayments, error: allError } = await supabase
      .from("payments")
      .select(`
        *,
        clients:client_id(id, name, phone),
        loans:loan_id(id, total_amount, payment_frequency, weekly_day)
      `)
      .eq("user_id", FIXED_USER_ID)
      .eq("status", "pending")

    if (allError) {
      console.error("[v0] ❌ ERRO ao buscar todas parcelas:", allError)
    } else {
      console.log("[v0] 📊 Total de parcelas PENDENTES no banco:", allPendingPayments?.length || 0)
      allPendingPayments?.forEach((p) => {
        console.log(`   - ${p.clients?.name} Parcela #${p.installment_number} Vence: ${p.due_date}`)
      })
    }

    const { data: todayPayments, error } = await supabase
      .from("payments")
      .select(`
        *,
        clients:client_id(id, name, phone),
        loans:loan_id(id, total_amount, payment_frequency, weekly_day)
      `)
      .eq("user_id", FIXED_USER_ID)
      .eq("status", "pending")
      .lte("due_date", todayStr)
      .order("due_date", { ascending: true })

    if (error) {
      console.error("[v0] ❌ ERRO na query de cobranças:", error)
      throw error
    }

    console.log("[v0] 💰 Parcelas que VENCEM ATÉ HOJE:", todayPayments?.length || 0)

    if (!todayPayments || todayPayments.length === 0) {
      console.log("[v0] ⚠️ ZERO cobranças para hoje!")
      console.log("[v0] Verifique:")
      console.log("[v0]   1. Se as parcelas foram criadas corretamente no banco")
      console.log("[v0]   2. Se a coluna due_date está no formato correto (YYYY-MM-DD)")
      console.log("[v0]   3. Se o status das parcelas está como 'pending'")
      return { success: true, data: [] }
    }

    todayPayments.forEach((payment, index) => {
      const dueDate = new Date(payment.due_date + "T00:00:00")
      const isOverdue = dueDate < today
      console.log(
        `[v0] ${index + 1}. ${payment.clients?.name} - Parcela #${payment.installment_number} - ${isOverdue ? "🔴 ATRASADA" : "🟢 VENCE HOJE"} (${payment.due_date}) - R$ ${payment.amount}`,
      )
    })

    console.log("[v0] ==========================================")
    console.log("[v0] ✅ Retornando", todayPayments.length, "cobranças")
    console.log("[v0] ==========================================")

    return { success: true, data: todayPayments }
  } catch (error) {
    console.error("[v0] ❌ ERRO FATAL:", error)
    return { success: false, error: String(error), data: [] }
  }
}

export async function markPaymentAsPaid(paymentId: string) {
  try {
    const supabase = createAdminClient()
    const today = new Date().toISOString().split("T")[0]

    const { error } = await supabase
      .from("payments")
      .update({
        status: "paid",
        paid_date: today,
      })
      .eq("id", paymentId)
      .eq("user_id", FIXED_USER_ID)

    if (error) throw error
    return { success: true }
  } catch (error) {
    console.error("[v0] Erro ao marcar pagamento:", error)
    return { success: false, error: "Erro ao marcar pagamento como pago" }
  }
}

export async function processSmartPayment(loanId: string, paidAmount: number) {
  try {
    const supabase = createAdminClient()

    const { data: payments, error: fetchError } = await supabase
      .from("payments")
      .select("*")
      .eq("loan_id", loanId)
      .eq("user_id", FIXED_USER_ID)
      .eq("status", "pending")
      .order("installment_number", { ascending: true })

    if (fetchError) throw fetchError
    if (!payments || payments.length === 0) {
      return { success: false, error: "Nenhuma parcela pendente encontrada" }
    }

    const today = new Date().toISOString().split("T")[0]
    let remainingAmount = paidAmount
    const updatedPayments: string[] = []

    for (const payment of payments) {
      if (remainingAmount <= 0) break

      const paymentAmount = Number(payment.amount)

      if (remainingAmount >= paymentAmount) {
        const { error: updateError } = await supabase
          .from("payments")
          .update({
            status: "paid",
            paid_date: today,
          })
          .eq("id", payment.id)

        if (updateError) throw updateError
        remainingAmount -= paymentAmount
        updatedPayments.push(payment.id)
      } else {
        const newAmount = paymentAmount - remainingAmount

        const { error: updateError } = await supabase
          .from("payments")
          .update({
            amount: remainingAmount,
            status: "paid",
            paid_date: today,
          })
          .eq("id", payment.id)

        if (updateError) throw updateError

        const { error: insertError } = await supabase.from("payments").insert({
          user_id: FIXED_USER_ID,
          loan_id: loanId,
          client_id: payment.client_id,
          installment_number: payment.installment_number,
          amount: newAmount,
          due_date: payment.due_date,
          status: "pending",
        })

        if (insertError) throw insertError
        remainingAmount = 0
        updatedPayments.push(payment.id)
        break
      }
    }

    return {
      success: true,
      paidCount: updatedPayments.length,
      remainingAmount,
    }
  } catch (error) {
    console.error("[v0] Erro no pagamento inteligente:", error)
    return { success: false, error: "Erro ao processar pagamento" }
  }
}

export async function updatePaymentAmount(paymentId: string, newAmount: number) {
  try {
    const supabase = createAdminClient()

    const { error } = await supabase
      .from("payments")
      .update({ amount: newAmount })
      .eq("id", paymentId)
      .eq("user_id", FIXED_USER_ID)

    if (error) throw error
    return { success: true }
  } catch (error) {
    console.error("[v0] Erro ao atualizar valor:", error)
    return { success: false, error: "Erro ao atualizar valor da parcela" }
  }
}

export async function togglePaymentStatus(paymentId: string, currentStatus: string) {
  try {
    const supabase = createAdminClient()
    const today = new Date().toISOString().split("T")[0]

    const newStatus = currentStatus === "paid" ? "pending" : "paid"
    const updateData = {
      status: newStatus,
      paid_date: newStatus === "paid" ? today : null,
    }

    const { error } = await supabase
      .from("payments")
      .update(updateData)
      .eq("id", paymentId)
      .eq("user_id", FIXED_USER_ID)

    if (error) throw error
    return { success: true }
  } catch (error) {
    console.error("[v0] Erro ao atualizar status:", error)
    return { success: false, error: "Erro ao atualizar status do pagamento" }
  }
}

export async function recalculatePaymentDates(
  loanId: string,
  newStartDate: string,
  frequency: string,
  weeklyDay?: number | null,
) {
  try {
    const supabase = createAdminClient()

    console.log("[v0] 🔄 Recalculando datas das parcelas")
    console.log("[v0] Loan ID:", loanId)
    console.log("[v0] Nova data inicial:", newStartDate)
    console.log("[v0] Frequência:", frequency)

    const { data: payments, error: fetchError } = await supabase
      .from("payments")
      .select("*")
      .eq("loan_id", loanId)
      .eq("user_id", FIXED_USER_ID)
      .order("installment_number", { ascending: true })

    if (fetchError) throw fetchError
    if (!payments || payments.length === 0) {
      return { success: false, error: "Nenhuma parcela encontrada" }
    }

    let currentDate = new Date(newStartDate + "T00:00:00")

    for (const payment of payments) {
      const newDueDate = currentDate.toISOString().split("T")[0]

      console.log(`[v0] Parcela ${payment.installment_number}: ${payment.due_date} → ${newDueDate}`)

      const { error: updateError } = await supabase
        .from("payments")
        .update({ due_date: newDueDate })
        .eq("id", payment.id)

      if (updateError) throw updateError

      currentDate = getNextPaymentDate(currentDate, frequency, weeklyDay)
    }

    console.log("[v0] ✅ Datas recalculadas com sucesso!")
    return { success: true, updatedCount: payments.length }
  } catch (error) {
    console.error("[v0] ❌ Erro ao recalcular datas:", error)
    return { success: false, error: "Erro ao recalcular datas das parcelas" }
  }
}
