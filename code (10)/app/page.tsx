"use client"

import type React from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import { User, Lock } from "lucide-react"
import { authenticate, setAuthToken, isAuthenticated } from "@/lib/auth"
import Image from "next/image"

export default function HomePage() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [showSplash, setShowSplash] = useState(true)
  const router = useRouter()

  useEffect(() => {
    if (isAuthenticated()) {
      router.push("/dashboard")
    }

    const timer = setTimeout(() => {
      setShowSplash(false)
    }, 2500)

    return () => clearTimeout(timer)
  }, [router])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      const isValid = await authenticate(username, password)

      if (!isValid) {
        setError("Usuário ou senha incorretos")
        setIsLoading(false)
        return
      }

      setAuthToken()
      router.push("/dashboard")
    } catch (error) {
      setError("Erro ao fazer login")
      setIsLoading(false)
    }
  }

  if (showSplash) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-[#0a0a0a] via-[#1a1a2e] to-[#0a0a0a]">
        <div className="animate-scaleIn animate-float">
          <Image
            src="/images/jg-logo.png"
            alt="JG Empréstimos"
            width={400}
            height={400}
            priority
            className="drop-shadow-2xl"
          />
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-svh w-full items-center justify-center p-8 relative animate-fadeIn page-transition">
      <div className="w-full max-w-md">
        <div className="flex flex-col gap-8">
          <div className="flex flex-col items-center gap-4 animate-slideInDown">
            <Image
              src="/images/jg-logo.png"
              alt="JG Empréstimos"
              width={200}
              height={200}
              className="drop-shadow-2xl"
            />
          </div>

          <Card className="glass-card border-2 shadow-2xl animate-slideInUp hover-lift">
            <CardHeader className="space-y-3">
              <CardTitle className="text-3xl text-center text-white">Bem-vindo</CardTitle>
              <CardDescription className="text-lg text-center text-gray-300">
                Entre com suas credenciais
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin}>
                <div className="flex flex-col gap-6">
                  <div className="grid gap-3">
                    <Label htmlFor="username" className="text-lg font-semibold flex items-center gap-2 text-white">
                      <User className="w-5 h-5" />
                      Usuário
                    </Label>
                    <Input
                      id="username"
                      type="text"
                      placeholder="Digite seu usuário"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="h-14 text-lg px-4 glass-card text-white placeholder:text-gray-400 transition-smooth focus:border-white/30"
                    />
                  </div>
                  <div className="grid gap-3">
                    <Label htmlFor="password" className="text-lg font-semibold flex items-center gap-2 text-white">
                      <Lock className="w-5 h-5" />
                      Senha
                    </Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="Digite sua senha"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-14 text-lg px-4 glass-card text-white placeholder:text-gray-400 transition-smooth focus:border-white/30"
                    />
                  </div>

                  {error && (
                    <div className="p-4 glass-card border-2 border-red-500/50 rounded-xl animate-slideInUp">
                      <p className="text-lg text-red-400 font-medium text-center">{error}</p>
                    </div>
                  )}

                  <Button
                    type="submit"
                    className="w-full h-16 text-xl font-semibold bg-white text-black hover:bg-gray-200 shadow-lg hover:shadow-xl transition-smooth hover-lift button-press"
                    disabled={isLoading}
                  >
                    {isLoading ? "Entrando..." : "Entrar"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
