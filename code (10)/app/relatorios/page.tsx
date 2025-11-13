"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import Link from "next/link"
import { ArrowLeft, DollarSign, Users, TrendingUp, TrendingDown, AlertCircle, Calendar } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { isAuthenticated } from "@/lib/auth"
import { getClients, getLoans, getPayments, initializeDemoData } from "@/lib/local-storage"

export default function RelatoriosPage() {
  const router = useRouter()
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [stats, setStats] = useState({
    totalClients: 0,
    totalLoaned: 0,
    totalReceived: 0,
    totalPending: 0,
    totalProfit: 0,
    monthProfit: 0,
    activeLoans: 0,
    completedLoans: 0,
    defaultRate: 0,
  })
  const [topClients, setTopClients] = useState<Array<{ name: string; total: number; color: string }>>([])
  const [worstClients, setWorstClients] = useState<Array<{ name: string; overdueAmount: number; color: string }>>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/")
      return
    }
    setIsCheckingAuth(false)

    initializeDemoData()

    function fetchStats() {
      const clients = getClients()
      const loans = getLoans()
      const payments = getPayments()

      const totalLoaned = loans.reduce((sum, loan) => sum + loan.amount, 0)
      const activeLoans = loans.filter((l) => l.status === "active").length
      const completedLoans = loans.filter((l) => l.status === "completed").length

      const totalReceived = payments.reduce((sum, p) => {
        if (p.paid) {
          return sum + p.amount
        } else if (p.amount_paid && p.amount_paid > 0) {
          return sum + p.amount_paid
        }
        return sum
      }, 0)

      const totalPending = payments.reduce((sum, p) => {
        if (p.paid) return sum
        const remaining = p.amount - (p.amount_paid || 0)
        return sum + remaining
      }, 0)

      const totalProfit = totalReceived > 0 ? totalReceived - totalLoaned : 0

      const now = new Date()
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0]
      const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0]

      const monthReceived = payments.reduce((sum, p) => {
        if (p.paid && p.paid_date && p.paid_date >= firstDayOfMonth && p.paid_date <= lastDayOfMonth) {
          return sum + p.amount
        }
        if (p.partial_payments && p.partial_payments.length > 0) {
          const monthPartials = p.partial_payments
            .filter((pp) => {
              const paymentDate = pp.date.split("T")[0]
              return paymentDate >= firstDayOfMonth && paymentDate <= lastDayOfMonth
            })
            .reduce((s, pp) => s + pp.amount, 0)
          return sum + monthPartials
        }
        return sum
      }, 0)

      const monthLoaned = loans
        .filter((l) => {
          const createdAt = new Date(l.created_at).toISOString().split("T")[0]
          return createdAt >= firstDayOfMonth && createdAt <= lastDayOfMonth
        })
        .reduce((sum, l) => sum + l.amount, 0)

      const monthProfit = monthReceived > 0 ? monthReceived - monthLoaned : 0

      const today = new Date().toISOString().split("T")[0]
      const overduePayments = payments.filter((p) => !p.paid && p.due_date < today).length
      const totalPayments = payments.length || 1
      const defaultRate = (overduePayments / totalPayments) * 100

      setStats({
        totalClients: clients.length,
        totalLoaned,
        totalReceived,
        totalPending,
        totalProfit,
        monthProfit,
        activeLoans,
        completedLoans,
        defaultRate,
      })
      setIsLoading(false)
    }

    function fetchTopAndWorstClients() {
      const clients = getClients()
      const loans = getLoans()
      const payments = getPayments()

      const clientsWithStats = clients.map((client) => {
        const clientLoans = loans.filter((l) => l.client_id === client.id)
        const loanIds = clientLoans.map((l) => l.id)
        const clientPayments = payments.filter((p) => loanIds.includes(p.loan_id))

        const totalPaid = clientPayments.reduce((sum, p) => {
          if (p.paid) {
            return sum + p.amount
          } else if (p.amount_paid && p.amount_paid > 0) {
            return sum + p.amount_paid
          }
          return sum
        }, 0)

        const today = new Date().toISOString().split("T")[0]
        const overdueAmount = clientPayments
          .filter((p) => !p.paid && p.due_date < today)
          .reduce((sum, p) => {
            const remaining = p.amount - (p.amount_paid || 0)
            return sum + remaining
          }, 0)

        return {
          name: client.name,
          total: totalPaid,
          overdueAmount,
          color: `hsl(${Math.random() * 360}, 70%, 50%)`,
        }
      })

      const top = clientsWithStats.sort((a, b) => b.total - a.total).slice(0, 5)
      setTopClients(top)

      const worst = clientsWithStats
        .filter((c) => c.overdueAmount > 0)
        .sort((a, b) => b.overdueAmount - a.overdueAmount)
        .slice(0, 5)
      setWorstClients(worst)
    }

    fetchStats()
    fetchTopAndWorstClients()
  }, [router])

  if (isCheckingAuth || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-3xl text-white">Carregando...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-4 md:p-8 animate-fadeIn bg-black">
      <div className="container mx-auto max-w-7xl">
        <div className="mb-8">
          <Button
            asChild
            size="lg"
            className="glass-card border-2 bg-transparent text-white hover:bg-white/10 transition-all text-lg font-semibold"
          >
            <Link href="/dashboard">
              <ArrowLeft className="w-6 h-6 mr-3" />
              Voltar ao Painel
            </Link>
          </Button>
        </div>

        <h1 className="text-4xl md:text-5xl font-bold mb-10 text-white">Relatórios</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-10">
          <Card className="glass-card border-2 border-blue-500/50 hover:scale-105 transition-transform">
            <CardContent className="pt-6 pb-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-lg text-gray-400 mb-1">Clientes Ativos</p>
                  <p className="text-4xl font-bold text-white">{stats.totalClients}</p>
                </div>
                <Users className="w-12 h-12 text-blue-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-2 border-purple-500/50 hover:scale-105 transition-transform">
            <CardContent className="pt-6 pb-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-lg text-gray-400 mb-1">Lucro do Mês</p>
                  <p className={`text-3xl font-bold ${stats.monthProfit >= 0 ? "text-purple-400" : "text-red-400"}`}>
                    R$ {stats.monthProfit.toFixed(2)}
                  </p>
                </div>
                <Calendar className="w-12 h-12 text-purple-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-2 border-green-500/50 hover:scale-105 transition-transform">
            <CardContent className="pt-6 pb-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-lg text-gray-400 mb-1">Lucro Total</p>
                  <p className={`text-3xl font-bold ${stats.totalProfit >= 0 ? "text-green-400" : "text-red-400"}`}>
                    R$ {stats.totalProfit.toFixed(2)}
                  </p>
                </div>
                <DollarSign className="w-12 h-12 text-green-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-2 border-orange-500/50 hover:scale-105 transition-transform">
            <CardContent className="pt-6 pb-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-lg text-gray-400 mb-1">A Receber</p>
                  <p className="text-3xl font-bold text-orange-400">R$ {stats.totalPending.toFixed(2)}</p>
                </div>
                <TrendingUp className="w-12 h-12 text-orange-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-2 border-red-500/50 hover:scale-105 transition-transform">
            <CardContent className="pt-6 pb-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-lg text-gray-400 mb-1">Inadimplência</p>
                  <p className="text-4xl font-bold text-red-400">{stats.defaultRate.toFixed(1)}%</p>
                </div>
                <AlertCircle className="w-12 h-12 text-red-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="glass-card border-2 border-green-500/50 mb-8">
          <CardContent className="pt-6 pb-6">
            <div className="flex items-center gap-3 mb-6">
              <TrendingUp className="w-8 h-8 text-green-400" />
              <h2 className="text-3xl font-bold text-white">Melhores Clientes</h2>
            </div>
            {topClients.length === 0 ? (
              <p className="text-xl text-gray-400">Nenhum cliente com pagamentos ainda</p>
            ) : (
              <div className="space-y-4">
                {topClients.map((client, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10"
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-xl"
                        style={{ backgroundColor: client.color }}
                      >
                        {client.name.charAt(0)}
                      </div>
                      <span className="text-xl font-semibold text-white">{client.name}</span>
                    </div>
                    <span className="text-2xl font-bold text-green-400">R$ {client.total.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {worstClients.length > 0 && (
          <Card className="glass-card border-2 border-red-500/50">
            <CardContent className="pt-6 pb-6">
              <div className="flex items-center gap-3 mb-6">
                <TrendingDown className="w-8 h-8 text-red-400" />
                <h2 className="text-3xl font-bold text-white">Clientes com Maior Atraso</h2>
              </div>
              <div className="space-y-4">
                {worstClients.map((client, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10"
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-xl"
                        style={{ backgroundColor: client.color }}
                      >
                        {client.name.charAt(0)}
                      </div>
                      <span className="text-xl font-semibold text-white">{client.name}</span>
                    </div>
                    <span className="text-2xl font-bold text-red-400">R$ {client.overdueAmount.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
