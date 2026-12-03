import React, { useState } from "react";
import { X, ArrowRight, CornerDownRight, Check, AlertTriangle, AlertCircle } from "lucide-react";
import { Material, formatNumber } from "../sheetsApi";

interface TransactionModalProps {
  material: Material;
  onClose: () => void;
  onSaveTransaction: (
    material: Material,
    updates: { estoqueVirtual?: number; estoqueReal?: number },
    type: "ENTRADA" | "SAIDA",
    quantity: number,
    target: "AMBOS" | "REAL" | "VIRTUAL"
  ) => Promise<void>;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  material,
  onClose,
  onSaveTransaction,
}) => {
  const [type, setType] = useState<"ENTRADA" | "SAIDA">("ENTRADA");
  const [target, setTarget] = useState<"AMBOS" | "REAL" | "VIRTUAL">("AMBOS");
  const [quantityStr, setQuantityStr] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showConfirmStep, setShowConfirmStep] = useState(false);

  const quantity = parseFloat(quantityStr) || 0;

  // Calculando novos estoques baseados nas seleções para preview em tempo real
  let newReal = material.estoqueReal;
  let newVirtual = material.estoqueVirtual;

  if (quantity > 0) {
    const factor = type === "ENTRADA" ? 1 : -1;
    if (target === "AMBOS" || target === "REAL") {
      newReal = material.estoqueReal + factor * quantity;
    }
    if (target === "AMBOS" || target === "VIRTUAL") {
      newVirtual = material.estoqueVirtual + factor * quantity;
    }
  }

  const handleApplyClick = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (quantity <= 0) {
      setErrorMsg("A quantidade deve ser maior do que zero.");
      return;
    }

    if (type === "SAIDA") {
      if ((target === "AMBOS" || target === "REAL") && newReal < 0) {
        // Warning but let user continue if they confirm, or block. Let's show a warning
      }
      if ((target === "AMBOS" || target === "VIRTUAL") && newVirtual < 0) {
        // Warning
      }
    }

    // Go to confirmation step
    setShowConfirmStep(true);
  };

  const handleConfirmSubmit = async () => {
    setIsSubmitting(true);
    setErrorMsg("");

    const updates: { estoqueVirtual?: number; estoqueReal?: number } = {};
    if (target === "AMBOS" || target === "REAL") {
      updates.estoqueReal = newReal;
    }
    if (target === "AMBOS" || target === "VIRTUAL") {
      updates.estoqueVirtual = newVirtual;
    }

    try {
      await onSaveTransaction(material, updates, type, quantity, target);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao atualizar dados na planilha.");
      setShowConfirmStep(false);
    } finally {
      setIsSubmitting(false);
    }
  };  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-800 rounded-2xl w-full max-w-3xl border border-slate-700 shadow-2xl relative overflow-hidden flex flex-col max-h-[95vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-8 py-5 border-b border-slate-700 bg-slate-850">
          <div>
            <h3 className="font-extrabold text-white text-base md:text-lg font-display">
              Movimentação de Estoque
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Aplicar entrada ou saída no material
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 px-2.5 border border-slate-700 text-slate-400 rounded-lg hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Normal Form Step */}
        {!showConfirmStep ? (
          <form onSubmit={handleApplyClick} className="flex-1 overflow-y-auto p-8 space-y-6">
            
            {/* Material display summary Card */}
            <div className="p-5 bg-slate-900 border border-slate-700 rounded-xl">
              <span className="text-xs font-bold font-mono text-emerald-455 bg-slate-950 border border-slate-700 px-2.5 py-1 rounded uppercase">
                {material.codigo}
              </span>
              <h4 className="font-bold text-white text-sm md:text-base mt-2.5 font-display">
                {material.materia}
              </h4>
              <div className="grid grid-cols-2 gap-6 mt-4 pt-4 border-t border-slate-700/60 text-sm">
                <div>
                  <span className="text-slate-400 block font-bold mb-1">Estoque Real Atual</span>
                  <span className="font-extrabold text-emerald-400 font-mono text-lg">
                    {formatNumber(material.estoqueReal)} {material.umb}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold mb-1">Estoque Virtual Atual</span>
                  <span className="font-bold text-slate-300 font-mono text-lg">
                    {formatNumber(material.estoqueVirtual)} {material.umb}
                  </span>
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="p-4 bg-rose-950/50 border border-rose-800 text-rose-250 rounded-xl text-sm font-medium flex items-center gap-2.5">
                <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Type Selector (ENTRADA / SAÍDA) */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                Tipo de Operação
              </label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setType("ENTRADA")}
                  className={`py-3 px-4 hover:scale-[1.01] active:scale-95 text-sm text-center border font-bold rounded-xl transition-all cursor-pointer ${
                    type === "ENTRADA"
                      ? "bg-emerald-950/40 border-emerald-500 text-emerald-300 shadow-[0_2px_12px_rgba(16,185,129,0.1)] font-black"
                      : "border-slate-700 text-slate-400 bg-slate-900 hover:bg-slate-755"
                  }`}
                >
                  ▲ ENTRADA (Soma)
                </button>
                <button
                  type="button"
                  onClick={() => setType("SAIDA")}
                  className={`py-3 px-4 hover:scale-[1.01] active:scale-95 text-sm text-center border font-bold rounded-xl transition-all cursor-pointer ${
                    type === "SAIDA"
                      ? "bg-rose-950/40 border-rose-500 text-rose-300 shadow-[0_2px_12px_rgba(244,63,94,0.1)] font-black"
                      : "border-slate-700 text-slate-400 bg-slate-900 hover:bg-slate-755"
                  }`}
                >
                  ▼ SAÍDA (Subtrai)
                </button>
              </div>
            </div>

            {/* Target Stock Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                Aplicar Ajuste Em:
              </label>
              <div className="grid grid-cols-3 gap-3 text-center text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setTarget("AMBOS")}
                  className={`p-3 border rounded-xl cursor-pointer transition-all ${
                    target === "AMBOS"
                      ? "bg-slate-950 border-slate-550 text-emerald-400 font-bold"
                      : "border-slate-700 text-slate-400 bg-slate-900 hover:bg-slate-755"
                  }`}
                >
                  Ambos Estoques
                </button>
                <button
                  type="button"
                  onClick={() => setTarget("REAL")}
                  className={`p-3 border rounded-xl cursor-pointer transition-all ${
                    target === "REAL"
                      ? "bg-slate-950 border-slate-550 text-emerald-400 font-bold"
                      : "border-slate-700 text-slate-400 bg-slate-900 hover:bg-slate-755"
                  }`}
                >
                  Estoque Real
                </button>
                <button
                  type="button"
                  onClick={() => setTarget("VIRTUAL")}
                  className={`p-3 border rounded-xl cursor-pointer transition-all ${
                    target === "VIRTUAL"
                      ? "bg-slate-950 border-slate-550 text-emerald-400 font-bold"
                      : "border-slate-700 text-slate-400 bg-slate-900 hover:bg-slate-755"
                  }`}
                >
                  Estoque Virtual
                </button>
              </div>
            </div>

            {/* Quantity Input */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Quantidade a Movimentar ({material.umb})
                </label>
                {newReal < 0 && type === "SAIDA" && (target === "AMBOS" || target === "REAL") && (
                  <span className="text-xs text-rose-300 bg-rose-950/60 border border-rose-800 px-2 py-0.5 rounded font-semibold items-center flex gap-1 animate-pulse">
                    <AlertTriangle className="w-3.5 h-3.5" /> Estoque Real ficará negativo!
                  </span>
                )}
              </div>
              <input
                type="number"
                step="any"
                min="0.001"
                required
                placeholder="Ex. 10"
                value={quantityStr}
                onChange={(e) => setQuantityStr(e.target.value)}
                className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200 font-mono font-bold"
              />
            </div>

            {/* Live Calculation Preview Output */}
            {quantity > 0 && (
              <div className="bg-slate-950 border border-slate-700 p-5 rounded-xl space-y-3 text-sm">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block mb-1">
                  Prévia dos Novos Saldos:
                </span>
                {(target === "AMBOS" || target === "REAL") && (
                  <div className="flex items-center justify-between font-mono">
                    <span className="text-slate-400">Estoque Real:</span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">{formatNumber(material.estoqueReal)}</span>
                      <ArrowRight className="w-4 h-4 text-slate-455" />
                      <span className="font-extrabold text-emerald-400 text-base">{formatNumber(newReal)}</span>
                    </div>
                  </div>
                )}
                {(target === "AMBOS" || target === "VIRTUAL") && (
                  <div className="flex items-center justify-between font-mono">
                    <span className="text-slate-400">Estoque Virtual:</span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">{formatNumber(material.estoqueVirtual)}</span>
                      <ArrowRight className="w-4 h-4 text-slate-455" />
                      <span className="font-bold text-slate-300 text-base">{formatNumber(newVirtual)}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step Action Button */}
            <div className="pt-6 border-t border-slate-700/60 flex justify-end gap-3.5">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-3 bg-slate-850 border border-slate-700 hover:bg-slate-700 text-slate-350 text-sm font-semibold rounded-xl cursor-pointer transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold rounded-xl flex items-center gap-2 cursor-pointer active:scale-98 transition-all shadow-lg shadow-emerald-500/10"
              >
                <span>Avançar para Confirmação</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        ) : (
          /* Confirmation Step (Mandatory for mutating Google Sheets operations) */
          <div className="p-8 space-y-6 flex-1 overflow-y-auto">
            <div className="flex flex-col items-center justify-center p-6 bg-amber-950/45 border border-amber-600/30 rounded-2xl text-center">
              <AlertTriangle className="w-10 h-10 text-amber-400 mb-3" />
              <h4 className="font-bold text-amber-200 text-base font-display">Confirmar Gravação</h4>
              <p className="text-xs text-amber-300 mt-2 leading-relaxed max-w-md">
                Sua autorização é requerida. Esta ação irá modificar os dados da planilha diretamente na linha <strong>{material.rowIndex}</strong> do Google Sheets.
              </p>
            </div>

            <div className="border border-slate-700 bg-slate-900 rounded-xl overflow-hidden text-sm">
              <div className="bg-slate-850 px-6 py-3 text-xs font-bold text-slate-350 uppercase tracking-wide border-b border-slate-700/80">
                Resumo da Alteração
              </div>
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between text-slate-400">
                  <span>Código / Material:</span>
                  <span className="font-bold text-white font-display text-sm md:text-base">{material.codigo} - {material.materia}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Operação:</span>
                  <span className={`font-bold px-3 py-1 rounded text-xs border ${type === "ENTRADA" ? "bg-emerald-950/45 text-emerald-300 border-emerald-700/60" : "bg-rose-950/45 text-rose-300 border-rose-700/60"}`}>
                    {type === "ENTRADA" ? "▲ ENTRADA (Soma)" : "▼ SAÍDA (Subtração)"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Quantidade Registrada:</span>
                  <span className="font-black text-white font-mono text-base">{formatNumber(quantity)} {material.umb}</span>
                </div>
                
                <div className="pt-4 border-t border-slate-750 font-mono space-y-2 text-sm">
                  {(target === "AMBOS" || target === "REAL") && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Estoque Real na Planilha:</span>
                      <span className="font-black text-emerald-400">{formatNumber(material.estoqueReal)} ➜ {formatNumber(newReal)}</span>
                    </div>
                  )}
                  {(target === "AMBOS" || target === "VIRTUAL") && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Estoque Virtual na Planilha:</span>
                      <span className="font-bold text-white">{formatNumber(material.estoqueVirtual)} ➜ {formatNumber(newVirtual)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="p-4 bg-rose-950/50 border border-rose-800 text-rose-250 rounded-xl text-sm font-semibold flex items-center gap-2">
                <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-4 pt-4 border-t border-slate-700/60">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setShowConfirmStep(false)}
                className="px-5 py-3 border border-slate-700 text-slate-350 bg-slate-850 hover:bg-slate-700 hover:text-white rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50 transition-colors"
              >
                Voltar
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmSubmit}
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold rounded-xl flex items-center gap-2 cursor-pointer active:scale-98 transition-all disabled:opacity-50 shadow-lg shadow-emerald-500/10"
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Gravando no Google Sheets...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Confirmar e Atualizar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
