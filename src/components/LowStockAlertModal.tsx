import React from "react";
import { X, AlertTriangle, ShieldCheck, MapPin, Layers, Coins, ShoppingCart, Clock } from "lucide-react";
import { motion } from "motion/react";
import { Material, Reservation, formatNumber, formatCurrency } from "../sheetsApi";

interface LowStockAlertModalProps {
  materials: Material[];
  reservations?: Reservation[];
  thresholdEquipments: number;
  onClose: () => void;
  onReserveClick?: (material: Material) => void;
}

export const getPendingPurchaseQty = (material: Material, reservations: Reservation[] = []): number => {
  if (!reservations || reservations.length === 0 || !material.codigo) return 0;
  const matCode = String(material.codigo).trim().toLowerCase();

  return reservations
    .filter((r) => {
      const rCode = String(r.materialCodigo || "").trim().toLowerCase();
      const isSameMaterial = rCode === matCode;
      const isPending = r.status !== "Chegou";
      return isSameMaterial && isPending;
    })
    .reduce((acc, r) => acc + (Number(r.quantidade) || 0), 0);
};

export const getOtherDepositsStock = (material: Material, allMaterials: Material[] = []): number => {
  if (!allMaterials || allMaterials.length === 0 || !material.codigo) return 0;
  const matCode = String(material.codigo).trim().toLowerCase();

  return allMaterials
    .filter((m) => {
      const isSameCode = String(m.codigo || "").trim().toLowerCase() === matCode;
      const isDifferentRow = m !== material && m.id !== material.id;
      return isSameCode && isDifferentRow;
    })
    .reduce((acc, m) => acc + (Number(m.estoqueReal) || 0), 0);
};

export const getQtePerEquip = (material: Material): number => {
  // Read "Peças por Equipamento" from Coluna Q (or colunaQValue)
  const qStr = material.colunaQValue || material.colunaQ;
  if (qStr && qStr.trim() !== "") {
    const cleaned = String(qStr).replace(/\./g, "").replace(",", ".");
    const val = parseFloat(cleaned);
    if (!isNaN(val) && val >= 0) {
      return val;
    }
  }

  // Fallback to Coluna R if Coluna Q is empty
  const rStr = material.colunaRValue || material.colunaR;
  if (rStr && rStr.trim() !== "") {
    const cleaned = String(rStr).replace(/\./g, "").replace(",", ".");
    const val = parseFloat(cleaned);
    if (!isNaN(val) && val >= 0) {
      return val;
    }
  }

  return 0;
};

export const getEquipMontaveis = (material: Material): number => {
  const qtePerEquip = getQtePerEquip(material);

  // Check if Coluna R has pre-calculated Equipamentos Montáveis
  const rStr = material.colunaRValue || material.colunaR;
  if (rStr && rStr.trim() !== "") {
    const cleaned = String(rStr).replace(/\./g, "").replace(",", ".");
    const val = parseFloat(cleaned);
    if (!isNaN(val) && val >= 0) {
      return val;
    }
  }

  // Fallback: calculate dynamically as estoqueReal / unitConsumption
  if (qtePerEquip > 0) {
    return material.estoqueReal / qtePerEquip;
  }

  return 0;
};

export const getLowStockThreshold = (material: Material, equipments: number): number => {
  const qtePerEquip = getQtePerEquip(material);
  if (qtePerEquip <= 0) return 0;
  return qtePerEquip * equipments;
};

export const isMaterialLowStock = (
  material: Material,
  equipments: number,
  reservations: Reservation[] = [],
  allMaterials: Material[] = []
): boolean => {
  const qtePerEquip = getQtePerEquip(material);
  
  // If unit consumption is 0 or less, material is not used for equipment assembly
  if (qtePerEquip <= 0) {
    return false;
  }

  const neededQty = getLowStockThreshold(material, equipments);
  const pendingQty = getPendingPurchaseQty(material, reservations);
  const otherDepositsStock = getOtherDepositsStock(material, allMaterials);
  const effectiveStock = (material.estoqueReal || 0) + otherDepositsStock + pendingQty;

  return effectiveStock < neededQty;
};

export const LowStockAlertModal: React.FC<LowStockAlertModalProps> = ({
  materials,
  reservations = [],
  thresholdEquipments,
  onClose,
  onReserveClick,
}) => {
  // Filter materials below the threshold considering stock in other deposits and pending purchases/reservations
  const rawLowStockItems = materials.filter((m) =>
    isMaterialLowStock(m, thresholdEquipments, reservations, materials)
  );

  // Deduplicate by material code if codigo is present so user sees 1 purchase suggestion entry per material code
  const lowStockItems = rawLowStockItems.filter((item, index, self) => {
    if (!item.codigo) return true;
    const matCode = String(item.codigo).trim().toLowerCase();
    return self.findIndex((m) => String(m.codigo || "").trim().toLowerCase() === matCode) === index;
  });

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="bg-slate-900 border border-rose-500/30 rounded-3xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden text-slate-100"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-950/40 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="p-2 bg-rose-500/15 border border-rose-500/20 text-rose-400 rounded-xl flex items-center justify-center animate-pulse">
              <AlertTriangle className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-extrabold text-base tracking-tight text-white font-display">
                Alerta de Estoque Baixo
              </h3>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold mt-0.5">
                Emitir Compra de Materiais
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
        <div className="bg-rose-950/20 border-b border-rose-500/10 py-3 px-6 text-[11px] text-rose-200 leading-relaxed text-justify flex gap-2.5">
          <span className="text-rose-400 font-bold shrink-0 uppercase tracking-wider">Aviso:</span>
          <span>
            Os materiais listados abaixo estão com necessidade de compra para a produção de <strong>{thresholdEquipments} equipamentos</strong> (baseado nas Peças por Equipamento da <strong>Coluna Q</strong> x QTE. EQUIP. MÊS), já considerando o estoque em outros depósitos e ordens de compra/reservas pendentes. Materiais cujos estoques e pedidos pendentes já cobrem a necessidade foram automaticamente removidos deste alerta.
          </span>
        </div>

        {/* List of items */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {lowStockItems.length === 0 ? (
            <div className="py-12 text-center flex flex-col items-center justify-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-white text-sm">Tudo Sob Controle!</h4>
              <p className="text-slate-400 text-xs max-w-sm mx-auto leading-relaxed">
                Nenhum material necessita de nova ordem de compra para {thresholdEquipments} equipamentos. Todos os estoques locais, em outros depósitos e compras pendentes já suprem a necessidade.
              </p>
            </div>
          ) : (
            lowStockItems.map((material) => {
              const qtePerEquip = getQtePerEquip(material);
              const otherDepositsStock = getOtherDepositsStock(material, materials);
              const totalRealStock = (material.estoqueReal || 0) + otherDepositsStock;
              const equipMontaveis = getEquipMontaveis(material);
              const neededQty = getLowStockThreshold(material, thresholdEquipments);
              const pendingQty = getPendingPurchaseQty(material, reservations);
              const effectiveStock = totalRealStock + pendingQty;
              const suggestedPurchase = Math.max(0, neededQty - effectiveStock);
              const totalPrice = suggestedPurchase * (material.precoUnitario || 0);

              return (
                <div
                  key={material.id}
                  className="bg-slate-950/40 hover:bg-slate-950/70 border border-slate-800/80 hover:border-rose-500/20 rounded-xl p-4 transition-all flex flex-col gap-4"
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
                          <span className="flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                            <span className="truncate">Local: <strong className="text-slate-300">{material.local}</strong></span>
                          </span>
                        )}
                        {material.umb && (
                          <span className="flex items-center gap-1 truncate">
                            <Layers className="w-3 h-3 text-slate-500 shrink-0" />
                            <span className="truncate">Unidade: <strong className="text-slate-300">{material.umb}</strong></span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-[10px] text-rose-400 font-semibold bg-rose-950/10 w-fit px-2 py-0.5 rounded border border-rose-900/10">
                        <Coins className="w-3 h-3 text-rose-400" />
                        <span>Preço Unitário: {formatCurrency(material.precoUnitario)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      {onReserveClick && (
                        <button
                          onClick={() => {
                            onClose();
                            onReserveClick(material);
                          }}
                          className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 shadow-md shadow-rose-600/10"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          <span>Emitir Compra</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Quantity and Threshold comparative */}
                  <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5 p-3 bg-slate-900/60 rounded-xl border border-slate-800">
                    <div className="space-y-0.5">
                      <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Estoque Local</span>
                      <span className="text-sm font-bold font-mono text-slate-300">
                        {formatNumber(material.estoqueReal)} {material.umb || "un"}
                      </span>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Outros Depósitos</span>
                      <span className="text-sm font-bold font-mono text-amber-400">
                        {formatNumber(otherDepositsStock)} {material.umb || "un"}
                      </span>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Peças p/ Eqp. (Col. Q)</span>
                      <span className="text-sm font-bold font-mono text-slate-300">
                        {formatNumber(qtePerEquip)} {material.umb || "un"}
                      </span>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-[9px] text-indigo-400 uppercase tracking-wider block font-bold flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" /> Em Pedido / Reserva
                      </span>
                      <span className="text-sm font-bold font-mono text-indigo-400">
                        {formatNumber(pendingQty)} {material.umb || "un"}
                      </span>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-[9px] text-rose-400 uppercase tracking-wider block font-bold">Equip. Montáveis</span>
                      <span className="text-sm font-bold font-mono text-rose-400">
                        {formatNumber(equipMontaveis)} eqp
                      </span>
                    </div>
                    <div className="space-y-0.5 col-span-2 md:col-span-1">
                      <span className="text-[9px] text-emerald-400 uppercase tracking-wider block font-bold">Ref. QTE. EQUIP. MÊS</span>
                      <span className="text-sm font-bold font-mono text-emerald-400">
                        {thresholdEquipments} eqp
                      </span>
                    </div>
                  </div>

                  {/* Suggestion of how much to buy */}
                  {suggestedPurchase > 0 && (
                    <div className="flex flex-col gap-3 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2.5 border-b border-emerald-500/10">
                        <div className="flex items-center gap-2 text-emerald-400 text-[11px] font-bold uppercase tracking-wider">
                          <ShoppingCart className="w-4 h-4 shrink-0 animate-bounce text-emerald-400" />
                          <span>Sugestão de Compra Complementar ({thresholdEquipments} Eqp/Mês)</span>
                        </div>
                        <div className="flex flex-col sm:items-end font-mono">
                          <span className="text-base font-black text-emerald-400">
                            + {formatNumber(suggestedPurchase)} {material.umb || "un"}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] text-slate-400">
                        <div className="space-y-1">
                          <div>
                            <span className="text-slate-400">Necessidade Total:</span>{" "}
                            <strong className="text-slate-200 font-mono font-bold">
                              {formatNumber(neededQty)} {material.umb || "un"}
                            </strong>
                            <span className="text-slate-500 block text-[9px] mt-0.5">
                              Calculado como {formatNumber(qtePerEquip)} peças/eqp (Col. Q) x {thresholdEquipments} QTE. EQUIP. MÊS
                            </span>
                          </div>
                          {otherDepositsStock > 0 && (
                            <div className="text-amber-300 font-medium">
                              Considerado {formatNumber(otherDepositsStock)} {material.umb || "un"} disponíveis em outros depósitos.
                            </div>
                          )}
                          {pendingQty > 0 && (
                            <div className="text-indigo-300 font-medium">
                              Descontado {formatNumber(pendingQty)} {material.umb || "un"} já em Ordem de Compra/Reserva Pendente.
                            </div>
                          )}
                        </div>
                        <div className="space-y-1 sm:text-right">
                          <div>
                            <span className="text-slate-400">Déficit Líquido de Compra:</span>{" "}
                            <strong className="text-rose-400 font-mono font-bold">
                              {formatNumber(suggestedPurchase)} {material.umb || "un"}
                            </strong>
                          </div>
                          {material.precoUnitario > 0 && (
                            <div className="text-[9px] text-slate-400 uppercase font-black tracking-widest mt-0.5">
                              Custo Estimado:{" "}
                              <span className="text-emerald-400 text-xs font-mono font-bold">
                                {formatCurrency(totalPrice)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/35 flex items-center justify-between">
          <div className="text-[9px] text-slate-450 font-mono uppercase tracking-widest hidden sm:block">
            Estoque Integrado • Gestão Inteligente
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

