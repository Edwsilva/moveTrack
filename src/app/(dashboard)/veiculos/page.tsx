import { createClient } from "@/lib/supabase-server";
import { VeiculosLista } from "./veiculos-lista";
import type { Veiculo, Usuario } from "@/lib/types";

interface VeiculoComMotorista extends Veiculo {
  motorista_nome: string | null;
  motorista_id: string | null;
}

async function getVeiculos(): Promise<{
  veiculos: VeiculoComMotorista[];
  total: number;
}> {
  const supabase = await createClient();

  const { data, count, error } = await supabase
    .from("veiculos")
    .select(
      `
      *,
      usuario_veiculo (
        usuario_id,
        inicio,
        fim,
        usuarios (
          id,
          nome
        )
      )
    `,
      { count: "exact" },
    )
    .order("nome", { ascending: true });

  if (error) {
    console.error("[veiculos] erro ao buscar:", error.message);
    return { veiculos: [], total: 0 };
  }

  console.log("[veiculos] totalss:", count, "dados:", data, { depth: null });
  const veiculos = (data ?? []).map((v) => {
    const vinculos = Array.isArray(v.usuario_veiculo) ? v.usuario_veiculo : [];

    // Ordena por inicio DESC e pega o mais recente que está ativo (fim = null)
    const vinculoAtivo = vinculos
      .sort(
        (a: { inicio: string }, b: { inicio: string }) =>
          new Date(b.inicio).getTime() - new Date(a.inicio).getTime(),
      )
      .find((uv: { fim: string | null }) => !uv.fim);

    const usuario = vinculoAtivo?.usuarios;

    return {
      id: v.id,
      placa: v.placa,
      nome: v.nome,
      modelo: v.modelo,
      ativo: v.ativo,
      created_at: v.created_at,
      motorista_nome: usuario?.nome ?? null,
      motorista_id: vinculoAtivo?.usuario_id ?? null,
    } as VeiculoComMotorista;
  });

  return { veiculos, total: count ?? 0 };
}

async function getMotoristas(): Promise<Usuario[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("usuarios")
    .select("*")
    .contains("perfis", ["motorista"])
    .eq("status", "ativo")
    .order("nome", { ascending: true });

  if (error) {
    console.error("[motoristas] erro ao buscar:", error.message);
    return [];
  }

  return (data as Usuario[]) ?? [];
}

export default async function VeiculosPage() {
  const [veiculosResult, motoristas] = await Promise.all([
    getVeiculos(),
    getMotoristas(),
  ]);

  return (
    <div className="max-w-5xl">
      <VeiculosLista
        veiculos={veiculosResult.veiculos}
        motoristas={motoristas}
        total={veiculosResult.total}
      />
    </div>
  );
}
