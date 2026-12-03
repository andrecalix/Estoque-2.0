import React, { useState } from "react";
import { X, Upload, RotateCcw, Check, Loader2, Image as ImageIcon, Trash2, AlertTriangle } from "lucide-react";
import { Material, uploadPhotoToDrive, updateMaterialPhoto } from "../sheetsApi";

interface MaterialPhotoModalProps {
  material: Material;
  materials?: Material[];
  accessToken: string;
  spreadsheetId: string;
  sheetName: string;
  onClose: () => void;
  onSaveSuccess: () => void;
}

export const MaterialPhotoModal: React.FC<MaterialPhotoModalProps> = ({
  material,
  materials = [],
  accessToken,
  spreadsheetId,
  sheetName,
  onClose,
  onSaveSuccess,
}) => {
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [isSubmiting, setIsSubmiting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setErrorMessage("Erro: Arquivo muito grande. O tamanho máximo permitido é 10MB.");
        return;
      }
      setErrorMessage("");
      const reader = new FileReader();
      reader.onloadend = () => {
        setCapturedPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSavePhoto = async () => {
    if (!capturedPhoto) return;
    setIsSubmiting(true);
    setErrorMessage("");
    try {
      const fileName = `Foto_${material.codigo}_${Date.now()}.jpg`;
      const { fileId, viewLink } = await uploadPhotoToDrive(accessToken, capturedPhoto, fileName);
      
      // Build Google Sheets formula rendering the responsive image and clickable view link
      const photoFormula = `=HYPERLINK("${viewLink}"; IMAGE("https://docs.google.com/uc?export=view&id=${fileId}"))`;
      
      // Find all materials in the list that have the same material code (codigo)
      const matchingMaterials = materials.filter(
        m => m.codigo.trim().toUpperCase() === material.codigo.trim().toUpperCase()
      );

      // Update Column K for all matching materials
      if (matchingMaterials.length > 0) {
        await Promise.all(
          matchingMaterials.map(m => updateMaterialPhoto(accessToken, spreadsheetId, sheetName, m.rowIndex, photoFormula))
        );
      } else {
        await updateMaterialPhoto(accessToken, spreadsheetId, sheetName, material.rowIndex, photoFormula);
      }
      
      onSaveSuccess();
      onClose();
    } catch (err: any) {
      console.error(err);
      setErrorMessage("Erro ao salvar foto: " + (err.message || "Erro desconhecido. Verifique permissões do Drive."));
    } finally {
      setIsSubmiting(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!confirm("Tem certeza que deseja remover a foto atual deste material na planilha?")) {
      return;
    }
    setIsSubmiting(true);
    setErrorMessage("");
    try {
      // Find all materials in the list that have the same material code (codigo)
      const matchingMaterials = materials.filter(
        m => m.codigo.trim().toUpperCase() === material.codigo.trim().toUpperCase()
      );

      // Clear Column K for all matching materials
      if (matchingMaterials.length > 0) {
        await Promise.all(
          matchingMaterials.map(m => updateMaterialPhoto(accessToken, spreadsheetId, sheetName, m.rowIndex, ""))
        );
      } else {
        await updateMaterialPhoto(accessToken, spreadsheetId, sheetName, material.rowIndex, "");
      }

      onSaveSuccess();
      onClose();
    } catch (err: any) {
      console.error(err);
      setErrorMessage("Erro ao remover foto: " + (err.message || "Erro de sincronização."));
    } finally {
      setIsSubmiting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-800 rounded-2xl w-full max-w-lg border border-slate-700 shadow-2xl relative overflow-hidden flex flex-col max-h-[95vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700 bg-slate-850">
          <div>
            <h3 className="font-extrabold text-white text-sm md:text-base font-display uppercase tracking-wider">
              Registrar Foto do Material
            </h3>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Material: <strong className="text-emerald-400 font-mono">{material.codigo}</strong> • {material.materia}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 px-2 border border-slate-700 text-slate-400 rounded-lg hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Area */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {errorMessage && (
            <div className="p-3 bg-rose-950/50 border border-rose-500/20 text-rose-300 text-xs rounded-xl flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-450 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {!capturedPhoto ? (
            <div className="space-y-4">
              {/* Local File upload - Dedicated exclusively to saved files */}
              <div className="border border-dashed border-slate-700 bg-slate-900/50 hover:bg-slate-900 p-8 rounded-2xl flex flex-col items-center justify-center text-center transition-colors relative min-h-[220px]">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  title="Selecione uma foto salva"
                />
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-emerald-450 mb-3.5">
                  <ImageIcon className="w-6 h-6 text-emerald-400" />
                </div>
                <strong className="text-white text-xs block">Clique para selecionar uma foto salva d arquivo</strong>
                <span className="text-slate-500 text-[9px] mt-1.5 block uppercase font-medium">JPEG, PNG de fotos salvas no dispositivo (Até 10MB)</span>
              </div>
            </div>
          ) : (
            /* Selected Photo Preview */
            <div className="space-y-4">
              <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Pré-visualização do Material:</span>
              <div className="relative aspect-video rounded-2xl bg-slate-900 border border-slate-705 overflow-hidden flex items-center justify-center max-h-[300px]">
                <img
                  src={capturedPhoto}
                  alt="Material pré-visualização"
                  className="w-full h-full object-contain"
                />
                <button
                  type="button"
                  onClick={() => {
                    setCapturedPhoto(null);
                    setErrorMessage("");
                  }}
                  className="absolute bottom-3 right-3 p-2 bg-slate-950/80 hover:bg-slate-900 border border-slate-700 hover:border-slate-500 text-white rounded-lg flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer shadow-md"
                  title="Selecionar outra foto"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Alterar</span>
                </button>
              </div>

              <div className="flex items-center gap-2.5 p-3 bg-emerald-950/40 border border-emerald-500/10 rounded-xl text-[10px] text-emerald-300 leading-relaxed font-medium">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Foto de alta qualidade pronta para inserção automática na Planilha Inteligente!</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer actions bar */}
        <div className="px-6 py-4.5 border-t border-slate-700 bg-slate-850 flex items-center justify-between gap-3">
          <div>
            {material.colunaK && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                disabled={isSubmiting}
                className="px-3.5 py-2 hover:bg-rose-955/30 border border-transparent hover:border-rose-900 text-rose-400 font-bold rounded-xl text-[10px] uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40"
                title="Limpar a foto deste material da célula K no planilha"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remover Foto Existente</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSubmiting}
              onClick={onClose}
              className="px-4 py-2 border border-slate-700 text-slate-350 hover:text-white rounded-xl text-xs font-semibold hover:bg-slate-750 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            
            {capturedPhoto && (
              <button
                type="button"
                disabled={isSubmiting}
                onClick={handleSavePhoto}
                className="px-4.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-500/10 transition-colors cursor-pointer disabled:opacity-60"
              >
                {isSubmiting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Salvando no Google...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5 font-black" />
                    <span>Registrar e Enviar</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
