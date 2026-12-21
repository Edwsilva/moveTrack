const FUSO_HORARIO = "America/Sao_Paulo";
const DIAS_SEMANA = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];
const OFFSETS_NAVEGACAO = [-1, 0, 1, 2, 3];
const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/;

export interface DiaNavegacao {
  label: string;
  data: string;
  abrev: string;
  total: number;
  isHoje: boolean;
}

export function hojeISO(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO_HORARIO }).format(
    new Date(),
  );
}

export function somarDias(dataISO: string, dias: number): string {
  const data = new Date(`${dataISO}T12:00:00Z`);
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

export function isDataValida(valor: string | undefined): valor is string {
  if (!valor || !FORMATO_DATA.test(valor)) return false;
  return !Number.isNaN(new Date(`${valor}T12:00:00Z`).getTime());
}

export function formatarDataBR(dataISO: string): string {
  const [ano, mes, dia] = dataISO.split("-");
  return `${dia}/${mes}/${ano}`;
}

export function intervaloNavegacao(dataReferencia: string): {
  inicio: string;
  fim: string;
} {
  console.log("Data referência ", dataReferencia);

  return {
    inicio: somarDias(dataReferencia, OFFSETS_NAVEGACAO[0]),
    fim: somarDias(
      dataReferencia,
      OFFSETS_NAVEGACAO[OFFSETS_NAVEGACAO.length - 1],
    ),
  };
}

function labelDoDia(offset: number, dataISO: string): string {
  if (offset === -1) return "ONTEM";
  if (offset === 0) return "HOJE";
  if (offset === 1) return "AMANHÃ";
  return DIAS_SEMANA[new Date(`${dataISO}T12:00:00Z`).getUTCDay()];
}

export function montarDiasNavegacao(
  dataReferencia: string,
  totalPorData: Record<string, number>,
): DiaNavegacao[] {
  return OFFSETS_NAVEGACAO.map((offset) => {
    const data = somarDias(dataReferencia, offset);
    const label = labelDoDia(offset, data);
    return {
      label,
      data,
      abrev: label,
      total: totalPorData[data] ?? 0,
      isHoje: offset === 0,
    };
  });
}
