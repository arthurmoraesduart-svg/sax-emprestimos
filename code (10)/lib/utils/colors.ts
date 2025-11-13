// Gera uma cor consistente baseada no nome do cliente
export function getClientColor(clientId: string, name: string): string {
  const colors = [
    { bg: "from-blue-500 to-blue-600", text: "text-blue-600", border: "border-blue-300" },
    { bg: "from-purple-500 to-purple-600", text: "text-purple-600", border: "border-purple-300" },
    { bg: "from-green-500 to-green-600", text: "text-green-600", border: "border-green-300" },
    { bg: "from-orange-500 to-orange-600", text: "text-orange-600", border: "border-orange-300" },
    { bg: "from-pink-500 to-pink-600", text: "text-pink-600", border: "border-pink-300" },
    { bg: "from-cyan-500 to-cyan-600", text: "text-cyan-600", border: "border-cyan-300" },
    { bg: "from-red-500 to-red-600", text: "text-red-600", border: "border-red-300" },
    { bg: "from-indigo-500 to-indigo-600", text: "text-indigo-600", border: "border-indigo-300" },
  ]

  // Usa o clientId para garantir consistência
  const hash = clientId.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return colors[hash % colors.length].bg
}

export function getClientTextColor(clientId: string): string {
  const colors = [
    "text-blue-600",
    "text-purple-600",
    "text-green-600",
    "text-orange-600",
    "text-pink-600",
    "text-cyan-600",
    "text-red-600",
    "text-indigo-600",
  ]

  const hash = clientId.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return colors[hash % colors.length]
}

export function getClientBorderColor(clientId: string): string {
  const colors = [
    "border-blue-300",
    "border-purple-300",
    "border-green-300",
    "border-orange-300",
    "border-pink-300",
    "border-cyan-300",
    "border-red-300",
    "border-indigo-300",
  ]

  const hash = clientId.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return colors[hash % colors.length]
}

// Gera um identificador curto único (últimos 4 dígitos do ID)
export function getClientShortId(clientId: string): string {
  return clientId.slice(-4).toUpperCase()
}
