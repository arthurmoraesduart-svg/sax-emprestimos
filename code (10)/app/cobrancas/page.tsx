"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { ArrowLeft, CheckCircle2, RefreshCw, DollarSign, RotateCcw, FileText, Share2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { isAuthenticated } from "@/lib/auth"
import {
  getClients,
  getLoans,
  getPayments,
  markPaymentAsPaid,
  initializeDemoData,
  addPartialPayment,
  renewLoan,
  getPaymentsByLoanId,
  getClientById,
} from "@/lib/local-storage"
import { getClientColor } from "@/lib/utils/colors"
import {
  generatePaymentReceiptHTML,
  generateOverdueReceiptHTML,
  generateRenewalReceiptHTML, // Importando novo gerador de comprovante
  downloadHTML,
  shareReceipt,
  saveReceipt,
  type PaymentReceiptData,
  type OverdueReceiptData,
} from "@/lib/receipt-generator"

type PaymentWithClient = {
  id: string
  installment_number: number
  amount: number
  amount_paid: number
  due_date: string
  loan_id: string
  client: {
    id: string
    name: string
    phone: string
  }
  loanTotal: number
  is_interest_only?: boolean
}

export default function CobrancasPage() {
  const router = useRouter()
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [payments, setPayments] = useState<PaymentWithClient[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const [showPartialPaymentModal, setShowPartialPaymentModal] = useState(false)
  const [selectedPayment, setSelectedPayment] = useState<PaymentWithClient | null>(null)
  const [partialValue, setPartialValue] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [showRenewModal, setShowRenewModal] = useState(false)
  const [selectedLoanForRenew, setSelectedLoanForRenew] = useState<string | null>(null)
  const [renewInterestRate, setRenewInterestRate] = useState("10")

  const [showReceiptModal, setShowReceiptModal] = useState(false)
  const [receiptHTML, setReceiptHTML] = useState("")
  const [receiptFilename, setReceiptFilename] = useState("")

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/")
      return
    }
    setIsCheckingAuth(false)

    initializeDemoData()
    loadPayments()
  }, [router])

  function loadPayments() {
    setIsLoading(true)

    setTimeout(() => {
      const allPayments = getPayments()
      const allClients = getClients()
      const allLoans = getLoans()

      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const todayStr = today.toISOString().split("T")[0]

      const paymentsMap = new Map<string, PaymentWithClient[]>()

      allPayments
        .filter((p) => !p.paid && !p.renewed && p.due_date <= todayStr)
        .forEach((payment) => {
          const loan = allLoans.find((l) => l.id === payment.loan_id)
          const client = allClients.find((c) => c.id === loan?.client_id)

          if (client) {
            const paymentData = {
              id: payment.id,
              loan_id: payment.loan_id,
              installment_number: payment.installment_number,
              amount: payment.amount - (payment.amount_paid || 0),
              amount_paid: payment.amount_paid || 0,
              due_date: payment.due_date,
              client: {
                id: client.id,
                name: client.name,
                phone: client.phone,
              },
              loanTotal: loan ? loan.amount * (1 + loan.interest_rate / 100) : 0,
              is_interest_only: payment.is_interest_only,
            }

            if (!paymentsMap.has(client.id)) {
              paymentsMap.set(client.id, [])
            }
            paymentsMap.get(client.id)!.push(paymentData)
          }
        })

      const sortedPayments: PaymentWithClient[] = []
      Array.from(paymentsMap.entries())
        .sort((a, b) => {
          const aOverdue = a[1].filter((p) => new Date(p.due_date) < today).length
          const bOverdue = b[1].filter((p) => new Date(p.due_date) < today).length
          return bOverdue - aOverdue
        })
        .forEach(([_, clientPayments]) => {
          sortedPayments.push(...clientPayments.sort((a, b) => a.due_date.localeCompare(b.due_date)))
        })

      setPayments(sortedPayments)
      setIsLoading(false)
    }, 100)
  }

  function handleMarkAsPaid(paymentId: string) {
    const payment = payments.find((p) => p.id === paymentId)
    if (!payment) return

    const success = markPaymentAsPaid(paymentId)
    if (success) {
      const client = getClientById(payment.client.id)
      const loan = getLoans().find((l) => l.id === payment.loan_id)

      if (client && loan) {
        const allPayments = getPaymentsByLoanId(payment.loan_id)
        const remainingAmount = allPayments
          .filter((p) => !p.paid)
          .reduce((sum, p) => sum + (p.amount - (p.amount_paid || 0)), 0)

        const receiptData: PaymentReceiptData = {
          clientName: client.name,
          clientPhone: client.phone,
          installmentNumber: payment.installment_number,
          paidAmount: payment.amount,
          remainingAmount,
          totalLoanAmount: loan.amount * (1 + loan.interest_rate / 100),
          paidDate: new Date().toISOString(),
          loanInterestRate: loan.interest_rate,
        }

        saveReceipt({
          type: "payment",
          client_id: client.id,
          payment_id: payment.id,
          loan_id: loan.id,
          data: receiptData,
        })

        const html = generatePaymentReceiptHTML(receiptData)
        const filename = `Pagamento_${client.name.replace(/\s+/g, "_")}_Parcela${payment.installment_number}`
        setReceiptHTML(html)
        setReceiptFilename(filename)
        setShowReceiptModal(true)
      }

      loadPayments()
    } else {
      alert("Erro ao marcar pagamento como pago")
    }
  }

  function handleOpenPartialPayment(payment: PaymentWithClient) {
    setSelectedPayment(payment)
    setPartialValue("")
    setShowPartialPaymentModal(true)
  }

  function handleProcessPartialPayment() {
    if (!selectedPayment) return

    const value = Number.parseFloat(partialValue.replace(",", "."))

    if (isNaN(value) || value <= 0) {
      alert("Digite um valor válido")
      return
    }

    setIsProcessing(true)

    let remainingValue = value
    const allPayments = getPayments()
    const allLoans = getLoans()

    const currentLoan = allLoans.find((l) => l.id === selectedPayment.loan_id)
    if (!currentLoan) {
      alert("Erro: Empréstimo não encontrado")
      setIsProcessing(false)
      return
    }

    const loanPayments = allPayments
      .filter((p) => p.loan_id === selectedPayment.loan_id && !p.paid && !p.renewed)
      .sort((a, b) => a.due_date.localeCompare(b.due_date))

    let paidCount = 0
    let partialPaidAmount = 0
    const paymentsProcessed: string[] = []

    for (const payment of loanPayments) {
      if (remainingValue <= 0) break

      const pendingAmount = payment.amount - (payment.amount_paid || 0)

      if (remainingValue >= pendingAmount) {
        addPartialPayment(payment.id, pendingAmount)
        remainingValue -= pendingAmount
        paidCount++
        paymentsProcessed.push(payment.id)
      } else {
        addPartialPayment(payment.id, remainingValue)
        partialPaidAmount = remainingValue
        remainingValue = 0
      }
    }

    const client = getClientById(selectedPayment.client.id)
    if (client && currentLoan && paymentsProcessed.length > 0) {
      const firstPaidPayment = allPayments.find((p) => p.id === paymentsProcessed[0])
      if (firstPaidPayment) {
        const allLoanPayments = getPaymentsByLoanId(currentLoan.id)
        const remainingAmount = allLoanPayments
          .filter((p) => !p.paid)
          .reduce((sum, p) => sum + (p.amount - (p.amount_paid || 0)), 0)

        const receiptData: PaymentReceiptData = {
          clientName: client.name,
          clientPhone: client.phone,
          installmentNumber: firstPaidPayment.installment_number,
          paidAmount: value,
          remainingAmount,
          totalLoanAmount: currentLoan.amount * (1 + currentLoan.interest_rate / 100),
          paidDate: new Date().toISOString(),
          loanInterestRate: currentLoan.interest_rate,
        }

        saveReceipt({
          type: "payment",
          client_id: client.id,
          payment_id: firstPaidPayment.id,
          loan_id: currentLoan.id,
          data: receiptData,
        })

        const html = generatePaymentReceiptHTML(receiptData)
        const filename = `Pagamento_${client.name.replace(/\s+/g, "_")}_${new Date().getTime()}`
        setReceiptHTML(html)
        setReceiptFilename(filename)
        setShowReceiptModal(true)
      }
    }

    let message = `Recebido: R$ ${value.toFixed(2)}\n\n`
    if (paidCount > 0) {
      message += `✓ ${paidCount} parcela(s) paga(s) completamente\n`
    }
    if (partialPaidAmount > 0) {
      message += `✓ R$ ${partialPaidAmount.toFixed(2)} abatido da próxima parcela\n`
    }
    if (remainingValue > 0) {
      message += `\n💰 Troco: R$ ${remainingValue.toFixed(2)}`
    }

    setShowPartialPaymentModal(false)
    setPartialValue("")
    setSelectedPayment(null)
    setIsProcessing(false)

    setTimeout(() => {
      loadPayments()
    }, 100)
  }

  function handleOpenRenewModal(loanId: string) {
    setSelectedLoanForRenew(loanId)
    setRenewInterestRate("10")
    setShowRenewModal(true)
  }

  function handleRenewLoan() {
    if (!selectedLoanForRenew) return

    const rate = Number.parseFloat(renewInterestRate.replace(",", "."))
    if (isNaN(rate) || rate < 0) {
      alert("Digite uma taxa válida")
      return
    }

    if (rate === 0) {
      alert("A taxa de juros deve ser maior que 0%")
      return
    }

    setIsProcessing(true)

    const unpaidPayments = getPaymentsByLoanId(selectedLoanForRenew).filter(
      (p) => !p.paid && !p.renewed && !p.is_interest_only,
    )

    if (unpaidPayments.length === 0) {
      alert("Nenhuma parcela pendente para renovar")
      setIsProcessing(false)
      setShowRenewModal(false)
      return
    }

    const loan = getLoans().find((l) => l.id === selectedLoanForRenew)
    if (!loan) {
      alert("Erro ao buscar dados do empréstimo")
      setIsProcessing(false)
      setShowRenewModal(false)
      return
    }

    const client = getClientById(loan.client_id)
    if (!client) {
      alert("Erro ao buscar dados do cliente")
      setIsProcessing(false)
      setShowRenewModal(false)
      return
    }

    const totalPending = unpaidPayments.reduce((sum, p) => {
      const remaining = p.amount - (p.amount_paid || 0)
      return sum + remaining
    }, 0)
    const interestAmount = totalPending * (rate / 100)
    const newTotal = totalPending + interestAmount

    const success = renewLoan(selectedLoanForRenew, rate)

    if (success) {
      const renewalHtml = generateRenewalReceiptHTML({
        clientName: client.name,
        clientPhone: client.phone,
        oldAmount: totalPending,
        interestRate: rate,
        interestAmount,
        newAmount: newTotal,
        renewalDate: new Date().toISOString(),
      })

      saveReceipt({
        type: "renewal",
        client_id: client.id,
        loan_id: loan.id,
        data: {
          clientName: client.name,
          clientPhone: client.phone,
          installmentNumber: 0,
          paidAmount: 0,
          remainingAmount: newTotal,
          totalLoanAmount: newTotal,
        },
      })

      const filename = `Renovacao_${client.name.replace(/\s+/g, "_")}_${new Date().getTime()}`
      setReceiptHTML(renewalHtml)
      setReceiptFilename(filename)
      setShowReceiptModal(true)

      setTimeout(() => {
        loadPayments()
      }, 300)
    }

    setIsProcessing(false)
    setShowRenewModal(false)
    setRenewInterestRate("10")
    setSelectedLoanForRenew(null)
  }

  function handleGeneratePaymentReceipt(payment: PaymentWithClient) {
    const client = getClientById(payment.client.id)
    const loan = getLoans().find((l) => l.id === payment.loan_id)

    if (!client || !loan) {
      alert("Erro ao gerar comprovante")
      return
    }

    const receiptData: PaymentReceiptData = {
      clientName: client.name,
      clientPhone: client.phone,
      installmentNumber: payment.installment_number,
      paidAmount: payment.amount_paid || payment.amount,
      remainingAmount: payment.amount,
      totalLoanAmount: loan.amount * (1 + loan.interest_rate / 100),
    }

    const html = generatePaymentReceiptHTML(receiptData)
    const filename = `Comprovante_${client.name.replace(/\s+/g, "_")}_Parcela${payment.installment_number}`

    setReceiptHTML(html)
    setReceiptFilename(filename)
    setShowReceiptModal(true)
  }

  function handleGenerateOverdueReceipt(payment: PaymentWithClient) {
    const client = getClientById(payment.client.id)
    const loan = getLoans().find((l) => l.id === payment.loan_id)

    if (!client || !loan) {
      alert("Erro ao gerar comprovante")
      return
    }

    const allPayments = getPaymentsByLoanId(payment.loan_id)
    const overduePayments = allPayments.filter((p) => {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const dueDate = new Date(p.due_date + "T00:00:00")
      dueDate.setHours(0, 0, 0, 0)
      return !p.paid && !p.renewed && dueDate < today
    })

    const totalOverdue = overduePayments.reduce((sum, p) => {
      return sum + (p.amount - (p.amount_paid || 0))
    }, 0)

    const renewalInterestRate = 10
    const renewalAmount = totalOverdue * (1 + renewalInterestRate / 100)

    const receiptData: OverdueReceiptData = {
      clientName: client.name,
      clientPhone: client.phone,
      totalOverdue,
      overdueInstallments: overduePayments.length,
      renewalInterestRate,
      renewalAmount,
      dueDate: payment.due_date,
    }

    saveReceipt({
      type: "overdue",
      client_id: client.id,
      loan_id: loan.id,
      data: receiptData,
    })

    const html = generateOverdueReceiptHTML(receiptData)
    const filename = `Irregularidade_${client.name.replace(/\s+/g, "_")}_${new Date().getTime()}`

    setReceiptHTML(html)
    setReceiptFilename(filename)
    setShowReceiptModal(true)
  }

  if (isCheckingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <div className="h-16 w-16 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
      </div>
    )
  }

  const totalAmount = payments.reduce((sum, p) => sum + p.amount, 0)
  const uniqueClients = new Set(payments.map((p) => p.client.id)).size

  return (
    <div className="min-h-screen p-4 md:p-8 page-transition">
      <div className="container mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between gap-4 animate-slideInDown">
          <Button
            asChild
            variant="ghost"
            size="lg"
            className="glass-card border-2 border-white/10 hover:bg-white/10 text-white h-16 transition-smooth hover-scale button-press"
          >
            <Link href="/dashboard">
              <ArrowLeft className="w-6 h-6 mr-2" />
              <span className="text-xl">Voltar</span>
            </Link>
          </Button>
          <Button
            onClick={loadPayments}
            variant="ghost"
            size="lg"
            className="glass-card border-2 border-white/10 hover:bg-white/10 text-white h-16 transition-smooth hover-scale button-press"
            disabled={isLoading}
          >
            <RefreshCw className={`w-6 h-6 mr-2 ${isLoading ? "animate-spin" : ""}`} />
            <span className="text-xl">Atualizar</span>
          </Button>
        </div>

        <div className="glass-card p-8 rounded-2xl shadow-2xl border-2 border-white/10 animate-slideInUp hover-lift transition-smooth">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-2">Cobranças de Hoje</h1>
          <p className="text-xl text-gray-300">
            {new Date().toLocaleDateString("pt-BR", {
              day: "numeric",
              month: "long",
            })}
          </p>
        </div>

        {!isLoading && payments.length > 0 && (
          <div className="grid grid-cols-2 gap-4 animate-slideInUp stagger-1">
            <div className="glass-card p-6 rounded-2xl text-center border-2 border-white/10 transition-smooth hover-lift hover-glow">
              <div className="text-4xl font-bold text-white mb-2">{uniqueClients}</div>
              <div className="text-lg text-gray-300">Clientes</div>
            </div>
            <div className="glass-card p-6 rounded-2xl text-center border-2 border-white/10 transition-smooth hover-lift hover-glow">
              <div className="text-3xl font-bold text-white mb-2">R$ {totalAmount.toFixed(2)}</div>
              <div className="text-lg text-gray-300">Total a Receber</div>
            </div>
          </div>
        )}

        {!isLoading && payments.length === 0 && (
          <div className="glass-card p-16 rounded-2xl text-center border-2 border-white/10 animate-scaleIn">
            <div className="text-6xl mb-6 animate-bounce">✓</div>
            <p className="text-3xl font-bold text-white mb-2">Tudo em dia!</p>
            <p className="text-xl text-gray-300">Nenhuma cobrança para hoje</p>
          </div>
        )}

        {isLoading ? (
          <div className="glass-card p-16 rounded-2xl text-center border-2 border-white/10 animate-pulse">
            <div className="inline-block h-16 w-16 animate-spin rounded-full border-4 border-solid border-white border-r-transparent mb-4"></div>
            <p className="text-2xl text-gray-300">Carregando...</p>
          </div>
        ) : (
          <div className="space-y-4">
            {payments.map((payment, index) => {
              const today = new Date()
              today.setHours(0, 0, 0, 0)
              const dueDate = new Date(payment.due_date + "T00:00:00")
              dueDate.setHours(0, 0, 0, 0)
              const isOverdue = dueDate < today

              const allPaymentsForLoan = getPaymentsByLoanId(payment.loan_id)
              const thisPaymentData = allPaymentsForLoan.find((p) => p.id === payment.id)
              const isInterestPayment = thisPaymentData?.is_interest_only || false

              return (
                <Card
                  key={payment.id}
                  className={`glass-card border-2 transition-smooth hover-lift animate-slideInUp stagger-${Math.min((index % 3) + 1, 3)} ${
                    isOverdue ? "border-red-400/50" : isInterestPayment ? "border-purple-400/50" : "border-white/10"
                  }`}
                >
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      <div className="flex items-center gap-4">
                        <div
                          className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${getClientColor(
                            payment.client.id,
                            payment.client.name,
                          )} flex items-center justify-center text-white text-2xl font-bold shadow-lg flex-shrink-0`}
                        >
                          {payment.client.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-2xl font-bold text-white mb-1">{payment.client.name}</h3>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`px-3 py-1 glass-card border rounded-lg text-sm font-semibold ${
                                isInterestPayment
                                  ? "border-purple-400/50 text-purple-300"
                                  : "border-white/30 text-gray-300"
                              }`}
                            >
                              {isInterestPayment ? "Juros" : `Parcela ${payment.installment_number}`}
                            </span>
                            <span className={`text-base ${isOverdue ? "text-red-400 font-bold" : "text-gray-300"}`}>
                              {dueDate.toLocaleDateString("pt-BR")}
                            </span>
                            {isOverdue && (
                              <span className="px-3 py-1 glass-card border-2 border-red-400/50 text-red-300 rounded-lg text-sm font-bold">
                                ATRASADO
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="glass-card p-4 rounded-xl border border-white/10">
                        <p className="text-gray-400 text-sm mb-1">
                          {isInterestPayment ? "Valor do juros:" : "Valor a receber:"}
                        </p>
                        <p className="text-3xl font-bold text-white">R$ {payment.amount.toFixed(2)}</p>
                        {payment.amount_paid > 0 && (
                          <p className="text-sm text-gray-400 mt-1">Já pago: R$ {payment.amount_paid.toFixed(2)}</p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <Button
                          onClick={() => handleOpenPartialPayment(payment)}
                          size="lg"
                          className="h-14 text-lg font-semibold rounded-xl bg-white text-black hover:bg-gray-200 transition-smooth hover-lift button-press"
                        >
                          <DollarSign className="w-5 h-5 mr-2" />
                          Receber
                        </Button>
                        <Button
                          onClick={() => handleMarkAsPaid(payment.id)}
                          size="lg"
                          className="h-14 text-lg font-semibold rounded-xl bg-green-500 text-white hover:bg-green-600 shadow-lg transition-smooth hover-lift hover-glow button-press"
                        >
                          <CheckCircle2 className="w-5 h-5 mr-2" />
                          Pago
                        </Button>
                      </div>

                      {isOverdue && (
                        <Button
                          onClick={() => handleOpenRenewModal(payment.loan_id)}
                          size="lg"
                          className="w-full h-14 text-lg font-semibold rounded-xl bg-yellow-500 text-black hover:bg-yellow-600 shadow-lg transition-smooth hover-lift hover-glow button-press"
                        >
                          <RotateCcw className="w-5 h-5 mr-2" />
                          Renovar com Juros
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      <Dialog open={showReceiptModal} onOpenChange={setShowReceiptModal}>
        <DialogContent className="glass-card border-2 border-white/20 max-w-md p-0 gap-0 overflow-hidden animate-scaleIn">
          <div className="p-6 border-b border-white/10">
            <DialogTitle className="text-2xl font-bold text-white">Comprovante Gerado</DialogTitle>
            <DialogDescription className="text-base text-gray-300 mt-2">
              Seu comprovante está pronto para compartilhar
            </DialogDescription>
          </div>

          <div className="max-h-[60vh] overflow-y-auto p-6">
            <div className="rounded-xl overflow-hidden shadow-2xl" dangerouslySetInnerHTML={{ __html: receiptHTML }} />
          </div>

          <div className="p-6 border-t border-white/10 bg-black/20">
            <div className="flex flex-col gap-3">
              <Button
                onClick={async () => {
                  const success = await shareReceipt(receiptHTML, receiptFilename)
                  if (success) {
                    setShowReceiptModal(false)
                  }
                }}
                size="lg"
                className="w-full h-16 text-xl font-bold rounded-2xl bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 shadow-xl transition-smooth hover-lift button-press"
              >
                <Share2 className="w-6 h-6 mr-2" />
                Compartilhar
              </Button>
              <Button
                onClick={() => {
                  downloadHTML(receiptHTML, receiptFilename)
                  alert("Comprovante baixado!")
                }}
                size="lg"
                variant="outline"
                className="w-full h-14 text-lg font-bold rounded-2xl glass-card border-2 border-white/30 hover:bg-white/10 transition-smooth hover-scale button-press"
              >
                <FileText className="w-5 h-5 mr-2" />
                Baixar HTML
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showPartialPaymentModal} onOpenChange={setShowPartialPaymentModal}>
        <DialogContent className="glass-card border-2 border-white/20 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-3xl font-bold text-white mb-2">Receber Pagamento</DialogTitle>
            <DialogDescription className="text-lg text-gray-300">Digite quanto o cliente pagou</DialogDescription>
          </DialogHeader>

          {selectedPayment && (
            <div className="space-y-6 mt-4">
              <div className="glass-card p-6 rounded-xl border-2 border-white/10">
                <p className="text-gray-400 text-base mb-1">Cliente</p>
                <p className="text-white font-bold text-2xl mb-3">{selectedPayment.client.name}</p>
                <p className="text-gray-400 text-base mb-1">Valor da parcela</p>
                <p className="text-white font-bold text-3xl">R$ {selectedPayment.amount.toFixed(2)}</p>
              </div>

              <div>
                <label className="text-white font-semibold text-lg mb-2 block">Valor pago</label>
                <Input
                  type="text"
                  placeholder="150.00"
                  value={partialValue}
                  onChange={(e) => setPartialValue(e.target.value)}
                  className="glass-card border-2 border-white/20 text-white text-3xl h-16 text-center placeholder:text-gray-500 font-bold"
                  disabled={isProcessing}
                  autoFocus
                />
              </div>

              <Button
                onClick={handleProcessPartialPayment}
                disabled={isProcessing || !partialValue}
                className="w-full h-16 text-xl font-semibold rounded-xl bg-white text-black hover:bg-gray-200 disabled:opacity-50"
              >
                {isProcessing ? "Processando..." : "Confirmar"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showRenewModal} onOpenChange={setShowRenewModal}>
        <DialogContent className="glass-card border-2 border-white/20 max-w-lg max-h-[90vh] flex flex-col p-0 gap-0">
          <div className="p-6 border-b border-white/10 flex-shrink-0">
            <DialogTitle className="text-3xl font-bold text-white mb-2">Renovar Empréstimo</DialogTitle>
            <DialogDescription className="text-lg text-gray-300">Aplicar juros sobre o valor devido</DialogDescription>
          </div>

          <div className="overflow-y-auto flex-1 p-6">
            <div className="space-y-6">
              {selectedLoanForRenew &&
                (() => {
                  const unpaidPayments = getPaymentsByLoanId(selectedLoanForRenew).filter(
                    (p) => !p.paid && !p.renewed && !p.is_interest_only,
                  )
                  const totalPending = unpaidPayments.reduce((sum, p) => {
                    const remaining = p.amount - (p.amount_paid || 0)
                    return sum + remaining
                  }, 0)
                  const rate = Number.parseFloat(renewInterestRate.replace(",", ".")) || 0
                  const interestAmount = totalPending * (rate / 100)
                  const newTotal = totalPending + interestAmount

                  return (
                    <div className="glass-card p-6 rounded-xl border-2 border-white/10 space-y-4">
                      <div className="text-center">
                        <p className="text-gray-300 text-base mb-1">Valor atual devendo</p>
                        <p className="text-white font-bold text-3xl mb-4">R$ {totalPending.toFixed(2)}</p>

                        <p className="text-purple-300 text-base mb-1">Juros ({rate}%)</p>
                        <p className="text-purple-300 font-bold text-2xl mb-4">+ R$ {interestAmount.toFixed(2)}</p>

                        <div className="border-t-2 border-white/10 pt-4">
                          <p className="text-gray-200 text-lg mb-1">Novo total</p>
                          <p className="text-white font-bold text-4xl">R$ {newTotal.toFixed(2)}</p>
                        </div>
                      </div>
                    </div>
                  )
                })()}

              <div>
                <label className="text-white font-semibold text-lg mb-2 block">Juros (%)</label>
                <Input
                  type="text"
                  placeholder="10"
                  value={renewInterestRate}
                  onChange={(e) => setRenewInterestRate(e.target.value)}
                  className="glass-card border-2 border-white/20 text-white text-3xl h-16 text-center placeholder:text-gray-500 font-bold"
                  disabled={isProcessing}
                  autoFocus
                />
              </div>
            </div>
          </div>

          <div className="p-6 border-t border-white/10 flex-shrink-0">
            <Button
              onClick={handleRenewLoan}
              disabled={isProcessing || !renewInterestRate}
              className="w-full h-16 text-xl font-semibold rounded-xl bg-white text-black hover:bg-gray-200 disabled:opacity-50"
            >
              {isProcessing ? "Processando..." : "Confirmar Renovação"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
