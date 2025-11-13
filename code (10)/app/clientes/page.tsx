"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import Link from "next/link"
import { ArrowLeft, Plus, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { isAuthenticated } from "@/lib/auth"
import { getClients, initializeDemoData, clearAllData } from "@/lib/local-storage"
import { getClientColor, getClientShortId } from "@/lib/utils/colors"

type Client = {
  id: string
  name: string
  cpf: string
  phone: string
  address: string
  created_at: string
}

export default function ClientesPage() {
  const router = useRouter()
  const [clients, setClients] = useState<Client[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/")
      return
    }

    initializeDemoData()
    fetchClients()
  }, [router])

  async function fetchClients() {
    setIsLoading(true)
    const clientsData = getClients()
    setClients(clientsData)
    setIsLoading(false)
  }

  async function handleDeleteAll() {
    const confirm = window.confirm(
      "⚠️ ATENÇÃO!\n\nVocê tem certeza que deseja EXCLUIR TODOS OS CLIENTES?\n\nEsta ação é IRREVERSÍVEL e todos os dados de clientes, empréstimos e parcelas serão permanentemente deletados.\n\nDigite OK para confirmar.",
    )

    if (!confirm) return

    setIsDeleting(true)
    clearAllData()
    alert("✅ Todos os clientes foram excluídos com sucesso!")
    fetchClients()
    setIsDeleting(false)
  }

  return (
    <div className="min-h-screen p-4 md:p-6 page-transition">
      <div className="container mx-auto max-w-4xl space-y-6">
        <div className="glass-card p-6 rounded-2xl shadow-2xl border-2 border-white/10 animate-slideInDown hover-lift transition-smooth">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-4xl md:text-5xl font-bold text-white">Clientes</h1>
            <div className="flex gap-2">
              {clients.length > 0 && (
                <Button
                  onClick={handleDeleteAll}
                  disabled={isDeleting}
                  className="glass-card border-2 border-red-400/50 bg-red-500/20 hover:bg-red-500/30 text-white h-12 px-4 transition-smooth hover-scale button-press"
                >
                  {isDeleting ? (
                    <div className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-solid border-white border-r-transparent mr-2"></div>
                  ) : (
                    <Trash2 className="w-4 h-4 mr-2" />
                  )}
                  Excluir Todos
                </Button>
              )}
              <Button
                asChild
                className="bg-white text-black hover:bg-gray-200 h-12 px-6 font-semibold shadow-lg transition-smooth hover-lift button-press"
              >
                <Link href="/clientes/adicionar">
                  <Plus className="w-4 h-4 mr-2" />
                  Novo
                </Link>
              </Button>
            </div>
          </div>

          <Button
            asChild
            variant="ghost"
            className="glass-card border-2 hover:bg-white/10 text-white h-12 w-full transition-smooth hover-scale button-press"
          >
            <Link href="/dashboard">
              <ArrowLeft className="w-5 h-5 mr-2" />
              <span className="text-lg">Voltar ao Dashboard</span>
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <div className="text-center py-20 animate-fadeIn">
            <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-white border-r-transparent"></div>
            <p className="text-xl text-gray-300 mt-4">Carregando...</p>
          </div>
        ) : clients.length === 0 ? (
          <div className="glass-card p-12 rounded-2xl text-center border-2 border-white/10 animate-slideInUp">
            <p className="text-2xl mb-6 text-white">Nenhum cliente cadastrado</p>
            <Button
              asChild
              size="lg"
              className="bg-white text-black hover:bg-gray-200 h-14 text-lg font-semibold transition-smooth hover-lift button-press"
            >
              <Link href="/clientes/adicionar">Adicionar Primeiro Cliente</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {clients.map((client, index) => (
              <Link key={client.id} href={`/clientes/${client.id}`}>
                <Card
                  className={`glass-card border-2 border-white/10 hover:border-white/30 hover:shadow-xl transition-smooth cursor-pointer hover-lift button-press animate-slideInUp stagger-${Math.min(index + 1, 5)}`}
                >
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${getClientColor(
                          client.id,
                          client.name,
                        )} flex items-center justify-center text-white text-2xl font-bold flex-shrink-0 shadow-lg transition-smooth hover-scale`}
                      >
                        {client.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-2xl font-bold truncate text-white">{client.name}</h3>
                          <span className="text-sm text-gray-400">#{getClientShortId(client.id)}</span>
                        </div>
                        <p className="text-lg text-gray-300 truncate">{client.phone}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
