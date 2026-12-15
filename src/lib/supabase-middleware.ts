import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const publicAuthRoutes = [
    "/auth/login",
    "/auth/forgot-password",
    "/auth/callback",
    "/auth/update-password",
  ]
  const redirectAuthenticatedRoutes = ["/auth/login", "/auth/forgot-password"]
  const pathname = request.nextUrl.pathname

  if (user) {
    const { data: perfil } = await supabase
      .from("usuarios")
      .select("status, senha_temporaria")
      .eq("user_id", user.id)
      .maybeSingle()

    if (perfil?.status === "inativo") {
      const url = request.nextUrl.clone()
      url.pathname = "/auth/login"
      url.searchParams.set("motivo", "inativo")

      const resposta = NextResponse.redirect(url)
      request.cookies
        .getAll()
        .filter(({ name }) => name.startsWith("sb-"))
        .forEach(({ name }) => resposta.cookies.delete(name))

      return resposta
    }

    const caminhoLivre = ["/auth/update-password", "/auth/callback"]

    if (perfil?.senha_temporaria && !caminhoLivre.includes(pathname)) {
      const url = request.nextUrl.clone()
      url.pathname = "/auth/update-password"
      url.searchParams.set("obrigatoria", "1")

      return NextResponse.redirect(url)
    }
  }

  if (!user && !publicAuthRoutes.includes(pathname)) {
    const url = request.nextUrl.clone()
    url.pathname = "/auth/login"
    return NextResponse.redirect(url)
  }

  if (user && redirectAuthenticatedRoutes.includes(pathname)) {
    const url = request.nextUrl.clone()
    url.pathname = "/"
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
