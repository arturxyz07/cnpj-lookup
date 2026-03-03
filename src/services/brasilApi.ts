export interface Cnae {
  codigo: number
  descricao: string
}

export interface Socio {
  nome_socio: string
  qualificacao_socio: string
  faixa_etaria: string | null
  data_entrada_sociedade: string | null
}

export interface RegimeTributarioItem {
  ano: number
  forma_de_tributacao: string
  quantidade_de_escrituracoes: number
}

export interface CnpjResponse {
  uf: string
  cep: string
  qsa: Socio[]
  cnpj: string
  porte: string | null
  bairro: string
  numero: string
  municipio: string
  logradouro: string
  cnae_fiscal: number
  razao_social: string
  nome_fantasia: string | null
  capital_social: number
  ddd_telefone_1: string | null
  ddd_telefone_2: string | null
  cnaes_secundarios: Cnae[]
  natureza_juridica: string
  regime_tributario: RegimeTributarioItem[]
  situacao_cadastral: number
  descricao_situacao_cadastral: string
  descricao_identificador_matriz_filial: string
  cnae_fiscal_descricao: string
  data_inicio_atividade: string
}

export interface RequestDebugInfo {
  startedAt: string | null
  finishedAt: string | null
  durationMs: number | null
  status: 'idle' | 'loading' | 'success' | 'error'
  httpStatus: number | null
  url: string | null
  errorMessage: string | null
}

export async function fetchCnpj(
  rawCnpj: string,
  signal?: AbortSignal,
): Promise<{ data: CnpjResponse; debug: RequestDebugInfo }> {
  const startedAt = new Date()
  const cleanCnpj = rawCnpj.replace(/\D/g, '')

  if (cleanCnpj.length !== 14) {
    const finishedAt = new Date()
    return Promise.reject({
      debug: {
        startedAt: startedAt.toISOString(),
        finishedAt: finishedAt.toISOString(),
        durationMs: finishedAt.getTime() - startedAt.getTime(),
        status: 'error',
        httpStatus: null,
        url: null,
        errorMessage: 'CNPJ inválido. Use exatamente 14 dígitos.',
      } satisfies RequestDebugInfo,
      message: 'CNPJ inválido. Use exatamente 14 dígitos.',
    })
  }

  const url = `https://brasilapi.com.br/api/cnpj/v1/${cleanCnpj}`

  try {
    const response = await fetch(url, { signal })
    const finishedAt = new Date()

    if (!response.ok) {
      const text = await response.text().catch(() => '')
      const errorMessage =
        response.status === 404
          ? 'CNPJ não encontrado na BrasilAPI.'
          : `Erro da API (${response.status}): ${text || 'sem corpo de resposta'}.`

      const debug: RequestDebugInfo = {
        startedAt: startedAt.toISOString(),
        finishedAt: finishedAt.toISOString(),
        durationMs: finishedAt.getTime() - startedAt.getTime(),
        status: 'error',
        httpStatus: response.status,
        url,
        errorMessage,
      }

      throw Object.assign(new Error(errorMessage), { debug })
    }

    const json = (await response.json()) as CnpjResponse

    const debug: RequestDebugInfo = {
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      durationMs: finishedAt.getTime() - startedAt.getTime(),
      status: 'success',
      httpStatus: response.status,
      url,
      errorMessage: null,
    }

    return { data: json, debug }
  } catch (error) {
    const finishedAt = new Date()
    const baseDebug: RequestDebugInfo = {
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      durationMs: finishedAt.getTime() - startedAt.getTime(),
      status: 'error',
      httpStatus: null,
      url,
      errorMessage:
        error instanceof Error ? error.message : 'Erro inesperado ao consultar a BrasilAPI.',
    }

    if (typeof error === 'object' && error && 'debug' in error) {
      const e = error as { debug?: RequestDebugInfo; message?: string }
      throw Object.assign(new Error(e.message ?? baseDebug.errorMessage ?? 'Erro na consulta.'), {
        debug: e.debug ?? baseDebug,
      })
    }

    throw Object.assign(
      new Error(baseDebug.errorMessage ?? 'Erro inesperado ao consultar a BrasilAPI.'),
      {
        debug: baseDebug,
      },
    )
  }
}

