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
      let errorMessage: string

      switch (response.status) {
        case 400:
          errorMessage =
            'Requisição inválida para a BrasilAPI. Verifique se o CNPJ está correto e tente novamente.'
          break
        case 404:
          errorMessage = 'CNPJ não encontrado na BrasilAPI.'
          break
        case 422:
          errorMessage =
            'A BrasilAPI considerou os dados inválidos (HTTP 422). Confirme o CNPJ e tente novamente.'
          break
        case 429:
          errorMessage =
            'Muitas consultas em pouco tempo (HTTP 429). Aguarde alguns segundos e tente novamente.'
          break
        default:
          if (response.status >= 500 && response.status <= 599) {
            errorMessage =
              'A BrasilAPI está com instabilidade (erro 5xx). Tente novamente em instantes.'
          } else {
            errorMessage = `Erro ao consultar a BrasilAPI (HTTP ${response.status}). Tente novamente em instantes.`
          }
          if (text) {
            errorMessage += ' Detalhes técnicos foram retornados pela API, mas não são necessários para o uso da tela.'
          }
          break
      }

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
    let friendlyMessage =
      'Erro inesperado ao consultar a BrasilAPI. Tente novamente em instantes.'

    if (error instanceof TypeError || (error instanceof Error && /Failed to fetch/i.test(error.message))) {
      friendlyMessage =
        'Erro de rede ao consultar a BrasilAPI. Verifique sua conexão com a internet ou tente novamente em alguns segundos.'
    } else if (error instanceof Error && error.message) {
      friendlyMessage = error.message
    }

    const baseDebug: RequestDebugInfo = {
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      durationMs: finishedAt.getTime() - startedAt.getTime(),
      status: 'error',
      httpStatus: null,
      url,
      errorMessage: friendlyMessage,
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

