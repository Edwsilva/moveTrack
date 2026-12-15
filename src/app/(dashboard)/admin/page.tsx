import { createClient } from "@/lib/supabase-server";
import {
  Truck,
  Users,
  MapPin,
  Activity,
  CheckCircle2,
  Clock,
  TrendingUp,
  CalendarCheck,
  FileText,
  BarChart3,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";

async function getResumo() {
  const supabase = await createClient();

  const [
    { count: totalVeiculos },
    { count: veiculosAtivos },
    { count: totalUsuarios },
    { count: usuariosAtivos },
    { count: totalBases },
    { count: viagensHoje },
  ] = await Promise.all([
    supabase.from("veiculos").select("*", { count: "exact", head: true }),
    supabase
      .from("veiculos")
      .select("*", { count: "exact", head: true })
      .eq("ativo", true),
    supabase.from("usuarios").select("*", { count: "exact", head: true }),
    supabase
      .from("usuarios")
      .select("*", { count: "exact", head: true })
      .eq("status", "ativo"),
    supabase
      .from("bases")
      .select("*", { count: "exact", head: true })
      .eq("ativa", true),
    supabase
      .from("eventos_base")
      .select("*", { count: "exact", head: true })
      .gte(
        "entrada_at",
        new Date(new Date().setHours(0, 0, 0, 0)).toISOString(),
      ),
  ]);

  return {
    totalVeiculos: totalVeiculos ?? 0,
    veiculosAtivos: veiculosAtivos ?? 0,
    totalUsuarios: totalUsuarios ?? 0,
    usuariosAtivos: usuariosAtivos ?? 0,
    totalBases: totalBases ?? 0,
    viagensHoje: viagensHoje ?? 0,
  };
}

interface StatCardProps {
  label: string;
  value: number;
  color: "green" | "blue" | "orange" | "purple";
}

function StatCard({ label, value, color }: StatCardProps) {
  const colors = {
    green: "bg-emerald-50 text-emerald-700 border-emerald-100",
    blue: "bg-blue-50 text-blue-700 border-blue-100",
    orange: "bg-orange-50 text-orange-700 border-orange-100",
    purple: "bg-purple-50 text-purple-700 border-purple-100",
  };

  return (
    <div
      className={`rounded-lg border px-4 py-3 flex flex-col gap-1 ${colors[color]}`}
    >
      <span className="text-xs font-semibold uppercase tracking-wide opacity-70">
        {label}
      </span>
      <span className="text-3xl font-bold">{value}</span>
    </div>
  );
}

interface SectionCardProps {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  description: string;
  href?: string;
  children?: React.ReactNode;
}

function SectionCard({
  icon,
  iconBg,
  title,
  description,
  href,
  children,
}: SectionCardProps) {
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm space-y-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
          >
            {icon}
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
        </div>
        {href && (
          <Link
            href={href}
            className="flex shrink-0 items-center gap-1 text-sm text-muted-foreground hover:text-gray-900 transition-colors"
          >
            Ver tudo
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      {children}
    </div>
  );
}

interface DicaProps {
  icon: React.ReactNode;
  texto: string;
}

function Dica({ icon, texto }: DicaProps) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-gray-50 px-4 py-3 text-sm text-gray-600">
      <span className="shrink-0 text-muted-foreground">{icon}</span>
      {texto}
    </div>
  );
}

export default async function AdminPage() {
  const resumo = await getResumo();
  // console.log("Resumo do sistema:", resumo);

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Cabeçalho */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Painel Administrativo
        </h1>
        <p className="text-sm text-muted-foreground">
          Visão geral do sistema de rastreamento e gestão de entregas.
        </p>
      </div>

      {/* Resumo geral */}
      <SectionCard
        icon={<Activity className="h-6 w-6 text-white" />}
        iconBg="bg-gradient-to-br from-orange-500 to-orange-600"
        title="Resumo do Sistema"
        description="Situação atual de toda a operação"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard
            label="Veículos ativos"
            value={resumo.veiculosAtivos}
            color="green"
          />
          <StatCard
            label="Total de veículos"
            value={resumo.totalVeiculos}
            color="blue"
          />
          <StatCard
            label="Viagens hoje"
            value={resumo.viagensHoje}
            color="orange"
          />
          <StatCard
            label="Usuários ativos"
            value={resumo.usuariosAtivos}
            color="green"
          />
          <StatCard
            label="Total usuários"
            value={resumo.totalUsuarios}
            color="purple"
          />
          <StatCard
            label="Bases cadastradas"
            value={resumo.totalBases}
            color="blue"
          />
        </div>
      </SectionCard>

      {/* Veículos */}
      <SectionCard
        icon={<Truck className="h-6 w-6 text-white" />}
        iconBg="bg-gradient-to-br from-blue-500 to-blue-700"
        title="Veículos"
        description="Gerencie a frota de veículos da empresa"
        href="/veiculos"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="flex flex-col items-center gap-2 rounded-xl border bg-gray-50 py-5">
            <CheckCircle2 className="h-6 w-6 text-emerald-500" />
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Ativos
            </span>
            <span className="rounded-md bg-emerald-500 px-3 py-0.5 text-lg font-bold text-white">
              {resumo.veiculosAtivos}
            </span>
          </div>
          <div className="flex flex-col items-center gap-2 rounded-xl border bg-gray-50 py-5">
            <Activity className="h-6 w-6 text-cyan-500" />
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Em campo
            </span>
            <span className="rounded-md bg-cyan-500 px-3 py-0.5 text-lg font-bold text-white">
              {resumo.viagensHoje}
            </span>
          </div>
          <div className="flex flex-col items-center gap-2 rounded-xl border bg-gray-50 py-5">
            <MapPin className="h-6 w-6 text-orange-400" />
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Bases
            </span>
            <span className="rounded-md bg-orange-400 px-3 py-0.5 text-lg font-bold text-white">
              {resumo.totalBases}
            </span>
          </div>
        </div>
      </SectionCard>

      {/* Usuários */}
      <SectionCard
        icon={<Users className="h-6 w-6 text-white" />}
        iconBg="bg-gradient-to-br from-purple-500 to-purple-700"
        title="Usuários"
        description="Gerencie usuários, motoristas e seus perfis de acesso"
        href="/usuarios"
      >
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col items-center gap-2 rounded-xl border bg-gray-50 py-5">
            <CheckCircle2 className="h-6 w-6 text-emerald-500" />
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Ativos
            </span>
            <span className="rounded-md bg-emerald-500 px-3 py-0.5 text-lg font-bold text-white">
              {resumo.usuariosAtivos}
            </span>
          </div>
          <div className="flex flex-col items-center gap-2 rounded-xl border bg-gray-50 py-5">
            <Users className="h-6 w-6 text-purple-500" />
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Total
            </span>
            <span className="rounded-md bg-purple-500 px-3 py-0.5 text-lg font-bold text-white">
              {resumo.totalUsuarios}
            </span>
          </div>
        </div>
      </SectionCard>

      {/* Dicas */}
      <SectionCard
        icon={<TrendingUp className="h-6 w-6 text-white" />}
        iconBg="bg-gradient-to-br from-teal-500 to-teal-700"
        title="Dicas de Gestão"
        description="Boas práticas para manter a operação eficiente"
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <Dica
            icon={<Clock className="h-4 w-4" />}
            texto="Agende manutenções preventivas regularmente"
          />
          <Dica
            icon={<FileText className="h-4 w-4" />}
            texto="Mantenha a documentação dos veículos sempre atualizada"
          />
          <Dica
            icon={<BarChart3 className="h-4 w-4" />}
            texto="Monitore os relatórios de viagens diariamente"
          />
          <Dica
            icon={<CalendarCheck className="h-4 w-4" />}
            texto="Revise os vínculos motorista-veículo a cada turno"
          />
          <Dica
            icon={<MapPin className="h-4 w-4" />}
            texto="Mantenha as geocercas das bases sempre atualizadas"
          />
          <Dica
            icon={<CheckCircle2 className="h-4 w-4" />}
            texto="Confirme as saídas de campo no encerramento do dia"
          />
        </div>
      </SectionCard>
    </div>
  );
}
