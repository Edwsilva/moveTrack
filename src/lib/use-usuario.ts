"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase"
import { useAuth } from "@/components/auth-context"
import type { Usuario } from "@/lib/types"

export function useUsuario() {
  const { user, loading: authLoading } = useAuth()
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    if (authLoading) return

    let cancelled = false

    async function fetchUsuario() {
      if (!user) {
        if (!cancelled) {
          setUsuario(null)
          setLoading(false)
        }
        return
      }

      const { data } = await supabase
        .from("usuarios")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle()

      if (!cancelled) {
        setUsuario(data)
        setLoading(false)
      }
    }

    fetchUsuario()

    return () => {
      cancelled = true
    }
  }, [user, authLoading, supabase])

  return { usuario, loading }
}
