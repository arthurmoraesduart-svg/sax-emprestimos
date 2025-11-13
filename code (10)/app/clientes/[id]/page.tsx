"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { ArrowLeft, Check, X } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { isAuthenticated } from "@/lib/auth"
import { getClientById, getLoansByClientId, getPaymentsByLoanId, markPaymentAsPaid } from "@/lib/local-storage"

type Payment = {
  id: string
  installment_number: number
  amount: number
  due_date: string
  paid: boolean
  renewed?: boolean
  is_interest_only?: boolean
}

type Client = {
  id: string
  name: string
  cpf: string
  phone: string
  address: string
}

type Loan = {
  id: string
  amount: number
  interest_rate: number
  total_amount: number
  installments: number
  paid_installments: number
  status: string
  payment_frequency?: string
  weekly_day?: number
}

export default function ClienteDetalhePage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [client, setClient] = useState<Client | null>(null)
  const [loans, setLoans] = useState<Loan[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (params.id === "adicionar") {
      router.push("/clientes/adicionar")
      return
    }

    if (!isAuthenticated()) {
      router.push("/")
      return
    }
    setIsCheckingAuth(false)
    loadClientData()
  }, [router, params.id])

  const loadClientData = () => {
    if (!params.id || params.id === "adicionar") return

    setIsLoading(true)

    const clientData = getClientById(params.id)
    const loansData = getLoansByClientId(params.id)

    if (clientData && loansData.length > 0) {
      setClient(clientData)
      setLoans(loansData)

      const allPayments: Payment[] = []
      loansData.forEach((loan) => {
        const loanPayments = getPaymentsByLoanId(loan.id)
        allPayments.push(...loanPayments)
      })
      allPayments.sort((a, b) => a.due_date.localeCompare(b.due_date))
      setPayments(allPayments)
    }

    setIsLoading(false)
  }

  const handleTogglePayment = (paymentId: string, currentPaid: boolean) => {
    if (!currentPaid) {
      markPaymentAsPaid(paymentId)
      loadClientData()
    }
  }

  if (isCheckingAuth || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        <div className="text-center">
          <div className="inline-block h-10 w-10 animate-spin rounded-full border-4 border-solid border-blue-400 border-r-transparent"></div>
          <p className="mt-4 text-lg text-gray-300">Carregando...</p>
        </div>
      </div>
    )
  }

  if (!client) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black p-6">
        <Card className="max-w-2xl mx-auto glass-card shadow-2xl">
          <CardContent className="p-12 text-center">
            <p className="text-2xl text-gray-300 mb-4">Cliente não encontrado</p>
            <Button asChild size="lg" className="text-xl h-16 px-8 bg-blue-600 hover:bg-blue-700">
              <Link href="/clientes">Voltar para Clientes</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const currentLoan = loans.find((l) => l.status === "active") || loans[0]
  const paidCount = payments.filter((p) => p.paid && !p.renewed).length
  const totalPaid = payments.filter((p) => p.paid && !p.renewed).reduce((sum, p) => sum + p.amount, 0)
  const totalPending = payments.filter((p) => !p.paid && !p.renewed).reduce((sum, p) => sum + p.amount, 0)

  return (
    <div className="min-h-screen animate-fadeIn">
      <div className="container mx-auto p-4 md:p-8 max-w-7xl">
        <div className="mb-6">
          <Button
            asChild
            variant="ghost"
            size="lg"
            className="glass-card border-2 border-white/10 hover:bg-white/10 text-white h-16"
          >
            <Link href="/clientes">
              <ArrowLeft className="w-6 h-6 mr-2" />
              <span className="text-xl">Voltar</span>
            </Link>
          </Button>
        </div>

        <Card className="mb-8 glass-card shadow-2xl border-2 border-white/10">
          <CardHeader className="pb-4">
            <CardTitle className="text-4xl md:text-5xl font-bold text-white">{client.name}</CardTitle>
          </CardHeader>
          <CardContent className="text-xl space-y-2">
            <p className="text-gray-300">
              <strong className="text-gray-400">Telefone:</strong> {client.phone}
            </p>
          </CardContent>
        </Card>

        {currentLoan && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="glass-card border-2 border-green-500/30 hover:border-green-500/50 transition-all shadow-lg shadow-green-500/10">
              <CardContent className="pt-8 pb-8 text-center">
                <p className="text-lg text-gray-400 mb-2">JÁ RECEBIDO</p>
                <p className="text-4xl font-bold text-green-400 mb-1">R$ {totalPaid.toFixed(2)}</p>
                <p className="text-base text-gray-500">
                  {paidCount} de {currentLoan.installments} parcelas
                </p>
              </CardContent>
            </Card>

            <Card className="glass-card border-2 border-orange-500/30 hover:border-orange-500/50 transition-all shadow-lg shadow-orange-500/10">
              <CardContent className="pt-8 pb-8 text-center">
                <p className="text-lg text-gray-400 mb-2">AINDA FALTA</p>
                <p className="text-4xl font-bold text-orange-400">R$ {totalPending.toFixed(2)}</p>
              </CardContent>
            </Card>

            <Card className="glass-card border-2 border-white/10 hover:border-white/20 transition-all">
              <CardContent className="pt-8 pb-8 text-center">
                <p className="text-lg text-gray-400 mb-2">VALOR TOTAL</p>
                <p className="text-4xl font-bold text-white">
                  R$ {(currentLoan.amount * (1 + currentLoan.interest_rate / 100)).toFixed(2)}
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        <Card className="glass-card shadow-2xl border-2 border-white/10">
          <CardHeader>
            <CardTitle className="text-3xl md:text-4xl font-bold text-white mb-3">Parcelas</CardTitle>
            <CardDescription className="text-lg text-gray-300">
              <span className="inline-block px-3 py-1 glass-card border border-white/20 text-white rounded-lg mr-2 mb-2">
                Verde = Pago
              </span>
              <span className="inline-block px-3 py-1 glass-card border border-white/20 text-white rounded-lg mr-2 mb-2">
                Laranja = Pendente
              </span>
              <span className="inline-block px-3 py-1 glass-card border border-white/20 text-white rounded-lg mr-2 mb-2">
                Roxo = Renovada
              </span>
              <span className="inline-block px-3 py-1 glass-card border border-white/20 text-white rounded-lg mb-2">
                Amarelo = Juros
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {payments.map((payment) => {
                const isPaid = payment.paid
                const isRenewed = payment.renewed
                const isInterest = payment.is_interest_only

                return (
                  <button
                    key={payment.id}
                    onClick={() => handleTogglePayment(payment.id, isPaid)}
                    disabled={isPaid || isRenewed}
                    className={`relative rounded-2xl border-3 p-6 transition-all duration-300 shadow-lg ${
                      isRenewed
                        ? "bg-gradient-to-br from-purple-400 to-purple-600 border-purple-500"
                        : isPaid
                          ? "bg-gradient-to-br from-green-400 to-green-600 border-green-500"
                          : isInterest
                            ? "bg-gradient-to-br from-yellow-400 to-yellow-600 border-yellow-500 hover:scale-105 cursor-pointer"
                            : "bg-gradient-to-br from-orange-400 to-orange-600 border-orange-500 hover:scale-105 cursor-pointer"
                    }`}
                  >
                    <div className="text-center mb-4">
                      <div className="text-5xl font-black text-white drop-shadow-lg">{payment.installment_number}</div>
                      <div className="text-sm text-white/95 mt-2 font-semibold">
                        {new Date(payment.due_date).toLocaleDateString("pt-BR", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </div>
                    </div>

                    <div className="text-center mb-4">
                      <div className="text-xl font-bold text-white">R$ {payment.amount.toFixed(2)}</div>
                    </div>

                    <div className="flex justify-center">
                      {isRenewed ? (
                        <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center">
                          <span className="text-2xl">🔄</span>
                        </div>
                      ) : isPaid ? (
                        <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center">
                          <Check className="w-7 h-7 text-green-600" strokeWidth={3} />
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center">
                          <X
                            className={`w-7 h-7 ${isInterest ? "text-yellow-600" : "text-orange-600"}`}
                            strokeWidth={3}
                          />
                        </div>
                      )}
                    </div>

                    <div className="absolute -top-3 -right-3">
                      <Badge
                        className={`text-base px-3 py-1 font-bold ${
                          isRenewed
                            ? "bg-purple-700"
                            : isPaid
                              ? "bg-green-700"
                              : isInterest
                                ? "bg-yellow-700"
                                : "bg-orange-700"
                        }`}
                      >
                        {isRenewed ? "🔄" : isPaid ? "✓" : isInterest ? "💰" : "⏱"}
                      </Badge>
                    </div>
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
