// hooks/useCepSearch.ts
import { useState, useCallback, useRef } from 'react'
import { toast } from 'sonner'

interface CepData {
  endereco: string
  numero: string
  complemento: string
  latitude: string
  longitude: string
}

export function useCepSearch() {
  const [buscando, setBuscando] = useState(false)
  const abortControllerRef = useRef<AbortController | null>(null)

  const buscarCep = useCallback(async (cep: string): Promise<CepData | null> => {
    const cleaned = cep.replace(/\D/g, '')
    if (!cleaned || cleaned.length !== 8) return null

    // Cancela requisição anterior
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    abortControllerRef.current = new AbortController()
    setBuscando(true)

    try {
      const response = await fetch(
        `https://cep.awesomeapi.com.br/json/${cleaned}`,
        { signal: abortControllerRef.current.signal }
      )

      if (!response.ok) {
        if (response.status === 404) {
          toast.error('CEP não encontrado')
          return null
        }
        throw new Error('Erro na busca do CEP')
      }

      const data = await response.json()
      console.log('Dados do CEP:', data) // Log para depuração
      // Validação dos dados recebidos
      if (!data.address || !data.city || !data.state) {
        toast.error('Dados do CEP incompletos')
        return null
      }

      return {
        endereco: `${data.address}, ${data.district || ''} - ${data.city}/${data.state}`,
        numero: '',
        complemento: '',
        latitude: data.lat ? String(data.lat) : '',
        longitude: data.lng ? String(data.lng) : '',
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return null // Requisição cancelada
      }
      toast.error('Erro ao buscar CEP')
      return null
    } finally {
      setBuscando(false)
    }
  }, [])

  return { buscarCep, buscando }
}