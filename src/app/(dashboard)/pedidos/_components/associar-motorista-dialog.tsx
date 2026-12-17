"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, UserPlus } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  associarMotoristaSchema,
  type AssociarMotoristaInput,
} from "../_domain/pedido.atribuicao";
import type { OpcoesNovoPedido } from "../_domain/pedido.types";
import { useAssociarMotorista } from "../_hooks/use-associar-motorista";
import { CampoFormulario, erroId } from "./campo-formulario";

interface PedidoAssociar {
  id: string;
  numero: string;
  cliente: string;
}

interface AssociarMotoristaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pedido: PedidoAssociar;
  opcoes: OpcoesNovoPedido;
  onAssociado: () => void;
}

interface AssociarMotoristaFormProps {
  pedido: PedidoAssociar;
  opcoes: OpcoesNovoPedido;
  onCancelar: () => void;
  onAssociado: () => void;
}

function ariaErro(id: string, erro: string | undefined) {
  return {
    "aria-invalid": Boolean(erro),
    "aria-describedby": erro ? erroId(id) : undefined,
  };
}

function AssociarMotoristaForm({
  pedido,
  opcoes,
  onCancelar,
  onAssociado,
}: AssociarMotoristaFormProps) {
  const { associarMotorista, salvando } = useAssociarMotorista();
  const { control, handleSubmit, formState } = useForm<AssociarMotoristaInput>({
    resolver: zodResolver(associarMotoristaSchema),
  });
  const { errors } = formState;
  const idMotorista = `associar-motorista-${pedido.id}`;
  const idVeiculo = `associar-veiculo-${pedido.id}`;
  const semMotorista = opcoes.motoristas.length === 0;
  const semVeiculo = opcoes.veiculos.length === 0;

  async function onSubmit(input: AssociarMotoristaInput) {
    const associado = await associarMotorista(pedido.id, input);
    if (!associado) return;
    onAssociado();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
        Ao associar um motorista, o pedido{" "}
        <span className="font-medium text-foreground">#{pedido.numero}</span>{" "}
        passa para{" "}
        <span className="font-medium text-foreground">Em Andamento</span>.
      </p>

      <div className="grid gap-3">
        <CampoFormulario
          id={idMotorista}
          label="Motorista"
          obrigatorio
          erro={errors.motoristaId?.message}
        >
          <Controller
            control={control}
            name="motoristaId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger
                  id={idMotorista}
                  disabled={semMotorista}
                  {...ariaErro(idMotorista, errors.motoristaId?.message)}
                >
                  <SelectValue placeholder="Selecione o motorista" />
                </SelectTrigger>
                <SelectContent>
                  {opcoes.motoristas.map((motorista) => (
                    <SelectItem key={motorista.id} value={motorista.id}>
                      {motorista.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {semMotorista && (
            <p className="text-xs text-muted-foreground">
              Nenhum motorista disponível no momento.
            </p>
          )}
        </CampoFormulario>

        <CampoFormulario
          id={idVeiculo}
          label="Veículo"
          obrigatorio
          erro={errors.veiculoId?.message}
        >
          <Controller
            control={control}
            name="veiculoId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger
                  id={idVeiculo}
                  disabled={semVeiculo}
                  {...ariaErro(idVeiculo, errors.veiculoId?.message)}
                >
                  <SelectValue placeholder="Selecione o veículo" />
                </SelectTrigger>
                <SelectContent>
                  {opcoes.veiculos.map((veiculo) => (
                    <SelectItem key={veiculo.id} value={veiculo.id}>
                      {veiculo.nome} ({veiculo.placa})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {semVeiculo && (
            <p className="text-xs text-muted-foreground">
              Nenhum veículo disponível no momento.
            </p>
          )}
        </CampoFormulario>
      </div>

      <DialogFooter className="gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancelar}
          disabled={salvando}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={salvando || semMotorista || semVeiculo}
          className="min-w-[120px]"
        >
          {salvando && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          {salvando ? "Salvando..." : "Associar"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function AssociarMotoristaDialog({
  open,
  onOpenChange,
  pedido,
  opcoes,
  onAssociado,
}: AssociarMotoristaDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <UserPlus className="h-5 w-5 text-primary" aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-lg">
                Associar motorista ao pedido #{pedido.numero}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs">
                {pedido.cliente}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <AssociarMotoristaForm
          pedido={pedido}
          opcoes={opcoes}
          onCancelar={() => onOpenChange(false)}
          onAssociado={onAssociado}
        />
      </DialogContent>
    </Dialog>
  );
}
