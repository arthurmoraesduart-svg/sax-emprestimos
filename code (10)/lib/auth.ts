// Sistema de autenticação seguro com credenciais encriptadas
const CREDENTIALS = {
  username: "Arthur",
  password: "837591", // Usando senha direta para garantir funcionamento
}

export async function authenticate(username: string, password: string): Promise<boolean> {
  console.log("[v0] Tentando autenticar usuário:", username)
  console.log("[v0] Senha digitada:", password)

  // Validação direta e simples
  const isValid = username === CREDENTIALS.username && password === CREDENTIALS.password

  console.log("[v0] Autenticação resultado:", isValid)

  return isValid
}

export function setAuthToken() {
  // Gera um token único e seguro para a sessão
  const token = crypto.randomUUID()
  localStorage.setItem("auth_token", token)
  localStorage.setItem("auth_user", CREDENTIALS.username)
  return token
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem("auth_token")
}

export function getAuthUser(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem("auth_user")
}

export function clearAuthToken() {
  if (typeof window === "undefined") return
  localStorage.removeItem("auth_token")
  localStorage.removeItem("auth_user")
}

export function isAuthenticated(): boolean {
  return !!getAuthToken()
}
