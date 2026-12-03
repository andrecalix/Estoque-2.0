import React, { useState, useEffect } from "react";
import { X, Loader2, AlertTriangle, Cloud, Calendar, Database, Check, Clock, AlertCircle } from "lucide-react";
import { 
  BackupFile, 
  listBackupFiles, 
  downloadBackupFile, 
  createBackupFile, 
  restoreBackupToSheet,
  Material 
} from "../sheetsApi";

interface BackupRestoreModalProps {
  onClose: () => void;
  accessToken: string;
  spreadsheetId: string;
  sheetName: string;
  spreadsheetTitle: string;
  materials: Material[];
  onBackupSuccess: (fileName: string) => void;
  onRestoreSuccess: () => void;
  initialTab?: "CREATE" | "RESTORE";
}

export const BackupRestoreModal: React.FC<BackupRestoreModalProps> = ({
  onClose,
  accessToken,
  spreadsheetId,
  sheetName,
  spreadsheetTitle,
  materials,
  onBackupSuccess,
  onRestoreSuccess,
  initialTab = "CREATE"
}) => {
  const [activeTab, setActiveTab] = useState<"CREATE" | "RESTORE">(initialTab);
  const [backups, setBackups] = useState<BackupFile[]>([]);
  const [isLoadingBackups, setIsLoadingBackups] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Restore selection
  const [selectedBackup, setSelectedBackup] = useState<BackupFile | null>(null);
  const [backupContent, setBackupContent] = useState<any | null>(null);
  const [isLoadingContent, setIsLoadingContent] = useState(false);
  const [showConfirmRestore, setShowConfirmRestore] = useState(false);

  // Load backups when switching to Restore tab
  useEffect(() => {
    if (activeTab === "RESTORE") {
      loadBackupsList();
    }
  }, [activeTab]);

  const loadBackupsList = async () => {
    setIsLoadingBackups(true);
    setErrorMsg(null);
    try {
      const list = await listBackupFiles(accessToken);
      setBackups(list);
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Falha ao obter lista de backups do Google Drive.");
    } finally {
      setIsLoadingBackups(false);
    }
  };

  // Create a new backup
  const handleCreateBackup = async () => {
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      // Structure payload matching Google Sheets columns & configuration metadata
      const backupPayload = {
        backupType: "Estoque Integrado Backup",
        backupDate: new Date().toISOString(),
        originSpreadsheetId: spreadsheetId,
        originSpreadsheetTitle: spreadsheetTitle,
        originSheetName: sheetName,
        materials: materials.map(m => ({
          codigo: m.codigo,
          materia: m.materia,
          estoqueVirtual: m.estoqueVirtual,
          estoqueReal: m.estoqueReal,
          umb: m.umb,
          local: m.local,
          precoUnitario: m.precoUnitario,
          valoresMovimentacao: m.valoresMovimentacao
        }))
      };

      const result = await createBackupFile(accessToken, backupPayload);
      onBackupSuccess(result.name);
      onClose();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(`Erro ao criar backup: ${err.message || "Erro desconhecido"}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Inspect and fetch selected backup details
  const handleSelectBackup = async (file: BackupFile) => {
    setSelectedBackup(file);
    setIsLoadingContent(true);
    setErrorMsg(null);
    try {
      const content = await downloadBackupFile(accessToken, file.id);
      setBackupContent(content);
      setShowConfirmRestore(true);
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Ocorreu um erro ao carregar os dados deste backup.");
      setSelectedBackup(null);
    } finally {
      setIsLoadingContent(false);
    }
  };

  // Commit Restore back into Google Sheet
  const handlePerformRestore = async () => {
    if (!backupContent || !backupContent.materials) {
      setErrorMsg("O arquivo de backup selecionado está incompleto.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      // Overwrite current active spreadsheet
      await restoreBackupToSheet(
        accessToken,
        spreadsheetId,
        sheetName,
        backupContent.materials
      );
      onRestoreSuccess();
      onClose();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(`Erro ao restaurar backup: ${err.message || "Erro de rede"}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Extract clean date from file name or createdTime
  const formatBackupDate = (file: BackupFile) => {
    if (file.createdTime) {
      return new Date(file.createdTime).toLocaleString("pt-BR");
    }
    // Fallback: Parse from title format "estoque_backup_YYYY-MM-DD_HH-MM-SS.json"
    const match = file.name.match(/_(\d{4}-\d{2}-\d{2})_(\d{2}-\d{2}-\d{2})/);
    if (match) {
      const d = match[1];
      const t = match[2].replace(/-/g, ":");
      return `${d.split("-").reverse().join("/")} às ${t}`;
    }
    return "Data desconhecida";
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-800 rounded-2xl w-full max-w-lg border border-slate-700 shadow-2xl relative overflow-hidden flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700 bg-slate-850">
          <div>
            <h3 className="font-extrabold text-white text-sm font-display flex items-center gap-2">
              <Cloud className="w-4 h-4 text-emerald-450" />
              Backup & Restauração
            </h3>
            <p className="text-[10px] text-slate-400 mt-0.5">Pontos de restauração salvos diretamente no seu Google Drive</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 px-2 border border-slate-700 text-slate-400 rounded-lg hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selection */}
        {!showConfirmRestore && (
          <div className="grid grid-cols-2 border-b border-slate-750 bg-slate-900/40 text-xs">
            <button
              onClick={() => setActiveTab("CREATE")}
              className={`py-3 text-center border-b-2 font-bold cursor-pointer transition-all ${
                activeTab === "CREATE"
                  ? "border-emerald-500 text-white bg-slate-800/60"
                  : "border-transparent text-slate-405 hover:text-slate-200"
              }`}
            >
              Criar Backup
            </button>
            <button
              onClick={() => setActiveTab("RESTORE")}
              className={`py-3 text-center border-b-2 font-bold cursor-pointer transition-all ${
                activeTab === "RESTORE"
                  ? "border-emerald-500 text-white bg-slate-800/60"
                  : "border-transparent text-slate-405 hover:text-slate-200"
              }`}
            >
              Restaurar Backup
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-950/50 border border-rose-800 text-rose-250 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* CREATE BACKUP VIEW */}
          {activeTab === "CREATE" && !showConfirmRestore && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-900 border border-slate-700/60 rounded-xl space-y-3">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Database className="w-3.5 h-3.5 text-emerald-450" />
                  Estado Atual para Backup
                </h4>
                <div className="text-xs space-y-1.5 font-mono text-slate-300">
                  <div>Planilha: <span className="text-white font-bold">{spreadsheetTitle}</span></div>
                  <div>Gia de Trabalho: <span className="text-emerald-400 font-bold">{sheetName}</span></div>
                  <div>Registros Ativos: <span className="text-white font-bold">{materials.length} materiais</span></div>
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                Ao clicar em iniciar, o sistema lerá todos os materiais em exibição no programa e os consolidará em um arquivo JSON de backup seguro. Este arquivo será armazenado na raiz ou pasta de arquivos do seu <strong>Google Drive</strong> pessoal.
              </p>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-700/60">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-slate-700 text-slate-350 text-xs font-semibold rounded-xl hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleCreateBackup}
                  disabled={isSubmitting}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg shadow-emerald-500/10"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Gerando Backup...</span>
                    </>
                  ) : (
                    <>
                      <Cloud className="w-4 h-4" />
                      <span>Gerar Backup Agora</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* RESTORE LIST VIEW */}
          {activeTab === "RESTORE" && !showConfirmRestore && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400 leading-relaxed">
                Selecione abaixo um dos backups armazenados anteriormente no seu Google Drive para restaurar o estado completo dos materiais.
              </p>

              {isLoadingBackups ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 text-emerald-400 animate-spin mb-2" />
                  <span className="text-xs text-slate-400">Verificando arquivos no Google Drive...</span>
                </div>
              ) : backups.length === 0 ? (
                <div className="p-6 text-center border-2 border-dashed border-slate-700 rounded-2xl bg-slate-900/20">
                  <Database className="w-10 h-10 text-slate-500 mx-auto mb-2" />
                  <h4 className="text-xs font-bold text-slate-300">Nenhum backup encontrado</h4>
                  <p className="text-[10px] text-slate-500 mt-1">Crie o seu primeiro backup para que ele conste nesta listagem.</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[40vh] overflow-y-auto pr-1">
                  {backups.map(file => (
                    <div 
                      key={file.id} 
                      className="p-3 border border-slate-700 bg-slate-900/60 hover:bg-slate-900/90 rounded-xl flex items-center justify-between gap-3 transition-colors text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-200 truncate font-mono text-[11px]">{file.name}</div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-1 font-semibold">
                          <Clock className="w-3.5 h-3.5 text-emerald-400" />
                          {formatBackupDate(file)}
                        </div>
                      </div>
                      <button
                        onClick={() => handleSelectBackup(file)}
                        disabled={isLoadingContent}
                        className="py-1.5 px-3 bg-slate-800 hover:bg-emerald-600 hover:text-white border border-slate-755 hover:border-emerald-500 rounded-lg text-[10px] font-bold text-emerald-405 cursor-pointer shrink-0 transition-all active:scale-95 flex items-center gap-1"
                      >
                        {isLoadingContent && selectedBackup?.id === file.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          "Selecionar"
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-4 flex items-center justify-between border-t border-slate-700/60 text-[10px] text-slate-500">
                <span>Total de backups detectados: <strong>{backups.length}</strong></span>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-1.5 border border-slate-700 text-slate-400 hover:text-white hover:bg-slate-700/40 rounded-lg transition-all font-bold cursor-pointer"
                >
                  Voltar
                </button>
              </div>
            </div>
          )}

          {/* CONFIRM RESTORE STEP VIEW */}
          {showConfirmRestore && backupContent && (
            <div className="space-y-4">
              <div className="flex flex-col items-center justify-center p-4 bg-amber-950/45 border border-amber-600/30 rounded-2xl text-center">
                <AlertTriangle className="w-8 h-8 text-amber-400 mb-2" />
                <h4 className="font-bold text-amber-200 text-sm font-display">Deseja Prosseguir a Restauração?</h4>
                <p className="text-[10px] text-amber-300 mt-1.5 leading-relaxed max-w-sm">
                  Esta operação é **destrutiva**. Todos os estoques, códigos e registros da planilha de trabalho ativa no momento serão apagados e substituídos pelos salvos no backup.
                </p>
              </div>

              <div className="border border-slate-700 bg-slate-900 rounded-xl overflow-hidden text-xs text-slate-350">
                <div className="bg-slate-850 px-4 py-2.5 text-[10px] font-bold text-slate-350 uppercase tracking-wide border-b border-slate-700/80">
                  Detalhes do Arquivo de Restauro
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span>Nome do Backup:</span>
                    <span className="font-bold text-white font-mono text-[10px]">{selectedBackup?.name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Data do Backup:</span>
                    <span className="font-semibold text-slate-200 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-emerald-450" />
                      {selectedBackup ? formatBackupDate(selectedBackup) : "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Planilha de Origem:</span>
                    <span className="font-semibold text-slate-200">{backupContent.originSpreadsheetTitle || "N/A"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Gia de Trabalho:</span>
                    <span className="font-semibold text-emerald-400">{backupContent.originSheetName || "N/A"}</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-750 pt-2 text-[11px]">
                    <span className="font-bold text-slate-400">Total de Materiais a Gravar:</span>
                    <span className="font-black text-white">{backupContent.materials?.length || 0} itens</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-700/60">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setShowConfirmRestore(false);
                    setBackupContent(null);
                    setSelectedBackup(null);
                  }}
                  className="px-4 py-2 border border-slate-700 text-slate-300 bg-slate-850 hover:bg-slate-750 hover:text-white rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Voltar à Lista
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handlePerformRestore}
                  className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-slate-950 font-black rounded-xl flex items-center gap-1.5 cursor-pointer active:scale-98 transition-all disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                      <span>Substituindo Estoques...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 text-slate-950 stroke-[3px]" />
                      <span>Confirmar e Sobrescrever Planilha</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
