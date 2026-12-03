import React, { useState } from "react";
import { Material, Reservation } from "../sheetsApi";
import { X, CalendarClock, Plus, Check, Loader2, Calendar, ShoppingBag, Radio, Trash2, Edit } from "lucide-react";
import { motion } from "motion/react";

interface ReserveModalProps {
  material: Material;
  reservations: Reservation[];
  isLoading: boolean;
  onClose: () => void;
  onSave: (data: {
    id: string;
    quantidade: number;
    dataChegada: string;
  }) => Promise<void>;
  onConfirmArrival: (reservation: Reservation, addToStock: boolean, photoBase64?: string) => Promise<void>;
  onDeleteReservation?: (reservation: Reservation) => Promise<void>;
  onUpdateReservation?: (
    rowIndex: number,
    data: { id: string; quantidade: number; dataChegada: string; dataRegistro?: string }
  ) => Promise<void>;
}

export const ReserveModal: React.FC<ReserveModalProps> = ({
  material,
  reservations,
  isLoading,
  onClose,
  onSave,
  onConfirmArrival,
  onDeleteReservation,
  onUpdateReservation,
}) => {
  const [numDoc, setNumDoc] = useState("");
  const [qty, setQty] = useState("");
  const [dateChegada, setDateChegada] = useState("");
  const [autoAddStock, setAutoAddStock] = useState(true);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmingId, setIsConfirmingId] = useState<number | null>(null);
  const [isDeletingId, setIsDeletingId] = useState<number | null>(null);
  const [confirmDeleteIndex, setConfirmDeleteIndex] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  // Edit states
  const [editingRowIndex, setEditingRowIndex] = useState<number | null>(null);
  const [editId, setEditId] = useState("");
  const [editQty, setEditQty] = useState("");
  const [editDateChegada, setEditDateChegada] = useState("");
  const [editDateRegistro, setEditDateRegistro] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Helper parsing functions for edit mode
  const parseSheetDateToDate = (val: string | number | undefined): Date | null => {
    if (!val) return null;
    const str = String(val).trim();
    if (!str) return null;

    const num = Number(str);
    if (!isNaN(num) && num > 30000 && num < 60000) {
      const msSinceEpoch = Math.round((num - 25569) * 86400 * 1000);
      const d = new Date(msSinceEpoch);
      if (!isNaN(d.getTime())) {
        return d;
      }
    }

    if (str.includes("/")) {
      const parts = str.split(" ");
      const dateParts = parts[0].split("/");
      if (dateParts.length === 3) {
        const day = parseInt(dateParts[0], 10);
        const month = parseInt(dateParts[1], 10) - 1;
        const year = parseInt(dateParts[2], 10);
        const d = new Date(year, month, day);
        if (!isNaN(d.getTime())) {
          return d;
        }
      }
    }

    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      return d;
    }
    return null;
  };

  const formatDateToYYYYMMDD = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const handleStartEdit = (item: Reservation) => {
    setEditingRowIndex(item.rowIndex);
    setEditId(item.id);
    setEditQty(String(item.quantidade));
    const parsedDate = parseSheetDateToDate(item.dataChegada);
    if (parsedDate) {
      setEditDateChegada(formatDateToYYYYMMDD(parsedDate));
    } else {
      setEditDateChegada("");
    }
    const parsedRegDate = parseSheetDateToDate(item.dataRegistro);
    if (parsedRegDate) {
      setEditDateRegistro(formatDateToYYYYMMDD(parsedRegDate));
    } else {
      setEditDateRegistro("");
    }
  };

  const handleSaveEdit = async (rowIndex: number) => {
    if (!onUpdateReservation) return;
    setErrorMsg("");

    if (!editId.trim()) {
      alert("O número de reserva/pedido é obrigatório.");
      return;
    }

    const qtyVal = parseFloat(editQty);
    if (isNaN(qtyVal) || qtyVal <= 0) {
      alert("Insira uma quantidade solicitada válida maior que zero.");
      return;
    }

    if (!editDateChegada) {
      alert("A data prevista de chegada é obrigatória.");
      return;
    }

    setIsSavingEdit(true);
    try {
      await onUpdateReservation(rowIndex, {
        id: editId.trim(),
        quantidade: qtyVal,
        dataChegada: editDateChegada,
        dataRegistro: editDateRegistro || undefined,
      });
      setEditingRowIndex(null);
    } catch (err: any) {
      console.error(err);
      alert("Erro ao salvar alterações da reserva: " + (err.message || err));
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Get reservations of this specific material
  const materialReservations = reservations.filter(
    (r) => r.materialCodigo === material.codigo
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!numDoc.trim()) {
      setErrorMsg("O número de reserva/pedido é obrigatório.");
      return;
    }

    const qtyVal = parseFloat(qty);
    if (isNaN(qtyVal) || qtyVal <= 0) {
      setErrorMsg("Insira uma quantidade solicitada válida maior que zero.");
      return;
    }

    if (!dateChegada) {
      setErrorMsg("A data prevista de chegada é obrigatória.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        id: numDoc.trim(),
        quantidade: qtyVal,
        dataChegada: dateChegada,
      });
      // Clear form on success
      setNumDoc("");
      setQty("");
      setDateChegada("");
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Falha ao gravar o registro de reserva.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmRowArrival = async (resItem: Reservation) => {
    setIsConfirmingId(resItem.rowIndex);
    try {
      await onConfirmArrival(resItem, autoAddStock);
    } catch (err: any) {
      alert("Falha ao confirmar chegada: " + err.message);
    } finally {
      setIsConfirmingId(null);
    }
  };

  const handleConfirmDelete = async (resItem: Reservation) => {
    if (!onDeleteReservation) return;
    setIsDeletingId(resItem.rowIndex);
    try {
      await onDeleteReservation(resItem);
      setConfirmDeleteIndex(null);
    } catch (err: any) {
      alert("Falha ao excluir registro: " + err.message);
    } finally {
      setIsDeletingId(null);
    }
  };

  // Helper to format date
  const formatDateBR = (dateStr: string | number | undefined) => {
    if (!dateStr) return "-";
    const str = String(dateStr).trim();
    if (!str) return "-";

    const num = Number(str);
    if (!isNaN(num) && num > 30000 && num < 60000) {
      const msSinceEpoch = Math.round((num - 25569) * 86400 * 1000);
      const date = new Date(msSinceEpoch);
      if (!isNaN(date.getTime())) {
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
      }
    }

    if (str.includes("-")) {
      const parts = str.split("-");
      if (parts.length === 3) {
        if (parts[0].length === 4) {
          return `${parts[2]}/${parts[1]}/${parts[0]}`;
        }
        return `${parts[0]}/${parts[1]}/${parts[2]}`;
      }
    }
    return str;
  };

  const hoje = new Date().toISOString().split("T")[0];

  const getStatusBadge = (resItem: Reservation) => {
    if (resItem.status === "Chegou") {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded bg-emerald-950/85 text-emerald-400 border border-emerald-500/30">
          <Check className="w-3 h-3" /> Entregue / Concluído
        </span>
      );
    }

    // Pendente. Let's classify: delayed, close, inside
    const estimate = resItem.dataChegada;
    if (!estimate) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded bg-slate-900 text-slate-400 border border-slate-700">
          Aguardando
        </span>
      );
    }

    const tHoje = new Date(hoje).getTime();
    const tEst = new Date(estimate).getTime();
    const diffMs = tEst - tHoje;
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded bg-rose-950/80 text-rose-400 border border-rose-500/30 animate-pulse">
          Atrasado
        </span>
      );
    } else if (diffDays <= 3) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded bg-amber-950/80 text-amber-400 border border-amber-500/30">
          Perto de Chegar
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded bg-emerald-950/40 text-emerald-350 border border-emerald-600/20">
          Dentro do Prazo
        </span>
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Head */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-850">
          <div className="flex items-center gap-3">
            <span className="p-2.5 bg-amber-500 text-slate-950 rounded-xl flex items-center justify-center shadow-lg shadow-amber-500/20">
              <CalendarClock className="w-5 h-5 text-slate-950" />
            </span>
            <div>
              <h3 className="font-extrabold text-white text-base tracking-tight font-display">
                Reserva e Compra Direta
              </h3>
              <p className="text-slate-400 text-xs mt-0.5">
                Material: <span className="text-emerald-400 font-mono font-bold">{material.codigo}</span> - {material.materia}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 px-2.5 bg-slate-800 hover:bg-slate-700/80 text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div className="p-4 bg-rose-950/80 border border-rose-800 text-rose-200 rounded-xl text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {/* Grid Layout: Register Form and History List */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            
            {/* Form Column (5cols on md+) */}
            <div className="md:col-span-5 bg-slate-950/40 border border-slate-800 rounded-2xl p-5 space-y-4">
              <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">CADASTRAR RESERVA / COMPRA</span>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider mb-2">
                    Nº Reserva / Pedido / Compra
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: RES-2026-004 ou PED-882"
                    value={numDoc}
                    onChange={(e) => setNumDoc(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/20 text-slate-250 placeholder:text-slate-600 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider mb-2">
                    Quantidade Solicitada
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      required
                      step="any"
                      min="0.001"
                      placeholder="0.00"
                      value={qty}
                      onChange={(e) => setQty(e.target.value)}
                      className="w-full text-xs pl-3.5 pr-14 py-2.5 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/20 text-slate-250 font-mono"
                    />
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                      {material.umb}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider mb-2">
                    Previsão de Chegada
                  </label>
                  <input
                    type="date"
                    required
                    value={dateChegada}
                    onChange={(e) => setDateChegada(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/20 text-slate-250 scheme-dark font-mono"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 bg-amber-600 hover:bg-amber-505 text-slate-950 hover:text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-lg shadow-amber-500/10 active:scale-[0.98] disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Sincronizando...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Gravar Entrada / Compra</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* History Column (7cols on md+) */}
            <div className="md:col-span-12 lg:col-span-7 bg-slate-955 rounded-2xl flex flex-col space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">HISTÓRICO DE RESERVAS / ADMISSÕES</span>
                <span className="text-[10px] text-slate-500 font-mono font-bold">Total: {materialReservations.length}</span>
              </div>

              {isLoading ? (
                <div className="flex flex-col items-center justify-center p-8 border border-slate-800 rounded-xl bg-slate-900/50 space-y-2">
                  <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
                  <span className="text-xs text-slate-450">Sincronizando dados com o Google Sheets...</span>
                </div>
              ) : materialReservations.length === 0 ? (
                <div className="p-8 border border-dashed border-slate-850 rounded-xl bg-slate-902/20 text-center text-slate-500 text-xs">
                  Não existem reservas ou ordens de compra pendentes ou registradas para este material. Use o formulário ao lado para cadastrar.
                </div>
              ) : (
                <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                  {/* Preferences for arrival confirmation */}
                  <div className="p-3 bg-slate-900 border border-slate-850 rounded-xl flex items-center gap-2.5 text-[10px] text-slate-400 mb-2">
                    <input
                      id="autoAddStockCheck"
                      type="checkbox"
                      checked={autoAddStock}
                      onChange={(e) => setAutoAddStock(e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-slate-700 bg-slate-950 focus:ring-amber-500 accent-emerald-500 cursor-pointer"
                    />
                    <label htmlFor="autoAddStockCheck" className="cursor-pointer font-bold select-none text-slate-300">
                      Entrada física automática: Adicionar quantidade ao estoque real ao confirmar a entrega
                    </label>
                  </div>

                  {materialReservations.map((item) => {
                    const isPending = item.status !== "Chegou";
                    const isBeingConfirmed = isConfirmingId === item.rowIndex;

                    if (editingRowIndex === item.rowIndex) {
                      return (
                        <div
                          key={item.rowIndex}
                          className="p-4 border border-indigo-500 bg-slate-900 rounded-2xl flex flex-col gap-3 transition-all"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block">EDITAR RESERVA / COMPRA</span>
                            <span className="text-[10px] text-slate-500 font-mono font-bold">Aba 3 (Linha {item.rowIndex})</span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                                Nº Reserva/Pedido
                              </label>
                              <input
                                type="text"
                                value={editId}
                                onChange={(e) => setEditId(e.target.value)}
                                className="w-full text-xs px-2.5 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white font-mono focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20"
                              />
                            </div>

                            <div>
                              <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                                Quantidade ({material.umb})
                              </label>
                              <input
                                type="number"
                                step="any"
                                min="0.001"
                                value={editQty}
                                onChange={(e) => setEditQty(e.target.value)}
                                className="w-full text-xs px-2.5 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white font-mono focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20"
                              />
                            </div>

                            <div>
                              <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                                Data de Registro
                              </label>
                              <input
                                type="date"
                                value={editDateRegistro}
                                onChange={(e) => setEditDateRegistro(e.target.value)}
                                className="w-full text-xs px-2.5 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white scheme-dark font-mono focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20"
                              />
                            </div>

                            <div>
                              <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                                Previsão de Chegada
                              </label>
                              <input
                                type="date"
                                value={editDateChegada}
                                onChange={(e) => setEditDateChegada(e.target.value)}
                                className="w-full text-xs px-2.5 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white scheme-dark font-mono focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20"
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setEditingRowIndex(null)}
                              disabled={isSavingEdit}
                              className="px-3 py-1.5 border border-slate-700 hover:bg-slate-800 text-slate-350 font-bold rounded-lg text-[10px] uppercase transition-colors cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(item.rowIndex)}
                              disabled={isSavingEdit}
                              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold rounded-lg text-[10px] uppercase flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              {isSavingEdit ? (
                                <>
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                  <span>Salvando...</span>
                                </>
                              ) : (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Salvar</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={item.rowIndex}
                        className={`p-4 border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all bg-slate-900 ${
                          !isPending
                            ? "border-emerald-950 bg-emerald-950/5/10"
                            : "border-slate-800 hover:border-slate-750"
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-black font-mono text-slate-100 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                              {item.id}
                            </span>
                            {getStatusBadge(item)}
                          </div>
                          
                          <div className="grid grid-cols-2 gap-x-4 gap-y-1 pt-1 text-[11px]">
                            <div>
                              <span className="text-slate-500">Qtd Solicitada:</span>{" "}
                              <span className="font-bold text-slate-350 font-mono">
                                {item.quantidade} {material.umb}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-500">Entrega Estimada:</span>{" "}
                              <span className="font-bold text-amber-400 font-mono">
                                {formatDateBR(item.dataChegada)}
                              </span>
                            </div>
                            <div className="col-span-2 text-[10px] text-slate-500 mt-1">
                              Registrado em: <span className="font-mono text-slate-400 font-bold">{formatDateBR(item.dataRegistro)}</span>
                            </div>
                          </div>
                        </div>

                        {/* Actions: Confirmation and Deletion Options */}
                        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap justify-end shrink-0 select-none">
                          {confirmDeleteIndex === item.rowIndex ? (
                            <div className="flex items-center gap-2 bg-slate-950 p-2 border border-slate-800 rounded-xl">
                              <span className="text-[10px] font-bold text-rose-400 px-1">Confirma excluir?</span>
                              <button
                                onClick={() => handleConfirmDelete(item)}
                                disabled={isDeletingId === item.rowIndex}
                                className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-[10px] rounded-lg transition-colors cursor-pointer"
                              >
                                {isDeletingId === item.rowIndex ? "..." : "Sim"}
                              </button>
                              <button
                                onClick={() => setConfirmDeleteIndex(null)}
                                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-355 font-bold text-[10px] rounded-lg transition-colors cursor-pointer"
                              >
                                Não
                              </button>
                            </div>
                          ) : (
                            <>
                              {isPending && (
                                <button
                                  onClick={() => handleConfirmRowArrival(item)}
                                  disabled={isBeingConfirmed || isDeletingId !== null}
                                  className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-extrabold text-[10px] tracking-wider uppercase px-4 py-2.5 rounded-xl shadow-md cursor-pointer transition-all flex items-center justify-center gap-1.5 active:scale-95"
                                >
                                  {isBeingConfirmed ? (
                                    <>
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                      <span>Gravando...</span>
                                    </>
                                  ) : (
                                    <>
                                      <Check className="w-3.5 h-3.5 font-bold" />
                                      <span>Confirmar Chegada</span>
                                    </>
                                  )}
                                </button>
                              )}

                              {onUpdateReservation && (
                                <button
                                  onClick={() => handleStartEdit(item)}
                                  disabled={isBeingConfirmed || isDeletingId !== null}
                                  className="p-2.5 bg-slate-950 border border-slate-800 hover:bg-indigo-950 hover:border-indigo-900 text-indigo-400 hover:text-indigo-300 rounded-xl transition-all cursor-pointer flex items-center justify-center shrink-0"
                                  title="Editar Registro de Pedido / Reserva"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                              )}

                              {onDeleteReservation && (
                                <button
                                  onClick={() => setConfirmDeleteIndex(item.rowIndex)}
                                  disabled={isBeingConfirmed || isDeletingId !== null}
                                  className="p-2.5 bg-slate-950 border border-slate-800 hover:bg-rose-950 hover:border-rose-900 text-rose-500 hover:text-rose-400 rounded-xl transition-all cursor-pointer flex items-center justify-center shrink-0"
                                  title="Excluir Registro de Pedido / Reserva"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800/60 flex items-center justify-end bg-slate-900">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700/80 text-slate-300 font-bold rounded-xl text-xs transition-colors cursor-pointer"
          >
            Fechar Janela
          </button>
        </div>
      </motion.div>
    </div>
  );
};
