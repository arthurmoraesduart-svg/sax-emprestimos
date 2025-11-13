"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import Link from "next/link"
import { ArrowLeft, ArrowRight, Check, User, DollarSign, Clock } from "lucide-react"
import { isAuthenticated } from "@/lib/auth"
import { saveClient, saveLoan, generatePaymentsForLoan, ensureDataPersistence } from "@/lib/local-storage"

type PaymentFrequency = "daily" | "weekly" | "monthly" | "yearly"

const WEEKDAYS = [
  { value: 0, label: "Domingo" },
  { value: 1, label: "Segunda-feira" },
  { value: 2, label: "Terça-feira" },
  { value: 3, label: "Quarta-feira" },
  { value: 4, label: "Quinta-feira" },
  { value: 5, label: "Sexta-feira" },
  { value: 6, label: "Sábado" },
]

export default function AdicionarClientePage() {
  const router = useRouter()
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [step, setStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [paymentFrequency, setPaymentFrequency] = useState<PaymentFrequency>("monthly")
  const [weeklyDay, setWeeklyDay] = useState<number>(1)
  const [firstPaymentDate, setFirstPaymentDate] = useState<string>(new Date().toISOString().split("T")[0])
  const [clientData, setClientData] = useState({
    name: "",
    cpf: "",
    phone: "",
    address: "",
    loanAmount: "",
    interestRate: "",
    installments: "",
  })

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/")
      return
    }
    setIsCheckingAuth(false)
  }, [router])

  const totalSteps = 4
  const progress = (step / totalSteps) * 100

  const handleNext = () => {
    if (step === 1 && (!clientData.name || !clientData.cpf || !clientData.phone)) {
      setError("Preencha todos os campos obrigatórios")
      return
    }
    if (step === 2 && (!clientData.loanAmount || !clientData.interestRate || !clientData.installments)) {
      setError("Preencha todos os campos")
      return
    }
    setError(null)
    setStep(step + 1)
  }

  const handleBack = () => {
    setError(null)
    setStep(step - 1)
  }

  const handleSubmit = async () => {
    setIsLoading(true)
    setError(null)

    try {
      if (!clientData.name || !clientData.loanAmount || !clientData.installments) {
        throw new Error("Preencha todos os campos obrigatórios")
      }

      console.log("[v0] Salvando cliente...")
      const client = saveClient({
        name: clientData.name,
        cpf: clientData.cpf,
        phone: clientData.phone,
        address: clientData.address || undefined,
      })
      console.log("[v0] Cliente salvo:", client.id)

      console.log("[v0] Salvando empréstimo...")
      const loan = saveLoan({
        client_id: client.id,
        amount: Number.parseFloat(clientData.loanAmount),
        interest_rate: Number.parseFloat(clientData.interestRate),
        installments: Number.parseInt(clientData.installments),
        payment_frequency: paymentFrequency,
        weekly_day: paymentFrequency === "weekly" ? weeklyDay : undefined,
        first_payment_date: firstPaymentDate,
        status: "active",
      })
      console.log("[v0] Empréstimo salvo:", loan.id)

      console.log("[v0] Gerando parcelas...")
      generatePaymentsForLoan(loan)
      console.log("[v0] Parcelas geradas")

      console.log("[v0] Persistindo dados...")
      ensureDataPersistence()
      console.log("[v0] Dados persistidos")

      setTimeout(() => {
        router.replace("/clientes")
      }, 100)
    } catch (error) {
      console.error("[v0] Erro ao cadastrar:", error)
      setError(error instanceof Error ? error.message : "Erro ao cadastrar. Tente novamente.")
      setIsLoading(false)
    }
  }

  if (isCheckingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-4 pb-[500px] animate-fadeIn">
      <div className="container mx-auto max-w-2xl">
        <div className="mb-4">
          <Button
            asChild
            variant="outline"
            size="lg"
            className="glass-card border-2 bg-transparent text-white hover:bg-white/10"
          >
            <Link href="/dashboard">
              <ArrowLeft className="w-5 h-5 mr-2" />
              Voltar
            </Link>
          </Button>
        </div>

        <Card className="glass-card border-2 shadow-2xl">
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-white">Novo Cliente</CardTitle>
            <CardDescription className="text-lg text-gray-300">
              Etapa {step} de {totalSteps}
            </CardDescription>
            <Progress value={progress} className="mt-3 h-2" />
          </CardHeader>
          <CardContent>
            {error && (
              <div className="mb-4 p-3 glass-card border-2 border-red-500/50 rounded-lg text-base">
                <p className="text-red-400">{error}</p>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-8">
                <div className="flex items-center gap-2 mb-4">
                  <User className="w-6 h-6 text-blue-400" />
                  <h3 className="font-bold text-xl text-white">Dados Pessoais</h3>
                </div>
                <div className="space-y-6">
                  <div>
                    <Label className="text-base font-semibold text-white">Nome *</Label>
                    <Input
                      value={clientData.name}
                      onChange={(e) => setClientData({ ...clientData, name: e.target.value })}
                      placeholder="João Silva"
                      className="h-12 text-base mt-1 glass-card text-white placeholder:text-gray-400"
                    />
                  </div>
                  <div>
                    <Label className="text-base font-semibold text-white">CPF *</Label>
                    <Input
                      value={clientData.cpf}
                      onChange={(e) => setClientData({ ...clientData, cpf: e.target.value })}
                      placeholder="000.000.000-00"
                      className="h-12 text-base mt-1 glass-card text-white placeholder:text-gray-400"
                    />
                  </div>
                  <div>
                    <Label className="text-base font-semibold text-white">Telefone *</Label>
                    <Input
                      value={clientData.phone}
                      onChange={(e) => setClientData({ ...clientData, phone: e.target.value })}
                      placeholder="(00) 00000-0000"
                      className="h-12 text-base mt-1 glass-card text-white placeholder:text-gray-400"
                    />
                  </div>
                  <div>
                    <Label className="text-base font-semibold text-white">Endereço</Label>
                    <Input
                      value={clientData.address}
                      onChange={(e) => setClientData({ ...clientData, address: e.target.value })}
                      placeholder="Rua, número, cidade"
                      className="h-12 text-base mt-1 glass-card text-white placeholder:text-gray-400"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div className="flex items-center gap-2 mb-4">
                  <DollarSign className="w-6 h-6 text-green-400" />
                  <h3 className="font-bold text-xl text-white">Valores</h3>
                </div>
                <div className="space-y-4">
                  <div>
                    <Label className="text-base font-semibold text-white">Valor Emprestado (R$) *</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={clientData.loanAmount}
                      onChange={(e) => setClientData({ ...clientData, loanAmount: e.target.value })}
                      placeholder="1000.00"
                      className="h-12 text-base mt-1 glass-card text-white placeholder:text-gray-400"
                    />
                  </div>
                  <div>
                    <Label className="text-base font-semibold text-white">Juros (%) *</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={clientData.interestRate}
                      onChange={(e) => setClientData({ ...clientData, interestRate: e.target.value })}
                      placeholder="10.00"
                      className="h-12 text-base mt-1 glass-card text-white placeholder:text-gray-400"
                    />
                  </div>
                  <div>
                    <Label className="text-base font-semibold text-white">Parcelas *</Label>
                    <Input
                      type="number"
                      value={clientData.installments}
                      onChange={(e) => setClientData({ ...clientData, installments: e.target.value })}
                      placeholder="12"
                      className="h-12 text-base mt-1 glass-card text-white placeholder:text-gray-400"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="w-6 h-6 text-purple-400" />
                  <h3 className="font-bold text-xl text-white">Frequência</h3>
                </div>
                <div className="space-y-4">
                  <div>
                    <Label className="text-base font-semibold text-white">Como vai pagar? *</Label>
                    <Select
                      value={paymentFrequency}
                      onValueChange={(value) => setPaymentFrequency(value as PaymentFrequency)}
                    >
                      <SelectTrigger className="h-12 text-base mt-1 glass-card text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="glass-card border-2">
                        <SelectItem value="daily" className="text-base cursor-pointer text-white">
                          Todo Dia
                        </SelectItem>
                        <SelectItem value="weekly" className="text-base cursor-pointer text-white">
                          Toda Semana
                        </SelectItem>
                        <SelectItem value="monthly" className="text-base cursor-pointer text-white">
                          Todo Mês
                        </SelectItem>
                        <SelectItem value="yearly" className="text-base cursor-pointer text-white">
                          Todo Ano
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {paymentFrequency === "weekly" && (
                    <div>
                      <Label className="text-base font-semibold text-white">Dia da Semana *</Label>
                      <Select value={weeklyDay.toString()} onValueChange={(value) => setWeeklyDay(Number(value))}>
                        <SelectTrigger className="h-12 text-base mt-1 glass-card text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="glass-card border-2">
                          {WEEKDAYS.map((day) => (
                            <SelectItem
                              key={day.value}
                              value={day.value.toString()}
                              className="text-base cursor-pointer text-white"
                            >
                              {day.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-sm text-gray-400 mt-1">Escolha o dia da semana para cobrança</p>
                    </div>
                  )}

                  <div>
                    <Label className="text-base font-semibold text-white">Primeira Cobrança *</Label>
                    <Input
                      type="date"
                      value={firstPaymentDate}
                      onChange={(e) => setFirstPaymentDate(e.target.value)}
                      className="h-12 text-base mt-1 glass-card text-white"
                    />
                    <p className="text-sm text-gray-400 mt-1">A partir dessa data começam as cobranças</p>
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <Check className="w-6 h-6 text-green-400" />
                  <h3 className="font-bold text-xl text-white">Confirmar</h3>
                </div>
                <div className="space-y-3">
                  <div className="p-4 rounded-xl glass-card border-2 border-blue-400/50">
                    <p className="font-bold text-lg mb-1 text-white">Cliente</p>
                    <p className="text-gray-200">{clientData.name}</p>
                    <p className="text-sm text-gray-400">{clientData.phone}</p>
                  </div>
                  <div className="p-4 rounded-xl glass-card border-2 border-green-400/50">
                    <p className="font-bold text-lg mb-1 text-white">Empréstimo</p>
                    <p className="text-gray-200">R$ {Number.parseFloat(clientData.loanAmount).toFixed(2)}</p>
                    <p className="text-sm text-gray-400">{clientData.installments}x parcelas</p>
                    <p className="text-sm text-gray-400">
                      {paymentFrequency === "daily"
                        ? "Todo dia"
                        : paymentFrequency === "weekly"
                          ? `Toda ${WEEKDAYS.find((d) => d.value === weeklyDay)?.label}`
                          : paymentFrequency === "monthly"
                            ? "Todo mês"
                            : "Todo ano"}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between mt-6 gap-3">
              {step > 1 && (
                <Button
                  onClick={handleBack}
                  variant="outline"
                  size="lg"
                  className="h-12 text-base px-6 glass-card border-2 bg-transparent text-white hover:bg-white/10"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Voltar
                </Button>
              )}
              {step < totalSteps ? (
                <Button
                  onClick={handleNext}
                  className="ml-auto h-12 text-base px-6 bg-white text-black hover:bg-gray-200"
                  size="lg"
                >
                  Próximo
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  disabled={isLoading}
                  className="ml-auto h-12 text-base px-6 bg-white text-black hover:bg-gray-200"
                  size="lg"
                >
                  {isLoading ? "Salvando..." : "Finalizar"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
