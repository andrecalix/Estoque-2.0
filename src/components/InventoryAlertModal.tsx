import React, { useState } from "react";
import { X, ClipboardCheck, CalendarClock, AlertTriangle, ShieldCheck, MapPin, Layers, Coins, CornerDownRight } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Material, formatNumber, formatCurrency } from "../sheetsApi";

// Date Parser helper for robust parsing of colunaM
export const parseMaterialDate = (dateStr: string | number | undefined): Date | null => {
  if (!dateStr) return null;
  let str = String(dateStr).trim();
  if (str.startsWith("'")) {
    str = str.substring(1);
  }
  if (!str || str === "-") return null;

  // 1. Google Sheets serial number
  const num = Number(str);
  if (!isNaN(num) && num > 30000 && num < 60000) {
    const msSinceEpoch = Math.round((num - 25569) * 86400 * 1000);
    const date = new Date(msSinceEpoch);
    if (!isNaN(date.getTime())) return date;
  }

  // 2. ISO string or similar containing T
  if (str.includes("T")) {
    const d = new Date(str);
    if (!isNaN(d.getTime())) return d;
  }

  // 3. String with slash dd/mm/yyyy hh:mm:ss
  if (str.includes("/")) {
    const parts = str.split(" ");
    const dateParts = parts[0].split("/");
    if (dateParts.length === 3) {
      const day = parseInt(dateParts[0], 10);
      const month = parseInt(dateParts[1], 10) - 1; // 0-indexed
      const year = parseInt(dateParts[2], 10);
      let hour = 9, minute = 0, second = 0;
      if (parts[1]) {
        const timeParts = parts[1].split(":");
        if (timeParts.length >= 2) {
          hour = parseInt(timeParts[0], 10);
          minute = parseInt(timeParts[1], 10);
          if (timeParts[2]) second = parseInt(timeParts[2], 10);
        }
      }
      const d = new Date(year, month, day, hour, minute, second);
      if (!isNaN(d.getTime())) return d;
    }
  }

  // 4. String with dash yyyy-mm-dd hh:mm:ss or dd-mm-yyyy hh:mm:ss
  if (str.includes("-")) {
    const parts = str.split(" ");
    const dateParts = parts[0].split("-");
    if (dateParts.length === 3) {
      let year = parseInt(dateParts[0], 10);
      let month = parseInt(dateParts[1], 10) - 1;
      let day = parseInt(dateParts[2], 10);
      if (dateParts[0].length !== 4) {
        day = parseInt(dateParts[0], 10);
        year = parseInt(dateParts[2], 10);
      }
      let hour = 9, minute = 0, second = 0;
      if (parts[1]) {
        const timeParts = parts[1].split(":");
        if (timeParts.length >= 2) {
          hour = parseInt(timeParts[0], 10);
          minute = parseInt(timeParts[1], 10);
          if (timeParts[2]) second = parseInt(timeParts[2], 10);
        }
      }
      const d = new Date(year, month, day, hour, minute, second);
      if (!isNaN(d.getTime())) return d;
    }
  }

  // 5. Fallback standard Date parsing
  const d = new Date(str);
  if (!isNaN(d.getTime())) return d;

  return null;
};

// Helper to check if item is past due
export const isMaterialPastDue = (item: Material, thresholdDays: number): { isPast: boolean; daysElapsed: number; lastDateStr: string } => {
  if (!item.colunaM) {
    return { isPast: false, daysElapsed: 0, lastDateStr: "" };
  }
  const lastDate = parseMaterialDate(item.colunaM);
  if (!lastDate) {
    return { isPast: false, daysElapsed: 0, lastDateStr: "" };
  }

  const today = new Date();
  const diffTime = today.getTime() - lastDate.getTime();
  const daysElapsed = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  const formattedDate = lastDate.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });

  return {
    isPast: daysElapsed >= thresholdDays,
    daysElapsed,
    lastDateStr: formattedDate
  };
};

interface InventoryAlertModalProps {
  materials: Material[];
  onClose: () => void;
  onConfirmInventory: (material: Material) => Promise<void>;
  onMoveMaterial?: (material: Material) => void;
}

export const InventoryAlertModal: React.FC<InventoryAlertModalProps> = ({
  materials,
  onClose,
  onConfirmInventory,
  onMoveMaterial
}) => {
  const thresholdDays = parseInt(localStorage.getItem("estoque_inventory_days") || "7", 10);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Track edited values for each material
  const [editedStocks, setEditedStocks] = useState<Record<string, { estoqueVirtual: number; estoqueReal: number }>>({});

  // Filter materials that are outdated
  const outdatedMaterials = materials
    .map(m => {
      const check = isMaterialPastDue(m, thresholdDays);
      return { material: m, ...check };
    })
    .filter(item => item.isPast)
    .sort((a, b) => b.daysElapsed - a.daysElapsed);

  const handleStockChange = (id: string, field: "estoqueVirtual" | "estoqueReal", value: string, fallbackMaterial: Material) => {
    const numVal = parseFloat(value) || 0;
    setEditedStocks(prev => {
      const current = prev[id] || {
        estoqueVirtual: fallbackMaterial.estoqueVirtual,
        estoqueReal: fallbackMaterial.estoqueReal
      };
      return {
        ...prev,
        [id]: {
          ...current,
          [field]: numVal
        }
      };
    });
  };

  const handleQuickConfirm = async (item: Material) => {
    setUpdatingId(item.id);
    try {
      const edited = editedStocks[item.id];
      const updatedItem: Material = {
        ...item,
        estoqueVirtual: edited !== undefined ? edited.estoqueVirtual : item.estoqueVirtual,
        estoqueReal: edited !== undefined ? edited.estoqueReal : item.estoqueReal,
      };
      await onConfirmInventory(updatedItem);
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-[110] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-slate-900 border border-amber-500/35 rounded-2xl w-full max-w-2xl shadow-[0_0_50px_rgba(245,158,11,0.15)] relative overflow-hidden flex flex-col max-h-[85vh]"
        id="inventory_alert_card"
      >
        {/* Warning accent top bar */}
        <div className="h-1.5 w-full bg-amber-500 animate-pulse" />

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 text-amber-500 rounded-xl animate-bounce">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-white text-base font-display flex items-center gap-2">
                Aviso de Inventário Excedido
                <span className="bg-amber-500/20 text-amber-400 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border border-amber-500/30">
                  {outdatedMaterials.length} item(ns)
                </span>
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wider font-semibold">
                Contagem física pendente há mais de {thresholdDays} dias
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 px-2 border border-slate-800 text-slate-400 rounded-lg hover:bg-slate-800 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Info banner */}
        <div className="bg-amber-950/30 border-b border-amber-500/15 py-3 px-6 text-[11px] text-amber-250 leading-relaxed text-justify flex gap-2.5">
          <span className="text-amber-400 font-bold shrink-0 uppercase tracking-wider">Atenção:</span>
          <span>
            Os materiais abaixo foram atualizados pela última vez há mais tempo do que o programado. Para garantir a integridade das informações e evitar desvios ou faltas físicas, realize a contagem do estoque físico e atualize o sistema.
          </span>
        </div>

        {/* List of items */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {outdatedMaterials.length === 0 ? (
            <div className="py-12 text-center flex flex-col items-center justify-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-white text-sm">Excelente! Estoque em Dia</h4>
              <p className="text-slate-400 text-xs max-w-sm mx-auto leading-relaxed">
                Nenhum item possui contagem de inventário com atraso superior a {thresholdDays} dias.
              </p>
            </div>
          ) : (
            outdatedMaterials.map(({ material, daysElapsed, lastDateStr }) => {
              const currentVirtual = editedStocks[material.id]?.estoqueVirtual ?? material.estoqueVirtual;
              const currentReal = editedStocks[material.id]?.estoqueReal ?? material.estoqueReal;

              return (
                <div
                  key={material.id}
                  className="bg-slate-950/40 hover:bg-slate-950/70 border border-slate-800 hover:border-amber-500/20 rounded-xl p-4 transition-all flex flex-col gap-4 group"
                >
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="bg-slate-900 border border-slate-750 px-2 py-0.5 rounded font-black font-mono text-[11px] text-emerald-400">
                          {material.codigo}
                        </span>
                        <h4 className="font-extrabold text-slate-100 text-xs truncate max-w-[280px]" title={material.materia}>
                          {material.materia}
                        </h4>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-1 gap-x-4 text-[10px] text-slate-400 font-medium">
                        {material.local && (
                          <span className="flex items-center gap-1 col-span-2 sm:col-span-1 truncate">
                            <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                            <span className="truncate">Local: <strong className="text-slate-300">{material.local}</strong></span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-[10px] text-rose-400 font-semibold bg-rose-950/20 w-fit px-2 py-0.5 rounded border border-rose-900/20">
                        <CalendarClock className="w-3 h-3" />
                        <span>Última Contagem: {lastDateStr} ({daysElapsed} dias atrás)</span>
                      </div>
                    </div>

                    <div className="flex sm:flex-col lg:flex-row items-stretch sm:items-end justify-end gap-2 shrink-0">
                      {onMoveMaterial && (
                        <button
                          onClick={() => onMoveMaterial(material)}
                          className="px-3 py-1.5 border border-slate-700 hover:border-emerald-550 hover:bg-slate-800 text-slate-300 hover:text-emerald-400 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer transition-all active:scale-95"
                        >
                          <CornerDownRight className="w-3.5 h-3.5" />
                          <span>Movimentar</span>
                        </button>
                      )}
                      <button
                        onClick={() => handleQuickConfirm(material)}
                        disabled={updatingId !== null}
                        className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 text-slate-950 disabled:text-slate-500 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 shadow-md shadow-amber-500/10"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        <span>{updatingId === material.id ? "Salvando..." : "Confirmar Contagem"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Quantity Editing Section */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-900/40 rounded-lg border border-slate-800/80">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-slate-500" />
                        Quantidade Virtual ({material.umb || "Un"})
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={currentVirtual}
                        onChange={(e) => handleStockChange(material.id, "estoqueVirtual", e.target.value, material)}
                        className="w-full text-xs px-2.5 py-1.5 bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:border-amber-500 font-mono text-slate-200"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider flex items-center gap-1">
                        <Coins className="w-3.5 h-3.5 text-emerald-550" />
                        Quantidade Real ({material.umb || "Un"})
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={currentReal}
                        onChange={(e) => handleStockChange(material.id, "estoqueReal", e.target.value, material)}
                        className="w-full text-xs px-2.5 py-1.5 bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:border-emerald-500 font-mono text-emerald-450 font-bold"
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/35 flex items-center justify-between">
          <div className="text-[9px] text-slate-450 font-mono uppercase tracking-widest hidden sm:block">
            Estoque Integrado • Contagem Periódica
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer text-center"
            >
              Fechar Alerta
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
