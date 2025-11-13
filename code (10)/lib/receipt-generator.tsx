export type PaymentReceiptData = {
  clientName: string
  clientPhone: string
  installmentNumber: number
  paidAmount: number
  remainingAmount: number
  totalLoanAmount: number
  paidDate?: string
  loanInterestRate?: number
}

export type OverdueReceiptData = {
  clientName: string
  clientPhone: string
  totalOverdue: number
  overdueInstallments: number
  renewalInterestRate: number
  renewalAmount: number
  dueDate: string
}

export type RenewalReceiptData = {
  clientName: string
  clientPhone: string
  oldAmount: number
  interestRate: number
  interestAmount: number
  newAmount: number
  renewalDate: string
}

export type Receipt = {
  id: string
  type: "payment" | "overdue" | "renewal"
  client_id: string
  payment_id?: string
  loan_id: string
  data: PaymentReceiptData | OverdueReceiptData | RenewalReceiptData
  created_at: string
}

export function downloadHTML(html: string, filename: string) {
  const blob = new Blob([html], { type: "text/html" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `${filename}.html`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export async function shareReceipt(html: string, filename: string, clientPhone?: string) {
  // Tenta usar a Web Share API nativa do navegador (igual ao botão do iOS)
  if (navigator.share) {
    try {
      // Cria um blob e converte para arquivo
      const blob = new Blob([html], { type: "text/html" })
      const file = new File([blob], `${filename}.html`, { type: "text/html" })

      await navigator.share({
        title: filename,
        text: "Comprovante de pagamento",
        files: [file],
      })
      return true
    } catch (error) {
      // Se o usuário cancelar ou der erro, tenta fazer download
      if ((error as Error).name !== "AbortError") {
        downloadHTML(html, filename)
      }
      return false
    }
  } else {
    // Fallback: se não tiver Web Share API, baixa o arquivo
    downloadHTML(html, filename)
    alert("Comprovante baixado!")
    return false
  }
}

// Mantém a função de WhatsApp como opção alternativa
export function shareViaWhatsApp(message: string, phoneNumber: string) {
  const formattedPhone = phoneNumber.replace(/\D/g, "")
  const encodedMessage = encodeURIComponent(message)
  const whatsappUrl = `https://wa.me/55${formattedPhone}?text=${encodedMessage}`
  window.open(whatsappUrl, "_blank")
}

export function saveReceipt(receipt: Omit<Receipt, "id" | "created_at">) {
  const receipts = getReceipts()
  const newReceipt: Receipt = {
    ...receipt,
    id: `receipt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    created_at: new Date().toISOString(),
  }
  receipts.push(newReceipt)
  localStorage.setItem("receipts", JSON.stringify(receipts))
  return newReceipt
}

function getReceipts(): Receipt[] {
  if (typeof window === "undefined") return []
  const data = localStorage.getItem("receipts")
  return data ? JSON.parse(data) : []
}

export function getReceiptsByClientId(clientId: string): Receipt[] {
  const receipts = getReceipts()
  return receipts.filter((r) => r.client_id === clientId)
}

export function generatePaymentReceiptHTML(data: PaymentReceiptData) {
  const { clientName, installmentNumber, paidAmount, remainingAmount, paidDate } = data

  const formattedDate = paidDate
    ? new Date(paidDate).toLocaleDateString("pt-BR")
    : new Date().toLocaleDateString("pt-BR")
  const receiptId = `PAY${Date.now()}`

  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Comprovante de Pagamento - ${clientName}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    
    .container {
      max-width: 500px;
      width: 100%;
      background: rgba(255, 255, 255, 0.05);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 24px;
      padding: 40px 30px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
    }
    
    .logo {
      text-align: center;
      margin-bottom: 30px;
    }
    
    .logo-text {
      font-size: 32px;
      font-weight: 900;
      color: #fff;
      letter-spacing: 2px;
    }
    
    .logo-subtitle {
      font-size: 14px;
      color: rgba(255, 255, 255, 0.6);
      margin-top: 5px;
      letter-spacing: 4px;
    }
    
    .success-badge {
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: white;
      padding: 16px;
      border-radius: 16px;
      text-align: center;
      margin-bottom: 30px;
      animation: pulse 2s infinite;
    }
    
    @keyframes pulse {
      0%, 100% {
        transform: scale(1);
      }
      50% {
        transform: scale(1.02);
      }
    }
    
    .success-icon {
      font-size: 48px;
      margin-bottom: 8px;
    }
    
    .success-title {
      font-size: 24px;
      font-weight: bold;
      margin-bottom: 4px;
    }
    
    .success-subtitle {
      font-size: 14px;
      opacity: 0.9;
    }
    
    .details {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 16px;
      padding: 24px;
      margin-bottom: 24px;
    }
    
    .detail-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }
    
    .detail-row:last-child {
      border-bottom: none;
    }
    
    .detail-label {
      color: rgba(255, 255, 255, 0.6);
      font-size: 14px;
    }
    
    .detail-value {
      color: #fff;
      font-weight: 600;
      font-size: 16px;
      text-align: right;
    }
    
    .amount-highlight {
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      padding: 20px;
      border-radius: 12px;
      text-align: center;
      margin-bottom: 24px;
    }
    
    .amount-label {
      color: rgba(255, 255, 255, 0.9);
      font-size: 14px;
      margin-bottom: 8px;
    }
    
    .amount-value {
      color: #fff;
      font-size: 36px;
      font-weight: 900;
    }
    
    .footer {
      text-align: center;
      color: rgba(255, 255, 255, 0.5);
      font-size: 12px;
      margin-top: 24px;
      padding-top: 24px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
    }
    
    .id-code {
      font-family: monospace;
      font-size: 10px;
      margin-top: 8px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="logo">
      <div class="logo-text">JG</div>
      <div class="logo-subtitle">EMPRÉSTIMOS</div>
    </div>
    
    <div class="success-badge">
      <div class="success-icon">✓</div>
      <div class="success-title">Pagamento Confirmado</div>
      <div class="success-subtitle">Comprovante gerado com sucesso</div>
    </div>
    
    <div class="amount-highlight">
      <div class="amount-label">Valor Pago</div>
      <div class="amount-value">R$ ${paidAmount.toFixed(2)}</div>
    </div>
    
    <div class="details">
      <div class="detail-row">
        <span class="detail-label">Cliente</span>
        <span class="detail-value">${clientName}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Parcela</span>
        <span class="detail-value">#${installmentNumber}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Data</span>
        <span class="detail-value">${formattedDate}</span>
      </div>
      ${
        remainingAmount > 0
          ? `
      <div class="detail-row">
        <span class="detail-label">Restante</span>
        <span class="detail-value" style="color: #fbbf24;">R$ ${remainingAmount.toFixed(2)}</span>
      </div>
      `
          : ""
      }
    </div>
    
    <div class="footer">
      <div>Comprovante válido como recibo de pagamento</div>
      <div class="id-code">ID: ${receiptId}</div>
    </div>
  </div>
</body>
</html>
  `
}

export function generateOverdueReceiptHTML(data: OverdueReceiptData) {
  const { clientName, totalOverdue, overdueInstallments, renewalInterestRate, renewalAmount, dueDate } = data

  const formattedDueDate = new Date(dueDate).toLocaleDateString("pt-BR")
  const receiptId = `OVD${Date.now()}`
  const today = new Date()
  const dueDateObj = new Date(dueDate)
  const daysOverdue = Math.floor((today.getTime() - dueDateObj.getTime()) / (1000 * 60 * 60 * 24))

  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Aviso de Irregularidade - ${clientName}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    
    .container {
      max-width: 500px;
      width: 100%;
      background: rgba(255, 255, 255, 0.05);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 24px;
      padding: 40px 30px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
    }
    
    .logo {
      text-align: center;
      margin-bottom: 30px;
    }
    
    .logo-text {
      font-size: 32px;
      font-weight: 900;
      color: #fff;
      letter-spacing: 2px;
    }
    
    .logo-subtitle {
      font-size: 14px;
      color: rgba(255, 255, 255, 0.6);
      margin-top: 5px;
      letter-spacing: 4px;
    }
    
    .alert-badge {
      background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
      color: white;
      padding: 16px;
      border-radius: 16px;
      text-align: center;
      margin-bottom: 30px;
      animation: pulse 2s infinite;
    }
    
    @keyframes pulse {
      0%, 100% {
        transform: scale(1);
      }
      50% {
        transform: scale(1.02);
      }
    }
    
    .alert-icon {
      font-size: 48px;
      margin-bottom: 8px;
    }
    
    .alert-title {
      font-size: 24px;
      font-weight: bold;
      margin-bottom: 4px;
    }
    
    .alert-subtitle {
      font-size: 14px;
      opacity: 0.9;
    }
    
    .details {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 16px;
      padding: 24px;
      margin-bottom: 24px;
    }
    
    .detail-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }
    
    .detail-row:last-child {
      border-bottom: none;
    }
    
    .detail-label {
      color: rgba(255, 255, 255, 0.6);
      font-size: 14px;
    }
    
    .detail-value {
      color: #fff;
      font-weight: 600;
      font-size: 16px;
      text-align: right;
    }
    
    .amount-highlight {
      background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
      padding: 20px;
      border-radius: 12px;
      text-align: center;
      margin-bottom: 24px;
    }
    
    .amount-label {
      color: rgba(255, 255, 255, 0.9);
      font-size: 14px;
      margin-bottom: 8px;
    }
    
    .amount-value {
      color: #fff;
      font-size: 36px;
      font-weight: 900;
    }
    
    .warning-box {
      background: rgba(251, 191, 36, 0.1);
      border: 1px solid rgba(251, 191, 36, 0.3);
      border-radius: 12px;
      padding: 16px;
      margin-bottom: 24px;
    }
    
    .warning-text {
      color: #fbbf24;
      font-size: 14px;
      line-height: 1.6;
    }
    
    .footer {
      text-align: center;
      color: rgba(255, 255, 255, 0.5);
      font-size: 12px;
      margin-top: 24px;
      padding-top: 24px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
    }
    
    .id-code {
      font-family: monospace;
      font-size: 10px;
      margin-top: 8px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="logo">
      <div class="logo-text">JG</div>
      <div class="logo-subtitle">EMPRÉSTIMOS</div>
    </div>
    
    <div class="alert-badge">
      <div class="alert-icon">⚠</div>
      <div class="alert-title">Pagamento em Atraso</div>
      <div class="alert-subtitle">${daysOverdue} ${daysOverdue === 1 ? "dia" : "dias"} de atraso</div>
    </div>
    
    <div class="amount-highlight">
      <div class="amount-label">Valor Devido Atualmente</div>
      <div class="amount-value">R$ ${totalOverdue.toFixed(2)}</div>
    </div>
    
    <div class="details">
      <div class="detail-row">
        <span class="detail-label">Cliente</span>
        <span class="detail-value">${clientName}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Parcelas em Atraso</span>
        <span class="detail-value">${overdueInstallments}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Vencimento</span>
        <span class="detail-value">${formattedDueDate}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Dias em Atraso</span>
        <span class="detail-value" style="color: #ef4444;">${daysOverdue}</span>
      </div>
    </div>
    
    <div class="warning-box">
      <div class="warning-text">
        <strong>Aviso de Renovação:</strong><br>
        Caso não seja possível efetuar o pagamento, será aplicada uma taxa de juros de ${renewalInterestRate}% sobre o valor atual, 
        resultando em um novo total de <strong>R$ ${renewalAmount.toFixed(2)}</strong>.
      </div>
    </div>
    
    <div class="footer">
      <div>Mantenha seus pagamentos em dia</div>
      <div class="id-code">ID: ${receiptId}</div>
    </div>
  </div>
</body>
</html>
  `
}

export function generateRenewalReceiptHTML(data: {
  clientName: string
  clientPhone: string
  oldAmount: number
  interestRate: number
  interestAmount: number
  newAmount: number
  renewalDate: string
}) {
  const { clientName, oldAmount, interestRate, interestAmount, newAmount, renewalDate } = data

  const formattedDate = new Date(renewalDate).toLocaleDateString("pt-BR")
  const receiptId = `REN${Date.now()}`

  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Comprovante de Renovação - ${clientName}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    
    .container {
      max-width: 500px;
      width: 100%;
      background: rgba(255, 255, 255, 0.05);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 24px;
      padding: 40px 30px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
    }
    
    .logo {
      text-align: center;
      margin-bottom: 30px;
    }
    
    .logo-text {
      font-size: 32px;
      font-weight: 900;
      color: #fff;
      letter-spacing: 2px;
    }
    
    .logo-subtitle {
      font-size: 14px;
      color: rgba(255, 255, 255, 0.6);
      margin-top: 5px;
      letter-spacing: 4px;
    }
    
    .renewal-badge {
      background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
      color: white;
      padding: 16px;
      border-radius: 16px;
      text-align: center;
      margin-bottom: 30px;
      animation: pulse 2s infinite;
    }
    
    @keyframes pulse {
      0%, 100% {
        transform: scale(1);
      }
      50% {
        transform: scale(1.02);
      }
    }
    
    .renewal-icon {
      font-size: 48px;
      margin-bottom: 8px;
    }
    
    .renewal-title {
      font-size: 24px;
      font-weight: bold;
      margin-bottom: 4px;
    }
    
    .renewal-subtitle {
      font-size: 14px;
      opacity: 0.9;
    }
    
    .details {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 16px;
      padding: 24px;
      margin-bottom: 24px;
    }
    
    .detail-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }
    
    .detail-row:last-child {
      border-bottom: none;
    }
    
    .detail-label {
      color: rgba(255, 255, 255, 0.6);
      font-size: 14px;
    }
    
    .detail-value {
      color: #fff;
      font-weight: 600;
      font-size: 16px;
      text-align: right;
    }
    
    .calculation-box {
      background: rgba(139, 92, 246, 0.1);
      border: 1px solid rgba(139, 92, 246, 0.3);
      border-radius: 12px;
      padding: 20px;
      margin-bottom: 24px;
    }
    
    .calc-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 12px;
      font-size: 16px;
    }
    
    .calc-label {
      color: rgba(255, 255, 255, 0.8);
    }
    
    .calc-value {
      color: #fff;
      font-weight: 600;
    }
    
    .calc-total {
      border-top: 2px solid rgba(139, 92, 246, 0.5);
      padding-top: 12px;
      margin-top: 12px;
      font-size: 20px;
      font-weight: bold;
    }
    
    .amount-highlight {
      background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
      padding: 20px;
      border-radius: 12px;
      text-align: center;
      margin-bottom: 24px;
    }
    
    .amount-label {
      color: rgba(255, 255, 255, 0.9);
      font-size: 14px;
      margin-bottom: 8px;
    }
    
    .amount-value {
      color: #fff;
      font-size: 36px;
      font-weight: 900;
    }
    
    .footer {
      text-align: center;
      color: rgba(255, 255, 255, 0.5);
      font-size: 12px;
      margin-top: 24px;
      padding-top: 24px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
    }
    
    .id-code {
      font-family: monospace;
      font-size: 10px;
      margin-top: 8px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="logo">
      <div class="logo-text">JG</div>
      <div class="logo-subtitle">EMPRÉSTIMOS</div>
    </div>
    
    <div class="renewal-badge">
      <div class="renewal-icon">🔄</div>
      <div class="renewal-title">Cartão Renovado</div>
      <div class="renewal-subtitle">Novo acordo registrado</div>
    </div>
    
    <div class="calculation-box">
      <div class="calc-row">
        <span class="calc-label">Valor anterior</span>
        <span class="calc-value">R$ ${oldAmount.toFixed(2)}</span>
      </div>
      <div class="calc-row">
        <span class="calc-label">Juros aplicados (${interestRate}%)</span>
        <span class="calc-value" style="color: #fbbf24;">+ R$ ${interestAmount.toFixed(2)}</span>
      </div>
      <div class="calc-row calc-total">
        <span class="calc-label">Novo valor total</span>
        <span class="calc-value" style="color: #10b981;">R$ ${newAmount.toFixed(2)}</span>
      </div>
    </div>
    
    <div class="details">
      <div class="detail-row">
        <span class="detail-label">Cliente</span>
        <span class="detail-value">${clientName}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Data da Renovação</span>
        <span class="detail-value">${formattedDate}</span>
      </div>
    </div>
    
    <div class="amount-highlight">
      <div class="amount-label">Seu cartão agora é de</div>
      <div class="amount-value">R$ ${newAmount.toFixed(2)}</div>
    </div>
    
    <div class="footer">
      <div>Comprovante de renovação de empréstimo</div>
      <div class="id-code">ID: ${receiptId}</div>
    </div>
  </div>
</body>
</html>
  `
}
