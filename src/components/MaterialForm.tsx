import React, { useState } from "react";
import { X, Save, AlertCircle, RotateCcw, Image as ImageIcon } from "lucide-react";
import { Material } from "../sheetsApi";

interface MaterialFormProps {
  onClose: () => void;
  onSave: (material: Omit<Material, "id" | "rowIndex">, photoBase64?: string) => Promise<void>;
  headerI?: string;
  headerJ?: string;
  headerL?: string;
  headerR?: string;
}

export const MaterialForm: React.FC<MaterialFormProps> = ({ onClose, onSave, headerI = "Coluna I", headerJ = "Coluna J", headerL = "Responsável", headerR = "Coluna R" }) => {
  const [codigo, setCodigo] = useState("");
  const [materia, setMateria] = useState("");
  const [estoqueVirtual, setEstoqueVirtual] = useState("0");
  const [estoqueReal, setEstoqueReal] = useState("0");
  const [umb, setUmb] = useState("UN");
  const [local, setLocal] = useState("");
  const [precoUnitario, setPrecoUnitario] = useState("0.00");
  const [colunaI, setColunaI] = useState("");
  const [colunaJ, setColunaJ] = useState("");
  const [colunaL, setColunaL] = useState("");
  const [colunaR, setColunaR] = useState("");
  
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!codigo.trim() || !materia.trim()) {
      setErrorMsg("O Código e o Nome do Material são obrigatórios.");
      return;
    }

    const vStock = parseFloat(estoqueVirtual) || 0;
    const rStock = parseFloat(estoqueReal) || 0;
    const price = parseFloat(precoUnitario) || 0;

    if (vStock < 0 || rStock < 0 || price < 0) {
      setErrorMsg("Valores numéricos de estoque e preços não podem ser negativos.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        codigo: codigo.trim().toUpperCase(),
        materia: materia.trim(),
        estoqueVirtual: vStock,
        estoqueReal: rStock,
        umb: umb.trim().toUpperCase(),
        local: local.trim(),
        precoUnitario: price,
        colunaI: colunaI.trim(),
        colunaJ: colunaJ.trim(),
        colunaL: colunaL.trim(),
        colunaR: colunaR.trim()
      }, photoBase64 || undefined);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "Falha ao salvar material na planilha.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-800 rounded-2xl w-full max-w-3xl border border-slate-700 shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-8 py-5 border-b border-slate-700 bg-slate-850">
          <div>
            <h3 className="font-extrabold text-white text-base md:text-lg font-display">Inserir Novo Material</h3>
            <p className="text-xs text-slate-400 mt-0.5">Cadastrar material e salvá-lo no seu Google Sheets</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 px-2.5 border border-slate-700 text-slate-400 rounded-lg hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-6">
          {errorMsg && (
            <div className="p-4 bg-rose-950/50 border border-rose-800 text-rose-250 rounded-xl text-sm flex items-start gap-2">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-1">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Código *
              </label>
              <input
                type="text"
                required
                placeholder="PROD01"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200 font-mono font-bold"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Material / Descrição *
              </label>
              <input
                type="text"
                required
                placeholder="Ex. Chapa de Aço Galv"
                value={materia}
                onChange={(e) => setMateria(e.target.value)}
                className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Estoque Virtual Inicial
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={estoqueVirtual}
                onChange={(e) => setEstoqueVirtual(e.target.value)}
                className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Estoque Real Inicial
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={estoqueReal}
                onChange={(e) => setEstoqueReal(e.target.value)}
                className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-emerald-450 font-mono font-extrabold"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                UMB (Unidade)
              </label>
              <select
                value={umb}
                onChange={(e) => setUmb(e.target.value)}
                className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200 cursor-pointer"
              >
                <option className="bg-slate-950" value="UN">UN (Unidade)</option>
                <option className="bg-slate-950" value="KG">KG (Quilograma)</option>
                <option className="bg-slate-950" value="M">M (Metro)</option>
                <option className="bg-slate-950" value="M2">M² (Metro Quadrado)</option>
                <option className="bg-slate-950" value="L">L (Litro)</option>
                <option className="bg-slate-950" value="PCT">PCT (Pacote)</option>
                <option className="bg-slate-950" value="CX">CX (Caixa)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Local / Almoxarifado
              </label>
              <input
                type="text"
                placeholder="Ex. Corredor A"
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

          {/* Custom Column I & J Inputs */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                {headerI}
              </label>
              <input
                type="text"
                placeholder={`Valor para ${headerI}`}
                value={colunaI}
                onChange={(e) => setColunaI(e.target.value)}
                className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                {headerJ}
              </label>
              <input
                type="text"
                placeholder={`Valor para ${headerJ}`}
                value={colunaJ}
                onChange={(e) => setColunaJ(e.target.value)}
                className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200"
              />
            </div>
          </div>

          {/* Responsável Field */}
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              {headerL} (Coluna L)
            </label>
            <input
              type="text"
              placeholder="Nome do responsável pelo material"
              value={colunaL}
              onChange={(e) => setColunaL(e.target.value)}
              className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200"
            />
          </div>

          {/* Coluna R Field */}
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              {headerR}
            </label>
            <input
              type="text"
              placeholder={`Valor para ${headerR}`}
              value={colunaR}
              onChange={(e) => setColunaR(e.target.value)}
              className="w-full text-sm px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 text-slate-200"
            />
          </div>

          {/* Foto do Material Area */}
          <div className="border border-slate-700/60 bg-slate-900/10 p-5 rounded-2xl space-y-3">
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
              Foto do Material (Salvar na Coluna K)
            </label>
            <p className="text-xs text-slate-400 mt-1">
              Caso queira, selecione uma foto do material. Ela será enviada ao Google Drive e vinculada à coluna K da planilha.
            </p>
            
            {photoError && (
              <div className="p-3 bg-rose-950/40 border border-rose-500/20 text-rose-300 text-xs rounded-xl">
                {photoError}
              </div>
            )}

            {!photoBase64 ? (
              <div className="border border-dashed border-slate-700 hover:border-emerald-500/50 bg-slate-950/40 hover:bg-slate-950/75 p-6 rounded-xl flex flex-col items-center justify-center text-center transition-colors relative min-h-[140px] cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      if (file.size > 10 * 1024 * 1024) {
                        setPhotoError("Erro: O tamanho máximo permitido é 10MB.");
                        return;
                      }
                      setPhotoError("");
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        setPhotoBase64(reader.result as string);
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  title="Selecione uma imagem do material"
                />
                <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-450 mb-2.5">
                  <ImageIcon className="w-5 h-5 text-emerald-400" />
                </div>
                <strong className="text-white text-xs block">Clique para selecionar foto do material</strong>
                <span className="text-slate-500 text-[10px] mt-1 block uppercase font-medium">JPEG, PNG até 10MB</span>
              </div>
            ) : (
              <div className="relative aspect-video rounded-xl bg-slate-950 border border-slate-755 overflow-hidden flex items-center justify-center max-h-[180px]">
                <img
                  src={photoBase64}
                  alt="Pré-visualização do material"
                  className="w-full h-full object-contain"
                />
                <button
                  type="button"
                  onClick={() => {
                    setPhotoBase64(null);
                    setPhotoError("");
                  }}
                  className="absolute bottom-2 right-2 p-1.5 bg-slate-950/80 hover:bg-slate-900 border border-slate-700 hover:border-slate-500 text-white rounded-lg flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer shadow-md"
                  title="Remover foto selecionada"
                >
                  <RotateCcw className="w-3 h-3 text-emerald-400" />
                  <span>Remover</span>
                </button>
              </div>
            )}
          </div>

          {/* Action Footer Button */}
          <div className="pt-6 border-t border-slate-700/60 flex items-center justify-end gap-4">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-3 border border-slate-700 text-slate-350 text-sm font-semibold rounded-xl hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold rounded-xl flex items-center gap-2.5 cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg shadow-emerald-500/10"
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Salvando no Sheets...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Salvar Material</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
