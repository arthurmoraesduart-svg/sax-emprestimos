"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import Link from "next/link"
import { Calendar, Users, PlusCircle, BarChart3, LogOut } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { isAuthenticated, getAuthUser, clearAuthToken } from "@/lib/auth"
import { initializeDemoData } from "@/lib/local-storage"

export default function DashboardPage() {
  const router = useRouter()
  const [username, setUsername] = useState("")

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/")
      return
    }
    setUsername(getAuthUser() || "")

    initializeDemoData()
  }, [router])

  const handleLogout = () => {
    clearAuthToken()
    router.push("/")
  }

  return (
    <div className="min-h-screen p-4 md:p-6 animate-fadeIn">
      <div className="container mx-auto max-w-4xl space-y-6">
        <div className="glass-card rounded-2xl p-6 shadow-xl flex justify-between items-center">
          <div>
            <h1 className="text-4xl md:text-5xl font-bold text-white">Painel</h1>
            <p className="text-lg text-gray-300 mt-1">{username}</p>
          </div>
          <Button
            variant="outline"
            size="lg"
            onClick={handleLogout}
            className="glass-card border-2 bg-transparent text-white hover:bg-white/10"
          >
            <LogOut className="w-5 h-5" />
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Link href="/cobrancas" className="block">
            <Card className="glass-card h-full border-2 hover:border-blue-400 hover:shadow-xl transition-all cursor-pointer">
              <CardContent className="flex flex-col items-center justify-center p-8 gap-4">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg">
                  <Calendar className="w-10 h-10 text-white" strokeWidth={2.5} />
                </div>
                <h2 className="text-2xl font-bold text-center text-white">Cobranças</h2>
              </CardContent>
            </Card>
          </Link>

          <Link href="/clientes/adicionar" className="block">
            <Card className="glass-card h-full border-2 hover:border-green-400 hover:shadow-xl transition-all cursor-pointer">
              <CardContent className="flex flex-col items-center justify-center p-8 gap-4">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center shadow-lg">
                  <PlusCircle className="w-10 h-10 text-white" strokeWidth={2.5} />
                </div>
                <h2 className="text-2xl font-bold text-center text-white">Novo Cliente</h2>
              </CardContent>
            </Card>
          </Link>

          <Link href="/clientes" className="block">
            <Card className="glass-card h-full border-2 hover:border-purple-400 hover:shadow-xl transition-all cursor-pointer">
              <CardContent className="flex flex-col items-center justify-center p-8 gap-4">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shadow-lg">
                  <Users className="w-10 h-10 text-white" strokeWidth={2.5} />
                </div>
                <h2 className="text-2xl font-bold text-center text-white">Clientes</h2>
              </CardContent>
            </Card>
          </Link>

          <Link href="/relatorios" className="block">
            <Card className="glass-card h-full border-2 hover:border-orange-400 hover:shadow-xl transition-all cursor-pointer">
              <CardContent className="flex flex-col items-center justify-center p-8 gap-4">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-lg">
                  <BarChart3 className="w-10 h-10 text-white" strokeWidth={2.5} />
                </div>
                <h2 className="text-2xl font-bold text-center text-white">Relatórios</h2>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  )
}
