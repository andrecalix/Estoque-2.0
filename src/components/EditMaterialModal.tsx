import React, { useState } from "react";
import { X, Save, AlertCircle, AlertTriangle, Trash2, Calculator } from "lucide-react";
import { Material } from "../sheetsApi";

interface EditMaterialModalProps {
  material: Material;
  onClose: () => void;
  onSave: (updatedMaterial: Material) => Promise<void>;
  onDelete: (material: Material) => Promise<void>;
  onOpenCalculator?: () => void;
}

export const EditMaterialModal: React.FC<EditMaterialModalProps> = ({ material, onClose, onSave, onDelete, onOpenCalculator }) => {
  const [codigo, setCodigo] = useState(material.codigo);
  const [materia, setMateria] = useState(material.materia);
  const [estoqueVirtual, setEstoqueVirtual] = useState(String(material.estoqueVirtual));
  const [estoqueReal, setEstoqueReal] = useState(String(material.estoqueReal));
  const [umb, setUmb] = useState(material.umb);
  const [local, setLocal] = useState(material.local);
  const [precoUnitario, setPrecoUnitario] = useState(String(material.precoUnitario));
  const [colunaI, setColunaI] = useState(material.colunaI || "");
  const [colunaJ, setColunaJ] = useState(material.colunaJ || "");
  const [colunaL, setColunaL] = useState(material.colunaL || "");
  const [colunaR, setColunaR] = useState(material.colunaR || "");
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleSubmitClick = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!codigo.trim() || !materia.trim()) {
      setErrorMsg("O Código e Nome do Material são obrigatórios.");
      return;
    }

    const vStock = parseFloat(estoqueVirtual);
    const rStock = parseFloat(estoqueReal);
    const price = parseFloat(precoUnitario);

    if (isNaN(vStock) || isNaN(rStock) || isNaN(price) || vStock < 0 || rStock < 0 || price < 0) {
      setErrorMsg("Estoque e preço unitário devem ser números válidos maiores ou iguais a zero.");
      return;
    }

    setShowConfirm(true);
  };

  const handleConfirmSave = async () => {
    setIsSubmitting(true);
    setErrorMsg("");
    try {
      await onSave({
        ...material,
        codigo: codigo.trim().toUpperCase(),
        materia: materia.trim(),
        estoqueVirtual: parseFloat(estoqueVirtual) || 0,
        estoqueReal: parseFloat(estoqueReal) || 0,
        umb: umb.trim().toUpperCase(),
        local: local.trim(),
        precoUnitario: parseFloat(precoUnitario) || 0,
        colunaI: colunaI.trim(),
        colunaJ: colunaJ.trim(),
        colunaL: colunaL.trim(),
        colunaR: colunaR.trim()
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao atualizar material.");
      setShowConfirm(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    setIsSubmitting(true);
    setErrorMsg("");
    try {
      await onDelete(material);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao excluir material.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-800 rounded-2xl w-full max-w-3xl border border-slate-700 shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-8 py-4 sm:py-5 border-b border-slate-700 bg-slate-850">
          <div>
            <h3 className="font-extrabold text-white text-base md:text-lg font-display">Editar Material</h3>
            <p className="text-xs text-slate-400 mt-0.5">Modificando linha <strong className="text-white font-mono">{material.rowIndex}</strong> da planilha</p>
          </div>
          <div className="flex items-center gap-2">
            {onOpenCalculator && (
              <button
                type="button"
                onClick={onOpenCalculator}
                className="p-1.5 px-2.5 border border-slate-700 text-slate-300 rounded-lg hover:bg-slate-700 hover:text-white transition-all cursor-pointer flex items-center gap-1.5"
                title="Abrir Calculadora"
              >
                <Calculator className="w-4 h-4 text-rose-400" />
                <span className="text-xs font-medium hidden sm:inline">Calculadora</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 px-2.5 border border-slate-700 text-slate-400 rounded-lg hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!showDeleteConfirm && !showConfirm ? (
          <form onSubmit={handleSubmitClick} className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-6">
            {errorMsg && (
              <div className="p-4 bg-rose-950/50 border border-rose-800 text-rose-250 rounded-xl text-sm flex items-center gap-2">
                <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Código
                </label>
                <input
                  type="text"
                  required
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                  className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200 font-mono font-bold"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Descrição do Material
                </label>
                <input
                  type="text"
                  required
                  value={materia}
                  onChange={(e) => setMateria(e.target.value)}
                  className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Estoque Virtual
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={estoqueVirtual}
                  onChange={(e) => setEstoqueVirtual(e.target.value)}
                  className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-300 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Estoque Real
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={estoqueReal}
                  onChange={(e) => setEstoqueReal(e.target.value)}
                  className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-emerald-450 font-mono font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  UMB (Unidade)
                </label>
                <select
                  value={umb}
                  onChange={(e) => setUmb(e.target.value)}
                  className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200"
                >
                  <option className="bg-slate-950 text-slate-200" value="UN">UN</option>
                  <option className="bg-slate-950 text-slate-200" value="KG">KG</option>
                  <option className="bg-slate-950 text-slate-200" value="M">M</option>
                  <option className="bg-slate-950 text-slate-200" value="M2">M²</option>
                  <option className="bg-slate-950 text-slate-200" value="L">L</option>
                  <option className="bg-slate-950 text-slate-200" value="PCT">PCT</option>
                  <option className="bg-slate-950 text-slate-200" value="CX">CX</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Local / Almoxarifado
                </label>
                <input
                  type="text"
                  value={local}
                  onChange={(e) => setLocal(e.target.value)}
                  className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Preço Unitário (R$)
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={precoUnitario}
                  onChange={(e) => setPrecoUnitario(e.target.value)}
                  className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200 font-mono"
                />
              </div>
            </div>

            {/* Custom Columns I & J Input Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  {material.headerI || "Coluna I"}
                </label>
                <input
                  type="text"
                  value={colunaI}
                  onChange={(e) => setColunaI(e.target.value)}
                  placeholder={`Valor para ${material.headerI || "Coluna I"}`}
                  className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  {material.headerJ || "Coluna J"}
                </label>
                <input
                  type="text"
                  value={colunaJ}
                  onChange={(e) => setColunaJ(e.target.value)}
                  placeholder={`Valor para ${material.headerJ || "Coluna J"}`}
                  className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200"
                />
              </div>
            </div>

            {/* Responsável Field */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                {material.headerL || "Responsável"} (Coluna L)
              </label>
              <input
                type="text"
                value={colunaL}
                onChange={(e) => setColunaL(e.target.value)}
                placeholder="Nome do responsável pelo material"
                className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200"
              />
            </div>

            {/* Coluna R Field */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                {material.headerR || "Coluna R"}
              </label>
              <input
                type="text"
                value={colunaR}
                onChange={(e) => setColunaR(e.target.value)}
                placeholder={`Valor para ${material.headerR || "Coluna R"}`}
                className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200"
              />
            </div>

            <div className="pt-6 border-t border-slate-700/60 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteConfirm(true);
                  setErrorMsg("");
                }}
                className="w-full md:w-auto px-4 py-3 bg-rose-950/40 border border-rose-900/40 text-rose-350 hover:bg-rose-600 hover:text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer md:mr-auto"
              >
                <Trash2 className="w-4 h-4 text-rose-450" />
                <span>Excluir Material</span>
              </button>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-5 py-3 border border-slate-700 text-slate-350 text-sm font-semibold rounded-xl hover:bg-slate-700 hover:text-white transition-all cursor-pointer text-center"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2.5 cursor-pointer transition-all active:scale-[0.98] shadow-lg shadow-emerald-500/10"
                >
                  <Save className="w-4 h-4" />
                  <span>Salvar Alterações</span>
                </button>
              </div>
            </div>
          </form>
        ) : showDeleteConfirm ? (
          /* Deletion Warning & Confirmation */
          <div className="p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-6">
            <div className="flex flex-col items-center justify-center p-6 bg-rose-950/45 border border-rose-600/30 rounded-2xl text-center">
              <AlertTriangle className="w-10 h-10 text-rose-500 mb-3" />
              <h4 className="font-bold text-rose-250 text-base font-display">Confirmar Exclusão de Material?</h4>
              <p className="text-xs text-rose-300 mt-2 leading-relaxed max-w-md">
                Esta ação é <strong className="text-rose-400">IRREVERSÍVEL</strong>. O material <strong className="font-mono text-white bg-slate-900 px-1 border border-slate-700/60 rounded">{material.codigo} - {material.materia}</strong> será permanentemente excluído da linha {material.rowIndex} da planilha do Google Sheets.
              </p>
            </div>

            {errorMsg && (
              <div className="p-4 bg-rose-950/50 border border-rose-800 text-rose-250 rounded-xl text-sm font-semibold flex items-center gap-2">
                <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 sm:gap-4 pt-4 border-t border-slate-700/60">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setErrorMsg("");
                }}
                className="w-full sm:w-auto px-5 py-3 border border-slate-700 text-slate-350 bg-slate-850 hover:bg-slate-700 hover:text-white rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50 text-center"
              >
                Voltar
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmDelete}
                className="w-full sm:w-auto px-6 py-3 bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-all disabled:opacity-50 shadow-lg shadow-rose-500/10"
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Excluindo no Sheets...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Excluir Definitivamente</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          /* Confirmation details */
          <div className="p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-6 flex-1 overflow-y-auto">
            <div className="flex flex-col items-center justify-center p-6 bg-amber-950/45 border border-amber-600/30 rounded-2xl text-center">
              <AlertTriangle className="w-10 h-10 text-amber-400 mb-3" />
              <h4 className="font-bold text-amber-200 text-base font-display">Atualizar Linha {material.rowIndex}?</h4>
              <p className="text-xs text-amber-300 mt-2 leading-relaxed max-w-md">
                Esta ação substituirá todos os campos desse material na planilha do Google Sheets. Confirmar alteração?
              </p>
            </div>

            <div className="border border-slate-700 bg-slate-900 rounded-xl p-4 sm:p-6 text-sm space-y-3.5 font-mono text-slate-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 py-1.5 border-b border-slate-800/50 last:border-0">
                <span className="text-slate-400 shrink-0 font-sans text-xs">Código:</span>
                <div className="flex items-center gap-2 flex-wrap text-xs sm:text-sm">
                  <span className="text-slate-500 line-through">{material.codigo}</span>
                  <strong className="text-emerald-450 font-sans">➜</strong>
                  <span className="font-bold text-white">{codigo.toUpperCase()}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 py-1.5 border-b border-slate-800/50 last:border-0">
                <span className="text-slate-400 shrink-0 font-sans text-xs">Material:</span>
                <div className="flex items-center gap-2 flex-wrap text-xs sm:text-sm">
                  <span className="text-slate-500 line-through truncate max-w-[150px] sm:max-w-xs">{material.materia}</span>
                  <strong className="text-emerald-450 font-sans">➜</strong>
                  <span className="font-semibold text-white break-all">{materia}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 py-1.5 border-b border-slate-800/50 last:border-0">
                <span className="text-slate-400 shrink-0 font-sans text-xs">Estoque Virtual:</span>
                <div className="flex items-center gap-2 flex-wrap text-xs sm:text-sm">
                  <span className="text-slate-500 line-through">{material.estoqueVirtual}</span>
                  <strong className="text-emerald-450 font-sans">➜</strong>
                  <span className="font-bold text-white">{estoqueVirtual}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 py-1.5 border-b border-slate-800/50 last:border-0">
                <span className="text-slate-400 shrink-0 font-sans text-xs">Estoque Real:</span>
                <div className="flex items-center gap-2 flex-wrap text-xs sm:text-sm">
                  <span className="text-slate-500 line-through">{material.estoqueReal}</span>
                  <strong className="text-emerald-450 font-sans">➜</strong>
                  <span className="font-black text-emerald-400">{estoqueReal}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 py-1.5 border-b border-slate-800/50 last:border-0">
                <span className="text-slate-400 shrink-0 font-sans text-xs">UMB:</span>
                <div className="flex items-center gap-2 flex-wrap text-xs sm:text-sm">
                  <span className="text-slate-500 line-through">{material.umb}</span>
                  <strong className="text-emerald-450 font-sans">➜</strong>
                  <span className="font-bold text-white">{umb.toUpperCase()}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 py-1.5 border-b border-slate-800/50 last:border-0">
                <span className="text-slate-400 shrink-0 font-sans text-xs">Local:</span>
                <div className="flex items-center gap-2 flex-wrap text-xs sm:text-sm">
                  <span className="text-slate-500 line-through">{material.local || "N/A"}</span>
                  <strong className="text-emerald-450 font-sans">➜</strong>
                  <span className="font-semibold text-white">{local || "N/A"}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 py-1.5 border-b border-slate-800/50 last:border-0">
                <span className="text-slate-400 shrink-0 font-sans text-xs">Preço Unit:</span>
                <div className="flex items-center gap-2 flex-wrap text-xs sm:text-sm">
                  <span className="text-slate-500 line-through">R$ {material.precoUnitario}</span>
                  <strong className="text-emerald-450 font-sans">➜</strong>
                  <span className="font-bold text-white">R$ {precoUnitario}</span>
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="p-4 bg-rose-950/50 border border-rose-800 text-rose-250 rounded-xl text-sm font-semibold flex items-center gap-2">
                <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 sm:gap-4 pt-4 border-t border-slate-700/60">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setShowConfirm(false)}
                className="w-full sm:w-auto px-5 py-3 border border-slate-700 text-slate-350 bg-slate-850 hover:bg-slate-700 hover:text-white rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50 text-center"
              >
                Voltar
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmSave}
                className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer active:scale-98 transition-all disabled:opacity-50 shadow-lg shadow-emerald-500/10"
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Atualizando no Sheets...</span>
                  </>
                ) : (
                  <>
                    <span>Confirmar Gravação</span>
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
