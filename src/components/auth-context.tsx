"use client"

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import type { User } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase"

interface AuthContextType {
  user: User | null
  loading: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [supabase])

  const signOut = async () => {
    console.log("[auth] Iniciando logout...")
    
    // Remove localização antes de fazer logout
    if (user) {
      console.log("[auth] User ID:", user.id)
      
      const { data: usuario } = await supabase
        .from("usuarios")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle()

      console.log("[auth] Usuario encontrado:", usuario)

      if (usuario) {
        // Deleta localização pelo usuario_id
        console.log("[auth] Deletando localizacao do usuario:", usuario.id)
        const { error } = await supabase
          .from("localizacoes")
          .delete()
          .eq("usuario_id", usuario.id)
        
        console.log("[auth] Resultado delete:", error ? "Erro: " + error.message : "Sucesso")
      } else {
        console.log("[auth] Usuario nao encontrado na tabela usuarios")
      }
    } else {
      console.log("[auth] Nenhum user logado")
    }

    console.log("[auth] Chamando signOut do Supabase...")
    await supabase.auth.signOut()
    console.log("[auth] Logout concluido")
  }

  return (
    <AuthContext.Provider value={{ user, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
