import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function DashboardPage() {
  const cookieStore = await cookies()

  // Cliente de Supabase compatible con Next.js 15
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // El middleware gestionará las cookies si esto falla en un Server Component
          }
        },
      },
    }
  )

  // 1. Obtener usuario del Auth
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  // 2. Obtener Perfil + Empresa (usando el esquema relacional que me pasaste)
  // Nota: Hacemos un join con 'miembros_empresa' y 'empresas'
  const { data: perfil } = await supabase
    .from('perfiles')
    .select(`
      nombre_completo,
      miembros_empresa (
        rol,
        empresas (
          id,
          nombre,
          slug
        )
      )
    `)
    .eq('id', user.id)
    .single()

  // Extraemos la primera empresa si existe
  const relacionEmpresa = perfil?.miembros_empresa?.[0]
  const empresa = relacionEmpresa?.empresas
  const rol = relacionEmpresa?.rol

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-5xl mx-auto">
        <header className="mb-8 flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-black text-slate-900">
              Bienvenido, {perfil?.nombre_completo || user.email?.split('@')[0]}
            </h1>
            <p className="text-slate-500 mt-1">Gestión de operaciones y tareas</p>
          </div>
          
          <div className="text-right">
            {empresa ? (
              <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-bold">
                🏢 {empresa.nombre} ({rol})
              </span>
            ) : (
              <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-sm font-bold">
                ⚠️ Sin Empresa
              </span>
            )}
          </div>
        </header>

        {/* Sección de Alerta si no hay empresa */}
        {!empresa && (
          <div className="bg-white border-2 border-dashed border-amber-200 p-8 rounded-2xl text-center mb-8">
            <h2 className="text-xl font-bold text-slate-800 mb-2">Configuración inicial requerida</h2>
            <p className="text-slate-600 mb-6">Parece que no estás vinculado a ninguna empresa en el sistema.</p>
            <Link 
              href="/dashboard/setup" 
              className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-xl transition-all"
            >
              Crear o Vincular Empresa
            </Link>
          </div>
        )}

        {/* Grid de Dashboard (Solo se muestra con datos reales si hay empresa) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-slate-400 text-sm font-bold uppercase tracking-wider">Tareas Activas</h3>
            <p className="text-4xl font-black text-slate-900 mt-2">0</p>
            <div className="mt-4 text-xs text-blue-600 font-bold">Ver listado →</div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-slate-400 text-sm font-bold uppercase tracking-wider">Sectores</h3>
            <p className="text-4xl font-black text-slate-900 mt-2">0</p>
            <div className="mt-4 text-xs text-blue-600 font-bold">Gestionar →</div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-slate-400 text-sm font-bold uppercase tracking-wider">Anuncios</h3>
            <p className="text-4xl font-black text-slate-900 mt-2">0</p>
            <div className="mt-4 text-xs text-blue-600 font-bold">Ir al tablón →</div>
          </div>
        </div>
      </div>
    </div>
  )
}