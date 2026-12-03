import React, { useState } from "react";
import { X, Settings, Database, Image as ImageIcon, FileSpreadsheet, Check, AlertTriangle, Save, RefreshCw, Trash2, ShieldAlert, Clock } from "lucide-react";
import { motion } from "motion/react";
import { cleanupOldBackups, clearAllMaterialPhotos } from "../sheetsApi";

interface SettingsModalProps {
  onClose: () => void;
  onSaveReload?: () => void; // Optional callback to reload state or page
  accessToken?: string | null;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose, onSaveReload, accessToken }) => {
  // Read current values or set defaults
  const [spreadsheetId, setSpreadsheetId] = useState(() => {
    return localStorage.getItem("estoque_spreadsheet_id") || "";
  });
  const [photoFolderId, setPhotoFolderId] = useState(() => {
    return localStorage.getItem("estoque_photo_folder_id") || "";
  });
  const [backupFolderId, setBackupFolderId] = useState(() => {
    return localStorage.getItem("estoque_backup_folder_id") || "";
  });
  const [anteriorFolderId, setAnteriorFolderId] = useState(() => {
    return localStorage.getItem("estoque_anterior_folder_id") || "";
  });

  const [daysLimit, setDaysLimit] = useState<number>(() => {
    return parseInt(localStorage.getItem("estoque_backup_days_limit") || "30", 10);
  });
  const [idleTimeout, setIdleTimeout] = useState<number>(() => {
    return parseInt(localStorage.getItem("estoque_idle_timeout") || "0", 10);
  });
  const [inventoryDays, setInventoryDays] = useState<number>(() => {
    return parseInt(localStorage.getItem("estoque_inventory_days") || "7", 10);
  });
  const [isCleaning, setIsCleaning] = useState(false);
  const [cleanFeedback, setCleanFeedback] = useState<string | null>(null);

  const [isClearingPhotos, setIsClearingPhotos] = useState(false);
  const [photosCleanFeedback, setPhotosCleanFeedback] = useState<string | null>(null);
  const [showConfirmClearPhotos, setShowConfirmClearPhotos] = useState(false);

  const [showConfirm, setShowConfirm] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [validationError, setValidationError] = useState("");

  // Helper helper to extract ID from full spreadsheet URLs
  const extractSpreadsheetId = (input: string): string => {
    const trimmed = input.trim();
    if (trimmed.includes("/d/")) {
      const parts = trimmed.split("/d/");
      if (parts[1]) {
        return parts[1].split("/")[0];
      }
    }
    return trimmed;
  };

  // Helper helper to extract folder ID from full Drive folder urls
  const extractFolderId = (input: string): string => {
    const trimmed = input.trim();
    if (trimmed.includes("/folders/")) {
      const parts = trimmed.split("/folders/");
      if (parts[1]) {
        return parts[1].split("?")[0].split("/")[0];
      }
    }
    return trimmed;
  };

  const handleManualCleanup = async () => {
    if (!accessToken) {
      setValidationError("Aviso: Conecte sua Conta Google primeiro para poder acessar seu Drive.");
      return;
    }
    setIsCleaning(true);
    setCleanFeedback(null);
    try {
      const deletedCount = await cleanupOldBackups(accessToken, daysLimit);
      setCleanFeedback(`Operação realizada! Foram localizados e apagados permanentemente ${deletedCount} arquivos de backup anteriores com mais de ${daysLimit} dias.`);
    } catch (err: any) {
      console.error(err);
      setCleanFeedback(`Atenção: Houve um erro ao buscar os arquivos para deletar: ${err.message || err}`);
    } finally {
      setIsCleaning(false);
    }
  };

  const handleClearAllMaterialPhotos = async () => {
    if (!accessToken) {
      setValidationError("Aviso: Conecte sua Conta Google primeiro para poder acessar a planilha.");
      return;
    }
    const finalSheetId = extractSpreadsheetId(spreadsheetId);
    const sheetName = localStorage.getItem("estoque_sheet_name") || "Sheet1";
    if (!finalSheetId) {
      setValidationError("Aviso: Configure e salve o ID da planilha primeiro.");
      return;
    }

    setIsClearingPhotos(true);
    setPhotosCleanFeedback(null);
    try {
      await clearAllMaterialPhotos(accessToken, finalSheetId, sheetName);
      setPhotosCleanFeedback("Sucesso! Todas as referências de fotos de materiais (Coluna K) foram apagadas na planilha.");
      setShowConfirmClearPhotos(false);
    } catch (err: any) {
      console.error(err);
      setPhotosCleanFeedback(`Atenção: Houve um erro ao limpar as fotos: ${err.message || err}`);
    } finally {
      setIsClearingPhotos(false);
    }
  };

  const handlePreSave = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");

    // Minimal validation
    const processedSheetId = extractSpreadsheetId(spreadsheetId);
    if (spreadsheetId && !processedSheetId) {
      setValidationError("O ID/Link da planilha inserido parece inválido.");
      return;
    }

    setShowConfirm(true);
  };

  const handleConfirmSave = () => {
    const finalSheetId = extractSpreadsheetId(spreadsheetId);
    const finalPhotoId = extractFolderId(photoFolderId);
    const finalBackupId = extractFolderId(backupFolderId);
    const finalAnteriorId = extractFolderId(anteriorFolderId);

    // Save back to local storage
    if (finalSheetId) {
      localStorage.setItem("estoque_spreadsheet_id", spreadsheetId.trim());
    } else {
      localStorage.removeItem("estoque_spreadsheet_id");
      localStorage.removeItem("estoque_sheet_name");
      localStorage.removeItem("estoque_spreadsheet_title");
      localStorage.removeItem("estoque_spreadsheet_url");
      localStorage.removeItem("estoque_third_sheet_name");
    }

    if (finalPhotoId) {
      localStorage.setItem("estoque_photo_folder_id", photoFolderId.trim());
    } else {
      localStorage.removeItem("estoque_photo_folder_id");
    }

    if (finalBackupId) {
      localStorage.setItem("estoque_backup_folder_id", backupFolderId.trim());
    } else {
      localStorage.removeItem("estoque_backup_folder_id");
    }

    if (finalAnteriorId) {
      localStorage.setItem("estoque_anterior_folder_id", anteriorFolderId.trim());
    } else {
      localStorage.removeItem("estoque_anterior_folder_id");
    }

    // Save backup days preservation limit
    localStorage.setItem("estoque_backup_days_limit", String(daysLimit));

    // Save idle/inactivity timeout setting
    localStorage.setItem("estoque_idle_timeout", String(idleTimeout));

    // Save inventory days limit setting
    localStorage.setItem("estoque_inventory_days", String(inventoryDays));

    setSuccessMsg("Configurações atualizadas com sucesso!");
    setShowConfirm(false);

    setTimeout(() => {
      if (onSaveReload) {
        onSaveReload();
      }
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-slate-800 rounded-2xl w-full max-w-lg border border-slate-700 shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700 bg-slate-850">
          <div className="flex items-center gap-2.5">
            <Settings className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="font-extrabold text-white text-sm font-display">
                Configurações de Destino
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wide">Diretórios e conexões do aplicativo</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 px-2 border border-slate-700 text-slate-400 rounded-lg hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Success message popup */}
        {successMsg && (
          <div className="bg-emerald-950 border-b border-emerald-800 text-emerald-250 py-3 px-6 text-xs text-center font-semibold animate-pulse flex items-center justify-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {validationError && (
          <div className="bg-rose-950 border-b border-rose-800 text-rose-255 py-3 px-6 text-xs text-center font-semibold text-rose-250">
            {validationError}
          </div>
        )}

        {/* Content Form */}
        {!showConfirm ? (
          <form onSubmit={handlePreSave} className="p-6 space-y-5 overflow-y-auto">
            <p className="text-xs text-slate-400 leading-relaxed">
              Modifique a identificação da planilha de dados, locais das fotos e arquivos de backup no seu Google Drive. É permitido usar tanto o <strong>ID direto</strong> quanto o <strong>link de navegação completo</strong>.
            </p>

            {/* Input 1: Spreadsheet ID/Link */}
            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-slate-350 uppercase tracking-wider flex items-center gap-1.5">
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                Planilha de Informação de Dados do App
              </label>
              <input
                type="text"
                placeholder="Ex: 1z_2Xyk... ou link completo"
                value={spreadsheetId}
                onChange={(e) => setSpreadsheetId(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 bg-slate-900 border border-slate-750 rounded-xl focus:outline-none focus:border-emerald-500 font-mono text-slate-200"
              />
              <p className="text-[9px] text-slate-500 mt-0.5">
                Salva a planilha que centraliza as tabelas de Materiais, Movimentações e Reservas.
              </p>
            </div>

            {/* Input 2: Photos folder ID/Link */}
            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-slate-350 uppercase tracking-wider flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-sky-450" />
                Caminho da Pasta para Fotos do App
              </label>
              <input
                type="text"
                placeholder="ID ou Link da pasta (Deixe limpo para a Raiz)"
                value={photoFolderId}
                onChange={(e) => setPhotoFolderId(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 bg-slate-900 border border-slate-750 rounded-xl focus:outline-none focus:border-sky-500 font-mono text-slate-200"
              />
              <p className="text-[9px] text-slate-500 mt-0.5">
                Pasta onde serão salvas todas as fotos de comprovantes e fotos de materiais no seu Drive.
              </p>
            </div>

            {/* Input 3: Backup folder ID/Link */}
            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-slate-350 uppercase tracking-wider flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-amber-500" />
                Caminho da Pasta para Backup do App
              </label>
              <input
                type="text"
                placeholder="ID ou Link da pasta (Deixe limpo para a Raiz)"
                value={backupFolderId}
                onChange={(e) => setBackupFolderId(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 bg-slate-900 border border-slate-750 rounded-xl focus:outline-none focus:border-amber-500 font-mono text-slate-200"
              />
              <p className="text-[9px] text-slate-500 mt-0.5">
                Pasta de salvamento dos arquivos .json de backup gerados para segurança das informações.
              </p>
            </div>

            {/* Input 4: Idle/Inactivity Timeout */}
            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-slate-350 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-rose-455" />
                Tempo de Logout por Inatividade
              </label>
              <select
                value={idleTimeout}
                onChange={(e) => setIdleTimeout(parseInt(e.target.value, 10))}
                className="w-full text-xs px-3.5 py-2.5 bg-slate-900 border border-slate-755 rounded-xl focus:outline-none focus:border-rose-500 font-semibold text-slate-200 cursor-pointer"
              >
                <option value="0">Desativado (Manter sempre conectado)</option>
                <option value="1">1 minuto</option>
                <option value="2">2 minutos</option>
                <option value="5">5 minutos</option>
                <option value="10">10 minutos</option>
                <option value="15">15 minutos</option>
                <option value="30">30 minutos</option>
                <option value="45">45 minutos</option>
                <option value="60">1 hora (60 minutos)</option>
                <option value="120">2 horas (120 minutos)</option>
              </select>
              <p className="text-[9px] text-slate-500 mt-0.5">
                Se o app estiver aberto sem cliques, digitação ou qualquer movimento do mouse pelo tempo selecionado, ele fará logout automático redirecionando para a tela de login (Acesso com o Google).
              </p>
            </div>

            {/* Input 5: Alerta de Inventário Dias */}
            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-slate-350 uppercase tracking-wider flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                Intervalo para Alerta de Inventário
              </label>
              <div className="relative flex items-center">
                <input
                  type="number"
                  min="1"
                  max="365"
                  value={inventoryDays}
                  onChange={(e) => setInventoryDays(Math.max(1, parseInt(e.target.value, 10) || 7))}
                  className="w-full text-xs px-3.5 py-2.5 bg-slate-900 border border-slate-750 rounded-xl focus:outline-none focus:border-amber-500 font-mono text-slate-200"
                />
                <span className="absolute right-4 text-xs text-slate-500 pointer-events-none font-semibold">dias</span>
              </div>
              <p className="text-[9px] text-slate-500 mt-0.5">
                Se a data do campo "Últ. Atualização do Material" exceder este número de dias em relação à data atual, o material será considerado desatualizado e uma notificação flutuante grande solicitará que uma contagem física seja realizada.
              </p>
            </div>

            {/* NOVO CONTAINER: Auto-limpeza de backups antigos */}
            <div className="p-4 bg-slate-900/65 rounded-xl border border-slate-750/70 space-y-3.5">
              <div className="flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-rose-455 shrink-0" />
                <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">Limpeza de Backups Antigos</span>
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed text-justify">
                Configuração para reter seus backups rotacionados. Os backups mais antigos determinados pelos dias informados abaixo serão deletados, mantendo seu Drive limpo. Ao clicar em sair do app, fechar o app ou gerar backup, o sistema pesquisa automaticamente os backups programados para exclusão e já os apaga de forma automatizada.
              </p>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-350 uppercase tracking-wider flex items-center justify-between">
                  <span>Caminho da Pasta "Backup Anterior"</span>
                  {anteriorFolderId && (
                    <a 
                      href={anteriorFolderId.startsWith("http") ? anteriorFolderId : `https://drive.google.com/drive/folders/${anteriorFolderId}`}
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-sky-400 hover:underline font-semibold text-[9px] lowercase italic shrink-0"
                    >
                      abrir pasta ↗
                    </a>
                  )}
                </label>
                <input
                  type="text"
                  placeholder="ID ou Link da pasta (Deixe limpo para usar o padrão)"
                  value={anteriorFolderId}
                  onChange={(e) => setAnteriorFolderId(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-rose-400 font-mono text-slate-200"
                />
              </div>
              
              <div className="flex items-center gap-3">
                <div className="flex-1 max-w-[125px]">
                  <div className="relative flex items-center">
                    <input
                      type="number"
                      min="1"
                      max="365"
                      value={daysLimit}
                      onChange={(e) => setDaysLimit(Math.max(1, parseInt(e.target.value) || 0))}
                      className="w-full text-xs px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-rose-400 font-mono text-rose-350 text-center font-bold"
                    />
                    <span className="absolute right-3 text-[10px] text-slate-550 pointer-events-none font-semibold">dias</span>
                  </div>
                </div>
                
                <button
                  type="button"
                  disabled={isCleaning}
                  onClick={handleManualCleanup}
                  className="flex-1 py-2 px-3 border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 hover:border-rose-500/50 text-rose-300 hover:text-rose-250 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  {isCleaning ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Processando...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Apagar Backups Antigos</span>
                    </>
                  )}
                </button>
              </div>

              {cleanFeedback && (
                <div className={`p-2.5 rounded-lg text-[10px] leading-relaxed font-semibold ${
                  cleanFeedback.includes("Erro") || cleanFeedback.includes("Atenção") 
                    ? "bg-rose-950/70 border border-rose-900/50 text-rose-355"
                    : "bg-emerald-950/40 border border-emerald-800/50 text-emerald-300"
                }`}>
                  {cleanFeedback}
                </div>
              )}
            </div>

            {/* NOVO CONTAINER: Limpeza de Todas as Fotos dos Materiais */}
            <div className="p-4 bg-slate-900/65 rounded-xl border border-slate-750/70 space-y-3.5">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0" />
                <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">Limpar Todas as Fotos</span>
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed text-justify">
                Esta ação apagará permanentemente todos os links e fórmulas de fotos cadastrados na coluna K de todos os materiais no banco de dados. Isso permitirá que você recadastre as fotos de todos os materiais do zero.
              </p>

              {!showConfirmClearPhotos ? (
                <button
                  type="button"
                  onClick={() => {
                    setValidationError("");
                    setPhotosCleanFeedback(null);
                    setShowConfirmClearPhotos(true);
                  }}
                  className="w-full py-2 px-3 border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 hover:border-rose-500/50 text-rose-300 hover:text-rose-250 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Excluir Todas as Fotos</span>
                </button>
              ) : (
                <div className="space-y-2 p-3 bg-rose-950/30 border border-rose-500/20 rounded-lg">
                  <p className="text-[10px] text-rose-300 font-bold text-center">
                    Tem certeza? Esta ação é irreversível e apagará todas as fotos da coluna K dos materiais.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowConfirmClearPhotos(false)}
                      className="flex-1 py-1 px-2.5 bg-slate-700 hover:bg-slate-650 text-slate-200 rounded text-[10px] font-bold transition-all cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={isClearingPhotos}
                      onClick={handleClearAllMaterialPhotos}
                      className="flex-1 py-1 px-2.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white rounded text-[10px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer"
                    >
                      {isClearingPhotos ? (
                        <>
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          <span>Limpando...</span>
                        </>
                      ) : (
                        <>
                          <Trash2 className="w-3 h-3" />
                          <span>Sim, Apagar Tudo</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {photosCleanFeedback && (
                <div className={`p-2.5 rounded-lg text-[10px] leading-relaxed font-semibold ${
                  photosCleanFeedback.includes("Erro") || photosCleanFeedback.includes("Atenção") 
                    ? "bg-rose-950/70 border border-rose-900/50 text-rose-355"
                    : "bg-emerald-950/40 border border-emerald-800/50 text-emerald-300"
                }`}>
                  {photosCleanFeedback}
                </div>
              )}
            </div>

            {/* Hint Box */}
            <div className="p-3 bg-slate-850 rounded-xl border border-slate-755/50 text-[10px] text-slate-400 flex gap-2">
              <span className="text-amber-400 font-bold shrink-0">Dica:</span>
              <span>
                Caso queira guardar as fotos e backups em locais específicos, acesse a pasta no seu Google Drive, copie o ID ou link da barra de navegação e preencha acima. Caso deixe em branco, os arquivos carregarão por padrão na raiz do seu Drive.
              </span>
            </div>

            {/* Foot actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-750 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
              >
                Voltar
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-500/10 transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Salvar Destinos</span>
              </button>
            </div>
          </form>
        ) : (
          /* Confirmation slide */
          <div className="p-6 space-y-6 text-center">
            <div className="p-3.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-full w-fit mx-auto mb-2 animate-pulse">
              <AlertTriangle className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-bold text-white">Confirmar Alterações de Destinos?</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                Você está prestes a modificar o local onde o programa salva a planilha principal, as fotografias e os relatórios de backup. 
              </p>
            </div>

            <div className="p-4 bg-slate-850 rounded-xl border border-slate-755 text-left text-xs text-slate-350 space-y-2 max-w-md mx-auto">
              <div>
                <strong>Caminho Planilha:</strong>{" "}
                <span className="font-mono text-[10.5px] text-slate-400 leading-none break-all block mt-0.5">
                  {extractSpreadsheetId(spreadsheetId) || "Nenhuma / Será resetada"}
                </span>
              </div>
              <div className="border-t border-slate-700/50 pt-2">
                <strong>Pasta de Fotos:</strong>{" "}
                <span className="font-mono text-[10.5px] text-slate-400 leading-none break-all block mt-0.5">
                  {extractFolderId(photoFolderId) || "Raiz do Google Drive (Padrão)"}
                </span>
              </div>
              <div className="border-t border-slate-700/50 pt-2">
                <strong>Pasta de Backup:</strong>{" "}
                <span className="font-mono text-[10.5px] text-slate-400 leading-none break-all block mt-0.5">
                  {extractFolderId(backupFolderId) || "Raiz do Google Drive (Padrão)"}
                </span>
              </div>
              <div className="border-t border-slate-700/50 pt-2">
                <strong>Inatividade (Logout):</strong>{" "}
                <span className="font-mono text-[10.5px] text-slate-400 leading-none break-all block mt-0.5">
                  {idleTimeout === 0 ? "Desativado (Sempre Conectado)" : `${idleTimeout} min`}
                </span>
              </div>
            </div>

            <p className="text-[10px] text-rose-400">
              * Nota: Se alterou a planilha corrente, o app atualizará os arquivos na próxima sincronização.
            </p>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="px-4 py-2 border border-slate-700 hover:border-slate-500 text-slate-300 rounded-xl text-xs font-semibold cursor-pointer hover:bg-slate-750 transition-colors"
              >
                Voltar e Editar
              </button>
              <button
                type="button"
                onClick={handleConfirmSave}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-500/10 transition-colors"
              >
                <Check className="w-3.5 h-3.5 font-extrabold" />
                <span>Confirmar e Salvar</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
