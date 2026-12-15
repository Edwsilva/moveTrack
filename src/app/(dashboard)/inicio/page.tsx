import Link from "next/link";
import { ClipboardList, ArrowRight, CalendarClock } from "lucide-react";
import { createClient } from "@/lib/supabase-server";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PedidosChart } from "./_components/pedidos-chart";
import type { Pedido, StatusPedido } from "@/lib/types";

const STATUS_CONFIG: Record<StatusPedido, { label: string; color: string }> = {
  novo: { label: "Novo", color: "var(--chart-novo)" },
  em_andamento: { label: "Em Andamento", color: "var(--chart-em-andamento)" },
  finalizado: { label: "Finalizado", color: "var(--chart-finalizado)" },
  agendado: { label: "Agendado", color: "var(--chart-agendado)" },
  cancelado: { label: "Cancelado", color: "var(--chart-cancelado, #ef4444)" },
};

// TODO: remover mock e descomentar query real
const PEDIDOS_MOCK: Pedido[] = [
  { id: "1", status: "novo", created_at: new Date().toISOString() },
  { id: "2", status: "novo", created_at: new Date().toISOString() },
  { id: "3", status: "novo", created_at: new Date().toISOString() },
  { id: "4", status: "novo", created_at: new Date().toISOString() },
  { id: "5", status: "novo", created_at: new Date().toISOString() },
  { id: "6", status: "novo", created_at: new Date().toISOString() },
  { id: "7", status: "novo", created_at: new Date().toISOString() },
  { id: "8", status: "novo", created_at: new Date().toISOString() },
  { id: "9", status: "novo", created_at: new Date().toISOString() },
  { id: "10", status: "novo", created_at: new Date().toISOString() },
  { id: "11", status: "em_andamento", created_at: new Date().toISOString() },
  { id: "12", status: "em_andamento", created_at: new Date().toISOString() },
  { id: "13", status: "em_andamento", created_at: new Date().toISOString() },
  { id: "14", status: "finalizado", created_at: new Date().toISOString() },
  { id: "15", status: "finalizado", created_at: new Date().toISOString() },
  { id: "16", status: "finalizado", created_at: new Date().toISOString() },
  { id: "17", status: "finalizado", created_at: new Date().toISOString() },
  { id: "18", status: "finalizado", created_at: new Date().toISOString() },
  { id: "19", status: "finalizado", created_at: new Date().toISOString() },
  { id: "20", status: "finalizado", created_at: new Date().toISOString() },
  { id: "21", status: "agendado", created_at: new Date().toISOString() },
];

async function getPedidosHoje(): Promise<Pedido[]> {
  return PEDIDOS_MOCK;

  // Query real — descomentar quando o banco estiver pronto:
  // const supabase = await createClient()
  // const hoje = new Date()
  // hoje.setHours(0, 0, 0, 0)
  // const amanha = new Date(hoje)
  // amanha.setDate(amanha.getDate() + 1)
  // const { data, error } = await supabase
  //   .from("pedidos")
  //   .select("id, status, created_at")
  //   .gte("created_at", hoje.toISOString())
  //   .lt("created_at", amanha.toISOString())
  // if (error) return []
  // return (data ?? []) as Pedido[]
}

async function getNomeUsuario(): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data?.user;

  if (!user) return "Usuário";

  const fullName: string =
    user.user_metadata?.full_name ??
    user.user_metadata?.name ??
    user.email?.split("@")[0] ??
    "Usuário";

  return fullName.toUpperCase();
}

function buildChartData(pedidos: Pedido[]) {
  const contagem: Record<StatusPedido, number> = {
    novo: 0,
    em_andamento: 0,
    finalizado: 0,
    agendado: 0,
    cancelado: 0,
  };

  for (const pedido of pedidos) {
    if (pedido.status in contagem) {
      contagem[pedido.status]++;
    }
  }

  return (Object.entries(contagem) as [StatusPedido, number][])
    .filter(([, value]) => value > 0)
    .map(([key, value]) => ({
      key,
      label: STATUS_CONFIG[key].label,
      value,
      color: STATUS_CONFIG[key].color,
    }));
}

export default async function InicioPage() {
  const [pedidos, nomeUsuario] = await Promise.all([
    getPedidosHoje(),
    getNomeUsuario(),
  ]);

  const totalHoje = pedidos.length;
  const pedidosNovos = pedidos.filter((p) => p.status === "novo").length;
  const percentualNovos =
    totalHoje > 0 ? ((pedidosNovos / totalHoje) * 100).toFixed(1) : "0";
  const chartData = buildChartData(pedidos);

  return (
    <div className="space-y-6">
      {/* Saudação */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <h1 className="break-words text-2xl font-bold">
          Bem-vindo(a), {nomeUsuario}! 👋
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Gerencie seus Abastecimentos de forma inteligente
        </p>
      </div>

      {/* Visão Geral */}
      <div>
        <h2 className="text-lg font-semibold">Visão Geral</h2>
        <p className="text-sm text-muted-foreground">
          Acompanhe seus dados em tempo real
        </p>
      </div>

      {/* Card de pedidos */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ClipboardList className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <CardTitle className="line-clamp-2 text-base">
                Status Pedidos - {totalHoje} Pedido{totalHoje !== 1 ? "s" : ""}{" "}
                para hoje
              </CardTitle>
              <CardDescription className="text-xs">Visão geral dos pedidos de hoje</CardDescription>
            </div>
          </div>

          {pedidosNovos > 0 && (
            <CardAction>
              <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-primary px-2.5 py-0.5 text-xs font-medium text-primary">
                <CalendarClock className="h-3 w-3" />
                {pedidosNovos} ({percentualNovos}%)
              </div>
            </CardAction>
          )}
        </CardHeader>

        <CardContent className="flex flex-col items-center gap-2 pb-4 pt-0">
          {chartData.length > 0 ? (
            <PedidosChart data={chartData} />
          ) : (
            <p className="py-8 text-sm text-muted-foreground">
              Nenhum pedido registrado hoje.
            </p>
          )}

          <Button asChild className="w-full max-w-xs">
            <Link href="/pedidos">
              Ver Pedidos
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
