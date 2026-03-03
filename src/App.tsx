import { useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Network, Search } from 'lucide-react'
import type { CnpjResponse, RequestDebugInfo } from './services/brasilApi'
import { fetchCnpj } from './services/brasilApi'

const EMPTY_DEBUG: RequestDebugInfo = {
  startedAt: null,
  finishedAt: null,
  durationMs: null,
  status: 'idle',
  httpStatus: null,
  url: null,
  errorMessage: null,
}

function formatCnpjMask(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 14)
  if (digits.length <= 2) return digits
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`
  if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`
  if (digits.length <= 12) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`
  }
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12, 14)}`
}

function App() {
  const [cnpjInput, setCnpjInput] = useState('')
  const [data, setData] = useState<CnpjResponse | null>(null)
  const [debugInfo, setDebugInfo] = useState<RequestDebugInfo>(EMPTY_DEBUG)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const numericCnpj = useMemo(
    () => cnpjInput.replace(/\D/g, ''),
    [cnpjInput],
  )
  const isValidLength = numericCnpj.length === 14

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()

    if (!isValidLength) {
      setError('Informe um CNPJ com 14 dígitos (apenas números).')
      setDebugInfo({
        ...EMPTY_DEBUG,
        status: 'error',
        errorMessage: 'Validação local falhou.',
      })
      setData(null)
      return
    }

    setIsLoading(true)
    setError(null)
    setDebugInfo({
      ...EMPTY_DEBUG,
      status: 'loading',
      startedAt: new Date().toISOString(),
    })

    try {
      const { data: responseData, debug } = await fetchCnpj(cnpjInput)
      setData(responseData)
      setDebugInfo(debug)
    } catch (err) {
      const anyError = err as { message?: string; debug?: RequestDebugInfo }
      setData(null)
      setError(
        anyError.message ??
          'Não foi possível consultar o CNPJ. Tente novamente em instantes.',
      )
      setDebugInfo(anyError.debug ?? { ...EMPTY_DEBUG, status: 'error' })
    } finally {
      setIsLoading(false)
    }
  }

  const { label: statusLabel, className: statusClassName } = useMemo(() => {
    if (isLoading || debugInfo.status === 'loading') {
      return {
        label: 'Consultando BrasilAPI…',
        className: 'status',
      }
    }
    if (error) {
      return {
        label: error,
        className: 'status status--error',
      }
    }
    if (data && debugInfo.status === 'success') {
      return {
        label: `Sucesso (HTTP ${debugInfo.httpStatus ?? 200})`,
        className: 'status status--success',
      }
    }
    return {
      label: 'Informe um CNPJ de 14 dígitos e clique em Consultar.',
      className: 'status',
    }
  }, [isLoading, debugInfo, error, data])

  return (
    <div className="page">
      <div className="card">
        <div className="header">
          <div className="header-icon">
            <Network size={18} />
          </div>
          <div>
            <div className="header-title">CNPJ Lookup</div>
            <div className="header-subtitle">
              Consulta simples usando BrasilAPI.
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <label htmlFor="cnpj">CNPJ</label>
          <input
            id="cnpj"
            className={`input ${!isValidLength && cnpjInput ? 'input--invalid' : ''}`}
            placeholder="00.000.000/0000-00"
            value={cnpjInput}
            onChange={(event) => setCnpjInput(formatCnpjMask(event.target.value))}
            inputMode="numeric"
          />
          <div className="hint">
            Apenas números. O campo aceita 14 dígitos.
          </div>

          <div className="row">
            <div style={{ flex: 1 }} />
            <button
              type="submit"
              className="button"
              disabled={!isValidLength || isLoading}
            >
              <Search size={16} />
              {isLoading ? 'Consultando…' : 'Consultar'}
            </button>
          </div>
        </form>

        <div className={statusClassName}>
          {debugInfo.status === 'success' && !error ? (
            <CheckCircle2 size={14} />
          ) : error || debugInfo.status === 'error' ? (
            <AlertCircle size={14} />
          ) : null}
          <span>{statusLabel}</span>
        </div>

        <hr />

        <div>
          <div className="section-title">Resultado</div>
          {!data ? (
            <div className="result-muted">
              Nenhum resultado ainda. Faça uma consulta para visualizar as
              informações do CNPJ.
            </div>
          ) : (
            <div className="result">
              <div className="result-row">
                <div className="result-label">CNPJ</div>
                <div className="result-value">{data.cnpj}</div>
              </div>

              <div className="result-row">
                <div className="result-label">Razão social</div>
                <div className="result-value">{data.razao_social}</div>
              </div>

              <div className="result-row">
                <div className="result-label">Nome fantasia</div>
                <div className="result-value">
                  {data.nome_fantasia || 'Não informado'}
                </div>
              </div>

              <div className="result-row">
                <div className="result-label">Situação cadastral</div>
                <div className="result-value">
                  {data.descricao_situacao_cadastral}
                </div>
              </div>

              <div className="result-row">
                <div className="result-label">Endereço</div>
                <div className="result-value">
                  {data.logradouro}, {data.numero} - {data.bairro}
                </div>
                <div className="result-muted">
                  {data.municipio} / {data.uf} · CEP {data.cep}
                </div>
              </div>

              <div className="result-row">
                <div className="result-label">CNAE principal</div>
                <div className="result-value">
                  {data.cnae_fiscal_descricao} ({data.cnae_fiscal})
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default App
