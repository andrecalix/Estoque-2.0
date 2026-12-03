import React, { useState, useEffect, useRef } from "react";
import {
  Wrench,
  Plus,
  Boxes,
  FileText,
  ArrowLeft,
  ArrowRight,
  Search,
  Trash2,
  Edit3,
  CheckCircle2,
  XCircle,
  AlertCircle,
  AlertTriangle,
  FileDown,
  Layers,
  User,
  Calendar,
  Hash,
  DollarSign,
  Info,
  Check,
  ChevronRight,
  ClipboardList,
  ArrowUp,
  ArrowDown,
  Camera,
  Upload,
  Image as ImageIcon,
  Eye,
  HelpCircle,
  Building,
  Phone,
  Mail,
  MapPin,
  Tag,
  ListChecks,
  FolderOpen,
  CalendarRange,
  Clock,
  GitCommit,
  Play,
  CheckSquare,
  Settings,
  Link2,
  PlusCircle,
  RefreshCw,
  Hourglass
} from "lucide-react";
import { jsPDF } from "jspdf";
import { Material, formatNumber, formatCurrency, extractDrivePhotoUrl } from "../sheetsApi";

export interface ComponentItem {
  materialCodigo: string;
  materialNome: string;
  quantidade: number;
  umb: string;
  precoUnitario: number;
  centro?: string;
  deposito?: string;
}

export interface Conjunto {
  id: string;
  codigo: string;
  nome: string;
  categoria: string;
  responsavel: string;
  observacoes: string;
  // Dados de Cabeçalho
  nomeCompleto?: string;
  empresa?: string;
  numRegistro?: string;
  gerencia?: string;
  area?: string;
  email?: string;
  telefoneRamal?: string;
  celular?: string;
  equipamento?: string;
  localInstalacao?: string;
  setor?: string;
  numNota?: string;
  numOrdem?: string;
  numEquipamento?: string;
  numConjunto?: string;
  componentes: ComponentItem[];
  dataCriacao: string;
}

export type AcaoTecnicaItem =
  | "APROVEITAR"
  | "EXECUTAR"
  | "INSTALAR COMP CONTRATADA"
  | "INSTALAR COMP USIM"
  | "RECUPERAR"
  | "SUBSTITUIR COMP CONTRATADA"
  | "SUBSTITUIR COMP USIM";

export interface ItemLaudoEvaluation {
  materialCodigo: string;
  materialNome: string;
  quantidade: number;
  umb: string;
  precoUnitario: number;
  centro?: string;
  deposito?: string;
  acao: AcaoTecnicaItem;
  quantidadesAcao?: Partial<Record<AcaoTecnicaItem, number>>;
  fotoEstoque?: string;
  fotoAdicional1?: string;
  fotoAdicional2?: string;
  fotoAdicional3?: string;
  fotoAdicional4?: string;
  fotoAdicional5?: string;
  observacao?: string;
}

export interface CronogramaTask {
  id: string;
  nome: string;
  duracaoVal?: number;
  duracaoHorasMin?: string; // Formato HH:MM para exibição quando a unidade for "Horas" (ex: 02:30, 00:00)
  unidadeDuracao?: "Horas" | "Dias" | "Meses" | "Anos";
  duracaoDias: number;
  dataInicio: string;
  horaInicio?: string; // Formato HH:MM para hora de início (ex: 07:00, 08:30)
  dataFim: string;
  horaFim?: string; // Formato HH:MM para hora de término (ex: 08:00, 11:00)
  predecessoras: string[];
  status: "Pendente" | "Em Andamento" | "Concluído" | "Atrasado";
  progresso: number;
  responsavel?: string;
  observacoes?: string;
  isPremissa?: boolean;
}

export interface Laudo {
  id: string;
  numero: string;
  tipo: "Vistoria" | "Manutenção" | "Defeito/Avaria" | "Calibração" | "Inspeção de Qualidade";
  materialCodigo: string;
  materialNome: string;
  numeroSerie: string;
  status: "Aprovado" | "Reprovado" | "Aprovado com Restrição" | "Em Análise";
  diagnostico: string;
  tecnico: string;
  data: string;
  dataRecebimento?: string;
  prevEntrega?: string;
  unidadeDuracaoGlobal?: "Horas" | "Dias" | "Meses" | "Anos";
  // Conjunto base e Cabeçalho
  conjuntoId?: string;
  conjuntoCodigo?: string;
  conjuntoNome?: string;
  nomeCompleto?: string;
  empresa?: string;
  numRegistro?: string;
  gerencia?: string;
  area?: string;
  email?: string;
  telefoneRamal?: string;
  celular?: string;
  equipamento?: string;
  localInstalacao?: string;
  setor?: string;
  numNota?: string;
  numOrdem?: string;
  numEquipamento?: string;
  numConjunto?: string;
  itensAvaliados?: ItemLaudoEvaluation[];
  cronograma?: CronogramaTask[];
}

export const ACOES_TECNICAS: {
  id: AcaoTecnicaItem;
  label: string;
  badgeClass: string;
  btnActiveClass: string;
  iconName: string;
  desc: string;
}[] = [
  {
    id: "APROVEITAR",
    label: "APROVEITAR",
    badgeClass: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
    btnActiveClass: "bg-emerald-500 text-slate-950 font-black shadow-lg shadow-emerald-500/30 ring-2 ring-emerald-400",
    iconName: "CheckCircle2",
    desc: "Aproveitar item em boas condições"
  },
  {
    id: "EXECUTAR",
    label: "EXECUTAR",
    badgeClass: "bg-blue-500/20 text-blue-400 border-blue-500/40",
    btnActiveClass: "bg-blue-500 text-slate-950 font-black shadow-lg shadow-blue-500/30 ring-2 ring-blue-400",
    iconName: "Wrench",
    desc: "Executar serviço/ajuste na peça"
  },
  {
    id: "INSTALAR COMP CONTRATADA",
    label: "INSTALAR COMP CONTRATADA",
    badgeClass: "bg-purple-500/20 text-purple-400 border-purple-500/40",
    btnActiveClass: "bg-purple-500 text-white font-black shadow-lg shadow-purple-500/30 ring-2 ring-purple-400",
    iconName: "Plus",
    desc: "Instalar componente de contratada"
  },
  {
    id: "INSTALAR COMP USIM",
    label: "INSTALAR COMP USIM",
    badgeClass: "bg-cyan-500/20 text-cyan-400 border-cyan-500/40",
    btnActiveClass: "bg-cyan-500 text-slate-950 font-black shadow-lg shadow-cyan-500/30 ring-2 ring-cyan-400",
    iconName: "Boxes",
    desc: "Instalar componente usinado/fabricado USIM"
  },
  {
    id: "RECUPERAR",
    label: "RECUPERAR",
    badgeClass: "bg-amber-500/20 text-amber-400 border-amber-500/40",
    btnActiveClass: "bg-amber-500 text-slate-950 font-black shadow-lg shadow-amber-500/30 ring-2 ring-amber-400",
    iconName: "Edit3",
    desc: "Recuperar/remanufaturar componente"
  },
  {
    id: "SUBSTITUIR COMP CONTRATADA",
    label: "SUBSTITUIR COMP CONTRATADA",
    badgeClass: "bg-orange-500/20 text-orange-400 border-orange-500/40",
    btnActiveClass: "bg-orange-500 text-slate-950 font-black shadow-lg shadow-orange-500/30 ring-2 ring-orange-400",
    iconName: "Layers",
    desc: "Substituir item por novo de contratada"
  },
  {
    id: "SUBSTITUIR COMP USIM",
    label: "SUBSTITUIR COMP USIM",
    badgeClass: "bg-rose-500/20 text-rose-400 border-rose-500/40",
    btnActiveClass: "bg-rose-500 text-white font-black shadow-lg shadow-rose-500/30 ring-2 ring-rose-400",
    iconName: "XCircle",
    desc: "Substituir item por novo componente USIM"
  }
];

export function getItemActionQuantitiesInfo(item: ItemLaudoEvaluation) {
  const targetQty = Number(item.quantidade) || 0;

  let initialMap: Record<AcaoTecnicaItem, number>;
  if (item.quantidadesAcao) {
    initialMap = {
      "APROVEITAR": 0,
      "EXECUTAR": 0,
      "INSTALAR COMP CONTRATADA": 0,
      "INSTALAR COMP USIM": 0,
      "RECUPERAR": 0,
      "SUBSTITUIR COMP CONTRATADA": 0,
      "SUBSTITUIR COMP USIM": 0,
      ...item.quantidadesAcao
    };
  } else {
    initialMap = {
      "APROVEITAR": targetQty,
      "EXECUTAR": 0,
      "INSTALAR COMP CONTRATADA": 0,
      "INSTALAR COMP USIM": 0,
      "RECUPERAR": 0,
      "SUBSTITUIR COMP CONTRATADA": 0,
      "SUBSTITUIR COMP USIM": 0
    };
    if (item.acao && item.acao !== "APROVEITAR") {
      initialMap[item.acao] = targetQty;
      initialMap["APROVEITAR"] = 0;
    }
  }

  const qMap: Partial<Record<AcaoTecnicaItem, number>> = initialMap;

  let totalAllocated = 0;
  ACOES_TECNICAS.forEach((ac) => {
    totalAllocated += Number(qMap[ac.id] || 0);
  });

  let status: "EXATO" | "EXCESSO" | "INCOMPLETO";
  let alertBgClass = "";
  let alertBorderClass = "";
  let alertTextClass = "";
  let badgeLabel = "";
  let message = "";

  if (totalAllocated === targetQty) {
    status = "EXATO";
    alertBgClass = "bg-emerald-950/90 border-emerald-500 text-emerald-200 shadow-lg shadow-emerald-500/20";
    alertBorderClass = "border-emerald-500";
    alertTextClass = "text-emerald-400";
    badgeLabel = "ALERTA VERDE: QUANTIDADE EXATA ATINGIDA!";
    message = `Quantidade atendida perfeitamente (${totalAllocated} / ${targetQty} ${item.umb}). A soma das ações técnicas alocadas é exatamente igual à quantidade da lista.`;
  } else if (totalAllocated > targetQty) {
    status = "EXCESSO";
    const diff = totalAllocated - targetQty;
    alertBgClass = "bg-rose-950/90 border-rose-500 text-rose-200 shadow-lg shadow-rose-500/20";
    alertBorderClass = "border-rose-500";
    alertTextClass = "text-rose-400";
    badgeLabel = "ALERTA VERMELHO: QUANTIDADE ULTRAPASSADA!";
    message = `Atenção! A quantidade total alocada (${totalAllocated} ${item.umb}) ULTRAPASSOU a quantidade estabelecida na lista (${targetQty} ${item.umb}) por +${diff} ${item.umb}!`;
  } else {
    status = "INCOMPLETO";
    const diff = targetQty - totalAllocated;
    alertBgClass = "bg-amber-950/90 border-amber-500 text-amber-200 shadow-lg shadow-amber-500/20";
    alertBorderClass = "border-amber-500";
    alertTextClass = "text-amber-400";
    badgeLabel = "ALERTA AMARELO: QUANTIDADE INCOMPLETA / PENDENTE!";
    message = `Atenção! A quantidade total alocada (${totalAllocated} ${item.umb}) é INFERIOR à quantidade estabelecida na lista (${targetQty} ${item.umb}). Faltam definir ${diff} ${item.umb}.`;
  }

  return {
    targetQty,
    totalAllocated,
    qMap,
    status,
    alertBgClass,
    alertBorderClass,
    alertTextClass,
    badgeLabel,
    message
  };
}

// Helpers para Cronograma de Projeto (Estilo MS Project)
export function addDaysToDateStr(dateStr: string, days: number): string {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  if (isNaN(d.getTime())) return dateStr;
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

export function diffDaysBetweenDateStrs(startStr: string, endStr: string): number {
  if (!startStr || !endStr) return 1;
  const s = new Date(startStr + "T00:00:00");
  const e = new Date(endStr + "T00:00:00");
  if (isNaN(s.getTime()) || isNaN(e.getTime())) return 1;
  const diffTime = e.getTime() - s.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, diffDays);
}

export function formatHoursToHHMM(numHours: number): string {
  if (isNaN(numHours) || numHours < 0) return "00:00";
  const h = Math.floor(numHours);
  const m = Math.round((numHours - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function parseHoursAndMinutes(inputVal: string | number): { totalHours: number; formattedHHMM: string } {
  if (inputVal === undefined || inputVal === null || inputVal === "") {
    return { totalHours: 0, formattedHHMM: "00:00" };
  }
  if (typeof inputVal === "number") {
    return { totalHours: Math.max(0, inputVal), formattedHHMM: formatHoursToHHMM(inputVal) };
  }
  const str = String(inputVal).trim();
  if (str.includes(":")) {
    const parts = str.split(":");
    const h = parseInt(parts[0], 10) || 0;
    const m = parseInt(parts[1], 10) || 0;
    const totalHours = Math.max(0, h + m / 60);
    const formattedHHMM = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    return { totalHours, formattedHHMM };
  } else {
    const num = parseFloat(str);
    if (isNaN(num)) return { totalHours: 0, formattedHHMM: "00:00" };
    return { totalHours: Math.max(0, num), formattedHHMM: formatHoursToHHMM(num) };
  }
}

export function toISODateString(dateStr?: string): string {
  if (!dateStr) return new Date().toISOString().split("T")[0];
  const trimmed = String(dateStr).trim();
  if (!trimmed) return new Date().toISOString().split("T")[0];

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  if (/^\d{2}[\/\-]\d{2}[\/\-]\d{4}$/.test(trimmed)) {
    const parts = trimmed.includes("/") ? trimmed.split("/") : trimmed.split("-");
    const [day, month, year] = parts;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  if (/^\d{4}\/\d{2}\/\d{2}$/.test(trimmed)) {
    return trimmed.replace(/\//g, "-");
  }

  const d = new Date(trimmed.includes("T") ? trimmed : trimmed + "T00:00:00");
  if (!isNaN(d.getTime())) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  return new Date().toISOString().split("T")[0];
}

export function formatDateBR(dateStr?: string): string {
  if (!dateStr) return "-";
  const trimmed = String(dateStr).trim();
  if (!trimmed) return "-";

  if (/^\d{2}[\/\-]\d{2}[\/\-]\d{4}$/.test(trimmed)) {
    return trimmed.replace(/-/g, "/");
  }

  if (/^\d{4}[\/\-]\d{2}[\/\-]\d{2}/.test(trimmed)) {
    const cleanStr = trimmed.split("T")[0].split(" ")[0];
    const parts = cleanStr.includes("-") ? cleanStr.split("-") : cleanStr.split("/");
    if (parts.length === 3) {
      const [year, month, day] = parts;
      return `${day.padStart(2, "0")}/${month.padStart(2, "0")}/${year}`;
    }
  }

  const d = new Date(trimmed.includes("T") ? trimmed : trimmed + "T00:00:00");
  if (!isNaN(d.getTime())) {
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  }

  return trimmed;
}

export function getDayOfWeekShortBR(dateStr: string): string {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  if (isNaN(d.getTime())) return "";
  const days = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  return days[d.getDay()];
}

export function parseTimeToMinutes(timeStr?: string): number {
  if (!timeStr) return 7 * 60; // 07:00 padrão
  const parts = timeStr.trim().split(":");
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (isNaN(h)) return 7 * 60;
  return Math.min(1439, Math.max(0, h * 60 + (isNaN(m) ? 0 : m)));
}

export function formatMinutesToHHMM(totalMins: number): string {
  const norm = ((Math.floor(totalMins) % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = Math.round(norm % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function autoCalculateSchedule(
  tasks: CronogramaTask[],
  baseStartDateStr?: string,
  isAtividadeContinua: boolean = false
): CronogramaTask[] {
  const todayStr = toISODateString(baseStartDateStr);
  const taskMap: Record<string, CronogramaTask> = {};

  return tasks.map((task, index) => {
    let predecessorList = task.predecessoras ? [...task.predecessoras] : [];

    // Se o modo Atividade Contínua estiver ATIVO e não for a primeira tarefa,
    // vincula automaticamente à tarefa imediatamente anterior
    if (isAtividadeContinua && index > 0) {
      const prevTaskId = tasks[index - 1].id;
      if (!predecessorList.includes(prevTaskId)) {
        predecessorList = [prevTaskId];
      }
    }

    let startStr = task.dataInicio;
    let horaInicioStr = task.horaInicio || "07:00";

    if (!startStr) {
      if (index === 0 && baseStartDateStr) {
        startStr = baseStartDateStr;
      } else {
        startStr = todayStr;
      }
    }

    // Se houver predecessoras definidas
    if (predecessorList.length > 0) {
      let maxPredEnd = "";
      let maxPredEndHora = "07:00";
      predecessorList.forEach((predId) => {
        const predTask = taskMap[predId];
        if (predTask && predTask.dataFim) {
          const predHora = predTask.horaFim || "17:00";
          if (
            !maxPredEnd ||
            predTask.dataFim > maxPredEnd ||
            (predTask.dataFim === maxPredEnd && predHora > maxPredEndHora)
          ) {
            maxPredEnd = predTask.dataFim;
            maxPredEndHora = predHora;
          }
        }
      });

      if (maxPredEnd) {
        // Se a hora do término da predecessora for antes do fim do expediente (17:00),
        // a nova atividade começa na mesma data, imediatamente no horário de término da anterior!
        if (maxPredEndHora < "17:00") {
          startStr = maxPredEnd;
          horaInicioStr = maxPredEndHora;
        } else {
          // Se terminou às 17:00 ou mais tarde, passa para o próximo dia útil às 07:00
          startStr = addDaysToDateStr(maxPredEnd, 1);
          horaInicioStr = "07:00";
        }
      }
    }

    const unit = task.unidadeDuracao || "Dias";
    let val = Number(task.duracaoVal ?? task.duracaoDias) || 1;
    let durHorasMin = task.duracaoHorasMin;

    if (unit === "Horas") {
      const parsed = parseHoursAndMinutes(durHorasMin ?? val);
      val = parsed.totalHours;
      durHorasMin = parsed.formattedHHMM;
    }

    let endStr = startStr;
    let horaFimStr = "17:00";
    let durationInDays = 1;

    if (unit === "Horas") {
      const startMins = parseTimeToMinutes(horaInicioStr);
      const durationMins = Math.round(val * 60);

      const WORKDAY_START_MINS = 7 * 60;  // 07:00
      const WORKDAY_END_MINS = 17 * 60;   // 17:00 (10 horas de janela diária)
      const WORKDAY_CAPACITY = WORKDAY_END_MINS - WORKDAY_START_MINS; // 600 mins

      if (startMins + durationMins <= WORKDAY_END_MINS) {
        endStr = startStr;
        horaFimStr = formatMinutesToHHMM(startMins + durationMins);
        durationInDays = 1;
      } else {
        const remainingToday = Math.max(0, WORKDAY_END_MINS - startMins);
        const overflowMins = durationMins - remainingToday;
        const extraDays = 1 + Math.floor((overflowMins - 1) / WORKDAY_CAPACITY);
        const finalDayMins = WORKDAY_START_MINS + (overflowMins % WORKDAY_CAPACITY || WORKDAY_CAPACITY);

        endStr = addDaysToDateStr(startStr, extraDays);
        horaFimStr = formatMinutesToHHMM(finalDayMins);
        durationInDays = extraDays + 1;
      }
    } else {
      if (unit === "Dias") {
        durationInDays = Math.max(1, Math.round(val));
      } else if (unit === "Meses") {
        durationInDays = Math.max(1, Math.round(val * 30));
      } else if (unit === "Anos") {
        durationInDays = Math.max(1, Math.round(val * 365));
      }
      endStr = addDaysToDateStr(startStr, durationInDays - 1);
      horaInicioStr = task.horaInicio || "07:00";
      horaFimStr = "17:00";
    }

    const updatedTask: CronogramaTask = {
      ...task,
      duracaoVal: val,
      duracaoHorasMin: unit === "Horas" ? durHorasMin : undefined,
      unidadeDuracao: unit,
      duracaoDias: durationInDays,
      dataInicio: startStr,
      horaInicio: horaInicioStr,
      dataFim: endStr,
      horaFim: horaFimStr,
      predecessoras: predecessorList
    };

    taskMap[task.id] = updatedTask;
    return updatedTask;
  });
}

export function getDefaultCronograma(baseStartDateStr?: string): CronogramaTask[] {
  const todayStr = baseStartDateStr || new Date().toISOString().split("T")[0];
  const defaultTasks: CronogramaTask[] = [
    {
      id: "T1",
      nome: "Recebimento do Equipamento",
      duracaoVal: 1,
      unidadeDuracao: "Dias",
      duracaoDias: 1,
      dataInicio: todayStr,
      dataFim: todayStr,
      predecessoras: [],
      status: "Concluído",
      progresso: 100,
      responsavel: "Almoxarifado / Recebimento",
      observacoes: "Inspeção visual e recepção do equipamento no galpão"
    },
    {
      id: "T2",
      nome: "Limpeza Técnica & Descontaminação",
      duracaoVal: 8,
      duracaoHorasMin: "08:00",
      unidadeDuracao: "Horas",
      duracaoDias: 1,
      dataInicio: "",
      dataFim: "",
      predecessoras: ["T1"],
      status: "Em Andamento",
      progresso: 50,
      responsavel: "Equipe de Higienização Industrial",
      observacoes: "Lavagem, desengraxamento e preparação de superfícies"
    },
    {
      id: "T3",
      nome: "Desmontagem & Diagnóstico Detalhado",
      duracaoVal: 2,
      unidadeDuracao: "Dias",
      duracaoDias: 2,
      dataInicio: "",
      dataFim: "",
      predecessoras: ["T2"],
      status: "Pendente",
      progresso: 0,
      responsavel: "Especialista Mecânico",
      observacoes: "Abertura dos subconjuntos e metrologia de componentes"
    },
    {
      id: "T4",
      nome: "Reparo / Substituição de Componentes",
      duracaoVal: 5,
      unidadeDuracao: "Dias",
      duracaoDias: 5,
      dataInicio: "",
      dataFim: "",
      predecessoras: ["T3"],
      status: "Pendente",
      progresso: 0,
      responsavel: "Oficina / Usinagem / Caldeiraria",
      observacoes: "Execução dos serviços de reparo e troca das peças avariadas"
    },
    {
      id: "T5",
      nome: "Montagem & Ajustes Mecânicos",
      duracaoVal: 3,
      unidadeDuracao: "Dias",
      duracaoDias: 3,
      dataInicio: "",
      dataFim: "",
      predecessoras: ["T4"],
      status: "Pendente",
      progresso: 0,
      responsavel: "Equipe de Montagem",
      observacoes: "Montagem com torqueamento e alinhamento de tolerâncias"
    },
    {
      id: "T6",
      nome: "Checklist de Qualidade & Testes",
      duracaoVal: 8,
      duracaoHorasMin: "08:00",
      unidadeDuracao: "Horas",
      duracaoDias: 1,
      dataInicio: "",
      dataFim: "",
      predecessoras: ["T5"],
      status: "Pendente",
      progresso: 0,
      responsavel: "Inspeção de Qualidade / QA",
      observacoes: "Checklist final e testes operacionais em bancada"
    },
    {
      id: "T7",
      nome: "Entrega Técnica ao Cliente/Setor",
      duracaoVal: 1,
      unidadeDuracao: "Dias",
      duracaoDias: 1,
      dataInicio: "",
      dataFim: "",
      predecessoras: ["T6"],
      status: "Pendente",
      progresso: 0,
      responsavel: "Expedição / Gestão de Projeto",
      observacoes: "Emissão e liberação do laudo técnico e expedição do equipamento"
    }
  ];

  return autoCalculateSchedule(defaultTasks, todayStr);
}

interface TechnicalAreaProps {
  materials: Material[];
  onBackToStock: () => void;
  triggerToast: (msg: string, type?: "success" | "error" | "info") => void;
}

export const TechnicalArea: React.FC<TechnicalAreaProps> = ({
  materials,
  onBackToStock,
  triggerToast
}) => {
  // Active Tab inside Technical Area: "HOME" | "CONJUNTOS" | "CADASTRO_CONJUNTO" | "LAUDOS"
  const [activeTab, setActiveTab] = useState<"HOME" | "CONJUNTOS" | "CADASTRO_CONJUNTO" | "LAUDOS">("HOME");

  // Local storage persistence for Conjuntos & Laudos
  const [conjuntos, setConjuntos] = useState<Conjunto[]>(() => {
    try {
      const saved = localStorage.getItem("tec_area_conjuntos");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [laudos, setLaudos] = useState<Laudo[]>(() => {
    try {
      const saved = localStorage.getItem("tec_area_laudos");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("tec_area_conjuntos", JSON.stringify(conjuntos));
  }, [conjuntos]);

  useEffect(() => {
    localStorage.setItem("tec_area_laudos", JSON.stringify(laudos));
  }, [laudos]);

  // Form State: Cadastro de Conjunto (Step 1: Cabeçalho, Step 2: Itens)
  const [conjuntoStep, setConjuntoStep] = useState<"CABECALHO" | "ITENS">("CABECALHO");
  const [editingConjuntoId, setEditingConjuntoId] = useState<string | null>(null);
  const [codigoConjunto, setCodigoConjunto] = useState("");
  const [nomeConjunto, setNomeConjunto] = useState("");
  const [categoriaConjunto, setCategoriaConjunto] = useState("");
  const [responsavelConjunto, setResponsavelConjunto] = useState("");
  const [obsConjunto, setObsConjunto] = useState("");

  // Dados de Cabeçalho (Campos requisitados)
  const [nomeCompleto, setNomeCompleto] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [numRegistro, setNumRegistro] = useState("");
  const [gerencia, setGerencia] = useState("");
  const [area, setArea] = useState("");
  const [email, setEmail] = useState("");
  const [telefoneRamal, setTelefoneRamal] = useState("");
  const [celular, setCelular] = useState("");
  const [equipamento, setEquipamento] = useState("");
  const [localInstalacao, setLocalInstalacao] = useState("");
  const [setor, setSetor] = useState("");

  // Novos campos de identificação (N° Nota, N° Ordem, N° Equipamento, N° Conjunto)
  const [numNota, setNumNota] = useState("");
  const [numOrdem, setNumOrdem] = useState("");
  const [numEquipamento, setNumEquipamento] = useState("");
  const [numConjunto, setNumConjunto] = useState("");

  const [selectedComponents, setSelectedComponents] = useState<ComponentItem[]>([]);

  // Material picker state inside Cadastro de Conjunto
  const [materialSearch, setMaterialSearch] = useState("");
  const [selectedMatToAdd, setSelectedMatToAdd] = useState<Material | null>(null);
  const [addQty, setAddQty] = useState<number>(1);
  const [addCentro, setAddCentro] = useState<string>("");
  const [addDeposito, setAddDeposito] = useState<string>("");

  // Editing inserted component state
  const [editingCompIndex, setEditingCompIndex] = useState<number | null>(null);
  const [editCompCode, setEditCompCode] = useState<string>("");
  const [editCompName, setEditCompName] = useState<string>("");
  const [editCompQty, setEditCompQty] = useState<number>(1);
  const [editCompUmb, setEditCompUmb] = useState<string>("un");
  const [editCompPreco, setEditCompPreco] = useState<number>(0);
  const [editCompCentro, setEditCompCentro] = useState<string>("");
  const [editCompDeposito, setEditCompDeposito] = useState<string>("");

  // Catalog Modal state for picking item-by-item from full stock list
  const [isStockCatalogOpen, setIsStockCatalogOpen] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogQtyMap, setCatalogQtyMap] = useState<{ [key: string]: number }>({});

  // Form State: Novo Laudo Modal / Página Flutuante Wizard
  const [editingLaudoId, setEditingLaudoId] = useState<string | null>(null);
  const [isNewLaudoOpen, setIsNewLaudoOpen] = useState(false);
  const [laudoWizardStep, setLaudoWizardStep] = useState<"SELECIONAR_CONJUNTO" | "AVALIAR_ITENS" | "CRONOGRAMA" | "DIAGNOSTICO_FINAL">("SELECIONAR_CONJUNTO");
  const [selectedConjuntoForLaudo, setSelectedConjuntoForLaudo] = useState<Conjunto | null>(null);
  const [laudoCronograma, setLaudoCronograma] = useState<CronogramaTask[]>([]);
  const [laudoDataRecebimento, setLaudoDataRecebimento] = useState<string>("2026-08-07");
  const [laudoPrevEntrega, setLaudoPrevEntrega] = useState<string>("2026-08-20");
  const [laudoUnidadeDuracaoGlobal, setLaudoUnidadeDuracaoGlobal] = useState<"Horas" | "Dias" | "Meses" | "Anos">("Dias");
  const [laudoAtividadeContinua, setLaudoAtividadeContinua] = useState<boolean>(true);

  // Laudo Header & Core State
  const [laudoNumero, setLaudoNumero] = useState("");
  const [laudoTipo, setLaudoTipo] = useState<Laudo["tipo"]>("Vistoria");
  const [laudoMatCodigo, setLaudoMatCodigo] = useState("");
  const [laudoMatNome, setLaudoMatNome] = useState("");
  const [laudoNumeroSerie, setLaudoNumeroSerie] = useState("");
  const [laudoStatus, setLaudoStatus] = useState<Laudo["status"]>("Aprovado");
  const [laudoDiagnostico, setLaudoDiagnostico] = useState("");
  const [laudoTecnico, setLaudoTecnico] = useState("");

  const [laudoNomeCompleto, setLaudoNomeCompleto] = useState("");
  const [laudoEmpresa, setLaudoEmpresa] = useState("");
  const [laudoNumRegistro, setLaudoNumRegistro] = useState("");
  const [laudoGerencia, setLaudoGerencia] = useState("");
  const [laudoArea, setLaudoArea] = useState("");
  const [laudoEmail, setLaudoEmail] = useState("");
  const [laudoTelefoneRamal, setLaudoTelefoneRamal] = useState("");
  const [laudoCelular, setLaudoCelular] = useState("");
  const [laudoEquipamento, setLaudoEquipamento] = useState("");
  const [laudoLocalInstalacao, setLaudoLocalInstalacao] = useState("");
  const [laudoSetor, setLaudoSetor] = useState("");

  const [laudoNumNota, setLaudoNumNota] = useState("");
  const [laudoNumOrdem, setLaudoNumOrdem] = useState("");
  const [laudoNumEquipamento, setLaudoNumEquipamento] = useState("");
  const [laudoNumConjunto, setLaudoNumConjunto] = useState("");

  // Evaluated Items for Laudo
  const [laudoEvaluatedItems, setLaudoEvaluatedItems] = useState<ItemLaudoEvaluation[]>([]);
  const [currentEvalIndex, setCurrentEvalIndex] = useState<number>(0);
  const [laudoItemViewMode, setLaudoItemViewMode] = useState<"SINGLE" | "LIST">("SINGLE");

  // Detailed View Modal for Laudo
  const [viewingLaudoModal, setViewingLaudoModal] = useState<Laudo | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  // Refs para importação e leitura de arquivos JSON do Laudo
  const editJsonInputRef = useRef<HTMLInputElement>(null);
  const exportPdfJsonInputRef = useRef<HTMLInputElement>(null);

  const downloadLaudoJSON = (laudo: Laudo) => {
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(laudo, null, 2));
      const downloadAnchor = document.createElement("a");
      const safeName = (laudo.numNota || laudo.numero || "TECNICO").replace(/[^a-zA-Z0-9_-]/g, "_");
      const fileName = `LAUDO_${safeName}.json`;
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", fileName);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      triggerToast(`Arquivo ${fileName} baixado para o seu computador!`);
    } catch (err) {
      console.error("Erro ao baixar JSON do Laudo:", err);
    }
  };

  const handleImportJSONToEdit = (file: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const parsedData = JSON.parse(content) as Laudo;

        if (!parsedData || (!parsedData.numero && !parsedData.id && !parsedData.materialNome && !parsedData.numNota)) {
          triggerToast("O arquivo selecionado não é um Laudo Técnico .json válido.", "error");
          return;
        }

        const loadedLaudo: Laudo = {
          ...parsedData,
          id: parsedData.id || Date.now().toString(),
          numero: parsedData.numero || `LAUDO-${Date.now().toString().slice(-4)}`,
          data: parsedData.data || new Date().toLocaleDateString("pt-BR"),
          status: parsedData.status || "Aprovado",
          diagnostico: parsedData.diagnostico || "Sem diagnóstico informado",
          tecnico: parsedData.tecnico || "Técnico Responsável",
          itensAvaliados: parsedData.itensAvaliados || []
        };

        setLaudos((prev) => {
          const exists = prev.some((l) => l.id === loadedLaudo.id || l.numero === loadedLaudo.numero);
          if (exists) {
            return prev.map((l) => (l.id === loadedLaudo.id || l.numero === loadedLaudo.numero) ? loadedLaudo : l);
          }
          return [loadedLaudo, ...prev];
        });

        handleOpenEditLaudo(loadedLaudo);
        triggerToast(`Laudo "${loadedLaudo.numero}" carregado do arquivo JSON para edição!`);
      } catch (err) {
        console.error(err);
        triggerToast("Erro ao processar arquivo .json.", "error");
      }
    };
    reader.readAsText(file);
  };

  const handleImportJSONToExportPDF = (file: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const content = e.target?.result as string;
        const parsedData = JSON.parse(content) as Laudo;

        if (!parsedData || (!parsedData.numero && !parsedData.id && !parsedData.materialNome && !parsedData.numNota)) {
          triggerToast("O arquivo selecionado não é um Laudo Técnico .json válido.", "error");
          return;
        }

        const loadedLaudo: Laudo = {
          ...parsedData,
          id: parsedData.id || Date.now().toString(),
          numero: parsedData.numero || `LAUDO-${Date.now().toString().slice(-4)}`,
          data: parsedData.data || new Date().toLocaleDateString("pt-BR"),
          status: parsedData.status || "Aprovado",
          diagnostico: parsedData.diagnostico || "Sem diagnóstico informado",
          tecnico: parsedData.tecnico || "Técnico Responsável",
          itensAvaliados: parsedData.itensAvaliados || []
        };

        setLaudos((prev) => {
          const exists = prev.some((l) => l.id === loadedLaudo.id || l.numero === loadedLaudo.numero);
          if (exists) {
            return prev.map((l) => (l.id === loadedLaudo.id || l.numero === loadedLaudo.numero) ? loadedLaudo : l);
          }
          return [loadedLaudo, ...prev];
        });

        await exportLaudoPDF(loadedLaudo);
        triggerToast(`PDF do Laudo "${loadedLaudo.numero}" exportado a partir do arquivo JSON!`);
      } catch (err) {
        console.error(err);
        triggerToast("Erro ao exportar PDF a partir do arquivo .json.", "error");
      }
    };
    reader.readAsText(file);
  };

  // Modal Flutuante para Criar Laudo a partir de Modelo
  const [isModeloPromptOpen, setIsModeloPromptOpen] = useState(false);
  const [pendingConjuntoForLaudo, setPendingConjuntoForLaudo] = useState<Conjunto | null>(null);
  const [promptNumNota, setPromptNumNota] = useState("");
  const [promptNumOrdem, setPromptNumOrdem] = useState("");
  const [promptTagIdentificacao, setPromptTagIdentificacao] = useState("");
  const [promptDataEnvio, setPromptDataEnvio] = useState<string>(() => new Date().toISOString().split("T")[0]);

  // Search filters
  const [conjuntoSearch, setConjuntoSearch] = useState("");
  const [laudoSearch, setLaudoSearch] = useState("");
  const [selectedConjuntoModal, setSelectedConjuntoModal] = useState<Conjunto | null>(null);

  // Deletion confirmation modal state
  const [itemToDelete, setItemToDelete] = useState<{
    type: "CONJUNTO" | "LAUDO";
    id: string;
    title: string;
  } | null>(null);

  // Auto-generate codigo for new Conjunto if empty
  const resetConjuntoForm = () => {
    const nextNum = conjuntos.length + 1;
    setEditingConjuntoId(null);
    setCodigoConjunto(`CJ-${String(nextNum).padStart(3, "0")}`);
    setNomeConjunto("");
    setCategoriaConjunto("");
    setResponsavelConjunto("");
    setObsConjunto("");

    setNomeCompleto("");
    setEmpresa("");
    setNumRegistro("");
    setGerencia("");
    setArea("");
    setEmail("");
    setTelefoneRamal("");
    setCelular("");
    setEquipamento("");
    setLocalInstalacao("");
    setSetor("");

    setNumNota("");
    setNumOrdem("");
    setNumEquipamento("");
    setNumConjunto(`CJ-${String(nextNum).padStart(3, "0")}`);

    setSelectedComponents([]);
    setSelectedMatToAdd(null);
    setAddQty(1);
    setMaterialSearch("");
    setConjuntoStep("CABECALHO");
  };

  const handleOpenCadastroConjunto = () => {
    resetConjuntoForm();
    setActiveTab("CADASTRO_CONJUNTO");
  };

  const handleEditConjunto = (cj: Conjunto) => {
    setEditingConjuntoId(cj.id);
    setCodigoConjunto(cj.codigo);
    setNomeConjunto(cj.nome);
    setCategoriaConjunto(cj.categoria || "");
    setResponsavelConjunto(cj.responsavel || "");
    setObsConjunto(cj.observacoes || "");

    setNomeCompleto(cj.nomeCompleto || cj.responsavel || "");
    setEmpresa(cj.empresa || "");
    setNumRegistro(cj.numRegistro || "");
    setGerencia(cj.gerencia || "");
    setArea(cj.area || "");
    setEmail(cj.email || "");
    setTelefoneRamal(cj.telefoneRamal || "");
    setCelular(cj.celular || "");
    setEquipamento(cj.equipamento || cj.nome || "");
    setLocalInstalacao(cj.localInstalacao || "");
    setSetor(cj.setor || cj.categoria || "");

    setNumNota(cj.numNota || "");
    setNumOrdem(cj.numOrdem || "");
    setNumEquipamento(cj.numEquipamento || "");
    setNumConjunto(cj.numConjunto || cj.codigo || "");

    setSelectedComponents(cj.componentes || []);
    setConjuntoStep("CABECALHO");
    setActiveTab("CADASTRO_CONJUNTO");
  };

  // Botão CRIAR CONJUNTO no formulário Dados de Cabeçalho
  const handleCreateHeader = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!equipamento.trim()) {
      triggerToast("Por favor, preencha o campo EQUIPAMENTO *.", "error");
      return;
    }

    const derivedNome = equipamento.trim();
    const derivedResp = nomeCompleto.trim() || "Não Informado";
    const derivedCat = setor.trim() || gerencia.trim() || "Geral";

    setNomeConjunto(derivedNome);
    setResponsavelConjunto(derivedResp);
    setCategoriaConjunto(derivedCat);

    setConjuntoStep("ITENS");
    triggerToast(`Cabeçalho registrado! Equipamento: "${derivedNome}". Agora selecione os itens do estoque.`);
  };

  const filteredCatalogMaterials = materials.filter((m) => {
    if (!catalogSearch.trim()) return true;
    const q = catalogSearch.toLowerCase();
    const desc = (m.materia || "").toLowerCase();
    const code = String(m.codigo || "").toLowerCase();
    return code.includes(q) || desc.includes(q);
  });

  const addMatToConjuntoDirectly = (
    mat: Material,
    qty: number = 1,
    centroVal: string = "",
    depositoVal: string = ""
  ) => {
    if (!mat) return;
    const matCode = mat.codigo ? String(mat.codigo).trim() : "S/C";
    const matName = mat.materia || "Material Sem Nome";

    const targetCentro =
      centroVal.trim() || (mat.centro ? String(mat.centro).trim() : "");
    const targetDeposito =
      depositoVal.trim() ||
      (mat.deposito ? String(mat.deposito).trim() : mat.local ? String(mat.local).trim() : "");

    const existingIndex = selectedComponents.findIndex(
      (c) =>
        c.materialCodigo === matCode &&
        (c.centro || "") === targetCentro &&
        (c.deposito || "") === targetDeposito
    );

    if (existingIndex >= 0) {
      const updated = [...selectedComponents];
      updated[existingIndex].quantidade += qty;
      setSelectedComponents(updated);
      triggerToast(
        `Quantidade de "${matName}" atualizada para ${updated[existingIndex].quantidade} ${updated[existingIndex].umb}.`
      );
    } else {
      const newPos = selectedComponents.length + 1;
      setSelectedComponents([
        ...selectedComponents,
        {
          materialCodigo: matCode,
          materialNome: matName,
          quantidade: qty,
          umb: mat.umb || "un",
          precoUnitario: mat.precoUnitario || 0,
          centro: targetCentro,
          deposito: targetDeposito
        }
      ]);
      triggerToast(`Item #${newPos} ("${matName}") adicionado com sucesso!`);
    }
  };

  const handleMoveComponentUp = (index: number) => {
    if (index === 0) return;
    const updated = [...selectedComponents];
    const temp = updated[index - 1];
    updated[index - 1] = updated[index];
    updated[index] = temp;
    setSelectedComponents(updated);
  };

  const handleMoveComponentDown = (index: number) => {
    if (index === selectedComponents.length - 1) return;
    const updated = [...selectedComponents];
    const temp = updated[index + 1];
    updated[index + 1] = updated[index];
    updated[index] = temp;
    setSelectedComponents(updated);
  };

  const handleAddComponent = () => {
    if (!selectedMatToAdd) {
      triggerToast("Selecione um material da lista do estoque.", "error");
      return;
    }
    if (addQty <= 0) {
      triggerToast("A quantidade deve ser maior que zero.", "error");
      return;
    }

    addMatToConjuntoDirectly(selectedMatToAdd, addQty, addCentro, addDeposito);

    setSelectedMatToAdd(null);
    setAddQty(1);
    setAddCentro("");
    setAddDeposito("");
    setMaterialSearch("");
  };

  const startEditComponent = (index: number) => {
    const comp = selectedComponents[index];
    if (!comp) return;
    setEditingCompIndex(index);
    setEditCompCode(comp.materialCodigo);
    setEditCompName(comp.materialNome);
    setEditCompQty(comp.quantidade);
    setEditCompUmb(comp.umb || "un");
    setEditCompPreco(comp.precoUnitario || 0);
    setEditCompCentro(comp.centro || "");
    setEditCompDeposito(comp.deposito || "");
  };

  const handleSaveEditedComponent = () => {
    if (editingCompIndex === null) return;
    if (editCompQty <= 0) {
      triggerToast("A quantidade deve ser maior que zero.", "error");
      return;
    }
    const updated = [...selectedComponents];
    updated[editingCompIndex] = {
      ...updated[editingCompIndex],
      materialCodigo: editCompCode.trim() || updated[editingCompIndex].materialCodigo,
      materialNome: editCompName.trim() || updated[editingCompIndex].materialNome,
      quantidade: editCompQty,
      umb: editCompUmb.trim() || "un",
      precoUnitario: editCompPreco,
      centro: editCompCentro.trim(),
      deposito: editCompDeposito.trim()
    };
    setSelectedComponents(updated);
    setEditingCompIndex(null);
    triggerToast(`Peça #${editingCompIndex + 1} atualizada com sucesso!`);
  };

  const handleRemoveComponent = (index: number) => {
    const updated = [...selectedComponents];
    updated.splice(index, 1);
    setSelectedComponents(updated);
  };

  const handleSaveConjunto = (e: React.FormEvent) => {
    e.preventDefault();
    const finalNome = equipamento.trim() || nomeConjunto.trim() || "Novo Conjunto";

    if (selectedComponents.length === 0) {
      triggerToast("Adicione pelo menos 1 peça do estoque ao conjunto.", "error");
      return;
    }

    if (editingConjuntoId) {
      setConjuntos(
        conjuntos.map((c) =>
          c.id === editingConjuntoId
            ? {
                ...c,
                codigo: codigoConjunto.trim() || c.codigo,
                nome: finalNome,
                categoria: categoriaConjunto.trim() || setor.trim() || gerencia.trim(),
                responsavel: responsavelConjunto.trim() || nomeCompleto.trim(),
                observacoes: obsConjunto.trim(),
                nomeCompleto: nomeCompleto.trim(),
                empresa: empresa.trim(),
                numRegistro: numRegistro.trim(),
                gerencia: gerencia.trim(),
                area: area.trim(),
                email: email.trim(),
                telefoneRamal: telefoneRamal.trim(),
                celular: celular.trim(),
                equipamento: equipamento.trim(),
                localInstalacao: localInstalacao.trim(),
                setor: setor.trim(),
                numNota: numNota.trim(),
                numOrdem: numOrdem.trim(),
                numEquipamento: numEquipamento.trim(),
                numConjunto: numConjunto.trim() || codigoConjunto.trim(),
                componentes: selectedComponents
              }
            : c
        )
      );
      triggerToast("Conjunto atualizado com sucesso!");
    } else {
      const newConjunto: Conjunto = {
        id: Date.now().toString(),
        codigo: codigoConjunto.trim() || `CJ-${Date.now().toString().slice(-4)}`,
        nome: finalNome,
        categoria: categoriaConjunto.trim() || setor.trim() || gerencia.trim(),
        responsavel: responsavelConjunto.trim() || nomeCompleto.trim(),
        observacoes: obsConjunto.trim(),
        nomeCompleto: nomeCompleto.trim(),
        empresa: empresa.trim(),
        numRegistro: numRegistro.trim(),
        gerencia: gerencia.trim(),
        area: area.trim(),
        email: email.trim(),
        telefoneRamal: telefoneRamal.trim(),
        celular: celular.trim(),
        equipamento: equipamento.trim(),
        localInstalacao: localInstalacao.trim(),
        setor: setor.trim(),
        numNota: numNota.trim(),
        numOrdem: numOrdem.trim(),
        numEquipamento: numEquipamento.trim(),
        numConjunto: numConjunto.trim() || codigoConjunto.trim(),
        componentes: selectedComponents,
        dataCriacao: new Date().toLocaleDateString("pt-BR")
      };
      setConjuntos([newConjunto, ...conjuntos]);
      triggerToast("Novo conjunto cadastrado com sucesso!");
    }

    setActiveTab("CONJUNTOS");
  };

  const handleDeleteConjunto = (id: string, title?: string) => {
    const cj = conjuntos.find((c) => c.id === id);
    const label = title || (cj ? `${cj.codigo} - ${cj.nome}` : "Conjunto");
    setItemToDelete({ type: "CONJUNTO", id, title: label });
  };

  // Helper to extract stock photo for a material code
  const getMaterialPhotoUrl = (materialCode: string): string | null => {
    if (!materialCode) return null;
    const mat = materials.find((m) => String(m.codigo).trim() === String(materialCode).trim());
    if (!mat) return null;
    const rawQ = mat.colunaQValue || mat.colunaQ;
    const rawR = mat.colunaRValue || mat.colunaR;
    const extracted = extractDrivePhotoUrl(rawQ) || extractDrivePhotoUrl(rawR);
    return extracted ? extracted.rawSrc || extracted.viewLink : null;
  };

  const handleStartLaudoFromModelo = (cj?: Conjunto | null) => {
    setPendingConjuntoForLaudo(cj || null);
    setPromptNumNota("");
    setPromptNumOrdem("");
    setPromptTagIdentificacao("");
    setPromptDataEnvio(new Date().toISOString().split("T")[0]);
    setIsModeloPromptOpen(true);
  };

  const handleConfirmModeloInfo = () => {
    if (!pendingConjuntoForLaudo) {
      triggerToast("Por favor, selecione primeiro o Modelo de Laudo já salvo.", "error");
      return;
    }

    if (!promptNumNota.trim() || !promptNumOrdem.trim() || !promptTagIdentificacao.trim()) {
      triggerToast("Não é possível criar novo laudo sem informar N° NOTA, N° ORDEM e TAG/N° DE IDENTIFICAÇÃO.", "error");
      return;
    }

    if (pendingConjuntoForLaudo) {
      const cj = pendingConjuntoForLaudo;
      setEditingLaudoId(null);
      const nextNum = laudos.length + 1;
      setLaudoNumero(`LAUDO-${new Date().getFullYear()}-${String(nextNum).padStart(3, "0")}`);
      setLaudoTipo("Vistoria");
      setLaudoStatus("Aprovado");
      setLaudoDiagnostico("");

      setSelectedConjuntoForLaudo(cj);
      setLaudoMatCodigo(cj.codigo);
      setLaudoMatNome(cj.nome);
      setLaudoTecnico(cj.responsavel || "");
      setLaudoNomeCompleto(cj.nomeCompleto || cj.responsavel || "");
      setLaudoEmpresa(cj.empresa || "");
      setLaudoNumRegistro(cj.numRegistro || "");
      setLaudoGerencia(cj.gerencia || "");
      setLaudoArea(cj.area || "");
      setLaudoEmail(cj.email || "");
      setLaudoTelefoneRamal(cj.telefoneRamal || "");
      setLaudoCelular(cj.celular || "");
      setLaudoEquipamento(cj.equipamento || cj.nome || "");
      setLaudoLocalInstalacao(cj.localInstalacao || "");
      setLaudoSetor(cj.setor || cj.categoria || "");

      // Inserir as novas informações exigidas no laudo modelo
      setLaudoNumNota(promptNumNota.trim());
      setLaudoNumOrdem(promptNumOrdem.trim());
      setLaudoNumConjunto(promptTagIdentificacao.trim());
      setLaudoNumEquipamento(promptTagIdentificacao.trim());

      // Popular os itens avaliados do modelo do conjunto
      const evaluations: ItemLaudoEvaluation[] = cj.componentes.map((comp) => {
        const photo = getMaterialPhotoUrl(comp.materialCodigo);
        const qMap: Partial<Record<AcaoTecnicaItem, number>> = {
          "APROVEITAR": comp.quantidade,
          "EXECUTAR": 0,
          "INSTALAR COMP CONTRATADA": 0,
          "INSTALAR COMP USIM": 0,
          "RECUPERAR": 0,
          "SUBSTITUIR COMP CONTRATADA": 0,
          "SUBSTITUIR COMP USIM": 0
        };
        return {
          materialCodigo: comp.materialCodigo,
          materialNome: comp.materialNome,
          quantidade: comp.quantidade,
          umb: comp.umb,
          precoUnitario: comp.precoUnitario,
          acao: "APROVEITAR",
          quantidadesAcao: qMap,
          fotoEstoque: photo || undefined,
          fotoAdicional1: undefined,
          fotoAdicional2: undefined,
          observacao: ""
        };
      });
      setLaudoEvaluatedItems(evaluations);
      setCurrentEvalIndex(0);
      setLaudoItemViewMode("SINGLE");

      // Pre-configurar a Data de Recebimento com a Data de Envio do laudo modelo
      const defaultRec = toISODateString(promptDataEnvio || new Date().toISOString().split("T")[0]);
      setLaudoDataRecebimento(defaultRec);
      const defaultSched = getDefaultCronograma(defaultRec);
      setLaudoCronograma(defaultSched);
      const lastEnd = defaultSched[defaultSched.length - 1]?.dataFim || defaultRec;
      setLaudoPrevEntrega(lastEnd);
      setLaudoWizardStep("AVALIAR_ITENS");
      setIsNewLaudoOpen(true);
      triggerToast(`Novo laudo modelo gerado com sucesso para ${cj.nome}!`);
    }

    setIsModeloPromptOpen(false);
    setPendingConjuntoForLaudo(null);
  };

  const handleSelectConjuntoForLaudo = (cj: Conjunto | null) => {
    if (cj) {
      handleStartLaudoFromModelo(cj);
    } else {
      setSelectedConjuntoForLaudo(null);
      setLaudoMatCodigo("");
      setLaudoMatNome("");
      setLaudoEvaluatedItems([]);
    }
  };

  // Open New Laudo Form
  const handleOpenNewLaudo = () => {
    setEditingLaudoId(null);
    const nextNum = laudos.length + 1;
    setLaudoNumero(`LAUDO-${new Date().getFullYear()}-${String(nextNum).padStart(3, "0")}`);
    setLaudoTipo("Vistoria");
    setLaudoMatCodigo("");
    setLaudoMatNome("");
    setLaudoNumeroSerie("");
    setLaudoStatus("Aprovado");
    setLaudoDiagnostico("");
    setLaudoTecnico("");

    setLaudoNomeCompleto("");
    setLaudoEmpresa("");
    setLaudoNumRegistro("");
    setLaudoGerencia("");
    setLaudoArea("");
    setLaudoEmail("");
    setLaudoTelefoneRamal("");
    setLaudoCelular("");
    setLaudoEquipamento("");
    setLaudoLocalInstalacao("");
    setLaudoSetor("");

    setLaudoNumNota("");
    setLaudoNumOrdem("");
    setLaudoNumEquipamento("");
    setLaudoNumConjunto("");

    setLaudoWizardStep("SELECIONAR_CONJUNTO");
    setSelectedConjuntoForLaudo(null);
    setLaudoEvaluatedItems([]);
    const defaultRec = new Date().toISOString().split("T")[0];
    setLaudoDataRecebimento(defaultRec);
    const defaultSched = getDefaultCronograma(defaultRec);
    setLaudoCronograma(defaultSched);
    const lastEnd = defaultSched[defaultSched.length - 1]?.dataFim || defaultRec;
    setLaudoPrevEntrega(lastEnd);
    setLaudoUnidadeDuracaoGlobal("Dias");
    setCurrentEvalIndex(0);
    setLaudoItemViewMode("SINGLE");
    setIsNewLaudoOpen(true);
  };

  const handleOpenEditLaudo = (ld: Laudo) => {
    setEditingLaudoId(ld.id);
    setLaudoNumero(ld.numero);
    setLaudoTipo(ld.tipo);
    setLaudoMatCodigo(ld.materialCodigo || "");
    setLaudoMatNome(ld.materialNome || "");
    setLaudoNumeroSerie(ld.numeroSerie || "");
    setLaudoStatus(ld.status || "Aprovado");
    setLaudoDiagnostico(ld.diagnostico || "");
    setLaudoTecnico(ld.tecnico || "");

    setLaudoNomeCompleto(ld.nomeCompleto || "");
    setLaudoEmpresa(ld.empresa || "");
    setLaudoNumRegistro(ld.numRegistro || "");
    setLaudoGerencia(ld.gerencia || "");
    setLaudoArea(ld.area || "");
    setLaudoEmail(ld.email || "");
    setLaudoTelefoneRamal(ld.telefoneRamal || "");
    setLaudoCelular(ld.celular || "");
    setLaudoEquipamento(ld.equipamento || "");
    setLaudoLocalInstalacao(ld.localInstalacao || "");
    setLaudoSetor(ld.setor || "");

    setLaudoNumNota(ld.numNota || "");
    setLaudoNumOrdem(ld.numOrdem || "");
    setLaudoNumEquipamento(ld.numEquipamento || "");
    setLaudoNumConjunto(ld.numConjunto || "");

    if (ld.conjuntoId) {
      const foundCj = conjuntos.find((c) => c.id === ld.conjuntoId);
      if (foundCj) setSelectedConjuntoForLaudo(foundCj);
      else setSelectedConjuntoForLaudo(null);
    } else {
      setSelectedConjuntoForLaudo(null);
    }

    const rawItems: ItemLaudoEvaluation[] = ld.itensAvaliados ? JSON.parse(JSON.stringify(ld.itensAvaliados)) : [];
    const itemsWithPhotos = rawItems.map((item) => {
      if (!item.fotoEstoque && item.materialCodigo) {
        const stockPhoto = getMaterialPhotoUrl(item.materialCodigo);
        if (stockPhoto) {
          return { ...item, fotoEstoque: stockPhoto };
        }
      }
      return item;
    });
    setLaudoEvaluatedItems(itemsWithPhotos);
    const recDate = toISODateString(ld.dataRecebimento || ld.data);
    setLaudoDataRecebimento(recDate);
    setLaudoUnidadeDuracaoGlobal(ld.unidadeDuracaoGlobal || "Dias");

    if (ld.cronograma && ld.cronograma.length > 0) {
      const cron = JSON.parse(JSON.stringify(ld.cronograma));
      setLaudoCronograma(cron);
      const sortedEnds = [...cron].sort((a, b) => (a.dataFim || "").localeCompare(b.dataFim || ""));
      setLaudoPrevEntrega(ld.prevEntrega || sortedEnds[sortedEnds.length - 1]?.dataFim || recDate);
    } else {
      const defaultSched = getDefaultCronograma(recDate);
      setLaudoCronograma(defaultSched);
      const lastEnd = defaultSched[defaultSched.length - 1]?.dataFim || recDate;
      setLaudoPrevEntrega(ld.prevEntrega || lastEnd);
    }
    setCurrentEvalIndex(0);
    setLaudoItemViewMode("SINGLE");
    setLaudoWizardStep("AVALIAR_ITENS");
    setViewingLaudoModal(null);
    setIsNewLaudoOpen(true);
    triggerToast(`Modo de edição do Laudo Técnico "${ld.numero}" ativado.`);
  };

  const handleItemPhotoUpload = (
    index: number,
    slot: "fotoEstoque" | "fotoAdicional1" | "fotoAdicional2" | "fotoAdicional3" | "fotoAdicional4" | "fotoAdicional5",
    file: File
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        const updated = [...laudoEvaluatedItems];
        updated[index][slot] = reader.result;
        setLaudoEvaluatedItems(updated);
        triggerToast(`Foto atualizada no Item #${index + 1}!`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleItemPhotoRemove = (
    index: number,
    slot: "fotoEstoque" | "fotoAdicional1" | "fotoAdicional2" | "fotoAdicional3" | "fotoAdicional4" | "fotoAdicional5"
  ) => {
    const updated = [...laudoEvaluatedItems];
    updated[index][slot] = undefined;
    setLaudoEvaluatedItems(updated);
    triggerToast(`Foto removida do Item #${index + 1}.`);
  };

  const handleFetchStockPhotoForItem = (index: number) => {
    const item = laudoEvaluatedItems[index];
    if (!item || !item.materialCodigo) return;
    const stockPhoto = getMaterialPhotoUrl(item.materialCodigo);
    if (stockPhoto) {
      const updated = [...laudoEvaluatedItems];
      updated[index].fotoEstoque = stockPhoto;
      setLaudoEvaluatedItems(updated);
      triggerToast(`Foto do Estoque (NI: ${item.materialCodigo}) vinculada com sucesso!`);
    } else {
      triggerToast(`Nenhuma foto cadastrada para o material NI ${item.materialCodigo} no estoque.`, "info");
    }
  };

  const handleSetItemAcao = (index: number, acao: AcaoTecnicaItem) => {
    const updated = [...laudoEvaluatedItems];
    updated[index].acao = acao;
    setLaudoEvaluatedItems(updated);
  };

  const handleSetItemAcaoQuantity = (index: number, acId: AcaoTecnicaItem, qty: number) => {
    const updated = [...laudoEvaluatedItems];
    const item = { ...updated[index] };
    const targetQty = Number(item.quantidade) || 0;

    let currentMap: Record<AcaoTecnicaItem, number>;
    if (item.quantidadesAcao) {
      currentMap = {
        "APROVEITAR": 0,
        "EXECUTAR": 0,
        "INSTALAR COMP CONTRATADA": 0,
        "INSTALAR COMP USIM": 0,
        "RECUPERAR": 0,
        "SUBSTITUIR COMP CONTRATADA": 0,
        "SUBSTITUIR COMP USIM": 0,
        ...item.quantidadesAcao
      };
    } else {
      currentMap = {
        "APROVEITAR": targetQty,
        "EXECUTAR": 0,
        "INSTALAR COMP CONTRATADA": 0,
        "INSTALAR COMP USIM": 0,
        "RECUPERAR": 0,
        "SUBSTITUIR COMP CONTRATADA": 0,
        "SUBSTITUIR COMP USIM": 0
      };
      if (item.acao && item.acao !== "APROVEITAR") {
        currentMap[item.acao] = targetQty;
        currentMap["APROVEITAR"] = 0;
      }
    }

    const oldQty = Number(currentMap[acId] || 0);
    const newQty = Math.max(0, qty);
    const delta = newQty - oldQty;

    if (acId === "APROVEITAR") {
      currentMap["APROVEITAR"] = newQty;
    } else {
      currentMap[acId] = newQty;

      if (delta > 0) {
        // First, deduct from APROVEITAR
        const takeFromAproveitar = Math.min(Number(currentMap["APROVEITAR"] || 0), delta);
        currentMap["APROVEITAR"] -= takeFromAproveitar;
        let remainingNeeded = delta - takeFromAproveitar;

        // If more quantity is required, deduct/reallocate from other actions
        if (remainingNeeded > 0) {
          for (const ac of ACOES_TECNICAS) {
            if (ac.id !== acId && ac.id !== "APROVEITAR") {
              const available = Number(currentMap[ac.id] || 0);
              if (available > 0) {
                const take = Math.min(available, remainingNeeded);
                currentMap[ac.id] -= take;
                remainingNeeded -= take;
                if (remainingNeeded <= 0) break;
              }
            }
          }
        }
      } else if (delta < 0) {
        // Freed quantity returns to APROVEITAR
        const freed = -delta;
        currentMap["APROVEITAR"] = Number(currentMap["APROVEITAR"] || 0) + freed;
      }
    }

    item.quantidadesAcao = currentMap;

    let maxAc: AcaoTecnicaItem = acId;
    let maxVal = -1;
    ACOES_TECNICAS.forEach((ac) => {
      const val = Number(currentMap[ac.id] || 0);
      if (val > maxVal && val > 0) {
        maxVal = val;
        maxAc = ac.id;
      }
    });
    item.acao = maxAc;

    updated[index] = item;
    setLaudoEvaluatedItems(updated);
  };

  const handleSetItemAllToAcao = (index: number, acId: AcaoTecnicaItem) => {
    const updated = [...laudoEvaluatedItems];
    const item = { ...updated[index] };
    const qMap: Partial<Record<AcaoTecnicaItem, number>> = {
      "APROVEITAR": 0,
      "EXECUTAR": 0,
      "INSTALAR COMP CONTRATADA": 0,
      "INSTALAR COMP USIM": 0,
      "RECUPERAR": 0,
      "SUBSTITUIR COMP CONTRATADA": 0,
      "SUBSTITUIR COMP USIM": 0
    };
    qMap[acId] = item.quantidade;
    item.quantidadesAcao = qMap;
    item.acao = acId;
    updated[index] = item;
    setLaudoEvaluatedItems(updated);
  };

  const handleSetItemObs = (index: number, obs: string) => {
    const updated = [...laudoEvaluatedItems];
    updated[index].observacao = obs;
    setLaudoEvaluatedItems(updated);
  };

  const handleSaveLaudo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!laudoMatCodigo.trim() && !laudoMatNome.trim()) {
      triggerToast("Preencha o código ou nome do equipamento/material.", "error");
      return;
    }
    if (!laudoDiagnostico.trim()) {
      triggerToast("O diagnóstico técnico do laudo é obrigatório.", "error");
      return;
    }

    const existingData = editingLaudoId ? laudos.find((l) => l.id === editingLaudoId)?.data : null;

    const newLaudo: Laudo = {
      id: editingLaudoId || Date.now().toString(),
      numero: laudoNumero || `LAUDO-${Date.now().toString().slice(-4)}`,
      tipo: laudoTipo,
      materialCodigo: laudoMatCodigo.trim(),
      materialNome: laudoMatNome.trim() || laudoMatCodigo.trim(),
      numeroSerie: laudoNumeroSerie.trim(),
      status: laudoStatus,
      diagnostico: laudoDiagnostico.trim(),
      tecnico: laudoTecnico.trim() || "Técnico Responsável",
      data: existingData || new Date().toLocaleDateString("pt-BR"),
      dataRecebimento: laudoDataRecebimento,
      prevEntrega: laudoPrevEntrega,
      unidadeDuracaoGlobal: laudoUnidadeDuracaoGlobal,
      // Conjunto Base e Cabeçalho
      conjuntoId: selectedConjuntoForLaudo?.id,
      conjuntoCodigo: selectedConjuntoForLaudo?.codigo,
      conjuntoNome: selectedConjuntoForLaudo?.nome,
      nomeCompleto: laudoNomeCompleto.trim(),
      empresa: laudoEmpresa.trim(),
      numRegistro: laudoNumRegistro.trim(),
      gerencia: laudoGerencia.trim(),
      area: laudoArea.trim(),
      email: laudoEmail.trim(),
      telefoneRamal: laudoTelefoneRamal.trim(),
      celular: laudoCelular.trim(),
      equipamento: laudoEquipamento.trim() || laudoMatNome.trim(),
      localInstalacao: laudoLocalInstalacao.trim(),
      setor: laudoSetor.trim(),
      numNota: laudoNumNota.trim(),
      numOrdem: laudoNumOrdem.trim(),
      numEquipamento: laudoNumEquipamento.trim(),
      numConjunto: laudoNumConjunto.trim(),
      itensAvaliados: laudoEvaluatedItems,
      cronograma: laudoCronograma
    };

    if (editingLaudoId) {
      setLaudos(laudos.map((l) => (l.id === editingLaudoId ? newLaudo : l)));
      triggerToast(`Laudo Técnico "${newLaudo.numero}" atualizado com sucesso!`);
    } else {
      setLaudos([newLaudo, ...laudos]);
      triggerToast("Laudo Técnico gerado e gravado com sucesso!");
    }

    // Criar e baixar arquivo .JSON automaticamente para salvar em qualquer lugar do computador
    downloadLaudoJSON(newLaudo);

    setEditingLaudoId(null);
    setIsNewLaudoOpen(false);
  };

  const getDraftLaudo = (): Laudo => {
    const existingData = editingLaudoId ? laudos.find((l) => l.id === editingLaudoId)?.data : null;
    return {
      id: editingLaudoId || Date.now().toString(),
      numero: laudoNumero || `LAUDO-${Date.now().toString().slice(-4)}`,
      tipo: laudoTipo,
      materialCodigo: laudoMatCodigo.trim(),
      materialNome: laudoMatNome.trim() || laudoMatCodigo.trim(),
      numeroSerie: laudoNumeroSerie.trim(),
      status: laudoStatus,
      diagnostico: laudoDiagnostico.trim() || "Parecer técnico em elaboração.",
      tecnico: laudoTecnico.trim() || "Técnico Responsável",
      data: existingData || new Date().toLocaleDateString("pt-BR"),
      dataRecebimento: laudoDataRecebimento,
      prevEntrega: laudoPrevEntrega,
      unidadeDuracaoGlobal: laudoUnidadeDuracaoGlobal,
      conjuntoId: selectedConjuntoForLaudo?.id,
      conjuntoCodigo: selectedConjuntoForLaudo?.codigo,
      conjuntoNome: selectedConjuntoForLaudo?.nome,
      nomeCompleto: laudoNomeCompleto.trim(),
      empresa: laudoEmpresa.trim(),
      numRegistro: laudoNumRegistro.trim(),
      gerencia: laudoGerencia.trim(),
      area: laudoArea.trim(),
      email: laudoEmail.trim(),
      telefoneRamal: laudoTelefoneRamal.trim(),
      celular: laudoCelular.trim(),
      equipamento: laudoEquipamento.trim() || laudoMatNome.trim(),
      localInstalacao: laudoLocalInstalacao.trim(),
      setor: laudoSetor.trim(),
      numNota: laudoNumNota.trim(),
      numOrdem: laudoNumOrdem.trim(),
      numEquipamento: laudoNumEquipamento.trim(),
      numConjunto: laudoNumConjunto.trim(),
      itensAvaliados: laudoEvaluatedItems,
      cronograma: laudoCronograma
    };
  };

  const handleDeleteLaudo = (id: string, title?: string) => {
    const ld = laudos.find((l) => l.id === id);
    const label = title || (ld ? `${ld.numero} - ${ld.materialNome || ld.equipamento || 'Laudo'}` : "Laudo");
    setItemToDelete({ type: "LAUDO", id, title: label });
  };

  // PDF Generators
  const exportConjuntoPDF = (cj: Conjunto) => {
    const doc = new jsPDF();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(`FICHA TÉCNICA DE CONJUNTO: ${cj.codigo}`, 14, 20);

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Nome do Conjunto: ${cj.nome}`, 14, 30);
    doc.text(`Categoria/Equipamento: ${cj.categoria || "N/A"}`, 14, 36);
    doc.text(`Responsável Técnico: ${cj.responsavel || "N/A"}`, 14, 42);
    doc.text(`Data de Cadastro: ${cj.dataCriacao}`, 14, 48);

    if (cj.observacoes) {
      doc.text(`Observações: ${cj.observacoes}`, 14, 54);
    }

    let y = cj.observacoes ? 64 : 58;
    doc.setFont("helvetica", "bold");
    doc.text("COMPONENTES / PEÇAS INTEGRANTES:", 14, y);
    y += 8;

    doc.setFontSize(9);
    doc.text("Código", 14, y);
    doc.text("Descrição do Material", 45, y);
    doc.text("Qtd. p/ Conjunto", 140, y);
    doc.text("Custo Est. Unit.", 175, y);
    doc.setLineWidth(0.3);
    doc.line(14, y + 2, 195, y + 2);
    y += 8;

    doc.setFont("helvetica", "normal");
    let totalCost = 0;
    cj.componentes.forEach((comp) => {
      const lineCost = comp.quantidade * (comp.precoUnitario || 0);
      totalCost += lineCost;
      doc.text(String(comp.materialCodigo), 14, y);
      doc.text(String(comp.materialNome).slice(0, 45), 45, y);
      doc.text(`${comp.quantidade} ${comp.umb}`, 140, y);
      doc.text(formatCurrency(comp.precoUnitario), 175, y);
      y += 6;
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
    });

    y += 4;
    doc.line(14, y, 195, y);
    y += 8;
    doc.setFont("helvetica", "bold");
    doc.text(`Custo Total de Materiais do Conjunto: ${formatCurrency(totalCost)}`, 14, y);

    // Passagem de Moldura e Rodapé em todas as páginas da Ficha Técnica do Conjunto
    const totalPages = doc.getNumberOfPages();
    for (let pageIdx = 1; pageIdx <= totalPages; pageIdx++) {
      doc.setPage(pageIdx);
      const pageSize = doc.internal.pageSize;
      const pw = pageSize.getWidth();
      const ph = pageSize.getHeight();

      // Moldura dupla técnica
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.5);
      doc.rect(4, 4, pw - 8, ph - 8, "S");

      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.2);
      doc.rect(5.2, 5.2, pw - 10.4, ph - 10.4, "S");

      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(148, 163, 184);
      doc.text(`Ficha Técnica de Conjunto - Ref. ${cj.codigo}`, 14, ph - 4.5);
      doc.text(`Página ${pageIdx} de ${totalPages}`, pw - 14, ph - 4.5, { align: "right" });
    }

    doc.save(`Ficha_Tecnica_${cj.codigo}.pdf`);
  };

  const loadImageDataUrlForPdf = async (url: string): Promise<string | null> => {
    if (!url) return null;
    if (url.startsWith("data:image/")) {
      return url;
    }

    const driveObj = extractDrivePhotoUrl(url);
    const targetUrl = driveObj ? (driveObj.rawSrc || driveObj.viewLink) : url;

    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = img.width || 200;
          canvas.height = img.height || 200;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
            resolve(dataUrl);
            return;
          }
        } catch (err) {
          console.warn("Canvas conversion failed:", err);
        }
        resolve(null);
      };
      img.onerror = () => {
        fetch(targetUrl)
          .then((res) => res.blob())
          .then((blob) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              if (typeof reader.result === "string") {
                resolve(reader.result);
              } else {
                resolve(null);
              }
            };
            reader.readAsDataURL(blob);
          })
          .catch(() => resolve(null));
      };
      img.src = targetUrl;
    });
  };

  const exportLaudoPDF = async (ld: Laudo) => {
    triggerToast("Gerando PDF com fotos do Laudo Técnico...");
    const doc = new jsPDF();

    const laudoNotaTitle = ld.numNota ? `LAUDO NOTA ${ld.numNota}` : `LAUDO NOTA ${ld.numero}`;

    // Top Header Banner (Page 1)
    doc.setFillColor(15, 23, 42); // Dark Slate 900
    doc.rect(14, 12, 181, 16, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(255, 255, 255);
    doc.text("LAUDO TÉCNICO DE AVALIAÇÃO E CRONOGRAMA", 18, 22);

    doc.setFontSize(10);
    doc.setTextColor(251, 191, 36); // Amber 400
    doc.text(laudoNotaTitle, 190, 22, { align: "right" });

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    doc.text(`Tipo de Laudo: ${ld.tipo}`, 14, 33);
    doc.text(`Data de Emissão: ${formatDateBR(ld.data)}`, 195, 33, { align: "right" });

    // Box de Cabeçalho e Identificação
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    doc.text("INFORMAÇÕES DE CABEÇALHO E IDENTIFICAÇÃO:", 14, 40);

    // Retângulo decorativo de cabeçalho
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.roundedRect(14, 43, 181, 46, 2, 2, "FD");

    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);

    // Truncate helper to avoid text overlap in PDF identification box
    const fmtText = (str: string, maxLen = 42) => {
      const s = str || "N/A";
      return s.length > maxLen ? s.slice(0, maxLen - 3) + "..." : s;
    };

    // Linha 1
    doc.setFont("helvetica", "bold");
    doc.text("Solicitante/Técnico:", 17, 49);
    doc.setFont("helvetica", "normal");
    doc.text(fmtText(ld.nomeCompleto || ld.tecnico || "N/A", 28), 48, 49);

    doc.setFont("helvetica", "bold");
    doc.text("Empresa:", 108, 49);
    doc.setFont("helvetica", "normal");
    doc.text(fmtText(ld.empresa || "N/A", 28), 138, 49);

    // Linha 2
    doc.setFont("helvetica", "bold");
    doc.text("Nº Registro:", 17, 55);
    doc.setFont("helvetica", "normal");
    doc.text(fmtText(ld.numRegistro || "N/A", 28), 48, 55);

    doc.setFont("helvetica", "bold");
    doc.text("Gerência / Área:", 108, 55);
    doc.setFont("helvetica", "normal");
    doc.text(fmtText(`${ld.gerencia || "N/A"} / ${ld.area || "N/A"}`, 28), 138, 55);

    // Linha 3
    doc.setFont("helvetica", "bold");
    doc.text("Nº Nota:", 17, 61);
    doc.setFont("helvetica", "normal");
    doc.text(fmtText(ld.numNota || "N/A", 28), 48, 61);

    doc.setFont("helvetica", "bold");
    doc.text("Nº Ordem (OS):", 108, 61);
    doc.setFont("helvetica", "normal");
    doc.text(fmtText(ld.numOrdem || "N/A", 28), 138, 61);

    // Linha 4
    doc.setFont("helvetica", "bold");
    doc.text("Nº Equipamento:", 17, 67);
    doc.setFont("helvetica", "normal");
    doc.text(fmtText(ld.numEquipamento || "N/A", 28), 48, 67);

    doc.setFont("helvetica", "bold");
    doc.text("Equipamento:", 108, 67);
    doc.setFont("helvetica", "normal");
    doc.text(fmtText(ld.equipamento || ld.conjuntoNome || ld.materialNome || "N/A", 28), 138, 67);

    // Linha 5
    doc.setFont("helvetica", "bold");
    doc.text("Nº Conjunto:", 17, 73);
    doc.setFont("helvetica", "normal");
    doc.text(fmtText(ld.numConjunto || ld.conjuntoCodigo || "N/A", 28), 48, 73);

    doc.setFont("helvetica", "bold");
    doc.text("Local / Setor:", 108, 73);
    doc.setFont("helvetica", "normal");
    doc.text(fmtText(`${ld.localInstalacao || "N/A"} / ${ld.setor || "N/A"}`, 28), 138, 73);

    // Linha 6 - Status
    doc.setFont("helvetica", "bold");
    doc.text("Resultado / Status:", 17, 82);
    doc.setTextColor(2, 132, 199);
    doc.text(ld.status.toUpperCase(), 48, 82);

    doc.setTextColor(15, 23, 42);
    if (ld.numeroSerie) {
      doc.setFont("helvetica", "bold");
      doc.text("Nº Série / Lote:", 108, 82);
      doc.setFont("helvetica", "normal");
      doc.text(fmtText(ld.numeroSerie, 28), 138, 82);
    }

    let y = 96;

    // AVALIAÇÃO TÉCNICA ITEM POR ITEM DO CONJUNTO
    if (ld.itensAvaliados && ld.itensAvaliados.length > 0) {
      const renderTableHeader = (currY: number) => {
        doc.setFillColor(230, 238, 248);
        doc.rect(14, currY, 181, 7, "F");
        doc.setDrawColor(180, 195, 215);
        doc.setLineWidth(0.2);
        doc.rect(14, currY, 181, 7, "S");

        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(30, 58, 138);

        doc.text("Nº", 16, currY + 4.8);
        doc.text("Código", 24, currY + 4.8);
        doc.text("Descrição do Item", 48, currY + 4.8);
        doc.text("Qtd", 108, currY + 4.8);
        doc.text("Ação Recomendada", 128, currY + 4.8);
      };

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(30, 41, 59);
      doc.text("AVALIAÇÃO TÉCNICA ITEM POR ITEM DO CONJUNTO:", 14, y);
      y += 6;

      renderTableHeader(y);
      y += 11;

      for (let idx = 0; idx < ld.itensAvaliados.length; idx++) {
        const item = ld.itensAvaliados[idx];
        const info = getItemActionQuantitiesInfo(item);

        const actionLines: string[] = [];
        ACOES_TECNICAS.forEach((ac) => {
          const q = info.qMap[ac.id] || 0;
          if (q > 0) {
            actionLines.push(`• ${ac.label}: ${q} ${item.umb}`);
          }
        });

        if (actionLines.length === 0) {
          const fallbackAcao = item.acao || "APROVEITAR";
          actionLines.push(`• ${fallbackAcao}: ${item.quantidade} ${item.umb}`);
        }

        doc.setFontSize(7.5);
        doc.setFont("helvetica", "normal");
        const descLines = doc.splitTextToSize(String(item.materialNome || "Item sem descrição"), 56);

        const neededHeight = Math.max(descLines.length * 3.8, actionLines.length * 3.8) + 6;

        if (y + neededHeight > 265) {
          doc.addPage();
          y = 16;
          renderTableHeader(y);
          y += 11;
        }

        const startY = y;
        doc.setFontSize(7.5);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(180, 83, 9);
        doc.text(`${idx + 1}º`, 16, startY);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(15, 23, 42);
        doc.text(String(item.materialCodigo || "-"), 24, startY);
        doc.text(descLines, 48, startY);
        doc.text(`${item.quantidade} ${item.umb}`, 108, startY);

        // Render recommended actions clearly
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        let actY = startY;
        actionLines.forEach((actText) => {
          const splitAct = doc.splitTextToSize(actText, 64);
          doc.text(splitAct, 128, actY);
          actY += splitAct.length * 3.5;
        });

        y = Math.max(startY + descLines.length * 3.8, actY) + 2;

        // Render Photos & Observations for Item in PDF
        const stockPhotoUrl = item.fotoEstoque || (item.materialCodigo ? getMaterialPhotoUrl(item.materialCodigo) : undefined);
        const itemPhotos = [
          stockPhotoUrl,
          item.fotoAdicional1,
          item.fotoAdicional2,
          item.fotoAdicional3,
          item.fotoAdicional4,
          item.fotoAdicional5
        ].filter(Boolean) as string[];

        const hasObs = Boolean(item.observacao && item.observacao.trim());
        const hasPhotos = itemPhotos.length > 0;

        if (hasObs || hasPhotos) {
          // Pre-load photos
          const loadedPhotos: string[] = [];
          if (hasPhotos) {
            for (const photoUrl of itemPhotos) {
              try {
                const imgData = await loadImageDataUrlForPdf(photoUrl);
                if (imgData) loadedPhotos.push(imgData);
              } catch (err) {
                console.warn("Erro ao carregar foto para PDF:", err);
              }
            }
          }

          const obsWidth = loadedPhotos.length > 0 ? 98 : 135;
          let obsLines: string[] = [];
          if (hasObs) {
            doc.setFont("helvetica", "italic");
            doc.setFontSize(6.8);
            obsLines = doc.splitTextToSize(`Obs: ${item.observacao?.trim()}`, obsWidth);
          }

          const photoRows = loadedPhotos.length > 0 ? Math.ceil(loadedPhotos.length / 3) : 0;
          const photosHeight = photoRows * 18;
          const obsHeight = obsLines.length * 3.3;
          const subBlockHeight = Math.max(photosHeight, obsHeight);

          if (y + subBlockHeight > 265 && subBlockHeight < 200) {
            doc.addPage();
            y = 16;
          }

          const subStartY = y;
          let photoEndY = subStartY;
          let obsEndY = subStartY;

          // Render Photos Flush Left (Margin 14mm)
          if (loadedPhotos.length > 0) {
            let photoX = 14;
            let photoY = subStartY;
            let photosInRow = 0;

            for (const imgData of loadedPhotos) {
              if (photosInRow >= 3) {
                photoX = 14;
                photoY += 18;
                photosInRow = 0;
              }
              doc.addImage(imgData, "JPEG", photoX, photoY, 21, 15);
              doc.setDrawColor(203, 213, 225);
              doc.setLineWidth(0.15);
              doc.rect(photoX, photoY, 21, 15);
              photoX += 24;
              photosInRow++;
            }
            photoEndY = photoY + 16;
          }

          // Render Observations Flush Right (Margin 195mm)
          if (obsLines.length > 0) {
            doc.setFont("helvetica", "italic");
            doc.setFontSize(6.8);
            doc.setTextColor(100, 116, 139);

            let curObsY = subStartY + 3;
            for (const line of obsLines) {
              if (curObsY + 3.3 > 265) {
                doc.addPage();
                curObsY = 16;
              }
              doc.text(line, 195, curObsY, { align: "right" });
              curObsY += 3.3;
            }
            obsEndY = curObsY;
          }

          y = Math.max(photoEndY, obsEndY) + 1;
        }

        y += 2;
        doc.setDrawColor(226, 232, 240);
        doc.line(14, y, 195, y);
        y += 4;
      }
      y += 4;
    }

    // PARECER / DIAGNÓSTICO TÉCNICO GERAL
    if (y + 30 > 265) {
      doc.addPage();
      y = 16;
    }

    doc.setFontSize(9.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 41, 59);
    doc.text("PARECER / DIAGNÓSTICO TÉCNICO GERAL:", 14, y);
    y += 5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);

    const splitDiag = doc.splitTextToSize(ld.diagnostico || "Nenhum parecer registrado.", 175);
    const diagBoxHeight = splitDiag.length * 4.2 + 6;

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.roundedRect(14, y, 181, diagBoxHeight, 1.5, 1.5, "FD");

    doc.text(splitDiag, 17, y + 5);

    y = y + diagBoxHeight + 10;

    // Assinatura Técnica se não houver Cronograma na próxima página
    if (!ld.cronograma || ld.cronograma.length === 0) {
      if (y + 25 > 265) {
        doc.addPage();
        y = 20;
      }

      doc.setFontSize(8.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text(`Técnico Responsável: ${ld.tecnico || ld.nomeCompleto || "ADRIANO DE OLIVEIRA"}`, 14, y);

      doc.setDrawColor(100, 116, 139);
      doc.setLineWidth(0.3);
      doc.line(115, y + 10, 195, y + 10);

      doc.setFontSize(7.5);
      doc.setFont("helvetica", "normal");
      doc.text("Assinatura do Responsável Técnico", 155, y + 14, { align: "center" });
    }

    // CRONOGRAMA DE PROJETO (PÁGINA DEDICADA EM ORIENTAÇÃO PAISAGEM)
    if (ld.cronograma && ld.cronograma.length > 0) {
      doc.addPage("a4", "landscape");

      const pWidth = 297; // A4 Landscape Width in mm
      const pHeight = 210; // A4 Landscape Height in mm
      const marginX = 15;
      const contentWidth = pWidth - marginX * 2; // 267 mm

      const sortedByStart = [...ld.cronograma].sort((a, b) => (a.dataInicio || "").localeCompare(b.dataInicio || ""));
      const recDate = ld.dataRecebimento || sortedByStart[0]?.dataInicio || new Date().toISOString().split("T")[0];
      const sortedByEnd = [...ld.cronograma].sort((a, b) => (a.dataFim || "").localeCompare(b.dataFim || ""));
      const endCalculated = sortedByEnd[sortedByEnd.length - 1]?.dataFim || recDate;
      const prevDelivery = ld.prevEntrega || endCalculated;

      let ganttMinDate = recDate;
      if (sortedByStart[0]?.dataInicio && sortedByStart[0].dataInicio < ganttMinDate) {
        ganttMinDate = sortedByStart[0].dataInicio;
      }

      let ganttMaxDate = prevDelivery;
      if (sortedByEnd[sortedByEnd.length - 1]?.dataFim && sortedByEnd[sortedByEnd.length - 1].dataFim > ganttMaxDate) {
        ganttMaxDate = sortedByEnd[sortedByEnd.length - 1].dataFim;
      }

      const ganttSpanDays = Math.max(1, diffDaysBetweenDateStrs(ganttMinDate, ganttMaxDate));

      const totalProgSum = ld.cronograma.reduce((acc, t) => acc + (t.progresso || 0), 0);
      const avgProgress = Math.round(totalProgSum / ld.cronograma.length);

      let ly = 13;

      const taskCount = ld.cronograma.length;
      const titleFontSize = taskCount > 15 ? 9.5 : 10.5;

      // TÍTULO DA PÁGINA EM PAISAGEM
      doc.setFontSize(titleFontSize);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text("GRÁFICO DE GANTT DE PREVISÃO DO PROJETO (ESTILO MS PROJECT)", marginX, ly + 2.5);

      doc.setFontSize(taskCount > 15 ? 7.0 : 7.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(100, 116, 139);
      doc.text("CRONOGRAMA EXECUTIVO DO EQUIPAMENTO (ORIENTAÇÃO PAISAGEM)", pWidth - marginX, ly + 2.5, { align: "right" });

      ly += 5.5;

      // CARD DE RESUMO DO CRONOGRAMA
      const cardH = taskCount > 18 ? 7.5 : (taskCount > 10 ? 9.0 : 11.0);
      const cardFontSize = taskCount > 18 ? 6.2 : 7.0;

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.roundedRect(marginX, ly, contentWidth, cardH, 1.5, 1.5, "FD");

      doc.setFontSize(cardFontSize);
      doc.setTextColor(15, 23, 42);

      const row1Y = ly + (cardH > 8.5 ? 3.8 : 2.8);
      const row2Y = ly + (cardH > 8.5 ? 8.0 : 5.8);

      // Linha 1 Resumo
      doc.setFont("helvetica", "bold");
      doc.text("1. Data Recebimento:", marginX + 3, row1Y);
      doc.setFont("helvetica", "normal");
      doc.text(formatDateBR(recDate), marginX + 30, row1Y);

      doc.setFont("helvetica", "bold");
      doc.text("2. Prev. Entrega:", marginX + 65, row1Y);
      doc.setFont("helvetica", "normal");
      doc.text(formatDateBR(prevDelivery), marginX + 88, row1Y);

      doc.setFont("helvetica", "bold");
      doc.text("3. Duração Total:", marginX + 125, row1Y);
      doc.setFont("helvetica", "normal");
      doc.text(`${ganttSpanDays} dias úteis (${ganttSpanDays * 8}h úteis)`, marginX + 150, row1Y);

      // Linha 2 Resumo
      if (cardH >= 7.5) {
        doc.setFont("helvetica", "bold");
        doc.text("4. Escopo do Projeto:", marginX + 3, row2Y);
        doc.setFont("helvetica", "normal");
        doc.text(`${taskCount} atividades/etapas planejadas (Planejamento Base)`, marginX + 30, row2Y);

        doc.setFont("helvetica", "bold");
        doc.text("5. Progresso Geral:", marginX + 125, row2Y);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(2, 132, 199);
        doc.text(`${avgProgress}% Concluído`, marginX + 150, row2Y);
      }

      ly += cardH + 2.0;

      // TABELA + GANTT TIMELINE SPLIT
      const tableW = 110;
      const timelineW = contentWidth - tableW; // 157 mm
      const timelineX = marginX + tableW; // 125 mm

      // Header Row Height
      const headerH = taskCount > 18 ? 5.0 : 6.0;
      const headerFontSize = taskCount > 18 ? 5.8 : 6.5;

      doc.setFillColor(230, 238, 248);
      doc.rect(marginX, ly, contentWidth, headerH, "F");
      doc.setDrawColor(180, 195, 215);
      doc.rect(marginX, ly, contentWidth, headerH, "S");

      doc.line(timelineX, ly, timelineX, ly + headerH);

      doc.setFontSize(headerFontSize);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 58, 138);

      const hTextY = ly + headerH * 0.68;
      doc.text("ID", marginX + 1.5, hTextY);
      doc.text("Atividade / Premissa do Projeto", marginX + 9.5, hTextY);
      doc.text("Duração", marginX + 52, hTextY);
      doc.text("Início", marginX + 66, hTextY);
      doc.text("Término", marginX + 80, hTextY);
      doc.text("Pred.", marginX + 94, hTextY);

      const colStepW = timelineW / ganttSpanDays;

      // Draw Timeline Ticks with smart step frequency
      const tickStep = ganttSpanDays <= 16 ? 1 : (ganttSpanDays <= 32 ? 2 : (ganttSpanDays <= 60 ? 4 : 7));

      for (let d = 0; d < ganttSpanDays; d++) {
        const tickDateStr = addDaysToDateStr(ganttMinDate, d);
        const tickX = timelineX + d * colStepW;
        const tickLabel = formatDateBR(tickDateStr).slice(0, 5);
        const dayOfWeek = getDayOfWeekShortBR(tickDateStr);

        if (d > 0) {
          doc.setDrawColor(210, 220, 230);
          doc.line(tickX, ly, tickX, ly + headerH);
        }

        if (d % tickStep === 0) {
          doc.setFontSize(ganttSpanDays <= 16 ? 5.5 : 4.8);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(30, 41, 59);

          if (ganttSpanDays <= 16) {
            doc.text(`${tickLabel}`, tickX + colStepW / 2, ly + 2.5, { align: "center" });
            doc.setFontSize(4.5);
            doc.setFont("helvetica", "normal");
            doc.setTextColor(100, 116, 139);
            doc.text(dayOfWeek, tickX + colStepW / 2, ly + headerH - 0.8, { align: "center" });
          } else {
            doc.text(`${tickLabel}`, tickX + (colStepW * tickStep) / 2, hTextY, { align: "center" });
          }
        }
      }

      ly += headerH;

      // Render Each Task Row with EXACT single-page height calculation
      const maxTableBottomY = pHeight - 21; // Keep at least 21mm for legend and signature
      const availableTableHeight = maxTableBottomY - ly;
      const rowH = Math.min(6.5, Math.max(2.2, availableTableHeight / taskCount));

      // Font sizes & bar sizes calculated dynamically from rowH
      let rowFontSize = 6.0;
      let barFontSize = 4.8;
      if (rowH < 3.2) {
        rowFontSize = 4.0;
        barFontSize = 3.5;
      } else if (rowH < 4.5) {
        rowFontSize = 4.8;
        barFontSize = 4.0;
      } else if (rowH < 5.5) {
        rowFontSize = 5.4;
        barFontSize = 4.4;
      }

      const barH = Math.max(1.5, Math.min(rowH - 0.6, rowH * 0.65));

      ld.cronograma.forEach((tsk, idx) => {
        if (idx % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(marginX, ly, contentWidth, rowH, "F");
        }

        doc.setDrawColor(226, 232, 240);
        doc.line(marginX, ly + rowH, marginX + contentWidth, ly + rowH);

        for (let d = 1; d < ganttSpanDays; d++) {
          const tickX = timelineX + d * colStepW;
          doc.setDrawColor(238, 242, 246);
          doc.line(tickX, ly, tickX, ly + rowH);
        }

        const textY = ly + rowH * 0.70;

        // Table Content
        doc.setFontSize(rowFontSize);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(180, 83, 9);
        doc.text(tsk.id, marginX + 1.5, textY);

        const nameTrunc = doc.splitTextToSize(tsk.nome, 40)[0];
        doc.setFont("helvetica", tsk.isPremissa ? "italic" : "normal");
        doc.setTextColor(tsk.isPremissa ? 126 : 15, tsk.isPremissa ? 34 : 23, tsk.isPremissa ? 206 : 42);
        doc.text(nameTrunc, marginX + 9.5, textY);

        const durVal = tsk.duracaoVal ?? tsk.duracaoDias;
        const durUnit = tsk.unidadeDuracao || "Dias";
        const unitAbbr = durUnit === 'Horas' ? 'h' : durUnit === 'Meses' ? 'm' : durUnit === 'Anos' ? 'a' : 'd';
        const durStr = durUnit === 'Horas' ? `${tsk.duracaoHorasMin || formatHoursToHHMM(typeof durVal === 'number' ? durVal : 8)}h` : `${durVal}${unitAbbr}`;
        doc.setFont("helvetica", "bold");
        doc.setTextColor(51, 65, 85);
        doc.text(durStr, marginX + 52, textY);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        doc.text(formatDateBR(tsk.dataInicio), marginX + 66, textY);
        doc.text(formatDateBR(tsk.dataFim), marginX + 80, textY);

        const predStr = tsk.predecessoras && tsk.predecessoras.length > 0 ? tsk.predecessoras.join(",") : "-";
        doc.text(predStr, marginX + 94, textY);

        // Timeline Bar - Clamped safely inside timelineW
        const startOffset = Math.max(0, diffDaysBetweenDateStrs(ganttMinDate, tsk.dataInicio) - 1);
        const taskDays = Math.max(1, diffDaysBetweenDateStrs(tsk.dataInicio, tsk.dataFim));

        const rawBarX = timelineX + (startOffset / ganttSpanDays) * timelineW;
        const barX = Math.max(timelineX + 0.2, Math.min(timelineX + timelineW - 2.0, rawBarX));

        const availBarW = (timelineX + timelineW - 0.2) - barX;
        const rawBarW = (taskDays / ganttSpanDays) * timelineW;
        const barW = Math.max(1.8, Math.min(availBarW, rawBarW));

        if (tsk.isPremissa) {
          doc.setFillColor(147, 51, 234);
        } else if (tsk.status === "Concluído") {
          doc.setFillColor(16, 185, 129);
        } else if (tsk.status === "Em Andamento") {
          doc.setFillColor(245, 158, 11);
        } else if (tsk.status === "Atrasado") {
          doc.setFillColor(239, 68, 68);
        } else {
          doc.setFillColor(37, 99, 235);
        }

        doc.roundedRect(barX, ly + (rowH - barH) / 2, barW, barH, 0.5, 0.5, "F");

        if (rowH >= 3.0) {
          const barLabel = durUnit === 'Horas' ? `${tsk.duracaoHorasMin || formatHoursToHHMM(typeof durVal === 'number' ? durVal : 8)}h` : `${durVal}${unitAbbr}`;
          doc.setFontSize(barFontSize);
          doc.setFont("helvetica", "bold");

          const approxLabelWidth = barLabel.length * 1.0;

          if (barW > approxLabelWidth + 3) {
            doc.setTextColor(255, 255, 255);
            doc.text(barLabel, barX + 1.0, ly + (rowH / 2) + 0.8);
          } else if (barX + barW + approxLabelWidth + 0.8 <= timelineX + timelineW) {
            doc.setTextColor(71, 85, 105);
            doc.text(barLabel, barX + barW + 0.8, ly + (rowH / 2) + 0.8);
          } else if (barX - approxLabelWidth - 0.8 >= timelineX) {
            doc.setTextColor(71, 85, 105);
            doc.text(barLabel, barX - approxLabelWidth - 0.8, ly + (rowH / 2) + 0.8);
          }
        }

        ly += rowH;
      });

      // LEGENDA DO CRONOGRAMA EM PAISAGEM (POSICIONADA COM SEGURANÇA)
      const legendY = Math.min(ly + 2.0, pHeight - 18);
      doc.setFontSize(6.0);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(51, 65, 85);
      doc.text("Legenda:", marginX, legendY);

      doc.setFillColor(37, 99, 235);
      doc.rect(marginX + 15, legendY - 2.0, 2.5, 2.5, "F");
      doc.setFont("helvetica", "normal");
      doc.text("Planejada", marginX + 19, legendY);

      doc.setFillColor(147, 51, 234);
      doc.rect(marginX + 42, legendY - 2.0, 2.5, 2.5, "F");
      doc.text("Premissa", marginX + 46, legendY);

      doc.setFillColor(16, 185, 129);
      doc.rect(marginX + 68, legendY - 2.0, 2.5, 2.5, "F");
      doc.text("Concluído", marginX + 72, legendY);

      doc.setFillColor(245, 158, 11);
      doc.rect(marginX + 92, legendY - 2.0, 2.5, 2.5, "F");
      doc.text("Em Andamento", marginX + 96, legendY);

      doc.setFillColor(239, 68, 68);
      doc.rect(marginX + 124, legendY - 2.0, 2.5, 2.5, "F");
      doc.text("Atrasado", marginX + 128, legendY);

      // SIGNATURE BLOCK AT BOTTOM OF LANDSCAPE PAGE
      const signY = pHeight - 14.5;
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text(`Técnico Responsável: ${ld.tecnico || ld.nomeCompleto || "ADRIANO DE OLIVEIRA"}`, marginX, signY);

      doc.setDrawColor(100, 116, 139);
      doc.setLineWidth(0.3);
      doc.line(pWidth - marginX - 70, signY, pWidth - marginX, signY);

      doc.setFontSize(6.8);
      doc.setFont("helvetica", "normal");
      doc.text("Assinatura do Responsável Técnico", pWidth - marginX - 35, signY + 3.2, { align: "center" });
    }

    // PASSAGEM UNIVERSAL DE CABEÇALHOS, RODAPÉS E MOLDURA DO LAUDO PDF
    const totalPages = doc.getNumberOfPages();
    for (let pageIdx = 1; pageIdx <= totalPages; pageIdx++) {
      doc.setPage(pageIdx);
      const pageSize = doc.internal.pageSize;
      const pw = pageSize.getWidth();
      const ph = pageSize.getHeight();
      const isLandscape = pw > ph;
      const mX = isLandscape ? 15 : 14;

      // MOLDURA PRINCIPAL DO DOCUMENTO LAUDO (BORDAS DUPLAS ELEGANTES DE CORPO TÉCNICO)
      // Moldura externa principal (Slate 900)
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.5);
      doc.rect(4, 4, pw - 8, ph - 8, "S");

      // Moldura interna fina decorativa (Slate 300)
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.2);
      doc.rect(5.2, 5.2, pw - 10.4, ph - 10.4, "S");

      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(148, 163, 184); // Slate 400

      // Running top watermark / header (Apenas para páginas após a 1ª)
      if (pageIdx > 1) {
        doc.text(`LAUDO TÉCNICO DE AVALIAÇÃO | ${laudoNotaTitle}`, mX, 8);
        doc.text("SISTEMA INDUSTRIAL - REGISTRO TÉCNICO OFICIAL", pw - mX, 8, { align: "right" });
      }

      // Running bottom footer line
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(mX, ph - 8, pw - mX, ph - 8);

      doc.text(`Emissão: ${formatDateBR(ld.data)} | Ref. ${laudoNotaTitle}`, mX, ph - 4.5);
      doc.text(`Página ${pageIdx} de ${totalPages}`, pw - mX, ph - 4.5, { align: "right" });
    }

    const pdfFileName = (ld.numNota ? `LAUDO NOTA ${ld.numNota}` : `LAUDO NOTA ${ld.numero}`).replace(/[/\\?%*:|"<>]/g, '_');
    doc.save(`${pdfFileName}.pdf`);
  };

  // Filtered materials for picker
  const filteredMaterialsForPicker = materials.filter((m) => {
    if (!materialSearch.trim()) return true;
    const term = materialSearch.toLowerCase();
    const code = String(m.codigo || "").toLowerCase();
    const desc = String(m.materia || "").toLowerCase();
    return code.includes(term) || desc.includes(term);
  });

  // Filtered Conjuntos
  const filteredConjuntos = conjuntos.filter((cj) => {
    if (!conjuntoSearch.trim()) return true;
    const term = conjuntoSearch.toLowerCase();
    return (
      cj.codigo.toLowerCase().includes(term) ||
      cj.nome.toLowerCase().includes(term) ||
      (cj.categoria && cj.categoria.toLowerCase().includes(term))
    );
  });

  // Filtered Laudos
  const filteredLaudos = laudos.filter((ld) => {
    if (!laudoSearch.trim()) return true;
    const term = laudoSearch.toLowerCase();
    return (
      ld.numero.toLowerCase().includes(term) ||
      ld.materialCodigo.toLowerCase().includes(term) ||
      ld.materialNome.toLowerCase().includes(term) ||
      ld.status.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      {/* Navigation Toolbar when inside sub-tabs */}
      {activeTab !== "HOME" && (
        <div className="bg-slate-800/90 border border-slate-700 rounded-2xl p-3 sm:p-4 shadow-xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <button
            onClick={() => setActiveTab("HOME")}
            className="px-3.5 py-2 bg-slate-700 hover:bg-slate-600 border border-slate-600 rounded-xl text-slate-200 hover:text-white transition-colors cursor-pointer flex items-center justify-center gap-2 text-xs font-bold shadow-xs shrink-0"
            title="Voltar ao Menu da Área Técnica"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Menu Área Técnica</span>
          </button>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              onClick={handleOpenCadastroConjunto}
              className={`flex-1 sm:flex-initial px-2.5 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold tracking-wider uppercase flex items-center justify-center gap-1.5 shadow-lg transition-all cursor-pointer ${
                activeTab === "CADASTRO_CONJUNTO"
                  ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 shadow-emerald-500/25 ring-2 ring-emerald-400"
                  : "bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30"
              }`}
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>+ CADASTRO</span>
            </button>

            <button
              onClick={() => setActiveTab("CONJUNTOS")}
              className={`flex-1 sm:flex-initial px-2.5 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold tracking-wider uppercase flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                activeTab === "CONJUNTOS"
                  ? "bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-600/25 ring-2 ring-indigo-400"
                  : "bg-slate-800 hover:bg-slate-750 text-slate-300 border-slate-700"
              }`}
            >
              <Boxes className="w-4 h-4 text-indigo-400" />
              <span>CONJUNTOS</span>
              {conjuntos.length > 0 && (
                <span className="bg-indigo-500/30 text-indigo-200 px-1.5 py-0.2 rounded-full text-[10px] font-mono">
                  {conjuntos.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("LAUDOS")}
              className={`flex-1 sm:flex-initial px-2.5 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold tracking-wider uppercase flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                activeTab === "LAUDOS"
                  ? "bg-amber-600 text-white border-amber-500 shadow-lg shadow-amber-600/25 ring-2 ring-amber-400"
                  : "bg-slate-800 hover:bg-slate-750 text-slate-300 border-slate-700"
              }`}
            >
              <FileText className="w-4 h-4 text-amber-400" />
              <span>LAUDOS</span>
              {laudos.length > 0 && (
                <span className="bg-amber-500/30 text-amber-200 px-1.5 py-0.2 rounded-full text-[10px] font-mono">
                  {laudos.length}
                </span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* VIEW 0: HOME LANDING PAGE WITH ONLY THE 3 BUTTONS */}
      {activeTab === "HOME" && (
        <div className="bg-slate-800/60 border border-slate-700/80 rounded-3xl p-8 sm:p-12 shadow-2xl space-y-8 max-w-5xl mx-auto my-6">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-bold uppercase tracking-wider">
              <Wrench className="w-4 h-4" /> Módulo de Área Técnica
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-display">
              Selecione uma opção
            </h2>
            <p className="text-slate-400 text-xs sm:text-sm max-w-lg mx-auto">
              Acesse o cadastro de novos conjuntos, consulte os conjuntos e fichas técnicas já registrados ou gerencie a emissão de laudos técnicos.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
            {/* BOTÃO 1: + CADASTRO DE CONJUNTO */}
            <button
              onClick={handleOpenCadastroConjunto}
              className="group relative bg-gradient-to-br from-emerald-950/80 via-slate-900 to-teal-950/80 hover:from-emerald-900/90 hover:to-teal-900/90 border-2 border-emerald-500/40 hover:border-emerald-400 rounded-3xl p-7 text-left shadow-2xl hover:shadow-emerald-500/20 transition-all duration-300 transform hover:-translate-y-1.5 cursor-pointer flex flex-col justify-between min-h-[220px]"
            >
              <div className="flex items-center justify-between">
                <div className="p-4 bg-emerald-500/20 rounded-2xl text-emerald-300 border border-emerald-400/40 group-hover:scale-110 transition-transform">
                  <Plus className="w-8 h-8 stroke-[2.5]" />
                </div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-300 bg-emerald-950 px-2.5 py-1 rounded-full border border-emerald-500/40">
                  Novo
                </span>
              </div>
              <div className="mt-6">
                <h3 className="text-lg font-black text-white group-hover:text-emerald-200 transition-colors uppercase tracking-wider font-display">
                  + CADASTRO DE CONJUNTO
                </h3>
                <p className="text-xs text-slate-400 group-hover:text-slate-300 mt-2 leading-relaxed">
                  Cadastrar novos conjuntos estruturados vinculando insumos e materiais do estoque.
                </p>
              </div>
            </button>

            {/* BOTÃO 2: + CONJUNTOS */}
            <button
              onClick={() => setActiveTab("CONJUNTOS")}
              className="group relative bg-gradient-to-br from-indigo-950/80 via-slate-900 to-blue-950/80 hover:from-indigo-900/90 hover:to-blue-900/90 border-2 border-indigo-500/40 hover:border-indigo-400 rounded-3xl p-7 text-left shadow-2xl hover:shadow-indigo-500/20 transition-all duration-300 transform hover:-translate-y-1.5 cursor-pointer flex flex-col justify-between min-h-[220px]"
            >
              <div className="flex items-center justify-between">
                <div className="p-4 bg-indigo-500/20 rounded-2xl text-indigo-300 border border-indigo-400/40 group-hover:scale-110 transition-transform">
                  <Boxes className="w-8 h-8" />
                </div>
                {conjuntos.length > 0 && (
                  <span className="text-xs font-mono font-bold text-indigo-200 bg-indigo-950 px-3 py-1 rounded-full border border-indigo-500/40">
                    {conjuntos.length} {conjuntos.length === 1 ? "item" : "itens"}
                  </span>
                )}
              </div>
              <div className="mt-6">
                <h3 className="text-lg font-black text-white group-hover:text-indigo-200 transition-colors uppercase tracking-wider font-display">
                  + CONJUNTOS
                </h3>
                <p className="text-xs text-slate-400 group-hover:text-slate-300 mt-2 leading-relaxed">
                  Visualizar, pesquisar e exportar fichas técnicas em PDF dos conjuntos cadastrados.
                </p>
              </div>
            </button>

            {/* BOTÃO 3: + LAUDOS */}
            <button
              onClick={() => setActiveTab("LAUDOS")}
              className="group relative bg-gradient-to-br from-amber-950/80 via-slate-900 to-orange-950/80 hover:from-amber-900/90 hover:to-orange-900/90 border-2 border-amber-500/40 hover:border-amber-400 rounded-3xl p-7 text-left shadow-2xl hover:shadow-amber-500/20 transition-all duration-300 transform hover:-translate-y-1.5 cursor-pointer flex flex-col justify-between min-h-[220px]"
            >
              <div className="flex items-center justify-between">
                <div className="p-4 bg-amber-500/20 rounded-2xl text-amber-300 border border-amber-400/40 group-hover:scale-110 transition-transform">
                  <FileText className="w-8 h-8" />
                </div>
                {laudos.length > 0 && (
                  <span className="text-xs font-mono font-bold text-amber-200 bg-amber-950 px-3 py-1 rounded-full border border-amber-500/40">
                    {laudos.length} {laudos.length === 1 ? "laudo" : "laudos"}
                  </span>
                )}
              </div>
              <div className="mt-6">
                <h3 className="text-lg font-black text-white group-hover:text-amber-200 transition-colors uppercase tracking-wider font-display">
                  + LAUDOS
                </h3>
                <p className="text-xs text-slate-400 group-hover:text-slate-300 mt-2 leading-relaxed">
                  Emitir novos laudos de vistoria/manutenção e imprimir relatórios periciais oficiais.
                </p>
              </div>
            </button>
          </div>

          <div className="pt-4 text-center border-t border-slate-700/60">
            <button
              onClick={onBackToStock}
              className="text-slate-400 hover:text-white text-xs font-bold tracking-wider uppercase inline-flex items-center gap-2 transition-colors cursor-pointer py-2 px-4 rounded-xl hover:bg-slate-700/50"
            >
              <ArrowLeft className="w-4 h-4" /> Voltar ao Controle de Estoque
            </button>
          </div>
        </div>
      )}

      {/* VIEW 1: CONJUNTOS LIST */}
      {activeTab === "CONJUNTOS" && (
        <div className="space-y-4">
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar conjunto por código, nome ou categoria..."
                value={conjuntoSearch}
                onChange={(e) => setConjuntoSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-indigo-500"
              />
            </div>
            <button
              onClick={handleOpenCadastroConjunto}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md transition-colors"
            >
              <Plus className="w-4 h-4" /> Novo Conjunto
            </button>
          </div>

          {filteredConjuntos.length === 0 ? (
            <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-12 text-center space-y-3">
              <div className="w-12 h-12 bg-slate-800 text-indigo-400 rounded-2xl flex items-center justify-center mx-auto border border-slate-700">
                <Boxes className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-white text-sm">Nenhum Conjunto Cadastrado</h3>
              <p className="text-slate-400 text-xs max-w-md mx-auto leading-relaxed">
                Cadastre a estrutura de montagem dos equipamentos agrupando os materiais e peças necessárias.
              </p>
              <button
                onClick={handleOpenCadastroConjunto}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl cursor-pointer shadow-md transition-colors inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Cadastrar Primeiro Conjunto
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredConjuntos.map((cj) => {
                const totalCost = cj.componentes.reduce(
                  (acc, c) => acc + c.quantidade * (c.precoUnitario || 0),
                  0
                );
                return (
                  <div
                    key={cj.id}
                    className="bg-slate-800/90 border border-slate-700/90 rounded-2xl p-5 hover:border-indigo-500/50 transition-all flex flex-col justify-between space-y-4 shadow-xl"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-mono font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/30 px-2 py-0.5 rounded uppercase">
                            {cj.codigo}
                          </span>
                          <h3 className="font-extrabold text-base text-white mt-1.5 leading-snug">
                            {cj.nome}
                          </h3>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono bg-slate-900 border border-slate-700 px-2 py-1 rounded-lg shrink-0">
                          {cj.componentes.length} peças
                        </span>
                      </div>

                      {cj.categoria && (
                        <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-slate-500" />
                          <span>Equipamento: <strong>{cj.categoria}</strong></span>
                        </div>
                      )}

                      {cj.responsavel && (
                        <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-500" />
                          <span>Resp.: {cj.responsavel}</span>
                        </div>
                      )}

                      {/* Component preview */}
                      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 space-y-1 text-xs">
                        <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider block">
                          Composição do Conjunto
                        </span>
                        {cj.componentes.slice(0, 3).map((comp, i) => (
                          <div key={i} className="flex justify-between text-[11px] text-slate-300 font-mono">
                            <span className="truncate max-w-[180px]">{comp.materialNome}</span>
                            <span className="text-emerald-400 font-bold">
                              {comp.quantidade} {comp.umb}
                            </span>
                          </div>
                        ))}
                        {cj.componentes.length > 3 && (
                          <span className="text-[10px] text-slate-500 italic block">
                            + {cj.componentes.length - 3} outros materiais
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-700/60 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[9px] text-slate-400 uppercase font-bold block">Custo Estimado</span>
                        <span className="text-sm font-bold font-mono text-emerald-400">
                          {formatCurrency(totalCost)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleStartLaudoFromModelo(cj)}
                          className="px-2.5 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center gap-1"
                          title="Criar Laudo Modelo"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Criar Laudo Modelo</span>
                        </button>
                        <button
                          onClick={() => setSelectedConjuntoModal(cj)}
                          className="p-2 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-xs cursor-pointer transition-colors"
                          title="Ver Ficha Técnica"
                        >
                          <ClipboardList className="w-4 h-4 text-sky-400" />
                        </button>
                        <button
                          onClick={() => exportConjuntoPDF(cj)}
                          className="p-2 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-xs cursor-pointer transition-colors"
                          title="Baixar Ficha Técnica em PDF"
                        >
                          <FileDown className="w-4 h-4 text-emerald-400" />
                        </button>
                        <button
                          onClick={() => handleEditConjunto(cj)}
                          className="p-2 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-xs cursor-pointer transition-colors"
                          title="Editar Conjunto"
                        >
                          <Edit3 className="w-4 h-4 text-amber-400" />
                        </button>
                        <button
                          onClick={() => handleDeleteConjunto(cj.id, `${cj.codigo} - ${cj.nome}`)}
                          className="p-2 bg-slate-700 hover:bg-rose-900/50 text-slate-400 hover:text-rose-300 rounded-lg text-xs cursor-pointer transition-colors"
                          title="Excluir Conjunto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: CADASTRO DE CONJUNTO */}
      {activeTab === "CADASTRO_CONJUNTO" && (
        <div className="bg-slate-800/90 border border-slate-700 rounded-2xl p-6 shadow-2xl space-y-6">
          {/* Header Step Progress */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-700 gap-4">
            <div className="flex items-center gap-3">
              <span className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
                <Plus className="w-5 h-5 stroke-[2.5]" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-white font-display">
                  {editingConjuntoId ? "Editar Conjunto Técnico" : "+ CADASTRO DE CONJUNTO"}
                </h3>
                <p className="text-slate-400 text-xs">
                  {conjuntoStep === "CABECALHO"
                    ? "Passo 1 de 2: Registre os dados de cabeçalho e identificação"
                    : "Passo 2 de 2: Escolha os itens do estoque para compor o conjunto"}
                </p>
              </div>
            </div>

            {/* Step Badges */}
            <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end">
              <button
                type="button"
                onClick={() => setConjuntoStep("CABECALHO")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                  conjuntoStep === "CABECALHO"
                    ? "bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-600/20"
                    : "bg-slate-900/80 text-slate-400 border-slate-700 hover:text-slate-200"
                }`}
              >
                1. DADOS DO RESPONSÁVEL TÉCNICO
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!nomeCompleto.trim() && !equipamento.trim()) {
                    triggerToast("Preencha o cabeçalho primeiro antes de ir para os itens.", "error");
                    return;
                  }
                  setConjuntoStep("ITENS");
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                  conjuntoStep === "ITENS"
                    ? "bg-emerald-600 text-slate-950 font-black border-emerald-400 shadow-md shadow-emerald-600/20"
                    : "bg-slate-900/80 text-slate-400 border-slate-700 hover:text-slate-200"
                }`}
              >
                2. ITENS DO ESTOQUE
              </button>
            </div>
          </div>

          {/* PASSO 1: DADOS DE CABEÇALHO */}
          {conjuntoStep === "CABECALHO" && (
            <form onSubmit={handleCreateHeader} className="space-y-6">
              <div className="bg-slate-900/80 border border-slate-700/80 rounded-2xl p-6 space-y-5">
                <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                  <User className="w-4 h-4 text-indigo-400" />
                  <h4 className="font-extrabold text-white text-xs uppercase tracking-wider">
                    DADOS DO RESPONSÁVEL TÉCNICO
                  </h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* 1. NOME COMPLETO */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      NOME COMPLETO <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={nomeCompleto}
                      onChange={(e) => setNomeCompleto(e.target.value)}
                      placeholder="Ex: Carlos Eduardo Silva"
                      className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-hidden focus:border-indigo-500 font-medium"
                    />
                  </div>

                  {/* 2. EMPRESA */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      EMPRESA
                    </label>
                    <input
                      type="text"
                      value={empresa}
                      onChange={(e) => setEmpresa(e.target.value)}
                      placeholder="Ex: Indústria & Serviços S.A."
                      className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>

                  {/* 3. N° DE REGISTRO */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      N° DE REGISTRO
                    </label>
                    <input
                      type="text"
                      value={numRegistro}
                      onChange={(e) => setNumRegistro(e.target.value)}
                      placeholder="Ex: REG-2026-88"
                      className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-mono focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>

                  {/* 4. GERENCIA */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      GERENCIA
                    </label>
                    <input
                      type="text"
                      value={gerencia}
                      onChange={(e) => setGerencia(e.target.value)}
                      placeholder="Ex: Gerência de Manutenção Industrial"
                      className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>

                  {/* 5. ÁREA */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      ÁREA
                    </label>
                    <input
                      type="text"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="Ex: Operações Técnicas"
                      className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>

                  {/* 6. EMAIL */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      EMAIL
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="carlos.silva@empresa.com"
                      className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>

                  {/* 7. TELEFONE/RAMAL */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      TELEFONE / RAMAL
                    </label>
                    <input
                      type="text"
                      value={telefoneRamal}
                      onChange={(e) => setTelefoneRamal(e.target.value)}
                      placeholder="Ex: (11) 3344-5500 Ramal 402"
                      className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-mono focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>

                  {/* 8. CELULAR */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      CELULAR
                    </label>
                    <input
                      type="text"
                      value={celular}
                      onChange={(e) => setCelular(e.target.value)}
                      placeholder="Ex: (11) 98765-4321"
                      className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-mono focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>
                </div>

                {/* Bloco DADOS DO EQUIPAMENTO */}
                <div className="bg-slate-950/60 p-4 rounded-xl border border-indigo-500/30 space-y-3">
                  <h5 className="text-xs font-extrabold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Hash className="w-4 h-4 text-amber-400" /> DADOS DO EQUIPAMENTO
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {/* N° NOTA */}
                    <div>
                      <label className="block text-[11px] font-extrabold text-amber-400 uppercase tracking-wider mb-1">
                        N° NOTA (NF / Nota de Serviço)
                      </label>
                      <input
                        type="text"
                        value={numNota}
                        onChange={(e) => setNumNota(e.target.value)}
                        placeholder="Ex: NF-10492"
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white font-mono font-bold focus:outline-hidden focus:border-amber-500"
                      />
                    </div>

                    {/* N° ORDEM */}
                    <div>
                      <label className="block text-[11px] font-extrabold text-amber-400 uppercase tracking-wider mb-1">
                        N° ORDEM (Ordem de Serviço / OS)
                      </label>
                      <input
                        type="text"
                        value={numOrdem}
                        onChange={(e) => setNumOrdem(e.target.value)}
                        placeholder="Ex: OS-2026-0881"
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white font-mono font-bold focus:outline-hidden focus:border-amber-500"
                      />
                    </div>

                    {/* N° EQUIPAMENTO */}
                    <div>
                      <label className="block text-[11px] font-extrabold text-amber-400 uppercase tracking-wider mb-1">
                        N° EQUIPAMENTO
                      </label>
                      <input
                        type="text"
                        value={numEquipamento}
                        onChange={(e) => setNumEquipamento(e.target.value)}
                        placeholder="Ex: EQ-5502-A"
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white font-mono font-bold focus:outline-hidden focus:border-amber-500"
                      />
                    </div>

                    {/* NOME DO EQUIPAMENTO */}
                    <div>
                      <label className="block text-[11px] font-extrabold text-indigo-300 uppercase tracking-wider mb-1">
                        NOME DO EQUIPAMENTO <span className="text-rose-400">*</span>
                      </label>
                      <input
                        type="text"
                        value={equipamento}
                        onChange={(e) => setEquipamento(e.target.value)}
                        placeholder="Ex: Redutor de Velocidade Trifásico 5HP"
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white font-semibold focus:outline-hidden focus:border-indigo-500"
                      />
                    </div>

                    {/* LOCAL DE INSTALAÇÃO */}
                    <div>
                      <label className="block text-[11px] font-extrabold text-indigo-300 uppercase tracking-wider mb-1">
                        LOCAL DE INSTALAÇÃO
                      </label>
                      <input
                        type="text"
                        value={localInstalacao}
                        onChange={(e) => setLocalInstalacao(e.target.value)}
                        placeholder="Ex: Linha de Montagem 02 - Base A"
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-hidden focus:border-indigo-500"
                      />
                    </div>

                    {/* SETOR/ÁREA */}
                    <div>
                      <label className="block text-[11px] font-extrabold text-indigo-300 uppercase tracking-wider mb-1">
                        SETOR/ÁREA
                      </label>
                      <input
                        type="text"
                        value={setor}
                        onChange={(e) => setSetor(e.target.value)}
                        placeholder="Ex: Setor de Usinagem & Caldeiraria"
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-hidden focus:border-indigo-500"
                      />
                    </div>

                    {/* TAG/N° DE IDENTIFICAÇÃO */}
                    <div>
                      <label className="block text-[11px] font-extrabold text-amber-400 uppercase tracking-wider mb-1">
                        TAG/N° DE IDENTIFICAÇÃO
                      </label>
                      <input
                        type="text"
                        value={codigoConjunto || numConjunto}
                        onChange={(e) => {
                          setCodigoConjunto(e.target.value);
                          setNumConjunto(e.target.value);
                        }}
                        placeholder="Ex: CJ-003"
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white font-mono font-bold focus:outline-hidden focus:border-amber-500"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    OBSERVAÇÕES TÉCNICAS
                  </label>
                  <input
                    type="text"
                    value={obsConjunto}
                    onChange={(e) => setObsConjunto(e.target.value)}
                    placeholder="Detalhes adicionais, especificações técnicas de montagem ou observações gerais..."
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Botão CRIAR CONJUNTO */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setActiveTab("CONJUNTOS")}
                  className="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="px-7 py-3 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer shadow-xl shadow-emerald-500/20 flex items-center gap-2 transform hover:scale-[1.02] active:scale-95 transition-all"
                >
                  <Plus className="w-5 h-5 stroke-[3]" />
                  <span>CRIAR CONJUNTO</span>
                </button>
              </div>
            </form>
          )}

          {/* PASSO 2: SELEÇÃO DE ITENS DO ESTOQUE */}
          {conjuntoStep === "ITENS" && (
            <form onSubmit={handleSaveConjunto} className="space-y-6">
              {/* Summary card of Registered Header */}
              <div className="bg-slate-900/90 border border-indigo-500/30 rounded-2xl p-4 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/30 px-2 py-0.5 rounded uppercase">
                      {codigoConjunto || "CJ-NOVO"}
                    </span>
                    <span className="text-xs font-bold text-emerald-400">
                      Cabeçalho Registrado
                    </span>
                  </div>
                  <h4 className="text-sm font-extrabold text-white">
                    Equipamento: {equipamento || nomeConjunto || "Conjunto Geral"}
                  </h4>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                    {nomeCompleto && <span><strong>Resp.:</strong> {nomeCompleto}</span>}
                    {empresa && <span><strong>Empresa:</strong> {empresa}</span>}
                    {numRegistro && <span><strong>Reg.:</strong> {numRegistro}</span>}
                    {setor && <span><strong>Setor:</strong> {setor}</span>}
                    {localInstalacao && <span><strong>Local:</strong> {localInstalacao}</span>}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setConjuntoStep("CABECALHO")}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-500/30 rounded-xl text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5 shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Editar Cabeçalho
                </button>
              </div>

              {/* Component Picker section */}
              <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-5 space-y-4 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
                  <h4 className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-2">
                    <Boxes className="w-4 h-4 text-emerald-400" />
                    SELECIONAR ITENS DA LISTA DO ESTOQUE PARA O CONJUNTO
                  </h4>

                  <button
                    type="button"
                    onClick={() => setIsStockCatalogOpen(true)}
                    className="px-3.5 py-2 bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 shadow-md"
                  >
                    <ClipboardList className="w-4 h-4 text-indigo-400" />
                    <span>Escolher Item por Item na Lista Completa</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  {/* Select Dropdown directly from Stock list */}
                  <div className="md:col-span-4">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      1. Selecionar Item da Lista do Estoque
                    </label>
                    <select
                      value={selectedMatToAdd ? String(selectedMatToAdd.codigo) : ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        const found = materials.find((m) => String(m.codigo) === val);
                        setSelectedMatToAdd(found || null);
                        if (found) {
                          if (found.centro) setAddCentro(String(found.centro).trim());
                          if (found.deposito) setAddDeposito(String(found.deposito).trim());
                          else if (found.local) setAddDeposito(String(found.local).trim());
                        }
                      }}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-hidden focus:border-emerald-500 font-medium cursor-pointer"
                    >
                      <option value="">-- Escolha um Item da Lista do Estoque --</option>
                      {materials.map((m, idx) => (
                        <option key={idx} value={String(m.codigo)}>
                          [{m.codigo}] {m.materia} (Estoque: {formatNumber(m.estoqueReal)} {m.umb || 'un'})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Search filter input for quick filter */}
                  <div className="md:col-span-3 relative">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Ou Filtrar por Código / Descrição
                    </label>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
                      <input
                        type="text"
                        placeholder="Digite para filtrar material..."
                        value={materialSearch}
                        onChange={(e) => setMaterialSearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-hidden focus:border-emerald-500"
                      />
                    </div>
                    {materialSearch.trim() !== "" && (
                      <div className="max-h-48 overflow-y-auto bg-slate-950 border border-slate-700 rounded-xl mt-1 divide-y divide-slate-800 shadow-2xl z-30 absolute left-0 right-0">
                        {filteredMaterialsForPicker.length === 0 ? (
                          <div className="p-3 text-xs text-slate-500 text-center">Nenhum material encontrado no estoque.</div>
                        ) : (
                          filteredMaterialsForPicker.map((m, idx) => (
                            <div
                              key={idx}
                              onClick={() => {
                                setSelectedMatToAdd(m);
                                if (m.centro) setAddCentro(String(m.centro).trim());
                                if (m.deposito) setAddDeposito(String(m.deposito).trim());
                                else if (m.local) setAddDeposito(String(m.local).trim());
                                setMaterialSearch("");
                              }}
                              className="p-2.5 hover:bg-slate-800 cursor-pointer text-xs flex justify-between items-center transition-colors"
                            >
                              <div>
                                <span className="font-bold font-mono text-emerald-400 mr-2">
                                  {m.codigo || "S/C"}
                                </span>
                                <span className="text-slate-200">{m.materia}</span>
                              </div>
                              <span className="text-[10px] text-slate-400 font-mono">
                                Estoque: {formatNumber(m.estoqueReal)} {m.umb || "un"}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>

                  {/* Centro */}
                  <div className="md:col-span-1.5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Centro
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: US22"
                      value={addCentro}
                      onChange={(e) => setAddCentro(e.target.value)}
                      className="w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-mono uppercase"
                    />
                  </div>

                  {/* Depósito */}
                  <div className="md:col-span-1.5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Depósito
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: 0986"
                      value={addDeposito}
                      onChange={(e) => setAddDeposito(e.target.value)}
                      className="w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-mono"
                    />
                  </div>

                  {/* Quantity and Add button */}
                  <div className="md:col-span-2 flex gap-1.5">
                    <div className="w-16">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                        Qtd
                      </label>
                      <input
                        type="number"
                        min="0.001"
                        step="any"
                        value={addQty}
                        onChange={(e) => setAddQty(parseFloat(e.target.value) || 0)}
                        className="w-full px-1.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white text-center font-bold"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleAddComponent}
                      className="flex-1 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs rounded-xl cursor-pointer shadow-md transition-all flex items-center justify-center gap-1"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" />
                      <span>Adicionar</span>
                    </button>
                  </div>
                </div>

                {/* Selected components table with sequence order */}
                <div className="space-y-2 mt-5 pt-3 border-t border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                      Peças Integrantes Inseridas no Conjunto ({selectedComponents.length})
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">
                      * Ordem rigorosa de inclusão do 1º ao último item escolhido
                    </span>
                  </div>

                  {selectedComponents.length === 0 ? (
                    <div className="p-8 text-center border border-dashed border-slate-800 rounded-xl bg-slate-950/40 text-slate-500 text-xs space-y-1">
                      <Boxes className="w-7 h-7 text-slate-600 mx-auto mb-1" />
                      <p className="font-semibold text-slate-400">Nenhuma peça adicionada ainda ao conjunto.</p>
                      <p className="text-[11px] text-slate-500">Escolha o 1º item no campo acima ou clique em "Escolher Item por Item na Lista Completa".</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-800">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] font-bold border-b border-slate-800">
                          <tr>
                            <th className="p-3 text-center w-14">Nº Item</th>
                            <th className="p-3">Código</th>
                            <th className="p-3">Material</th>
                            <th className="p-3 text-center">Centro</th>
                            <th className="p-3 text-center">Depósito</th>
                            <th className="p-3 text-center">Quantidade p/ Conjunto</th>
                            <th className="p-3 text-right">Preço Unitário</th>
                            <th className="p-3 text-right">Custo Parcial</th>
                            <th className="p-3 text-center">Ordem / Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800 bg-slate-900/50">
                          {selectedComponents.map((comp, idx) => {
                            const partial = comp.quantidade * (comp.precoUnitario || 0);
                            const isEditingThis = editingCompIndex === idx;

                            if (isEditingThis) {
                              return (
                                <tr key={idx} className="bg-amber-500/10 border-2 border-amber-500/40">
                                  <td className="p-2 text-center">
                                    <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-lg text-[10px] font-black font-mono bg-amber-500/30 text-amber-300 border border-amber-500/40">
                                      {idx + 1}º
                                    </span>
                                  </td>
                                  <td className="p-2">
                                    <input
                                      type="text"
                                      value={editCompCode}
                                      onChange={(e) => setEditCompCode(e.target.value)}
                                      className="w-24 px-2 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-amber-300 font-mono font-bold"
                                    />
                                  </td>
                                  <td className="p-2">
                                    <input
                                      type="text"
                                      value={editCompName}
                                      onChange={(e) => setEditCompName(e.target.value)}
                                      className="w-full min-w-[140px] px-2 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-white font-medium"
                                    />
                                  </td>
                                  <td className="p-2 text-center">
                                    <input
                                      type="text"
                                      value={editCompCentro}
                                      onChange={(e) => setEditCompCentro(e.target.value)}
                                      placeholder="Centro"
                                      className="w-20 px-2 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-center text-amber-300 font-mono"
                                    />
                                  </td>
                                  <td className="p-2 text-center">
                                    <input
                                      type="text"
                                      value={editCompDeposito}
                                      onChange={(e) => setEditCompDeposito(e.target.value)}
                                      placeholder="Depósito"
                                      className="w-20 px-2 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-center text-amber-300 font-mono"
                                    />
                                  </td>
                                  <td className="p-2 text-center">
                                    <div className="flex items-center justify-center gap-1">
                                      <input
                                        type="number"
                                        min="0.001"
                                        step="any"
                                        value={editCompQty}
                                        onChange={(e) => setEditCompQty(parseFloat(e.target.value) || 0)}
                                        className="w-16 px-1.5 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-center text-white font-mono font-bold"
                                      />
                                      <span className="text-[10px] text-slate-400 font-mono">{editCompUmb}</span>
                                    </div>
                                  </td>
                                  <td className="p-2 text-right">
                                    <input
                                      type="number"
                                      min="0"
                                      step="any"
                                      value={editCompPreco}
                                      onChange={(e) => setEditCompPreco(parseFloat(e.target.value) || 0)}
                                      className="w-20 px-1.5 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-right text-slate-200 font-mono"
                                    />
                                  </td>
                                  <td className="p-2 text-right font-mono text-emerald-400 font-bold">
                                    {formatCurrency(editCompQty * editCompPreco)}
                                  </td>
                                  <td className="p-2 text-center">
                                    <div className="flex items-center justify-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={handleSaveEditedComponent}
                                        className="p-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg transition-colors cursor-pointer shadow-md"
                                        title="Salvar alterações"
                                      >
                                        <Check className="w-4 h-4 stroke-[3]" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingCompIndex(null)}
                                        className="p-1.5 bg-slate-800 hover:bg-slate-700 text-rose-300 rounded-lg transition-colors cursor-pointer border border-slate-700"
                                        title="Cancelar edição"
                                      >
                                        <XCircle className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            }

                            return (
                              <tr key={idx} className="hover:bg-slate-800/60 transition-colors">
                                <td className="p-3 text-center">
                                  <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-lg text-[10px] font-black font-mono bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                    {idx + 1}º
                                  </span>
                                </td>
                                <td className="p-3 font-mono font-bold text-emerald-400">
                                  {comp.materialCodigo}
                                </td>
                                <td className="p-3 text-white font-medium">{comp.materialNome}</td>
                                <td className="p-3 text-center font-mono text-xs">
                                  {comp.centro ? (
                                    <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 rounded-md font-bold text-[11px]">
                                      {comp.centro}
                                    </span>
                                  ) : (
                                    <span className="text-slate-600 italic">-</span>
                                  )}
                                </td>
                                <td className="p-3 text-center font-mono text-xs">
                                  {comp.deposito ? (
                                    <span className="px-2 py-0.5 bg-teal-500/10 text-teal-300 border border-teal-500/30 rounded-md font-bold text-[11px]">
                                      {comp.deposito}
                                    </span>
                                  ) : (
                                    <span className="text-slate-600 italic">-</span>
                                  )}
                                </td>
                                <td className="p-3 text-center font-bold font-mono text-white">
                                  {comp.quantidade} {comp.umb}
                                </td>
                                <td className="p-3 text-right font-mono text-slate-300">
                                  {formatCurrency(comp.precoUnitario)}
                                </td>
                                <td className="p-3 text-right font-mono text-emerald-400 font-bold">
                                  {formatCurrency(partial)}
                                </td>
                                <td className="p-3 text-center">
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      onClick={() => handleMoveComponentUp(idx)}
                                      className={`p-1 rounded hover:bg-slate-700 transition-colors ${idx === 0 ? "text-slate-600 opacity-40 cursor-not-allowed" : "text-slate-300 cursor-pointer"}`}
                                      title="Mover para cima"
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === selectedComponents.length - 1}
                                      onClick={() => handleMoveComponentDown(idx)}
                                      className={`p-1 rounded hover:bg-slate-700 transition-colors ${idx === selectedComponents.length - 1 ? "text-slate-600 opacity-40 cursor-not-allowed" : "text-slate-300 cursor-pointer"}`}
                                      title="Mover para baixo"
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>

                                    {/* BOTÃO DE EDITAR MATERIAL INSERIDO (Do lado do ícone de exclusão) */}
                                    <button
                                      type="button"
                                      onClick={() => startEditComponent(idx)}
                                      className="p-1 text-slate-400 hover:text-amber-400 transition-colors cursor-pointer ml-1"
                                      title="Editar material inserido (Quantidade, Centro, Depósito, Preço)"
                                    >
                                      <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                                    </button>

                                    {/* ÍCONE DE EXCLUSÃO */}
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveComponent(idx)}
                                      className="p-1 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                                      title="Remover peça"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Submit Bar */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setConjuntoStep("CABECALHO")}
                  className="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-xl text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" /> Voltar ao Cabeçalho
                </button>

                <button
                  type="submit"
                  className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer shadow-lg shadow-emerald-500/20"
                >
                  Salvar Conjunto Técnico
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* VIEW 3: LAUDOS */}
      {activeTab === "LAUDOS" && (
        <div className="space-y-4">
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar laudo por número, código do material ou status..."
                value={laudoSearch}
                onChange={(e) => setLaudoSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
              />
            </div>
            <div className="flex items-center gap-2">
              {conjuntos.length > 0 && (
                <button
                  onClick={() => handleStartLaudoFromModelo(null)}
                  className="px-4 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                  title="Criar laudo baseado em um modelo pré-cadastrado"
                >
                  <FileText className="w-4 h-4" /> Criar Laudo Modelo
                </button>
              )}
              <button
                onClick={handleOpenNewLaudo}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md transition-colors"
              >
                <Plus className="w-4 h-4" /> Novo Laudo Técnico
              </button>
            </div>
          </div>

          {filteredLaudos.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 font-medium bg-slate-900/40 border border-slate-800 rounded-2xl">
              Nenhum laudo cadastrado.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredLaudos.map((ld) => (
                <div
                  key={ld.id}
                  className="bg-slate-800/90 border border-slate-700/90 rounded-2xl p-4 hover:border-amber-500/50 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded-xl uppercase shrink-0">
                      {ld.numNota ? `LAUDO NOTA ${ld.numNota}` : ld.numero}
                    </span>
                    <div>
                      <h3 className="font-bold text-sm text-white">
                        {ld.materialNome || "Laudo Técnico"}
                      </h3>
                      <span className="text-xs text-slate-400 font-mono">
                        {ld.materialCodigo ? `Cód.: ${ld.materialCodigo}` : ""} {ld.data ? `• ${ld.data}` : ""}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleOpenEditLaudo(ld)}
                      className="px-3.5 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold rounded-xl text-xs cursor-pointer transition-colors flex items-center gap-1.5"
                      title="Editar este Laudo Técnico"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Editar
                    </button>
                    <button
                      onClick={() => exportLaudoPDF(ld)}
                      className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs cursor-pointer transition-colors flex items-center gap-1.5"
                      title="Exportar PDF do Laudo"
                    >
                      <FileDown className="w-3.5 h-3.5" /> Exportar PDF
                    </button>
                    <button
                      onClick={() => editJsonInputRef.current?.click()}
                      className="px-3 py-1.5 bg-slate-700/80 hover:bg-slate-700 text-slate-200 border border-slate-600 font-bold rounded-xl text-xs cursor-pointer transition-colors flex items-center gap-1.5"
                      title="Procurar arquivo .json no computador para Editar ou Exportar PDF"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-amber-400" /> Abrir .JSON
                    </button>
                    <button
                      onClick={() => setViewingLaudoModal(ld)}
                      className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs cursor-pointer transition-colors flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" /> Detalhes
                    </button>
                    <button
                      onClick={() => handleDeleteLaudo(ld.id, `${ld.numero} - ${ld.materialNome || ld.equipamento || 'Laudo'}`)}
                      className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-700/50 rounded-xl transition-colors cursor-pointer"
                      title="Excluir Laudo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL / PÁGINA FLUTUANTE: NOVO LAUDO TÉCNICO GUIADO */}
      {isNewLaudoOpen && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex items-center justify-center p-2 md:p-4 overflow-hidden">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full h-full max-w-full max-h-full p-4 md:p-6 shadow-2xl space-y-5 flex flex-col">
            {/* Modal Top Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white font-display flex items-center gap-2">
                    {editingLaudoId ? `Edição do Laudo Técnico (${laudoNumero})` : "Emissão de Laudo Técnico Flutuante"}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Definição de parecer técnico item por item do conjunto com fotos e ações
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => editJsonInputRef.current?.click()}
                  className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                  title="Procurar arquivo .json no computador para carregar os dados no formulário"
                >
                  <FolderOpen className="w-4 h-4 text-amber-400" /> Procurar .JSON no Computador
                </button>
                <button
                  onClick={() => setIsNewLaudoOpen(false)}
                  className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl cursor-pointer transition-colors"
                  title="Fechar"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Stepper Tabs */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLaudoWizardStep("SELECIONAR_CONJUNTO")}
                className={`px-2.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 border ${
                  laudoWizardStep === "SELECIONAR_CONJUNTO"
                    ? "bg-amber-500 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/20"
                    : "bg-slate-950/60 text-slate-400 border-slate-800 hover:text-white"
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-slate-900/50 flex items-center justify-center text-[10px] font-mono">1</span>
                <span className="hidden sm:inline">Modelo & Cabeçalho</span>
                <span className="sm:hidden">Modelo</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (laudoEvaluatedItems.length > 0) setLaudoWizardStep("AVALIAR_ITENS");
                  else triggerToast("Selecione um conjunto com itens primeiro.", "error");
                }}
                className={`px-2.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 border ${
                  laudoWizardStep === "AVALIAR_ITENS"
                    ? "bg-amber-500 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/20"
                    : "bg-slate-950/60 text-slate-400 border-slate-800 hover:text-white"
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-slate-900/50 flex items-center justify-center text-[10px] font-mono">2</span>
                <span className="hidden sm:inline">Avaliar Peças ({laudoEvaluatedItems.length})</span>
                <span className="sm:hidden">Peças ({laudoEvaluatedItems.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (laudoEvaluatedItems.length > 0) setLaudoWizardStep("CRONOGRAMA");
                  else triggerToast("Selecione um conjunto e avalie os itens antes.", "error");
                }}
                className={`px-2.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 border ${
                  laudoWizardStep === "CRONOGRAMA"
                    ? "bg-amber-500 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/20"
                    : "bg-slate-950/60 text-slate-400 border-slate-800 hover:text-white"
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-slate-900/50 flex items-center justify-center text-[10px] font-mono">3</span>
                <span className="hidden sm:inline">Cronograma MS Project</span>
                <span className="sm:hidden">Cronograma</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (laudoEvaluatedItems.length > 0) setLaudoWizardStep("DIAGNOSTICO_FINAL");
                  else triggerToast("Selecione um conjunto e avalie os itens antes.", "error");
                }}
                className={`px-2.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 border ${
                  laudoWizardStep === "DIAGNOSTICO_FINAL"
                    ? "bg-amber-500 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/20"
                    : "bg-slate-950/60 text-slate-400 border-slate-800 hover:text-white"
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-slate-900/50 flex items-center justify-center text-[10px] font-mono">4</span>
                <span className="hidden sm:inline">Diagnóstico & Emissão</span>
                <span className="sm:hidden">Emissão</span>
              </button>
            </div>

            {/* Modal Body Content */}
            <form onSubmit={handleSaveLaudo} className="flex-1 overflow-y-auto space-y-5 pr-1">
              {/* STEP 1: SELECIONAR CONJUNTO E REVISAR CABEÇALHO */}
              {laudoWizardStep === "SELECIONAR_CONJUNTO" && (
                <div className="space-y-5">
                  <div className="bg-slate-950/80 border border-amber-500/30 rounded-2xl p-4 space-y-3">
                    <label className="block text-xs font-extrabold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                      <Boxes className="w-4 h-4" /> Selecionar Modelo de Conjunto Salvo
                    </label>
                    <select
                      value={selectedConjuntoForLaudo?.id || ""}
                      onChange={(e) => {
                        const found = conjuntos.find((c) => c.id === e.target.value) || null;
                        handleSelectConjuntoForLaudo(found);
                      }}
                      className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs font-bold text-white focus:outline-hidden focus:border-amber-500"
                    >
                      <option value="">-- Escolher um Conjunto Técnico Salvo para Usar como Modelo do Laudo --</option>
                      {conjuntos.map((cj) => (
                        <option key={cj.id} value={cj.id}>
                          [{cj.codigo}] {cj.nome} ({cj.componentes.length} itens cadastrados) - Responsável: {cj.responsavel || "S/D"}
                        </option>
                      ))}
                    </select>

                    {selectedConjuntoForLaudo && (
                      <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 flex items-center justify-between">
                        <span>
                          <strong>Modelo Carregado:</strong> [{selectedConjuntoForLaudo.codigo}] {selectedConjuntoForLaudo.nome} ({selectedConjuntoForLaudo.componentes.length} peças)
                        </span>
                        <span className="text-[10px] font-bold uppercase bg-emerald-500/20 px-2 py-0.5 rounded">
                          Pronto para Avaliação
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Cabeçalho 11 Campos Requisitados */}
                  <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-4 space-y-3">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-2">
                      <User className="w-4 h-4 text-amber-400" /> Informações de Cabeçalho do Laudo
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Nº do Laudo
                        </label>
                        <input
                          type="text"
                          value={laudoNumero}
                          onChange={(e) => setLaudoNumero(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white font-mono font-bold"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Tipo de Laudo
                        </label>
                        <select
                          value={laudoTipo}
                          onChange={(e) => setLaudoTipo(e.target.value as any)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white font-bold"
                        >
                          <option value="Vistoria">Vistoria</option>
                          <option value="Manutenção">Manutenção</option>
                          <option value="Defeito/Avaria">Defeito/Avaria</option>
                          <option value="Calibração">Calibração</option>
                          <option value="Inspeção de Qualidade">Inspeção de Qualidade</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Solicitante / Nome Completo
                        </label>
                        <input
                          type="text"
                          placeholder="Nome do solicitante/responsável"
                          value={laudoNomeCompleto}
                          onChange={(e) => setLaudoNomeCompleto(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Empresa
                        </label>
                        <input
                          type="text"
                          placeholder="Empresa/Contratante"
                          value={laudoEmpresa}
                          onChange={(e) => setLaudoEmpresa(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Nº Registro / Chapa
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: REG-9988"
                          value={laudoNumRegistro}
                          onChange={(e) => setLaudoNumRegistro(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Gerência
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Gerência de Manutenção"
                          value={laudoGerencia}
                          onChange={(e) => setLaudoGerencia(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Área
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Usinagem / Pátio 2"
                          value={laudoArea}
                          onChange={(e) => setLaudoArea(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Email
                        </label>
                        <input
                          type="email"
                          placeholder="Email de contato"
                          value={laudoEmail}
                          onChange={(e) => setLaudoEmail(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Telefone / Ramal
                        </label>
                        <input
                          type="text"
                          placeholder="(00) 0000-0000"
                          value={laudoTelefoneRamal}
                          onChange={(e) => setLaudoTelefoneRamal(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Celular
                        </label>
                        <input
                          type="text"
                          placeholder="(00) 90000-0000"
                          value={laudoCelular}
                          onChange={(e) => setLaudoCelular(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Nº de Série / Lote
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: SN-2026-X"
                          value={laudoNumeroSerie}
                          onChange={(e) => setLaudoNumeroSerie(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[10px] font-extrabold text-amber-400 uppercase mb-1">
                          Nº Nota
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: NF-10492"
                          value={laudoNumNota}
                          onChange={(e) => setLaudoNumNota(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white font-mono font-bold"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-extrabold text-amber-400 uppercase mb-1">
                          Nº Ordem (OS)
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: OS-2026-0881"
                          value={laudoNumOrdem}
                          onChange={(e) => setLaudoNumOrdem(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white font-mono font-bold"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-extrabold text-amber-400 uppercase mb-1">
                          Nº Equipamento
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: EQ-5502"
                          value={laudoNumEquipamento}
                          onChange={(e) => setLaudoNumEquipamento(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white font-mono font-bold"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-extrabold text-amber-400 uppercase mb-1">
                          Nº Conjunto
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: CJ-001"
                          value={laudoNumConjunto}
                          onChange={(e) => setLaudoNumConjunto(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white font-mono font-bold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Equipamento
                        </label>
                        <input
                          type="text"
                          placeholder="Nome do Equipamento Principal"
                          value={laudoEquipamento}
                          onChange={(e) => setLaudoEquipamento(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white font-bold"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Local de Instalação
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Linha de Montagem 04"
                          value={laudoLocalInstalacao}
                          onChange={(e) => setLaudoLocalInstalacao(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Setor
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Setor de Redutores"
                          value={laudoSetor}
                          onChange={(e) => setLaudoSetor(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsNewLaudoOpen(false)}
                      className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-xl cursor-pointer"
                    >
                      Cancelar
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (laudoEvaluatedItems.length === 0) {
                          triggerToast("Selecione um Conjunto Salvo com componentes para avaliar.", "error");
                          return;
                        }
                        setLaudoWizardStep("AVALIAR_ITENS");
                        setCurrentEvalIndex(0);
                      }}
                      className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer shadow-lg shadow-amber-500/20 flex items-center gap-2"
                    >
                      Avançar para Avaliação Item por Item ({laudoEvaluatedItems.length} Peças) <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2: AVALIAÇÃO ITEM POR ITEM (PERGUNTANDO E FOTOS) */}
              {laudoWizardStep === "AVALIAR_ITENS" && laudoEvaluatedItems.length > 0 && (
                <div className="space-y-5">
                  {/* Item evaluation header & controls */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-950/80 border border-slate-800 p-3.5 rounded-2xl">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded uppercase">
                        Item {currentEvalIndex + 1} de {laudoEvaluatedItems.length}
                      </span>
                      <h4 className="text-sm font-bold text-white mt-1">
                        Avaliação Técnica Guiada
                      </h4>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setLaudoItemViewMode("SINGLE")}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          laudoItemViewMode === "SINGLE"
                            ? "bg-amber-500 text-slate-950"
                            : "bg-slate-800 text-slate-400 hover:text-white"
                        }`}
                      >
                        Modo Passar Item por Item
                      </button>
                      <button
                        type="button"
                        onClick={() => setLaudoItemViewMode("LIST")}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          laudoItemViewMode === "LIST"
                            ? "bg-amber-500 text-slate-950"
                            : "bg-slate-800 text-slate-400 hover:text-white"
                        }`}
                      >
                        Visão Geral Lista
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                    <div
                      className="bg-gradient-to-r from-amber-500 to-emerald-400 h-full transition-all duration-300"
                      style={{
                        width: `${((currentEvalIndex + 1) / laudoEvaluatedItems.length) * 100}%`
                      }}
                    />
                  </div>

                  {/* SINGLE ITEM EVALUATION CARD */}
                  {laudoItemViewMode === "SINGLE" && (
                    <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-5 md:p-6 space-y-6 shadow-2xl">
                      {/* Current Item Overview */}
                      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
                              Cód.: {laudoEvaluatedItems[currentEvalIndex].materialCodigo}
                            </span>
                            <span className="text-xs text-slate-400 font-mono">
                              Qtd.: <strong>{laudoEvaluatedItems[currentEvalIndex].quantidade} {laudoEvaluatedItems[currentEvalIndex].umb}</strong>
                            </span>
                          </div>
                          <h3 className="text-base font-extrabold text-white mt-1">
                            {laudoEvaluatedItems[currentEvalIndex].materialNome}
                          </h3>
                        </div>

                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 uppercase font-bold block">
                            Custo Est. Unit.
                          </span>
                          <span className="text-sm font-bold text-slate-200 font-mono">
                            {formatCurrency(laudoEvaluatedItems[currentEvalIndex].precoUnitario)}
                          </span>
                        </div>
                      </div>

                      {/* QUESTION: QUAL A AÇÃO TÉCNICA E DISTRIBUIÇÃO DE QUANTIDADES PARA ESTE ITEM? */}
                      {(() => {
                        const currentItem = laudoEvaluatedItems[currentEvalIndex];
                        const currentInfo = getItemActionQuantitiesInfo(currentItem);
                        return (
                          <div className="space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2">
                              <div>
                                <label className="block text-xs font-black text-amber-400 uppercase tracking-wider flex items-center gap-2">
                                  <HelpCircle className="w-4 h-4" /> Qual é a ação técnica e quantidade para este item no Laudo?
                                </label>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  Informe a quantidade para cada ação técnica. A quantidade estabelecida na lista do conjunto é de <strong className="text-amber-400 font-mono">{currentItem.quantidade} {currentItem.umb}</strong>.
                                </p>
                              </div>
                            </div>

                            {/* Grid de Ações com Inputs de Quantidade por Ação */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                              {ACOES_TECNICAS.map((ac) => {
                                const currentQty = currentInfo.qMap[ac.id] || 0;
                                const isAllocated = currentQty > 0;
                                return (
                                  <div
                                    key={ac.id}
                                    className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                                      isAllocated
                                        ? "bg-slate-900 border-amber-500/50 ring-1 ring-amber-500/30"
                                        : "bg-slate-900/60 border-slate-800 hover:border-slate-700"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-1">
                                      <span className={`text-[10px] font-mono font-black px-2 py-0.5 rounded border uppercase ${ac.badgeClass}`}>
                                        {ac.label}
                                      </span>
                                      {isAllocated && (
                                        <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/30">
                                          {currentQty} {currentItem.umb}
                                        </span>
                                      )}
                                    </div>

                                    <p className="text-[11px] text-slate-400 leading-tight">
                                      {ac.desc}
                                    </p>

                                    <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-800/80">
                                      <span className="text-[10px] font-bold text-slate-400 uppercase">Qtd Ação:</span>
                                      <div className="flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => handleSetItemAcaoQuantity(currentEvalIndex, ac.id, currentQty - 1)}
                                          className="w-7 h-7 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center justify-center"
                                          title="Diminuir 1"
                                        >
                                          -
                                        </button>
                                        <input
                                          type="number"
                                          min="0"
                                          value={currentQty}
                                          onChange={(e) => handleSetItemAcaoQuantity(currentEvalIndex, ac.id, parseFloat(e.target.value) || 0)}
                                          className="w-16 px-2 py-1 bg-slate-950 border border-slate-700 text-center font-mono font-bold text-xs text-white rounded-lg focus:border-amber-400 outline-none"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => handleSetItemAcaoQuantity(currentEvalIndex, ac.id, currentQty + 1)}
                                          className="w-7 h-7 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center justify-center"
                                          title="Aumentar 1"
                                        >
                                          +
                                        </button>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => handleSetItemAllToAcao(currentEvalIndex, ac.id)}
                                        className="text-[9px] font-bold text-amber-400 hover:text-amber-300 hover:underline cursor-pointer ml-1"
                                        title={`Atribuir quantidade total (${currentItem.quantidade}) a esta ação`}
                                      >
                                        100% ({currentItem.quantidade})
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* PAINEL DE ALERTA DINÂMICO DE QUANTIDADE (VERDE / VERMELHO / AMARELO) */}
                            <div className={`p-4 rounded-xl border-2 transition-all space-y-2 ${currentInfo.alertBgClass}`}>
                              <div className="flex items-center justify-between flex-wrap gap-2">
                                <div className="flex items-center gap-2">
                                  {currentInfo.status === "EXATO" && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
                                  {currentInfo.status === "EXCESSO" && <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />}
                                  {currentInfo.status === "INCOMPLETO" && <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />}
                                  <strong className={`text-xs font-black uppercase tracking-wider ${currentInfo.alertTextClass}`}>
                                    {currentInfo.badgeLabel}
                                  </strong>
                                </div>
                                <div className="bg-black/30 px-3 py-1 rounded-lg border border-white/10 text-right">
                                  <span className="text-[10px] text-slate-300 font-bold block">
                                    Total Alocado: <strong className="font-mono text-xs text-white">{currentInfo.totalAllocated}</strong> / <strong className="font-mono text-xs text-white">{currentInfo.targetQty} {currentItem.umb}</strong>
                                  </span>
                                </div>
                              </div>

                              <p className="text-xs text-slate-200 leading-relaxed font-medium">
                                {currentInfo.message}
                              </p>

                              {/* Resumo por Ação */}
                              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
                                <span className="text-[10px] text-slate-300 font-bold uppercase mr-1">Resumo por Ação:</span>
                                {ACOES_TECNICAS.map((ac) => {
                                  const qty = currentInfo.qMap[ac.id] || 0;
                                  if (qty <= 0) return null;
                                  return (
                                    <span key={ac.id} className="text-[10px] font-mono font-bold px-2 py-0.5 rounded border bg-black/40 text-white border-white/20 flex items-center gap-1">
                                      <span className="text-amber-400 font-black">{qty} {currentItem.umb}</span> {ac.label}
                                    </span>
                                  );
                                })}
                                {currentInfo.totalAllocated === 0 && (
                                  <span className="text-[10px] italic text-slate-400">Nenhuma quantidade alocada para as ações ainda.</span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* FOTOS DO MATERIAL DO ITEM (1 DO ESTOQUE NI + ATÉ 5 ADICIONAIS) */}
                      {(() => {
                        const currentStockPhoto = laudoEvaluatedItems[currentEvalIndex]?.fotoEstoque || (laudoEvaluatedItems[currentEvalIndex]?.materialCodigo ? getMaterialPhotoUrl(laudoEvaluatedItems[currentEvalIndex].materialCodigo) : undefined);
                        return (
                          <div className="space-y-3 pt-2 border-t border-slate-800">
                            <div className="flex items-center justify-between">
                              <label className="block text-xs font-extrabold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                                <Camera className="w-4 h-4 text-amber-400" /> Registro Fotográfico da Peça (Até 6 Fotos)
                              </label>
                              {laudoEvaluatedItems[currentEvalIndex]?.materialCodigo && (
                                <button
                                  type="button"
                                  onClick={() => handleFetchStockPhotoForItem(currentEvalIndex)}
                                  className="text-[10px] font-bold text-amber-400 hover:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1 rounded-lg border border-amber-500/30 flex items-center gap-1 transition-colors cursor-pointer"
                                >
                                  <ImageIcon className="w-3 h-3" /> Auto-carregar Foto Estoque (NI)
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                              {/* Slot 1: Foto do Estoque */}
                              <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 space-y-2 text-center flex flex-col items-center justify-between">
                                <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block truncate w-full" title="1. Foto do Estoque (NI)">
                                  1. Foto Estoque (NI)
                                </span>
                                {currentStockPhoto ? (
                                  <div className="relative w-full h-24 bg-slate-950 rounded-lg overflow-hidden border border-slate-800 group">
                                    <img
                                      src={currentStockPhoto}
                                      alt="Foto do Estoque"
                                      className="w-full h-full object-cover cursor-pointer"
                                      onClick={() => setPreviewImageUrl(currentStockPhoto)}
                                      referrerPolicy="no-referrer"
                                    />
                                    <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => setPreviewImageUrl(currentStockPhoto)}
                                        className="p-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-md text-[10px] font-bold cursor-pointer"
                                        title="Visualizar Foto"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleItemPhotoRemove(currentEvalIndex, "fotoEstoque")}
                                        className="p-1.5 bg-rose-600/90 hover:bg-rose-500 text-white rounded-md text-[10px] cursor-pointer"
                                        title="Remover Foto"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <label className="w-full h-24 bg-slate-950 border border-dashed border-slate-700 hover:border-amber-500/60 rounded-lg flex flex-col items-center justify-center p-2 cursor-pointer transition-colors text-slate-500 hover:text-slate-300">
                                    <ImageIcon className="w-5 h-5 mb-1 text-amber-400/70" />
                                    <span className="text-[9px]">Foto Estoque (NI)</span>
                                    <span className="text-[9px] text-amber-400 font-bold mt-0.5">+ Adicionar</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => {
                                        if (e.target.files?.[0]) {
                                          handleItemPhotoUpload(currentEvalIndex, "fotoEstoque", e.target.files[0]);
                                        }
                                      }}
                                    />
                                  </label>
                                )}
                              </div>

                          {/* Slot 2: Foto Adicional 1 */}
                          <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 space-y-2 text-center flex flex-col items-center justify-between">
                            <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block truncate w-full" title="2. Foto Adicional 1">
                              2. Foto Adicional 1
                            </span>
                            {laudoEvaluatedItems[currentEvalIndex].fotoAdicional1 ? (
                              <div className="relative w-full h-24 bg-slate-950 rounded-lg overflow-hidden border border-slate-800 group">
                                <img
                                  src={laudoEvaluatedItems[currentEvalIndex].fotoAdicional1}
                                  alt="Foto Adicional 1"
                                  className="w-full h-full object-cover cursor-pointer"
                                  onClick={() => setPreviewImageUrl(laudoEvaluatedItems[currentEvalIndex].fotoAdicional1!)}
                                />
                                <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewImageUrl(laudoEvaluatedItems[currentEvalIndex].fotoAdicional1!)}
                                    className="p-1.5 bg-blue-500 hover:bg-blue-400 text-white rounded-md text-[10px] font-bold cursor-pointer"
                                    title="Visualizar Foto"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleItemPhotoRemove(currentEvalIndex, "fotoAdicional1")}
                                    className="p-1.5 bg-rose-600/90 hover:bg-rose-500 text-white rounded-md text-[10px] cursor-pointer"
                                    title="Remover Foto"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <label className="w-full h-24 bg-slate-950 border border-dashed border-slate-700 hover:border-blue-500/60 rounded-lg flex flex-col items-center justify-center p-2 cursor-pointer transition-colors text-slate-500 hover:text-slate-300">
                                <Upload className="w-5 h-5 mb-1 text-slate-600" />
                                <span className="text-[9px]">Inspeção/Avaria 1</span>
                                <span className="text-[9px] text-blue-400 font-bold mt-0.5">+ Upload</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    if (e.target.files?.[0]) {
                                      handleItemPhotoUpload(currentEvalIndex, "fotoAdicional1", e.target.files[0]);
                                    }
                                  }}
                                />
                              </label>
                            )}
                          </div>

                          {/* Slot 3: Foto Adicional 2 */}
                          <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 space-y-2 text-center flex flex-col items-center justify-between">
                            <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider block truncate w-full" title="3. Foto Adicional 2">
                              3. Foto Adicional 2
                            </span>
                            {laudoEvaluatedItems[currentEvalIndex].fotoAdicional2 ? (
                              <div className="relative w-full h-24 bg-slate-950 rounded-lg overflow-hidden border border-slate-800 group">
                                <img
                                  src={laudoEvaluatedItems[currentEvalIndex].fotoAdicional2}
                                  alt="Foto Adicional 2"
                                  className="w-full h-full object-cover cursor-pointer"
                                  onClick={() => setPreviewImageUrl(laudoEvaluatedItems[currentEvalIndex].fotoAdicional2!)}
                                />
                                <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewImageUrl(laudoEvaluatedItems[currentEvalIndex].fotoAdicional2!)}
                                    className="p-1.5 bg-purple-500 hover:bg-purple-400 text-white rounded-md text-[10px] font-bold cursor-pointer"
                                    title="Visualizar Foto"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleItemPhotoRemove(currentEvalIndex, "fotoAdicional2")}
                                    className="p-1.5 bg-rose-600/90 hover:bg-rose-500 text-white rounded-md text-[10px] cursor-pointer"
                                    title="Remover Foto"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <label className="w-full h-24 bg-slate-950 border border-dashed border-slate-700 hover:border-purple-500/60 rounded-lg flex flex-col items-center justify-center p-2 cursor-pointer transition-colors text-slate-500 hover:text-slate-300">
                                <Upload className="w-5 h-5 mb-1 text-slate-600" />
                                <span className="text-[9px]">Detalhe/Ação 2</span>
                                <span className="text-[9px] text-purple-400 font-bold mt-0.5">+ Upload</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    if (e.target.files?.[0]) {
                                      handleItemPhotoUpload(currentEvalIndex, "fotoAdicional2", e.target.files[0]);
                                    }
                                  }}
                                />
                              </label>
                            )}
                          </div>

                          {/* Slot 4: Foto Adicional 3 */}
                          <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 space-y-2 text-center flex flex-col items-center justify-between">
                            <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider block truncate w-full" title="4. Foto Adicional 3">
                              4. Foto Adicional 3
                            </span>
                            {laudoEvaluatedItems[currentEvalIndex].fotoAdicional3 ? (
                              <div className="relative w-full h-24 bg-slate-950 rounded-lg overflow-hidden border border-slate-800 group">
                                <img
                                  src={laudoEvaluatedItems[currentEvalIndex].fotoAdicional3}
                                  alt="Foto Adicional 3"
                                  className="w-full h-full object-cover cursor-pointer"
                                  onClick={() => setPreviewImageUrl(laudoEvaluatedItems[currentEvalIndex].fotoAdicional3!)}
                                />
                                <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewImageUrl(laudoEvaluatedItems[currentEvalIndex].fotoAdicional3!)}
                                    className="p-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-md text-[10px] font-bold cursor-pointer"
                                    title="Visualizar Foto"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleItemPhotoRemove(currentEvalIndex, "fotoAdicional3")}
                                    className="p-1.5 bg-rose-600/90 hover:bg-rose-500 text-white rounded-md text-[10px] cursor-pointer"
                                    title="Remover Foto"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <label className="w-full h-24 bg-slate-950 border border-dashed border-slate-700 hover:border-cyan-500/60 rounded-lg flex flex-col items-center justify-center p-2 cursor-pointer transition-colors text-slate-500 hover:text-slate-300">
                                <Upload className="w-5 h-5 mb-1 text-slate-600" />
                                <span className="text-[9px]">Foto Adicional 3</span>
                                <span className="text-[9px] text-cyan-400 font-bold mt-0.5">+ Upload</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    if (e.target.files?.[0]) {
                                      handleItemPhotoUpload(currentEvalIndex, "fotoAdicional3", e.target.files[0]);
                                    }
                                  }}
                                />
                              </label>
                            )}
                          </div>

                          {/* Slot 6: Foto Adicional 5 */}
                          <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 space-y-2 text-center flex flex-col items-center justify-between">
                            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block truncate w-full" title="6. Foto Adicional 5">
                              6. Foto Adicional 5
                            </span>
                            {laudoEvaluatedItems[currentEvalIndex].fotoAdicional5 ? (
                              <div className="relative w-full h-24 bg-slate-950 rounded-lg overflow-hidden border border-slate-800 group">
                                <img
                                  src={laudoEvaluatedItems[currentEvalIndex].fotoAdicional5}
                                  alt="Foto Adicional 5"
                                  className="w-full h-full object-cover cursor-pointer"
                                  onClick={() => setPreviewImageUrl(laudoEvaluatedItems[currentEvalIndex].fotoAdicional5!)}
                                />
                                <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewImageUrl(laudoEvaluatedItems[currentEvalIndex].fotoAdicional5!)}
                                    className="p-1.5 bg-indigo-500 hover:bg-indigo-400 text-white rounded-md text-[10px] font-bold cursor-pointer"
                                    title="Visualizar Foto"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleItemPhotoRemove(currentEvalIndex, "fotoAdicional5")}
                                    className="p-1.5 bg-rose-600/90 hover:bg-rose-500 text-white rounded-md text-[10px] cursor-pointer"
                                    title="Remover Foto"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <label className="w-full h-24 bg-slate-950 border border-dashed border-slate-700 hover:border-indigo-500/60 rounded-lg flex flex-col items-center justify-center p-2 cursor-pointer transition-colors text-slate-500 hover:text-slate-300">
                                <Upload className="w-5 h-5 mb-1 text-slate-600" />
                                <span className="text-[9px]">Foto Adicional 5</span>
                                <span className="text-[9px] text-indigo-400 font-bold mt-0.5">+ Upload</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    if (e.target.files?.[0]) {
                                      handleItemPhotoUpload(currentEvalIndex, "fotoAdicional5", e.target.files[0]);
                                    }
                                  }}
                                />
                              </label>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                      {/* Observação / Apontamento Específico */}
                      <div className="space-y-1.5 pt-2 border-t border-slate-800">
                        <div className="flex items-center justify-between">
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Observação / Apontamento Técnico do Item (Opcional)
                          </label>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {(laudoEvaluatedItems[currentEvalIndex]?.observacao || "").length}/3000
                          </span>
                        </div>
                        <textarea
                          rows={4}
                          maxLength={3000}
                          placeholder="Ex: Trinca visível na borda superior, necessita retífica. Descreva detalhes técnicos, medições, desgaste ou intervenções necessárias..."
                          value={laudoEvaluatedItems[currentEvalIndex]?.observacao || ""}
                          onChange={(e) => handleSetItemObs(currentEvalIndex, e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 rounded-xl text-xs text-white resize-y outline-none transition-all placeholder:text-slate-600"
                        />
                      </div>

                      {/* Step Controls inside Single View */}
                      <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                        <button
                          type="button"
                          onClick={() => {
                            if (currentEvalIndex > 0) {
                              setCurrentEvalIndex(currentEvalIndex - 1);
                            } else {
                              setLaudoWizardStep("SELECIONAR_CONJUNTO");
                            }
                          }}
                          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-xl cursor-pointer flex items-center gap-1.5"
                        >
                          <ArrowLeft className="w-4 h-4" /> {currentEvalIndex === 0 ? "Voltar ao Cabeçalho" : "Item Anterior"}
                        </button>

                        <div className="flex items-center gap-2">
                          {currentEvalIndex < laudoEvaluatedItems.length - 1 ? (
                            <button
                              type="button"
                              onClick={() => setCurrentEvalIndex(currentEvalIndex + 1)}
                              className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer shadow-md flex items-center gap-1.5"
                            >
                              Próximo Item <ArrowRight className="w-4 h-4" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setLaudoWizardStep("DIAGNOSTICO_FINAL")}
                              className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer shadow-md flex items-center gap-1.5"
                            >
                              Concluir Itens e Ir para Diagnóstico <ArrowRight className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* LIST VIEW OF ALL ITEMS */}
                  {laudoItemViewMode === "LIST" && (
                    <div className="space-y-4">
                      {laudoEvaluatedItems.map((item, idx) => {
                        const itemInfo = getItemActionQuantitiesInfo(item);
                        return (
                          <div key={idx} className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 space-y-4">
                            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                              <div>
                                <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">
                                  Item #{idx + 1}
                                </span>
                                <h4 className="font-bold text-white text-sm mt-0.5">
                                  [{item.materialCodigo}] {item.materialNome}
                                </h4>
                              </div>
                              <span className="text-xs text-slate-300 font-mono font-bold bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg">
                                Qtd Lista: {item.quantidade} {item.umb}
                              </span>
                            </div>

                            {/* Per-action quantity inputs in list mode */}
                            <div className="space-y-2">
                              <label className="block text-[10px] font-bold text-amber-400 uppercase">
                                Distribuir Quantidades por Ação Técnica:
                              </label>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                {ACOES_TECNICAS.map((ac) => {
                                  const acQty = itemInfo.qMap[ac.id] || 0;
                                  return (
                                    <div key={ac.id} className="bg-slate-900 p-2 rounded-xl border border-slate-800 flex items-center justify-between gap-1">
                                      <span className="text-[9px] font-mono font-bold text-slate-300 truncate max-w-[110px]" title={ac.label}>
                                        {ac.label}
                                      </span>
                                      <div className="flex items-center gap-1 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => handleSetItemAcaoQuantity(idx, ac.id, acQty - 1)}
                                          className="w-5 h-5 bg-slate-800 hover:bg-slate-700 text-white rounded text-[10px] font-bold"
                                        >-</button>
                                        <input
                                          type="number"
                                          min="0"
                                          value={acQty}
                                          onChange={(e) => handleSetItemAcaoQuantity(idx, ac.id, parseFloat(e.target.value) || 0)}
                                          className="w-12 px-1 py-0.5 bg-slate-950 border border-slate-700 text-center font-mono font-bold text-[11px] text-white rounded outline-none"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => handleSetItemAcaoQuantity(idx, ac.id, acQty + 1)}
                                          className="w-5 h-5 bg-slate-800 hover:bg-slate-700 text-white rounded text-[10px] font-bold"
                                        >+</button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Alert Banner per item in list mode */}
                            <div className={`p-3 rounded-xl border transition-all space-y-1 ${itemInfo.alertBgClass}`}>
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                  {itemInfo.status === "EXATO" && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                                  {itemInfo.status === "EXCESSO" && <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />}
                                  {itemInfo.status === "INCOMPLETO" && <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />}
                                  <span className={`text-[11px] font-black uppercase ${itemInfo.alertTextClass}`}>
                                    {itemInfo.badgeLabel}
                                  </span>
                                </div>
                                <span className="text-[10px] font-mono font-bold text-white">
                                  Alocado: {itemInfo.totalAllocated} / {itemInfo.targetQty} {item.umb}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-300">
                                {itemInfo.message}
                              </p>
                            </div>

                            {/* REGISTRO FOTOGRÁFICO DO ITEM NO MODO VISÃO GERAL LISTA */}
                            {(() => {
                              const itemStockPhoto = item.fotoEstoque || (item.materialCodigo ? getMaterialPhotoUrl(item.materialCodigo) : undefined);
                              return (
                                <div className="space-y-2 pt-2 border-t border-slate-800">
                                  <div className="flex items-center justify-between">
                                    <label className="block text-xs font-extrabold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                                      <Camera className="w-4 h-4 text-amber-400" /> Registro Fotográfico do Item (Até 6 Fotos)
                                    </label>
                                    {item.materialCodigo && (
                                      <button
                                        type="button"
                                        onClick={() => handleFetchStockPhotoForItem(idx)}
                                        className="text-[10px] font-bold text-amber-400 hover:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 px-2 py-0.5 rounded-lg border border-amber-500/30 flex items-center gap-1 transition-colors cursor-pointer"
                                      >
                                        <ImageIcon className="w-3 h-3" /> Auto-carregar Foto Estoque (NI)
                                      </button>
                                    )}
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                                    {/* Slot 1: Foto do Estoque */}
                                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 space-y-2 text-center flex flex-col items-center justify-between">
                                      <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block truncate w-full" title="1. Foto do Estoque (NI)">
                                        1. Foto Estoque (NI)
                                      </span>
                                      {itemStockPhoto ? (
                                        <div className="relative w-full h-24 bg-slate-950 rounded-lg overflow-hidden border border-slate-800 group">
                                          <img
                                            src={itemStockPhoto}
                                            alt="Foto do Estoque"
                                            className="w-full h-full object-cover cursor-pointer"
                                            onClick={() => setPreviewImageUrl(itemStockPhoto)}
                                            referrerPolicy="no-referrer"
                                          />
                                          <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                                            <button
                                              type="button"
                                              onClick={() => setPreviewImageUrl(itemStockPhoto)}
                                              className="p-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-md text-[10px] font-bold cursor-pointer"
                                              title="Visualizar Foto Ampliada"
                                            >
                                              <Eye className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleItemPhotoRemove(idx, "fotoEstoque")}
                                              className="p-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-md text-[10px] cursor-pointer"
                                              title="Remover Foto"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        </div>
                                      ) : (
                                        <label className="w-full h-24 bg-slate-950 border border-dashed border-slate-700 hover:border-amber-500/60 rounded-lg flex flex-col items-center justify-center p-2 cursor-pointer transition-colors text-slate-500 hover:text-slate-300">
                                          <ImageIcon className="w-5 h-5 mb-1 text-amber-400/70" />
                                          <span className="text-[9px]">Foto Estoque (NI)</span>
                                          <span className="text-[9px] text-amber-400 font-bold mt-0.5">+ Adicionar</span>
                                          <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) => {
                                              if (e.target.files?.[0]) {
                                                handleItemPhotoUpload(idx, "fotoEstoque", e.target.files[0]);
                                              }
                                            }}
                                          />
                                        </label>
                                      )}
                                    </div>

                                {/* Slot 2: Foto Adicional 1 */}
                                <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 space-y-2 text-center flex flex-col items-center justify-between">
                                  <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block truncate w-full" title="2. Foto Adicional 1">
                                    2. Foto Adicional 1
                                  </span>
                                  {item.fotoAdicional1 ? (
                                    <div className="relative w-full h-24 bg-slate-950 rounded-lg overflow-hidden border border-slate-800 group">
                                      <img
                                        src={item.fotoAdicional1}
                                        alt="Foto Adicional 1"
                                        className="w-full h-full object-cover cursor-pointer"
                                        onClick={() => setPreviewImageUrl(item.fotoAdicional1!)}
                                      />
                                      <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => setPreviewImageUrl(item.fotoAdicional1!)}
                                          className="p-1.5 bg-blue-500 hover:bg-blue-400 text-white rounded-md text-[10px] font-bold cursor-pointer"
                                          title="Visualizar Foto Ampliada"
                                        >
                                          <Eye className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleItemPhotoRemove(idx, "fotoAdicional1")}
                                          className="p-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-md text-[10px] cursor-pointer"
                                          title="Remover Foto"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <label className="w-full h-24 bg-slate-950 border border-dashed border-slate-700 hover:border-blue-500/60 rounded-lg flex flex-col items-center justify-center p-2 cursor-pointer transition-colors text-slate-500 hover:text-slate-300">
                                      <Upload className="w-5 h-5 mb-1 text-slate-600" />
                                      <span className="text-[9px]">Inspeção/Avaria 1</span>
                                      <span className="text-[9px] text-blue-400 font-bold mt-0.5">+ Upload</span>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                          if (e.target.files?.[0]) {
                                            handleItemPhotoUpload(idx, "fotoAdicional1", e.target.files[0]);
                                          }
                                        }}
                                      />
                                    </label>
                                  )}
                                </div>

                                {/* Slot 3: Foto Adicional 2 */}
                                <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 space-y-2 text-center flex flex-col items-center justify-between">
                                  <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider block truncate w-full" title="3. Foto Adicional 2">
                                    3. Foto Adicional 2
                                  </span>
                                  {item.fotoAdicional2 ? (
                                    <div className="relative w-full h-24 bg-slate-950 rounded-lg overflow-hidden border border-slate-800 group">
                                      <img
                                        src={item.fotoAdicional2}
                                        alt="Foto Adicional 2"
                                        className="w-full h-full object-cover cursor-pointer"
                                        onClick={() => setPreviewImageUrl(item.fotoAdicional2!)}
                                      />
                                      <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => setPreviewImageUrl(item.fotoAdicional2!)}
                                          className="p-1.5 bg-purple-500 hover:bg-purple-400 text-white rounded-md text-[10px] font-bold cursor-pointer"
                                          title="Visualizar Foto Ampliada"
                                        >
                                          <Eye className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleItemPhotoRemove(idx, "fotoAdicional2")}
                                          className="p-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-md text-[10px] cursor-pointer"
                                          title="Remover Foto"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <label className="w-full h-24 bg-slate-950 border border-dashed border-slate-700 hover:border-purple-500/60 rounded-lg flex flex-col items-center justify-center p-2 cursor-pointer transition-colors text-slate-500 hover:text-slate-300">
                                      <Upload className="w-5 h-5 mb-1 text-slate-600" />
                                      <span className="text-[9px]">Detalhe/Ação 2</span>
                                      <span className="text-[9px] text-purple-400 font-bold mt-0.5">+ Upload</span>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                          if (e.target.files?.[0]) {
                                            handleItemPhotoUpload(idx, "fotoAdicional2", e.target.files[0]);
                                          }
                                        }}
                                      />
                                    </label>
                                  )}
                                </div>

                                {/* Slot 4: Foto Adicional 3 */}
                                <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 space-y-2 text-center flex flex-col items-center justify-between">
                                  <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider block truncate w-full" title="4. Foto Adicional 3">
                                    4. Foto Adicional 3
                                  </span>
                                  {item.fotoAdicional3 ? (
                                    <div className="relative w-full h-24 bg-slate-950 rounded-lg overflow-hidden border border-slate-800 group">
                                      <img
                                        src={item.fotoAdicional3}
                                        alt="Foto Adicional 3"
                                        className="w-full h-full object-cover cursor-pointer"
                                        onClick={() => setPreviewImageUrl(item.fotoAdicional3!)}
                                      />
                                      <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => setPreviewImageUrl(item.fotoAdicional3!)}
                                          className="p-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-md text-[10px] font-bold cursor-pointer"
                                          title="Visualizar Foto Ampliada"
                                        >
                                          <Eye className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleItemPhotoRemove(idx, "fotoAdicional3")}
                                          className="p-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-md text-[10px] cursor-pointer"
                                          title="Remover Foto"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <label className="w-full h-24 bg-slate-950 border border-dashed border-slate-700 hover:border-cyan-500/60 rounded-lg flex flex-col items-center justify-center p-2 cursor-pointer transition-colors text-slate-500 hover:text-slate-300">
                                      <Upload className="w-5 h-5 mb-1 text-slate-600" />
                                      <span className="text-[9px]">Foto Adicional 3</span>
                                      <span className="text-[9px] text-cyan-400 font-bold mt-0.5">+ Upload</span>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                          if (e.target.files?.[0]) {
                                            handleItemPhotoUpload(idx, "fotoAdicional3", e.target.files[0]);
                                          }
                                        }}
                                      />
                                    </label>
                                  )}
                                </div>

                                {/* Slot 5: Foto Adicional 4 */}
                                <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 space-y-2 text-center flex flex-col items-center justify-between">
                                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block truncate w-full" title="5. Foto Adicional 4">
                                    5. Foto Adicional 4
                                  </span>
                                  {item.fotoAdicional4 ? (
                                    <div className="relative w-full h-24 bg-slate-950 rounded-lg overflow-hidden border border-slate-800 group">
                                      <img
                                        src={item.fotoAdicional4}
                                        alt="Foto Adicional 4"
                                        className="w-full h-full object-cover cursor-pointer"
                                        onClick={() => setPreviewImageUrl(item.fotoAdicional4!)}
                                      />
                                      <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => setPreviewImageUrl(item.fotoAdicional4!)}
                                          className="p-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-md text-[10px] font-bold cursor-pointer"
                                          title="Visualizar Foto Ampliada"
                                        >
                                          <Eye className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleItemPhotoRemove(idx, "fotoAdicional4")}
                                          className="p-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-md text-[10px] cursor-pointer"
                                          title="Remover Foto"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <label className="w-full h-24 bg-slate-950 border border-dashed border-slate-700 hover:border-emerald-500/60 rounded-lg flex flex-col items-center justify-center p-2 cursor-pointer transition-colors text-slate-500 hover:text-slate-300">
                                      <Upload className="w-5 h-5 mb-1 text-slate-600" />
                                      <span className="text-[9px]">Foto Adicional 4</span>
                                      <span className="text-[9px] text-emerald-400 font-bold mt-0.5">+ Upload</span>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                          if (e.target.files?.[0]) {
                                            handleItemPhotoUpload(idx, "fotoAdicional4", e.target.files[0]);
                                          }
                                        }}
                                      />
                                    </label>
                                  )}
                                </div>

                                {/* Slot 6: Foto Adicional 5 */}
                                <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 space-y-2 text-center flex flex-col items-center justify-between">
                                  <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block truncate w-full" title="6. Foto Adicional 5">
                                    6. Foto Adicional 5
                                  </span>
                                  {item.fotoAdicional5 ? (
                                    <div className="relative w-full h-24 bg-slate-950 rounded-lg overflow-hidden border border-slate-800 group">
                                      <img
                                        src={item.fotoAdicional5}
                                        alt="Foto Adicional 5"
                                        className="w-full h-full object-cover cursor-pointer"
                                        onClick={() => setPreviewImageUrl(item.fotoAdicional5!)}
                                      />
                                      <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => setPreviewImageUrl(item.fotoAdicional5!)}
                                          className="p-1.5 bg-indigo-500 hover:bg-indigo-400 text-white rounded-md text-[10px] font-bold cursor-pointer"
                                          title="Visualizar Foto Ampliada"
                                        >
                                          <Eye className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleItemPhotoRemove(idx, "fotoAdicional5")}
                                          className="p-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-md text-[10px] cursor-pointer"
                                          title="Remover Foto"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <label className="w-full h-24 bg-slate-950 border border-dashed border-slate-700 hover:border-indigo-500/60 rounded-lg flex flex-col items-center justify-center p-2 cursor-pointer transition-colors text-slate-500 hover:text-slate-300">
                                      <Upload className="w-5 h-5 mb-1 text-slate-600" />
                                      <span className="text-[9px]">Foto Adicional 5</span>
                                      <span className="text-[9px] text-indigo-400 font-bold mt-0.5">+ Upload</span>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                          if (e.target.files?.[0]) {
                                            handleItemPhotoUpload(idx, "fotoAdicional5", e.target.files[0]);
                                          }
                                        }}
                                      />
                                    </label>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                            {/* Observação / Apontamento Técnico do Item em Modo Lista */}
                            <div className="space-y-1 pt-2 border-t border-slate-800">
                              <div className="flex items-center justify-between">
                                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                  Observação / Apontamento Técnico do Item (Opcional)
                                </label>
                                <span className="text-[10px] text-slate-500 font-mono">
                                  {(item.observacao || "").length}/3000
                                </span>
                              </div>
                              <textarea
                                rows={3}
                                maxLength={3000}
                                placeholder="Ex: Trinca visível na borda superior, necessita retífica. Descreva detalhes técnicos, medições, desgaste ou intervenções necessárias..."
                                value={item.observacao || ""}
                                onChange={(e) => handleSetItemObs(idx, e.target.value)}
                                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 rounded-xl text-xs text-white resize-y outline-none transition-all placeholder:text-slate-600"
                              />
                            </div>
                          </div>
                        );
                      })}

                      <div className="flex justify-end pt-3">
                        <button
                          type="button"
                          onClick={() => setLaudoWizardStep("CRONOGRAMA")}
                          className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer shadow-lg shadow-emerald-500/20 flex items-center gap-2"
                        >
                          Avançar para Cronograma MS Project <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 3: CRONOGRAMA DE PROJETO (ESTILO MS PROJECT) */}
              {laudoWizardStep === "CRONOGRAMA" && (
                <div className="space-y-5">
                  {/* Context Banner */}
                  <div className="bg-slate-950/80 border border-amber-500/30 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400">
                        <CalendarRange className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-widest block">
                          EAP & Cronograma do Equipamento • Estilo MS Project
                        </span>
                        <h4 className="text-sm font-extrabold text-white">
                          {laudoEquipamento || laudoMatNome || selectedConjuntoForLaudo?.nome || "Equipamento do Laudo"}
                        </h4>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const updated = autoCalculateSchedule(laudoCronograma, laudoDataRecebimento, laudoAtividadeContinua);
                          setLaudoCronograma(updated);
                          const sortedEnds = [...updated].sort((a, b) => (a.dataFim || "").localeCompare(b.dataFim || ""));
                          if (sortedEnds.length > 0 && sortedEnds[sortedEnds.length - 1].dataFim) {
                            setLaudoPrevEntrega(sortedEnds[sortedEnds.length - 1].dataFim);
                          }
                          triggerToast("Prazos e dependências recalculados com sucesso!");
                        }}
                        className="px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Recalcular automaticamente todas as datas de acordo com as predecessoras"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Recalcular Prazos
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const defaultSched = getDefaultCronograma(laudoDataRecebimento);
                          setLaudoCronograma(defaultSched);
                          const sortedEnds = [...defaultSched].sort((a, b) => (a.dataFim || "").localeCompare(b.dataFim || ""));
                          if (sortedEnds.length > 0 && sortedEnds[sortedEnds.length - 1].dataFim) {
                            setLaudoPrevEntrega(sortedEnds[sortedEnds.length - 1].dataFim);
                          }
                          triggerToast("Cronograma restaurado com as 7 etapas padrão do equipamento.");
                        }}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Restaurar etapas padrão: Recebimento, Limpeza, Desmontagem, Reparo, Montagem, Checklist, Entrega"
                      >
                        Restaurar Estágios Padrão
                      </button>
                    </div>
                  </div>

                  {/* Summary KPI Cards */}
                  {(() => {
                    const sorted = [...laudoCronograma].sort((a, b) => (a.dataInicio || "").localeCompare(b.dataInicio || ""));
                    const calcStartDate = sorted[0]?.dataInicio || laudoDataRecebimento || new Date().toISOString().split("T")[0];
                    const endDateSorted = [...laudoCronograma].sort((a, b) => (a.dataFim || "").localeCompare(b.dataFim || ""));
                    const calcEndDate = endDateSorted[endDateSorted.length - 1]?.dataFim || calcStartDate;
                    const totalDays = diffDaysBetweenDateStrs(laudoDataRecebimento || calcStartDate, laudoPrevEntrega || calcEndDate);
                    const avgProgress = laudoCronograma.length > 0
                      ? Math.round(laudoCronograma.reduce((acc, t) => acc + (Number(t.progresso) || 0), 0) / laudoCronograma.length)
                      : 0;

                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {/* 1. Data Recebimento */}
                        <div className="bg-slate-950/90 p-3 rounded-xl border border-amber-500/30 shadow-md space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-amber-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
                              <CalendarRange className="w-3 h-3 text-amber-400" /> 1. Data Recebimento
                            </span>
                            <span className="text-[9px] text-amber-300 font-mono font-bold bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                              Editável
                            </span>
                          </div>
                          <input
                            type="date"
                            value={laudoDataRecebimento}
                            onChange={(e) => {
                              const newRecDate = e.target.value;
                              setLaudoDataRecebimento(newRecDate);
                              const updated = autoCalculateSchedule(laudoCronograma, newRecDate, laudoAtividadeContinua);
                              setLaudoCronograma(updated);
                              const sortedEnds = [...updated].sort((a, b) => (a.dataFim || "").localeCompare(b.dataFim || ""));
                              if (sortedEnds.length > 0 && sortedEnds[sortedEnds.length - 1].dataFim) {
                                setLaudoPrevEntrega(sortedEnds[sortedEnds.length - 1].dataFim);
                              }
                              triggerToast("Cronograma recalculado a partir da nova Data de Recebimento!");
                            }}
                            className="w-full bg-slate-900 border border-slate-700 focus:border-amber-500 rounded-lg px-2.5 py-1 text-xs font-mono font-bold text-amber-400 outline-none"
                          />
                        </div>

                        {/* 2. Prev. Entrega */}
                        <div className="bg-slate-950/90 p-3 rounded-xl border border-emerald-500/30 shadow-md space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
                              <Clock className="w-3 h-3 text-emerald-400" /> 2. Prev. Entrega
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const sortedEnds = [...laudoCronograma].sort((a, b) => (a.dataFim || "").localeCompare(b.dataFim || ""));
                                const calcEnd = sortedEnds[sortedEnds.length - 1]?.dataFim || laudoDataRecebimento;
                                setLaudoPrevEntrega(calcEnd);
                                triggerToast("Previsão de entrega sincronizada com o término das atividades!");
                              }}
                              className="text-[9px] text-emerald-300 hover:text-emerald-200 font-mono font-bold bg-emerald-500/10 hover:bg-emerald-500/20 px-1.5 py-0.5 rounded border border-emerald-500/20 cursor-pointer transition-colors"
                              title="Sincronizar com término calculado da última atividade"
                            >
                              Sync Calc.
                            </button>
                          </div>
                          <input
                            type="date"
                            value={laudoPrevEntrega}
                            onChange={(e) => {
                              setLaudoPrevEntrega(e.target.value);
                            }}
                            className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-lg px-2.5 py-1 text-xs font-mono font-bold text-emerald-400 outline-none"
                          />
                        </div>

                        {/* 3. Duração Total */}
                        <div className="bg-slate-950/90 p-3 rounded-xl border border-slate-800 shadow-md space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-slate-300 font-extrabold uppercase tracking-wider flex items-center gap-1">
                              <Hourglass className="w-3 h-3 text-blue-400" /> 3. Duração Total
                            </span>
                            <div className="flex items-center bg-slate-900 rounded p-0.5 border border-slate-800 text-[9px] font-bold gap-0.5">
                              {(["Horas", "Dias", "Meses", "Anos"] as const).map((unit) => (
                                <button
                                  key={unit}
                                  type="button"
                                  onClick={() => setLaudoUnidadeDuracaoGlobal(unit)}
                                  className={`px-1.5 py-0.5 rounded cursor-pointer transition-colors ${
                                    laudoUnidadeDuracaoGlobal === unit ? "bg-amber-500 text-slate-950 font-black" : "text-slate-400 hover:text-white"
                                  }`}
                                >
                                  {unit}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="flex items-baseline gap-1.5 pt-0.5">
                            <strong className="text-sm font-mono text-white">
                              {laudoUnidadeDuracaoGlobal === "Dias"
                                ? `${totalDays} Dias`
                                : laudoUnidadeDuracaoGlobal === "Horas"
                                ? `${totalDays * 8} Horas`
                                : laudoUnidadeDuracaoGlobal === "Meses"
                                ? `${(totalDays / 30).toFixed(1)} Meses`
                                : `${(totalDays / 365).toFixed(2)} Anos`}
                            </strong>
                            <span className="text-[10px] text-slate-400 font-mono">
                              ({totalDays * 8}h úteis / {totalDays}d)
                            </span>
                          </div>
                        </div>

                        {/* 4. Progresso Geral */}
                        <div className="bg-slate-950/90 p-3 rounded-xl border border-slate-800 shadow-md space-y-1">
                          <span className="text-[10px] text-slate-400 font-extrabold uppercase block">4. Progresso Geral</span>
                          <div className="flex items-center justify-between">
                            <strong className="text-sm font-mono text-blue-400">{avgProgress}% Concluído</strong>
                            <span className="text-[10px] text-slate-500 font-mono">{laudoCronograma.length} etapas</span>
                          </div>
                          <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden border border-slate-800">
                            <div
                              className="bg-blue-500 h-full transition-all duration-300"
                              style={{ width: `${avgProgress}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* MS Project Split Grid + Gantt Chart */}
                  <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl space-y-4 p-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800 flex-wrap gap-2">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h4 className="text-xs font-black text-amber-400 uppercase tracking-wider flex items-center gap-2">
                          <GitCommit className="w-4 h-4 text-amber-400" /> Tabela de Atividades & Dependências (MS Project)
                        </h4>

                        {/* Seletor de Unidade Padrão de Duração */}
                        <div className="flex items-center gap-1 bg-slate-900/90 border border-slate-800 rounded-xl p-1 shadow-inner">
                          <span className="text-[10px] text-slate-400 font-bold px-1.5 flex items-center gap-1 shrink-0">
                            <Clock className="w-3 h-3 text-amber-400" /> Duração Padrão:
                          </span>
                          {(["Horas", "Dias", "Meses", "Anos"] as const).map((unit) => (
                            <button
                              key={unit}
                              type="button"
                              onClick={() => {
                                setLaudoUnidadeDuracaoGlobal(unit);
                                triggerToast(`Unidade padrão definida: ${unit}. Novas atividades serão adicionadas em ${unit}.`);
                              }}
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                                laudoUnidadeDuracaoGlobal === unit
                                  ? "bg-amber-500 text-slate-950 font-black shadow-md scale-105"
                                  : "text-slate-400 hover:text-white hover:bg-slate-800"
                              }`}
                            >
                              {unit}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => {
                              const updated = laudoCronograma.map(t => ({
                                ...t,
                                unidadeDuracao: laudoUnidadeDuracaoGlobal
                              }));
                              setLaudoCronograma(autoCalculateSchedule(updated, laudoDataRecebimento, laudoAtividadeContinua));
                              triggerToast(`Todas as atividades foram convertidas para: ${laudoUnidadeDuracaoGlobal}`);
                            }}
                            title="Converter todas as atividades do cronograma para a unidade selecionada"
                            className="px-2 py-0.5 text-[9px] font-bold text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 border border-amber-500/20 rounded-lg cursor-pointer transition-colors ml-1"
                          >
                            Aplicar a todas
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Botão Atividade Contínua */}
                        <button
                          type="button"
                          onClick={() => {
                            const nextState = !laudoAtividadeContinua;
                            setLaudoAtividadeContinua(nextState);
                            if (nextState) {
                              const chained = laudoCronograma.map((t, idx) => {
                                if (idx === 0) return t;
                                return {
                                  ...t,
                                  predecessoras: [laudoCronograma[idx - 1].id]
                                };
                              });
                              setLaudoCronograma(autoCalculateSchedule(chained, laudoDataRecebimento, true));
                              triggerToast("Atividade Contínua ATIVADA: As atividades seguem uma imediatamente após a outra.");
                            } else {
                              triggerToast("Atividade Contínua DESATIVADA.");
                            }
                          }}
                          className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-all border shadow-sm ${
                            laudoAtividadeContinua
                              ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300 shadow-emerald-950/50"
                              : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                          }`}
                          title="Se marcado, as atividades começam em sequência contínua (ex: se uma termina às 8:00, a próxima começa às 8:00)"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${laudoAtividadeContinua ? "animate-spin text-emerald-400" : "text-slate-400"}`} />
                          <span>Atividade Contínua</span>
                          <span className={`px-1.5 py-0.2 rounded text-[9px] uppercase font-black ml-0.5 ${
                            laudoAtividadeContinua ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-400"
                          }`}>
                            {laudoAtividadeContinua ? "ON" : "OFF"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const newId = `T${laudoCronograma.length + 1}`;
                            const lastTask = laudoCronograma[laudoCronograma.length - 1];
                            const pred = lastTask ? [lastTask.id] : [];
                            const startStr = lastTask ? (lastTask.horaFim && lastTask.horaFim < "17:00" ? lastTask.dataFim : addDaysToDateStr(lastTask.dataFim, 1)) : laudoDataRecebimento;
                            const defaultVal = laudoUnidadeDuracaoGlobal === "Horas" ? 8 : 1;
                            const newTask: CronogramaTask = {
                              id: newId,
                              nome: "Nova Atividade / Etapa",
                              duracaoVal: defaultVal,
                              unidadeDuracao: laudoUnidadeDuracaoGlobal,
                              duracaoDias: defaultVal,
                              dataInicio: startStr,
                              horaInicio: lastTask?.horaFim || "07:00",
                              dataFim: addDaysToDateStr(startStr, 1),
                              horaFim: "17:00",
                              predecessoras: pred,
                              status: "Pendente",
                              progresso: 0,
                              responsavel: "Técnico Responsável"
                            };
                            setLaudoCronograma(autoCalculateSchedule([...laudoCronograma, newTask], laudoDataRecebimento, laudoAtividadeContinua));
                            triggerToast(`Atividade ${newId} adicionada em ${laudoUnidadeDuracaoGlobal}.`);
                          }}
                          className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" /> Adicionar Atividade
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const newId = `P${laudoCronograma.length + 1}`;
                            const defaultVal = laudoUnidadeDuracaoGlobal === "Horas" ? 8 : 1;
                            const newPremissa: CronogramaTask = {
                              id: newId,
                              nome: "Premissa: Aguardando Aprov. Orçamentária / Peças do Cliente",
                              duracaoVal: defaultVal,
                              unidadeDuracao: laudoUnidadeDuracaoGlobal,
                              duracaoDias: defaultVal,
                              dataInicio: laudoDataRecebimento,
                              horaInicio: "07:00",
                              dataFim: laudoDataRecebimento,
                              horaFim: "17:00",
                              predecessoras: [],
                              status: "Pendente",
                              progresso: 0,
                              isPremissa: true,
                              observacoes: "Condição externa necessária para andamento do projeto"
                            };
                            setLaudoCronograma(autoCalculateSchedule([...laudoCronograma, newPremissa], laudoDataRecebimento, laudoAtividadeContinua));
                            triggerToast(`Premissa ${newId} inserida em ${laudoUnidadeDuracaoGlobal}.`);
                          }}
                          className="px-3 py-1.5 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <PlusCircle className="w-3.5 h-3.5" /> Adicionar Premissa
                        </button>
                      </div>
                    </div>

                    {/* Table View of Tasks */}
                    <div className="overflow-x-auto rounded-xl border border-slate-800 max-h-80 overflow-y-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-900 border-b border-slate-800 text-[10px] uppercase font-bold text-slate-400">
                            <th className="p-2.5 w-12 text-center">ID</th>
                            <th className="p-2.5 min-w-[200px]">Atividade / Premissa do Projeto</th>
                            <th className="p-2.5 w-36">Duração (Val & Unidade)</th>
                            <th className="p-2.5 w-36">Início (Data & Hora)</th>
                            <th className="p-2.5 w-36">Término (Data & Hora)</th>
                            <th className="p-2.5 w-28">Predecessora</th>
                            <th className="p-2.5 w-24">Progresso</th>
                            <th className="p-2.5 w-32">Status</th>
                            <th className="p-2.5 w-16 text-center">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/80 bg-slate-950 font-sans">
                          {laudoCronograma.map((task, idx) => (
                            <tr key={task.id} className={task.isPremissa ? "bg-purple-950/20" : "hover:bg-slate-900/50"}>
                              <td className="p-2 font-mono font-bold text-center text-amber-400">
                                {task.id}
                              </td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={task.nome}
                                  onChange={(e) => {
                                    const updated = [...laudoCronograma];
                                    updated[idx].nome = e.target.value;
                                    setLaudoCronograma(updated);
                                  }}
                                  className={`w-full px-2 py-1 bg-slate-900 border rounded text-xs text-white focus:border-amber-500 outline-none ${
                                    task.isPremissa ? "border-purple-500/50 italic text-purple-200" : "border-slate-800"
                                  }`}
                                />
                              </td>
                              <td className="p-2">
                                <div className="flex items-center gap-1">
                                  {(task.unidadeDuracao || laudoUnidadeDuracaoGlobal) === "Horas" ? (
                                    <input
                                      type="text"
                                      placeholder="00:00"
                                      value={task.duracaoHorasMin ?? (task.duracaoVal !== undefined ? formatHoursToHHMM(task.duracaoVal) : "08:00")}
                                      onChange={(e) => {
                                        const raw = e.target.value;
                                        const updated = [...laudoCronograma];
                                        updated[idx].duracaoHorasMin = raw;
                                        const parsed = parseHoursAndMinutes(raw);
                                        updated[idx].duracaoVal = parsed.totalHours;
                                        setLaudoCronograma(autoCalculateSchedule(updated, laudoDataRecebimento, laudoAtividadeContinua));
                                      }}
                                      onBlur={(e) => {
                                        const raw = e.target.value;
                                        const parsed = parseHoursAndMinutes(raw);
                                        const updated = [...laudoCronograma];
                                        updated[idx].duracaoHorasMin = parsed.formattedHHMM;
                                        updated[idx].duracaoVal = parsed.totalHours;
                                        setLaudoCronograma(autoCalculateSchedule(updated, laudoDataRecebimento, laudoAtividadeContinua));
                                      }}
                                      className="w-16 px-1 py-1 bg-slate-900 border border-slate-800 rounded text-xs text-amber-300 font-mono text-center outline-none focus:border-amber-500"
                                      title="Horas e Minutos (ex: 00:00, 02:30, 08:00, 00:45)"
                                    />
                                  ) : (
                                    <input
                                      type="number"
                                      min="1"
                                      value={task.duracaoVal ?? task.duracaoDias}
                                      onChange={(e) => {
                                        const val = Math.max(1, parseInt(e.target.value) || 1);
                                        const updated = [...laudoCronograma];
                                        updated[idx].duracaoVal = val;
                                        setLaudoCronograma(autoCalculateSchedule(updated, laudoDataRecebimento, laudoAtividadeContinua));
                                      }}
                                      className="w-12 px-1 py-1 bg-slate-900 border border-slate-800 rounded text-xs text-white font-mono text-center outline-none focus:border-amber-500"
                                    />
                                  )}
                                  <select
                                    value={task.unidadeDuracao || laudoUnidadeDuracaoGlobal || "Dias"}
                                    onChange={(e) => {
                                      const unit = e.target.value as "Horas" | "Dias" | "Meses" | "Anos";
                                      const updated = [...laudoCronograma];
                                      updated[idx].unidadeDuracao = unit;
                                      if (unit === "Horas" && !updated[idx].duracaoHorasMin) {
                                        const curVal = updated[idx].duracaoVal ?? 8;
                                        updated[idx].duracaoHorasMin = formatHoursToHHMM(curVal);
                                      }
                                      setLaudoCronograma(autoCalculateSchedule(updated, laudoDataRecebimento, laudoAtividadeContinua));
                                    }}
                                    className="px-1 py-1 bg-slate-900 border border-slate-800 rounded text-[10px] text-amber-300 font-mono outline-none cursor-pointer"
                                  >
                                    <option value="Horas">horas</option>
                                    <option value="Dias">dias</option>
                                    <option value="Meses">meses</option>
                                    <option value="Anos">anos</option>
                                  </select>
                                </div>
                              </td>
                              <td className="p-2">
                                <div className="flex flex-col gap-1">
                                  <input
                                    type="date"
                                    value={task.dataInicio}
                                    onChange={(e) => {
                                      const updated = [...laudoCronograma];
                                      updated[idx].dataInicio = e.target.value;
                                      setLaudoCronograma(autoCalculateSchedule(updated, laudoDataRecebimento, laudoAtividadeContinua));
                                    }}
                                    className="w-full px-1.5 py-1 bg-slate-900 border border-slate-800 rounded text-[11px] text-white font-mono outline-none focus:border-amber-500 cursor-pointer"
                                    title="Editar Data de Início da Atividade"
                                  />
                                  {((task.unidadeDuracao || laudoUnidadeDuracaoGlobal) === "Horas" || task.horaInicio) && (
                                    <div className="flex items-center gap-1">
                                      <span className="text-[9px] text-slate-500 font-mono shrink-0">Hora:</span>
                                      <input
                                        type="time"
                                        value={task.horaInicio || "07:00"}
                                        onChange={(e) => {
                                          const updated = [...laudoCronograma];
                                          updated[idx].horaInicio = e.target.value;
                                          setLaudoCronograma(autoCalculateSchedule(updated, laudoDataRecebimento, laudoAtividadeContinua));
                                        }}
                                        className="w-full px-1 py-0.5 bg-slate-900 border border-slate-800 rounded text-[10px] text-amber-300 font-mono text-center outline-none focus:border-amber-500 cursor-pointer"
                                        title="Editar Hora de Início (ex: 07:00, 08:30)"
                                      />
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="p-2">
                                <div className="flex flex-col gap-1">
                                  <input
                                    type="date"
                                    value={task.dataFim}
                                    onChange={(e) => {
                                      const newEndStr = e.target.value;
                                      if (!newEndStr) return;
                                      const updated = [...laudoCronograma];
                                      const startStr = updated[idx].dataInicio || laudoDataRecebimento;
                                      const diffDays = diffDaysBetweenDateStrs(startStr, newEndStr);
                                      const unit = updated[idx].unidadeDuracao || laudoUnidadeDuracaoGlobal || "Dias";

                                      if (unit === "Horas") {
                                        const totalHours = diffDays * 8;
                                        updated[idx].duracaoVal = totalHours;
                                        updated[idx].duracaoHorasMin = formatHoursToHHMM(totalHours);
                                      } else if (unit === "Dias") {
                                        updated[idx].duracaoVal = diffDays;
                                      } else if (unit === "Meses") {
                                        updated[idx].duracaoVal = Number((diffDays / 30).toFixed(1));
                                      } else if (unit === "Anos") {
                                        updated[idx].duracaoVal = Number((diffDays / 365).toFixed(2));
                                      }
                                      updated[idx].duracaoDias = diffDays;
                                      updated[idx].dataFim = newEndStr;

                                      setLaudoCronograma(autoCalculateSchedule(updated, laudoDataRecebimento, laudoAtividadeContinua));
                                    }}
                                    className="w-full px-1.5 py-1 bg-slate-900 border border-slate-800 rounded text-[11px] text-emerald-400 font-mono outline-none focus:border-emerald-500 cursor-pointer"
                                    title="Editar Data de Término da Atividade"
                                  />
                                  {((task.unidadeDuracao || laudoUnidadeDuracaoGlobal) === "Horas" || task.horaFim) && (
                                    <div className="flex items-center gap-1">
                                      <span className="text-[9px] text-slate-500 font-mono shrink-0">Hora:</span>
                                      <input
                                        type="time"
                                        value={task.horaFim || "17:00"}
                                        onChange={(e) => {
                                          const updated = [...laudoCronograma];
                                          updated[idx].horaFim = e.target.value;
                                          setLaudoCronograma(autoCalculateSchedule(updated, laudoDataRecebimento, laudoAtividadeContinua));
                                        }}
                                        className="w-full px-1 py-0.5 bg-slate-900 border border-slate-800 rounded text-[10px] text-emerald-400 font-mono text-center outline-none focus:border-emerald-500 cursor-pointer"
                                        title="Editar Hora de Término (ex: 08:00, 17:00)"
                                      />
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="p-2">
                                <select
                                  value={task.predecessoras?.[0] || ""}
                                  onChange={(e) => {
                                    const updated = [...laudoCronograma];
                                    updated[idx].predecessoras = e.target.value ? [e.target.value] : [];
                                    setLaudoCronograma(autoCalculateSchedule(updated, laudoDataRecebimento, laudoAtividadeContinua));
                                  }}
                                  className="w-full px-1.5 py-1 bg-slate-900 border border-slate-800 rounded text-[11px] text-amber-300 font-mono outline-none"
                                >
                                  <option value="">Nenhuma</option>
                                  {laudoCronograma
                                    .filter((t) => t.id !== task.id)
                                    .map((t) => (
                                      <option key={t.id} value={t.id}>
                                        {t.id} - {t.nome.slice(0, 18)}...
                                      </option>
                                    ))}
                                </select>
                              </td>
                              <td className="p-2">
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={task.progresso}
                                    onChange={(e) => {
                                      const prog = Math.min(100, Math.max(0, parseInt(e.target.value) || 0));
                                      const updated = [...laudoCronograma];
                                      updated[idx].progresso = prog;
                                      if (prog === 100) updated[idx].status = "Concluído";
                                      else if (prog > 0) updated[idx].status = "Em Andamento";
                                      setLaudoCronograma(updated);
                                    }}
                                    className="w-12 px-1 py-1 bg-slate-900 border border-slate-800 rounded text-xs text-white font-mono text-center outline-none"
                                  />
                                  <span className="text-[10px] text-slate-500">%</span>
                                </div>
                              </td>
                              <td className="p-2">
                                <select
                                  value={task.status}
                                  onChange={(e) => {
                                    const st = e.target.value as any;
                                    const updated = [...laudoCronograma];
                                    updated[idx].status = st;
                                    if (st === "Concluído") updated[idx].progresso = 100;
                                    setLaudoCronograma(updated);
                                  }}
                                  className={`w-full px-1.5 py-1 border rounded text-[11px] font-bold outline-none ${
                                    task.status === "Concluído"
                                      ? "bg-emerald-950 text-emerald-400 border-emerald-500/40"
                                      : task.status === "Em Andamento"
                                      ? "bg-amber-950 text-amber-400 border-amber-500/40"
                                      : task.status === "Atrasado"
                                      ? "bg-rose-950 text-rose-400 border-rose-500/40"
                                      : "bg-slate-900 text-slate-300 border-slate-800"
                                  }`}
                                >
                                  <option value="Pendente">Pendente</option>
                                  <option value="Em Andamento">Em Andamento</option>
                                  <option value="Concluído">Concluído</option>
                                  <option value="Atrasado">Atrasado</option>
                                </select>
                              </td>
                              <td className="p-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated = laudoCronograma.filter((_, i) => i !== idx);
                                    setLaudoCronograma(autoCalculateSchedule(updated, laudoDataRecebimento, laudoAtividadeContinua));
                                    triggerToast(`Atividade ${task.id} removida.`);
                                  }}
                                  className="p-1 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                                  title="Excluir tarefa"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Visual Gantt Timeline Chart */}
                    <div className="space-y-3 pt-3 border-t border-slate-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h5 className="text-xs font-black text-amber-400 uppercase tracking-wider flex items-center gap-2">
                          <Clock className="w-4 h-4 text-amber-400" /> Gráfico de Gantt Visual do Equipamento (Cronograma Fiel)
                        </h5>
                        <span className="text-[10px] text-slate-400 font-mono">
                          Escala diária sincronizada | Datas e Horas fiéis ao planejamento
                        </span>
                      </div>

                      <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 overflow-x-auto space-y-3 shadow-inner">
                        {(() => {
                          const sorted = [...laudoCronograma].sort((a, b) => (a.dataInicio || "").localeCompare(b.dataInicio || ""));
                          const projStartStr = sorted[0]?.dataInicio || new Date().toISOString().split("T")[0];
                          const sortedEnds = [...laudoCronograma].sort((a, b) => (a.dataFim || "").localeCompare(b.dataFim || ""));
                          const projEndStr = sortedEnds[sortedEnds.length - 1]?.dataFim || projStartStr;

                          const totalHorizonDays = Math.max(1, diffDaysBetweenDateStrs(projStartStr, projEndStr));

                          return (
                            <div className="space-y-3 min-w-[780px]">
                              {/* Horizon Days Scale Header */}
                              <div className="flex border-b border-slate-800 pb-2 text-[10px] font-mono font-bold text-slate-300 bg-slate-900/60 rounded-t-lg p-1">
                                <div className="w-64 shrink-0 px-2 text-slate-400 text-xs flex items-center gap-1 font-sans">
                                  <span>Atividade / Premissa</span>
                                </div>
                                <div className="flex-1 flex divide-x divide-slate-800">
                                  {Array.from({ length: totalHorizonDays }).map((_, dIdx) => {
                                    const dayStr = addDaysToDateStr(projStartStr, dIdx);
                                    const formattedDayStr = formatDateBR(dayStr).slice(0, 5); // DD/MM
                                    const dayOfWeek = getDayOfWeekShortBR(dayStr);
                                    const isToday = dayStr === new Date().toISOString().split("T")[0];

                                    return (
                                      <div
                                        key={dIdx}
                                        style={{ width: `${100 / totalHorizonDays}%` }}
                                        className={`text-center shrink-0 py-1 flex flex-col justify-center items-center ${
                                          isToday ? "bg-amber-500/20 text-amber-300 font-black rounded-t border-t-2 border-amber-400" : "text-slate-300"
                                        }`}
                                      >
                                        <span className="text-[10px] font-extrabold font-mono">{formattedDayStr}</span>
                                        <span className="text-[9px] text-slate-400 font-normal uppercase">{dayOfWeek}</span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Gantt Task Bars Rows with Background Grid Lines */}
                              <div className="space-y-2 relative">
                                {laudoCronograma.map((task) => {
                                  const offsetDays = Math.max(0, diffDaysBetweenDateStrs(projStartStr, task.dataInicio) - 1);
                                  const taskDays = Math.max(1, diffDaysBetweenDateStrs(task.dataInicio, task.dataFim));

                                  const leftPercent = Math.max(0, (offsetDays / totalHorizonDays) * 100);
                                  const widthPercent = Math.min(100 - leftPercent, Math.max(2, (taskDays / totalHorizonDays) * 100));

                                  const durVal = task.duracaoVal ?? task.duracaoDias;
                                  const durUnit = task.unidadeDuracao || "Dias";
                                  const durDisplay = durUnit === 'Horas'
                                    ? `${task.duracaoHorasMin || formatHoursToHHMM(Number(durVal))}h`
                                    : `${durVal}${durUnit === 'Meses' ? 'm' : durUnit === 'Anos' ? 'a' : 'd'}`;

                                  let barColor = "bg-blue-600 border-blue-400 text-white";
                                  if (task.status === "Concluído") barColor = "bg-emerald-600 border-emerald-400 text-white";
                                  else if (task.status === "Em Andamento") barColor = "bg-amber-500 border-amber-300 text-slate-950 font-black";
                                  else if (task.status === "Atrasado") barColor = "bg-rose-600 border-rose-400 text-white";
                                  else if (task.isPremissa) barColor = "bg-purple-600 border-purple-400 text-white";

                                  const predText = task.predecessoras && task.predecessoras.length > 0 ? `Pred: ${task.predecessoras.join(",")}` : "";

                                  return (
                                    <div key={task.id} className="flex items-center gap-2 group hover:bg-slate-900/50 p-1 rounded-lg transition-colors border border-transparent hover:border-slate-800">
                                      {/* Left Info Column */}
                                      <div className="w-64 shrink-0 flex items-center justify-between gap-1 text-xs">
                                        <div className="flex items-center gap-1.5 overflow-hidden">
                                          <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded shrink-0">
                                            {task.id}
                                          </span>
                                          <span className={`truncate text-xs font-medium ${task.isPremissa ? "text-purple-300 italic" : "text-slate-200"}`} title={task.nome}>
                                            {task.nome}
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-1 shrink-0 font-mono text-[10px] text-slate-400">
                                          <span className="bg-slate-900 px-1 py-0.5 rounded border border-slate-800 text-amber-300 font-bold">
                                            {durDisplay}
                                          </span>
                                          {predText && (
                                            <span className="bg-slate-900 px-1 py-0.5 rounded border border-slate-800 text-slate-400 text-[9px]">
                                              {predText}
                                            </span>
                                          )}
                                        </div>
                                      </div>

                                      {/* Right Timeline Grid Canvas */}
                                      <div className="flex-1 relative h-7 bg-slate-900/80 rounded border border-slate-800 overflow-hidden flex items-center">
                                        {/* Vertical Grid Lines for Days */}
                                        <div className="absolute inset-0 flex divide-x divide-slate-800/50 pointer-events-none">
                                          {Array.from({ length: totalHorizonDays }).map((_, gIdx) => (
                                            <div key={gIdx} style={{ width: `${100 / totalHorizonDays}%` }} className="h-full shrink-0" />
                                          ))}
                                        </div>

                                        {/* Gantt Bar */}
                                        <div
                                          style={{ left: `${leftPercent}%`, width: `${widthPercent}%` }}
                                          className={`absolute top-1 bottom-1 rounded border ${barColor} transition-all duration-300 shadow-md flex items-center px-2 overflow-hidden cursor-pointer group/bar`}
                                          title={`${task.id}: ${task.nome} | Duração: ${durDisplay} | Início: ${formatDateBR(task.dataInicio)}${task.horaInicio ? ' ' + task.horaInicio : ''} | Término: ${formatDateBR(task.dataFim)}${task.horaFim ? ' ' + task.horaFim : ''} | Status: ${task.status} (${task.progresso}%)`}
                                        >
                                          {/* Progress Overlay */}
                                          {task.progresso > 0 && (
                                            <div
                                              style={{ width: `${task.progresso}%` }}
                                              className="absolute left-0 top-0 bottom-0 bg-white/20 pointer-events-none"
                                            />
                                          )}
                                          <div className="relative z-10 flex items-center justify-between w-full font-mono text-[9px] font-bold truncate">
                                            <span className="truncate">
                                              {task.nome} ({durDisplay})
                                            </span>
                                            <span className="ml-1 opacity-90 text-[8.5px] shrink-0">
                                              {formatDateBR(task.dataInicio).slice(0, 5)}{task.horaInicio ? ` (${task.horaInicio})` : ""}
                                            </span>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>

                              {/* Gantt Legend */}
                              <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-800 text-[10px] text-slate-400 font-mono">
                                <div className="flex flex-wrap items-center gap-4">
                                  <div className="flex items-center gap-1.5">
                                    <span className="w-2.5 h-2.5 rounded bg-blue-600 border border-blue-400 inline-block" />
                                    <span>Atividade Planejada</span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="w-2.5 h-2.5 rounded bg-purple-600 border border-purple-400 inline-block" />
                                    <span>Premissa do Projeto</span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="w-2.5 h-2.5 rounded bg-emerald-600 border border-emerald-400 inline-block" />
                                    <span>Concluído (100%)</span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="w-2.5 h-2.5 rounded bg-amber-500 border border-amber-300 inline-block" />
                                    <span>Em Andamento</span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="w-2.5 h-2.5 rounded bg-rose-600 border border-rose-400 inline-block" />
                                    <span>Atrasado</span>
                                  </div>
                                </div>
                                <span className="text-slate-500 text-[9px]">
                                  Sincronizado com PDF em Orientação Paisagem
                                </span>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </div>

                  {/* Step 3 Navigation Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setLaudoWizardStep("AVALIAR_ITENS")}
                      className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-4 h-4" /> Voltar para Avaliação de Peças
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => exportLaudoPDF(getDraftLaudo())}
                        className="px-4 py-2.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-xl text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5"
                        title="Exportar prévia em PDF contendo todas as informações e o Cronograma MS Project"
                      >
                        <FileDown className="w-4 h-4 text-amber-400" /> Exportar PDF (com Cronograma)
                      </button>

                      <button
                        type="button"
                        onClick={() => setLaudoWizardStep("DIAGNOSTICO_FINAL")}
                        className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer shadow-lg shadow-emerald-500/20 flex items-center gap-2"
                      >
                        Avançar para Diagnóstico e Emissão <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: DIAGNÓSTICO FINAL E PARECER TÉCNICO */}
              {laudoWizardStep === "DIAGNOSTICO_FINAL" && (
                <div className="space-y-5">
                  <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3">
                    <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                      <ListChecks className="w-4 h-4" /> Resumo das Ações Definidas para os Itens
                    </h4>

                    <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                      {laudoEvaluatedItems.map((item, idx) => {
                        const itemInfo = getItemActionQuantitiesInfo(item);
                        return (
                          <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1.5 text-xs">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-slate-500 text-[10px]">#{idx + 1}</span>
                                <span className="font-bold text-white">{item.materialNome}</span>
                                <span className="text-[10px] text-slate-400 font-mono">[{item.materialCodigo}]</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border uppercase ${
                                  itemInfo.status === "EXATO"
                                    ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                                    : itemInfo.status === "EXCESSO"
                                    ? "bg-rose-500/20 text-rose-400 border-rose-500/40"
                                    : "bg-amber-500/20 text-amber-400 border-amber-500/40"
                                }`}>
                                  {itemInfo.status === "EXATO" ? "ALERTA VERDE (EXATO)" : itemInfo.status === "EXCESSO" ? "ALERTA VERMELHO (EXCESSO)" : "ALERTA AMARELO (PENDENTE)"}
                                </span>
                              </div>
                            </div>

                            {/* Quantities per action */}
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {ACOES_TECNICAS.map((ac) => {
                                const q = itemInfo.qMap[ac.id] || 0;
                                if (q <= 0) return null;
                                return (
                                  <span key={ac.id} className="text-[10px] font-mono font-bold px-2 py-0.5 rounded border bg-slate-950 border-slate-700 text-amber-400">
                                    {q}x {ac.label}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                        Resultado / Status Final do Laudo
                      </label>
                      <select
                        value={laudoStatus}
                        onChange={(e) => setLaudoStatus(e.target.value as any)}
                        className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-bold"
                      >
                        <option value="Aprovado">Aprovado</option>
                        <option value="Reprovado">Reprovado</option>
                        <option value="Aprovado com Restrição">Aprovado com Restrição</option>
                        <option value="Em Análise">Em Análise</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                        Técnico Responsável
                      </label>
                      <input
                        type="text"
                        placeholder="Nome e registro do profissional"
                        value={laudoTecnico}
                        onChange={(e) => setLaudoTecnico(e.target.value)}
                        className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Parecer e Diagnóstico Técnico Geral <span className="text-rose-400">*</span>
                    </label>
                    <textarea
                      rows={5}
                      placeholder="Descreva as conclusões do laudo técnico, testes de bancada efetuados, observações operacionais e recomendações..."
                      value={laudoDiagnostico}
                      onChange={(e) => setLaudoDiagnostico(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-hidden focus:border-amber-500 leading-relaxed"
                    />
                  </div>

                  <div className="flex flex-wrap justify-between items-center gap-2 pt-4 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setLaudoWizardStep("AVALIAR_ITENS")}
                      className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-xl cursor-pointer flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-4 h-4" /> Voltar aos Itens
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => exportLaudoPDF(getDraftLaudo())}
                        className="px-4 py-2.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-xl text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5"
                        title="Exportar PDF completo com Cronograma do Projeto"
                      >
                        <FileDown className="w-4 h-4 text-amber-400" /> Exportar PDF
                      </button>

                      <button
                        type="submit"
                        className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer shadow-lg shadow-amber-500/20"
                      >
                        Gravar e Emitir Laudo Técnico
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* MODAL: VER DETALHES DE CONJUNTO */}
      {selectedConjuntoModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <span className="text-[10px] font-mono font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/30 px-2 py-0.5 rounded uppercase">
                  {selectedConjuntoModal.codigo}
                </span>
                <h3 className="text-base font-extrabold text-white mt-1">
                  {selectedConjuntoModal.nome}
                </h3>
              </div>
              <button
                onClick={() => setSelectedConjuntoModal(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {selectedConjuntoModal.categoria && (
                <p className="text-slate-400">
                  Equipamento: <strong className="text-white">{selectedConjuntoModal.categoria}</strong>
                </p>
              )}
              {selectedConjuntoModal.responsavel && (
                <p className="text-slate-400">
                  Responsável: <strong className="text-white">{selectedConjuntoModal.responsavel}</strong>
                </p>
              )}
              {selectedConjuntoModal.observacoes && (
                <p className="text-slate-400 italic bg-slate-950/50 p-2 rounded-lg border border-slate-800">
                  "{selectedConjuntoModal.observacoes}"
                </p>
              )}

              <div className="space-y-2 pt-2">
                <span className="font-bold text-slate-300 uppercase text-[10px] tracking-wider block">
                  Lista de Peças Integrantes ({selectedConjuntoModal.componentes.length})
                </span>
                <div className="bg-slate-950 rounded-xl p-3 border border-slate-800 space-y-2 max-h-60 overflow-y-auto">
                  {selectedConjuntoModal.componentes.map((c, i) => (
                    <div key={i} className="flex justify-between items-center text-xs pb-1 border-b border-slate-800/60 last:border-0 font-mono">
                      <div>
                        <span className="text-emerald-400 font-bold mr-2">{c.materialCodigo}</span>
                        <span className="text-slate-300 font-sans">{c.materialNome}</span>
                      </div>
                      <span className="text-white font-bold shrink-0 ml-2">
                        {c.quantidade} {c.umb}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-slate-800">
              <span className="text-xs text-slate-400">
                Cadastrado em: {selectedConjuntoModal.dataCriacao}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const cj = selectedConjuntoModal;
                    setSelectedConjuntoModal(null);
                    handleStartLaudoFromModelo(cj);
                  }}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5 shadow-md shadow-amber-500/20 transition-colors"
                >
                  <FileText className="w-4 h-4" /> Criar Laudo Modelo
                </button>
                <button
                  onClick={() => exportConjuntoPDF(selectedConjuntoModal)}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5 transition-colors"
                >
                  <FileDown className="w-4 h-4" /> Baixar PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: VER DETALHES COMPLETO DO LAUDO TÉCNICO */}
      {viewingLaudoModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <span className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400">
                  <FileText className="w-6 h-6" />
                </span>
                <div>
                  <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded uppercase">
                    {viewingLaudoModal.numNota ? `LAUDO NOTA ${viewingLaudoModal.numNota}` : viewingLaudoModal.numero}
                  </span>
                  <h3 className="text-base font-extrabold text-white mt-1">
                    {viewingLaudoModal.numNota ? `LAUDO NOTA ${viewingLaudoModal.numNota}` : `Laudo Técnico: ${viewingLaudoModal.equipamento || viewingLaudoModal.materialNome || viewingLaudoModal.numero}`}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Emitido em: {viewingLaudoModal.dataEmissao} | Responsável: {viewingLaudoModal.tecnico}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewingLaudoModal(null)}
                className="p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* Cabeçalho de Identificação */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-2">
                <CheckCircle2 className="w-4 h-4 text-amber-400" /> Dados do Responsável Técnico
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div><span className="text-slate-500 block text-[10px]">Solicitante:</span><strong className="text-slate-200">{viewingLaudoModal.solicitanteNome || "-"}</strong></div>
                <div><span className="text-slate-500 block text-[10px]">Empresa:</span><strong className="text-slate-200">{viewingLaudoModal.empresa || "-"}</strong></div>
                <div><span className="text-slate-500 block text-[10px]">Nº Registro:</span><strong className="text-slate-200 font-mono">{viewingLaudoModal.numRegistro || "-"}</strong></div>
                <div><span className="text-slate-500 block text-[10px]">Gerência / Área:</span><strong className="text-slate-200">{viewingLaudoModal.gerencia || "-"} / {viewingLaudoModal.area || "-"}</strong></div>
                <div><span className="text-amber-400 block text-[10px] font-bold">Nº Nota:</span><strong className="text-amber-300 font-mono">{viewingLaudoModal.numNota || "-"}</strong></div>
                <div><span className="text-amber-400 block text-[10px] font-bold">Nº Ordem (OS):</span><strong className="text-amber-300 font-mono">{viewingLaudoModal.numOrdem || "-"}</strong></div>
                <div><span className="text-amber-400 block text-[10px] font-bold">Nº Equipamento:</span><strong className="text-amber-300 font-mono">{viewingLaudoModal.numEquipamento || "-"}</strong></div>
                <div><span className="text-amber-400 block text-[10px] font-bold">Nº Conjunto:</span><strong className="text-amber-300 font-mono">{viewingLaudoModal.numConjunto || "-"}</strong></div>
                <div><span className="text-slate-500 block text-[10px]">Equipamento:</span><strong className="text-amber-400 font-bold">{viewingLaudoModal.equipamento || "-"}</strong></div>
                <div><span className="text-slate-500 block text-[10px]">Local Instalação:</span><strong className="text-slate-200">{viewingLaudoModal.localInstalacao || "-"}</strong></div>
                <div><span className="text-slate-500 block text-[10px]">Setor:</span><strong className="text-slate-200">{viewingLaudoModal.setor || "-"}</strong></div>
                <div><span className="text-slate-500 block text-[10px]">Nº Série / Lote:</span><strong className="text-slate-200 font-mono">{viewingLaudoModal.numeroSerie || "-"}</strong></div>
              </div>
            </div>

            {/* Itens do Conjunto e Ações Recomendadas */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Avaliação Técnica de Peças ({viewingLaudoModal.itensAvaliados?.length || 0})
              </h4>
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {viewingLaudoModal.itensAvaliados?.map((item, idx) => {
                  const info = getItemActionQuantitiesInfo(item);
                  return (
                    <div key={idx} className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-mono font-bold text-slate-500 mr-2">#{idx + 1}</span>
                          <span className="text-xs font-mono font-bold text-emerald-400 mr-2">{item.materialCodigo}</span>
                          <span className="text-xs font-bold text-white">{item.materialNome}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-slate-300">
                            Qtd Lista: {item.quantidade} {item.umb}
                          </span>
                        </div>
                      </div>

                      {/* Status Alert Badge */}
                      <div className={`p-2.5 rounded-lg border text-xs flex items-center justify-between ${info.alertBgClass}`}>
                        <div className="flex items-center gap-2">
                          {info.status === "EXATO" && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                          {info.status === "EXCESSO" && <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />}
                          {info.status === "INCOMPLETO" && <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />}
                          <span className={`font-bold uppercase text-[10px] ${info.alertTextClass}`}>
                            {info.badgeLabel}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] font-bold text-white">
                          Alocado: {info.totalAllocated} / {info.targetQty} {item.umb}
                        </span>
                      </div>

                      {/* Quantities breakdown by action */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] text-slate-400 font-bold uppercase">Ações Tecnicas:</span>
                        {ACOES_TECNICAS.map((ac) => {
                          const q = info.qMap[ac.id] || 0;
                          if (q <= 0) return null;
                          return (
                            <span key={ac.id} className="text-[10px] font-mono font-bold px-2 py-0.5 rounded border bg-slate-900 border-slate-700 text-amber-400">
                              {q}x {ac.label}
                            </span>
                          );
                        })}
                      </div>

                      {item.observacao && (
                        <p className="text-xs text-slate-400 italic bg-slate-900/60 p-2 rounded-lg">
                          Obs: {item.observacao}
                        </p>
                      )}

                      {/* Fotos do Item */}
                      {(item.fotoEstoque || item.fotoAdicional1 || item.fotoAdicional2) && (
                        <div className="flex items-center gap-2 pt-1">
                          <span className="text-[10px] text-slate-500 font-bold uppercase">Fotos:</span>
                          <div className="flex items-center gap-1.5 overflow-x-auto">
                            {item.fotoEstoque && (
                              <img src={item.fotoEstoque} alt="Estoque" className="w-10 h-10 object-cover rounded-lg border border-slate-700" />
                            )}
                            {item.fotoAdicional1 && (
                              <img src={item.fotoAdicional1} alt="Adicional 1" className="w-10 h-10 object-cover rounded-lg border border-slate-700" />
                            )}
                            {item.fotoAdicional2 && (
                              <img src={item.fotoAdicional2} alt="Adicional 2" className="w-10 h-10 object-cover rounded-lg border border-slate-700" />
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Diagnóstico / Parecer */}
            <div className="bg-amber-500/10 border border-amber-500/20 p-3.5 rounded-xl space-y-1">
              <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">
                Parecer / Diagnóstico Técnico Final
              </span>
              <p className="text-xs text-slate-200 leading-relaxed font-sans">
                {viewingLaudoModal.diagnostico}
              </p>
            </div>

            {/* Cronograma MS Project do Laudo */}
            {viewingLaudoModal.cronograma && viewingLaudoModal.cronograma.length > 0 && (
              <div className="bg-slate-950 border border-slate-800 p-3.5 rounded-xl space-y-2">
                <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <CalendarRange className="w-3.5 h-3.5 text-amber-400" /> Cronograma do Equipamento ({viewingLaudoModal.cronograma.length} Atividades)
                </span>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px] font-sans">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-500 font-mono text-[9px] uppercase">
                        <th className="py-1 px-2">ID</th>
                        <th className="py-1 px-2">Atividade</th>
                        <th className="py-1 px-2">Duração</th>
                        <th className="py-1 px-2">Início</th>
                        <th className="py-1 px-2">Término</th>
                        <th className="py-1 px-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {viewingLaudoModal.cronograma.map((t) => (
                        <tr key={t.id}>
                          <td className="py-1 px-2 font-mono text-amber-400 font-bold">{t.id}</td>
                          <td className="py-1 px-2 text-slate-200">{t.nome}</td>
                          <td className="py-1 px-2 font-mono text-slate-400">
                            {t.duracaoVal ?? t.duracaoDias}{t.unidadeDuracao === 'Horas' ? 'h' : t.unidadeDuracao === 'Meses' ? 'm' : t.unidadeDuracao === 'Anos' ? 'a' : 'd'}
                          </td>
                          <td className="py-1 px-2 font-mono text-slate-300">{t.dataInicio}</td>
                          <td className="py-1 px-2 font-mono text-emerald-400">{t.dataFim}</td>
                          <td className="py-1 px-2 font-bold text-amber-300">{t.status} ({t.progresso}%)</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex justify-between items-center pt-3 border-t border-slate-800">
              <button
                onClick={() => setViewingLaudoModal(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-xl cursor-pointer"
              >
                Fechar
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleOpenEditLaudo(viewingLaudoModal)}
                  className="px-4 py-2 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5 transition-colors"
                >
                  <Edit3 className="w-4 h-4" /> Editar Laudo
                </button>
                <button
                  onClick={() => exportLaudoPDF(viewingLaudoModal)}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
                >
                  <FileDown className="w-4 h-4" /> Baixar Laudo PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* MODAL: CATÁLOGO DE ESTOQUE - ESCOLHER ITEM POR ITEM */}
      {isStockCatalogOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
                  <ClipboardList className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    Catálogo de Estoque - Escolher Item por Item
                  </h3>
                  <p className="text-slate-400 text-xs">
                    Clique em "Adicionar" no item desejado. Ele será inserido como Item #{selectedComponents.length + 1} na sequência exata.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsStockCatalogOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-800 bg-slate-950/60 flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                <input
                  type="text"
                  placeholder="Filtrar por código, descrição ou grupo..."
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-hidden focus:border-emerald-500"
                />
              </div>
              <span className="text-xs text-slate-400 font-medium shrink-0">
                Total no Estoque: <strong className="text-white">{filteredCatalogMaterials.length}</strong>
              </span>
            </div>

            <div className="p-4 overflow-y-auto flex-1 divide-y divide-slate-800/80 space-y-1">
              {filteredCatalogMaterials.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs">
                  Nenhum item encontrado no estoque com o filtro "{catalogSearch}".
                </div>
              ) : (
                filteredCatalogMaterials.map((mat, idx) => {
                  const codeKey = String(mat.codigo || idx);
                  const currentQty = catalogQtyMap[codeKey] !== undefined ? catalogQtyMap[codeKey] : 1;
                  const alreadyInEnsemble = selectedComponents.find(c => c.materialCodigo === String(mat.codigo));

                  return (
                    <div
                      key={idx}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-800/40 px-3 rounded-xl transition-colors"
                    >
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            {mat.codigo || "S/C"}
                          </span>
                          <span className="text-xs font-bold text-white">{mat.materia || mat.descricao}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
                          <span>Estoque Real: <strong className="text-slate-200">{formatNumber(mat.estoqueReal)} {mat.umb || "un"}</strong></span>
                          <span>Preço Unit.: <strong className="text-slate-200">{formatCurrency(mat.precoUnitario)}</strong></span>
                          {mat.grupo && <span>Grupo: <strong className="text-slate-300">{mat.grupo}</strong></span>}
                        </div>
                        {alreadyInEnsemble && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-semibold">
                            <CheckCircle2 className="w-3 h-3" /> Já incluído no conjunto ({alreadyInEnsemble.quantidade} {alreadyInEnsemble.umb})
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <div className="flex items-center gap-1 bg-slate-950 border border-slate-700 rounded-xl px-2 py-1">
                          <span className="text-[10px] text-slate-400 font-bold">Qtd:</span>
                          <input
                            type="number"
                            min="0.001"
                            step="any"
                            value={currentQty}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              setCatalogQtyMap({ ...catalogQtyMap, [codeKey]: val });
                            }}
                            className="w-16 text-center font-bold text-xs bg-transparent text-white focus:outline-hidden"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => addMatToConjuntoDirectly(mat, currentQty)}
                          className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs rounded-xl shadow-md cursor-pointer transition-all flex items-center gap-1.5 transform hover:scale-[1.02]"
                        >
                          <Plus className="w-3.5 h-3.5 stroke-[3]" />
                          <span>Adicionar (#{selectedComponents.length + 1})</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-4 border-t border-slate-800 flex items-center justify-between bg-slate-950/80 rounded-b-2xl">
              <span className="text-xs text-slate-400 font-medium">
                Itens Inseridos no Conjunto: <strong className="text-emerald-400 font-bold">{selectedComponents.length}</strong>
              </span>
              <button
                type="button"
                onClick={() => setIsStockCatalogOpen(false)}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-md"
              >
                Concluir Seleção e Voltar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO */}
      {itemToDelete && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-rose-500/20 text-rose-400 rounded-xl border border-rose-500/30 shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-white font-display">
                  Confirmar Exclusão de {itemToDelete.type === "CONJUNTO" ? "Conjunto" : "Laudo Técnico"}
                </h3>
                <p className="text-xs text-slate-400">
                  Tem certeza que deseja excluir permanentemente este registro?
                </p>
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-300 space-y-1">
              <span className="text-slate-500 font-bold block text-[10px] uppercase">
                {itemToDelete.type === "CONJUNTO" ? "Conjunto Selecionado:" : "Laudo Técnico Selecionado:"}
              </span>
              <strong className="text-amber-400 font-mono text-sm block truncate">{itemToDelete.title}</strong>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold cursor-pointer transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (itemToDelete.type === "CONJUNTO") {
                    setConjuntos(conjuntos.filter((c) => c.id !== itemToDelete.id));
                    if (selectedConjuntoModal?.id === itemToDelete.id) {
                      setSelectedConjuntoModal(null);
                    }
                    triggerToast("Conjunto excluído com sucesso.");
                  } else {
                    setLaudos(laudos.filter((l) => l.id !== itemToDelete.id));
                    if (viewingLaudoModal?.id === itemToDelete.id) {
                      setViewingLaudoModal(null);
                    }
                    triggerToast("Laudo removido com sucesso.");
                  }
                  setItemToDelete(null);
                }}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-extrabold rounded-xl text-xs cursor-pointer shadow-lg shadow-rose-600/30 transition-all flex items-center gap-1.5 transform hover:scale-[1.02]"
              >
                <Trash2 className="w-4 h-4" />
                <span>Sim, Excluir</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* MODAL FLUTUANTE: INFORMAÇÕES OBRIGATÓRIAS PARA NOVO LAUDO MODELO */}
      {isModeloPromptOpen && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <span className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400">
                  <FileText className="w-6 h-6" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    Novo Laudo Modelo
                  </h3>
                  <p className="text-xs text-slate-400 truncate max-w-[240px]">
                    {pendingConjuntoForLaudo ? `Modelo: ${pendingConjuntoForLaudo.nome}` : "Informe os dados de identificação"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsModeloPromptOpen(false);
                  setPendingConjuntoForLaudo(null);
                }}
                className="p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-xs text-amber-300/90 bg-amber-500/10 p-3 rounded-xl border border-amber-500/20 leading-relaxed font-medium">
                Escolha primeiro o <strong>Modelo de Laudo Salvo</strong> e depois informe o <strong>N° NOTA</strong>, <strong>N° ORDEM</strong> e <strong>TAG/N° DE IDENTIFICAÇÃO</strong>.
              </p>

              {/* Campo Seleção do Modelo de Laudo Salvo */}
              <div>
                <label className="block text-xs font-bold text-amber-300 uppercase tracking-wider mb-1">
                  1. Modelo de Laudo Salvo <span className="text-rose-400">*</span>
                </label>
                <select
                  value={pendingConjuntoForLaudo?.id || ""}
                  onChange={(e) => {
                    const sel = conjuntos.find((c) => c.id === e.target.value) || null;
                    setPendingConjuntoForLaudo(sel);
                  }}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-amber-500/50 rounded-xl text-xs text-white font-bold focus:outline-hidden focus:border-amber-400"
                  autoFocus
                >
                  <option value="">-- Selecione o Modelo de Laudo Salvo --</option>
                  {conjuntos.map((cj) => (
                    <option key={cj.id} value={cj.id}>
                      {cj.nome} {cj.codigo ? `(${cj.codigo})` : ""} - {cj.componentes?.length || 0} itens
                    </option>
                  ))}
                </select>
              </div>

              {/* Campo N° NOTA */}
              <div>
                <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1">
                  2. N° NOTA (NF / Nota de Serviço) <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={promptNumNota}
                  onChange={(e) => setPromptNumNota(e.target.value)}
                  placeholder="Ex: NF-2026-001"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-mono font-bold focus:outline-hidden focus:border-amber-500"
                />
              </div>

              {/* Campo N° ORDEM */}
              <div>
                <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1">
                  3. N° ORDEM (OS) <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={promptNumOrdem}
                  onChange={(e) => setPromptNumOrdem(e.target.value)}
                  placeholder="Ex: OS-2026-102"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-mono font-bold focus:outline-hidden focus:border-amber-500"
                />
              </div>

              {/* Campo TAG/N° DE IDENTIFICAÇÃO */}
              <div>
                <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1">
                  4. TAG/N° DE IDENTIFICAÇÃO <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={promptTagIdentificacao}
                  onChange={(e) => setPromptTagIdentificacao(e.target.value)}
                  placeholder="Ex: CJ-003 / TAG-441"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-mono font-bold focus:outline-hidden focus:border-amber-500"
                />
              </div>

              {/* Campo Data de Envio (dd/mm/aaaa) */}
              <div>
                <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1 flex items-center justify-between">
                  <span>5. Data de Envio <span className="text-rose-400">*</span></span>
                  <span className="text-[10px] text-amber-400 font-mono font-normal">Formato: DD/MM/AAAA ({formatDateBR(promptDataEnvio)})</span>
                </label>
                <input
                  type="date"
                  value={promptDataEnvio}
                  onChange={(e) => setPromptDataEnvio(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-mono font-bold focus:outline-hidden focus:border-amber-500 cursor-pointer"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setIsModeloPromptOpen(false);
                  setPendingConjuntoForLaudo(null);
                }}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmModeloInfo}
                className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer shadow-lg shadow-amber-500/20 transition-all flex items-center gap-1.5"
              >
                <Check className="w-4 h-4 stroke-[3]" /> Confirmar e Criar Laudo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE VISUALIZAÇÃO DE FOTO AMPLIA DA EM ALTA RESOLUÇÃO (LIGHTBOX) */}
      {previewImageUrl && (
        <div
          className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex items-center justify-center p-4 cursor-pointer"
          onClick={() => setPreviewImageUrl(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] w-full bg-slate-900 border border-amber-500/40 rounded-2xl p-2 shadow-2xl flex flex-col items-center justify-center overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewImageUrl(null)}
              className="absolute top-3 right-3 p-2 bg-slate-950/80 hover:bg-slate-800 text-slate-300 hover:text-white rounded-xl transition-colors cursor-pointer border border-slate-700 z-10"
              title="Fechar Visualização"
            >
              <XCircle className="w-6 h-6" />
            </button>

            <div className="w-full h-full flex items-center justify-center overflow-hidden rounded-xl bg-slate-950 p-2">
              <img
                src={previewImageUrl}
                alt="Visualização do Material/Foto"
                className="max-w-full max-h-[80vh] object-contain rounded-lg"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="w-full p-2.5 text-center bg-slate-900 flex items-center justify-between px-4">
              <span className="text-xs text-amber-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Camera className="w-4 h-4" /> Visualização de Registro Fotográfico
              </span>
              <button
                type="button"
                onClick={() => setPreviewImageUrl(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INPUTS OCULTOS DE SELEÇÃO DE ARQUIVO .JSON PARA EDITAR OU EXPORTAR PDF */}
      <input
        type="file"
        ref={editJsonInputRef}
        accept=".json"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.[0]) {
            handleImportJSONToEdit(e.target.files[0]);
            e.target.value = "";
          }
        }}
      />
      <input
        type="file"
        ref={exportPdfJsonInputRef}
        accept=".json"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.[0]) {
            handleImportJSONToExportPDF(e.target.files[0]);
            e.target.value = "";
          }
        }}
      />
    </div>
  );
};
