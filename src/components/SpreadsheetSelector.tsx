import React, { useState, useEffect } from "react";
import { SpreadsheetInfo, getRecentSpreadsheets, createStockSpreadsheet } from "../sheetsApi";
import { FileSpreadsheet, Plus, Link, ArrowRight, Loader2, RefreshCw } from "lucide-react";
import { motion } from "motion/react";

interface SpreadsheetSelectorProps {
  accessToken: string;
  onSelect: (spreadsheetId: string, sheetName: string, title: string, url: string) => void;
  onLogout: () => void;
  userName?: string;
  userEmail?: string;
}

export const SpreadsheetSelector: React.FC<SpreadsheetSelectorProps> = ({
  accessToken,
  onSelect,
  onLogout,
  userName,
  userEmail,
}) => {
  const [recentSheets, setRecentSheets] = useState<SpreadsheetInfo[]>([]);
  const [isLoadingRecent, setIsLoadingRecent] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isLinking, setIsLinking] = useState(false);

  const [newTitle, setNewTitle] = useState("Controle de Estoque - Materiais");
  const [sheetUrlOrId, setSheetUrlOrId] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const loadRecent = async () => {
    setIsLoadingRecent(true);
    setErrorMsg("");
    try {
      const files = await getRecentSpreadsheets(accessToken);
      setRecentSheets(files);
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Falha ao carregar planilhas do Google Drive. Tente atualizar.");
    } finally {
      setIsLoadingRecent(false);
    }
  };

  useEffect(() => {
    loadRecent();
  }, [accessToken]);

  // Handle spreadsheet creation
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsCreating(true);
    try {
      const result = await createStockSpreadsheet(accessToken, newTitle.trim());
      onSelect(result.spreadsheetId, result.sheetName, newTitle, result.url);
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao criar planilha.");
    } finally {
      setIsCreating(false);
    }
  };

  // Extract ID from Google Sheets URL
  const extractId = (input: string): string | null => {
    const trimmed = input.trim();
    if (!trimmed) return null;
    if (trimmed.includes("/d/")) {
      const parts = trimmed.split("/d/");
      if (parts[1]) {
        return parts[1].split("/")[0] || null;
      }
    }
    return trimmed;
  };

  // Handle linking spreadsheet by URL/ID
  const handleLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLinking(true);

    const spreadsheetId = extractId(sheetUrlOrId);
    if (!spreadsheetId) {
      setErrorMsg("Formato de URL ou ID de planilha inválido.");
      setIsLinking(false);
      return;
    }

    try {
      // Validate sheet metadata on Google Sheets API first
      const metadataUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=properties(title),sheets(properties(title))`;
      const res = await fetch(metadataUrl, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (!res.ok) {
        throw new Error("Não foi possível acessar esta planilha. Verifique se tem permissão ou se o link está correto.");
      }

      const metadata = await res.json();
      const title = metadata.properties?.title || "Planilha Vinculada";
      const sheetName = metadata.sheets?.[0]?.properties?.title || "Sheet1";
      const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;

      onSelect(spreadsheetId, sheetName, title, url);
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao conectar com a planilha do Google.");
    } finally {
      setIsLinking(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 pb-12">
      {/* Upper Navigation / Profile */}
      <header className="bg-slate-800/60 backdrop-blur-md border-b border-slate-700/50 sticky top-0 z-10 px-4 md:px-8 lg:px-12 py-4">
        <div className="max-w-none w-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="p-2 bg-emerald-500 text-slate-950 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <FileSpreadsheet className="w-5 h-5" />
            </span>
            <h1 className="font-extrabold text-lg tracking-tight select-none text-white font-display">
              Estoque Integrado
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-xs font-semibold text-white leading-none">{userName || "Usuário Google"}</div>
              <div className="text-[10px] text-slate-400 mt-1">{userEmail || ""}</div>
            </div>
            <button
              onClick={onLogout}
              className="text-xs border border-slate-700 bg-slate-850 text-slate-300 px-3 py-1.5 rounded-lg hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="w-full px-4 md:px-8 lg:px-12 mt-10">
        <div className="mb-8">
          <h2 className="text-2xl font-extrabold tracking-tight text-white font-display">Conectar Google Sheet</h2>
          <p className="text-slate-400 text-xs mt-1">
            Escolha uma planilha existente do seu Google Drive ou crie uma nova com os cabeçalhos prontos.
          </p>
        </div>

        {errorMsg && (
          <div className="mb-6 p-4 bg-rose-950/80 border border-rose-800 text-rose-200 rounded-xl text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Dynamic Options Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          
          {/* Left Column: Create or Link */}
          <div className="space-y-6">
            
            {/* Action 1: Create Spreadsheet */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 shadow-xl"
            >
              <div className="flex items-start gap-4 mb-4">
                <span className="p-2.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl">
                  <Plus className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-bold text-white font-display">Nova Planilha</h3>
                  <p className="text-slate-400 text-[11px] mt-0.5 leading-relaxed">
                    Cria uma planilha no seu Google Drive com as colunas formatadas: Codigo, Materia, Estoques reais e virtuais, UMB, Local e Preço Unitário.
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Título da Planilha
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 transition-all text-slate-200"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isCreating}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold cursor-pointer active:scale-[0.98] transition-all disabled:opacity-50 shadow-lg shadow-emerald-500/15"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Gerando e Escrevendo Cabeçalhos...</span>
                    </>
                  ) : (
                    <>
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>Criar Nova Planilha do zero</span>
                    </>
                  )}
                </button>
              </form>
            </motion.div>

            {/* Action 2: Link Existing URL */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 shadow-xl"
            >
              <div className="flex items-start gap-4 mb-4">
                <span className="p-2.5 bg-sky-500/10 text-sky-450 border border-sky-500/20 rounded-xl">
                  <Link className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-bold text-white font-display">Vincular por Link ou ID</h3>
                  <p className="text-slate-400 text-[11px] mt-0.5 leading-relaxed">
                    Se você já tem uma planilha de estoque configurada, cole o link dela abaixo para conectá-la.
                  </p>
                </div>
              </div>

              <form onSubmit={handleLink} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Link de Compartilhamento ou ID
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    value={sheetUrlOrId}
                    onChange={(e) => setSheetUrlOrId(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 transition-all text-slate-200"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLinking}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-slate-700 border border-slate-600 hover:border-slate-500 text-slate-100 rounded-xl text-xs font-semibold hover:bg-slate-650 cursor-pointer active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {isLinking ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Conectando à planilha...</span>
                    </>
                  ) : (
                    <>
                      <span>Conectar Planilha</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </motion.div>

          </div>

          {/* Right Column: Recent Spreadsheets list */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 shadow-xl min-h-[460px] flex flex-col"
          >
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-700/60">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-5 h-5 text-emerald-450" />
                <h3 className="font-bold text-white text-sm font-display">Planilhas Recentes do Google Drive</h3>
              </div>
              <button
                onClick={loadRecent}
                disabled={isLoadingRecent}
                className="p-1 px-2.5 border border-slate-700 bg-slate-850 hover:bg-slate-750 text-slate-200 rounded-lg hover:text-white transition-colors text-[10px] flex items-center gap-1.5 font-medium cursor-pointer"
              >
                {isLoadingRecent ? (
                  <Loader2 className="w-3 h-3 animate-spin text-slate-400" />
                ) : (
                  <RefreshCw className="w-3 h-3" />
                )}
                <span>Atualizar</span>
              </button>
            </div>

            <p className="text-slate-400 text-[11px] mb-4">
              Abaixo estão listadas as suas últimas planilhas de planilhamento abertas ou integradas. Clique para conectar instantaneamente.
            </p>

            {isLoadingRecent ? (
              <div className="flex-1 flex flex-col items-center justify-center py-10">
                <Loader2 className="w-8 h-8 text-emerald-400 animate-spin mb-3" />
                <span className="text-xs text-slate-400 font-mono uppercase tracking-widest">Verificando arquivos do Drive...</span>
              </div>
            ) : recentSheets.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border border-dashed border-slate-700 rounded-xl bg-slate-900/45">
                <FileSpreadsheet className="w-10 h-10 text-slate-600 mb-3" />
                <h4 className="text-xs font-semibold text-slate-400 font-display">Nenhuma planilha encontrada</h4>
                <p className="text-slate-500 text-[10px] mt-1 pr-4 pl-4">
                  Não encontramos planilhas recentes no seu Drive. Crie uma nova acima para iniciar!
                </p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto max-h-[340px] space-y-2.5 pr-1">
                {recentSheets.map((sheet) => (
                  <button
                    key={sheet.id}
                    onClick={() => {
                      setIsLoadingRecent(true);
                      fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheet.id}?fields=sheets(properties(title))`, {
                        headers: { Authorization: `Bearer ${accessToken}` },
                      })
                        .then((res) => {
                          if (!res.ok) throw new Error();
                          return res.json();
                        })
                        .then((data) => {
                          const tabName = data.sheets?.[0]?.properties?.title || "Sheet1";
                          onSelect(sheet.id, tabName, sheet.name, sheet.webViewLink || `https://docs.google.com/spreadsheets/d/${sheet.id}`);
                        })
                        .catch(() => {
                          onSelect(sheet.id, "Sheet1", sheet.name, sheet.webViewLink || `https://docs.google.com/spreadsheets/d/${sheet.id}`);
                        })
                        .finally(() => {
                          setIsLoadingRecent(false);
                        });
                    }}
                    className="w-full text-left p-3.5 border border-slate-700/80 bg-slate-850/30 hover:border-emerald-500 hover:bg-slate-850 rounded-xl transition-all flex items-center justify-between group cursor-pointer"
                  >
                    <div className="flex items-center gap-3 pr-4 overflow-hidden">
                      <span className="p-2 bg-slate-950 text-emerald-450 rounded-lg group-hover:bg-slate-900 transition-colors">
                        <FileSpreadsheet className="w-4 h-4" />
                      </span>
                      <div className="overflow-hidden">
                        <div className="text-xs font-semibold text-slate-200 group-hover:text-white truncate">{sheet.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5 truncate">{sheet.id}</div>
                      </div>
                    </div>
                    <span className="p-1.5 border border-slate-700 bg-slate-900 rounded-lg text-slate-400 group-hover:bg-emerald-500 group-hover:text-slate-950 group-hover:border-emerald-500 transition-all shrink-0">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </motion.div>

        </div>
      </main>
    </div>
  );
};
