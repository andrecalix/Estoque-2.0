import React, { useState, useRef, useEffect, useMemo, useCallback, useDeferredValue } from "react";
import { jsPDF } from "jspdf";
import { Material, Reservation, formatNumber, formatCurrency, extractDrivePhotoUrl } from "../sheetsApi";
import { Search, Plus, MapPin, BadgeAlert, Coins, RefreshCw, FileText, ArrowRightLeft, Edit3, Trash2, Copy, CalendarClock, Camera, Image as ImageIcon, X, SlidersHorizontal, Loader2, FileDown, Wrench, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { MaterialPhoto, extractFileId } from "./MaterialPhoto";
import { isMaterialLowStock } from "./LowStockAlertModal";

const formatDateTimeBR = (dateStr: string | number | undefined): string => {
  const getFallbackDateTime = (): string => {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, "0");
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const year = now.getFullYear();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const seconds = String(now.getSeconds()).padStart(2, "0");
    return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
  };

  if (!dateStr) {
    return getFallbackDateTime();
  }
  let str = String(dateStr).trim();
  if (str.startsWith("'")) {
    str = str.substring(1);
  }
  if (!str || str === "-") {
    return getFallbackDateTime();
  }

  const num = Number(str);
  if (!isNaN(num) && num > 30000 && num < 60000) {
    const msSinceEpoch = Math.round((num - 25569) * 86400 * 1000);
    const date = new Date(msSinceEpoch);
    if (!isNaN(date.getTime())) {
      const day = String(date.getDate()).padStart(2, "0");
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const year = date.getFullYear();
      let hours = String(date.getHours()).padStart(2, "0");
      let minutes = String(date.getMinutes()).padStart(2, "0");
      let seconds = String(date.getSeconds()).padStart(2, "0");
      if (hours === "00" && minutes === "00" && seconds === "00") {
        hours = "09";
        minutes = "00";
        seconds = "00";
      }
      return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
    }
  }

  // If it's formatted like dd/mm/yyyy but missing time
  if (str.includes("/")) {
    if (!str.includes(":")) {
      return `${str} 09:00:00`;
    }
    return str;
  }

  if (str.includes("T")) {
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      const hours = String(d.getHours()).padStart(2, "0");
      const minutes = String(d.getMinutes()).padStart(2, "0");
      const seconds = String(d.getSeconds()).padStart(2, "0");
      return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
    }
  }

  if (str.includes("-")) {
    const parts = str.split(" ");
    const dateParts = parts[0].split("-");
    if (dateParts.length === 3) {
      const year = dateParts[0].length === 4 ? dateParts[0] : dateParts[2];
      const month = dateParts[1];
      const day = dateParts[0].length === 4 ? dateParts[2] : dateParts[0];
      const timePart = parts[1] || "09:00:00";
      return `${day}/${month}/${year} ${timePart}`;
    }
  }

  // Fallback if formatting is completely unknown but not empty
  if (str.length >= 8) {
    return str;
  }

  return getFallbackDateTime();
};

interface MaterialTableProps {
  materials: Material[];
  reservations?: Reservation[];
  accessToken: string;
  onAddMaterialClick: () => void;
  onTransactionClick: (material: Material) => void;
  onEditClick: (material: Material) => void;
  onReserveClick: (material: Material) => void;
  onPhotoClick: (material: Material) => void;
  onRefreshClick: () => void;
  onOpenTechnicalArea?: () => void;
  isRefreshing: boolean;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
}

export const MaterialTable: React.FC<MaterialTableProps> = ({
  materials,
  reservations = [],
  accessToken,
  onAddMaterialClick,
  onTransactionClick,
  onEditClick,
  onReserveClick,
  onPhotoClick,
  onRefreshClick,
  onOpenTechnicalArea,
  isRefreshing,
  spreadsheetTitle,
  spreadsheetUrl
}) => {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(() => {
    const saved = localStorage.getItem("estoque_page_size");
    return saved ? parseInt(saved, 10) : 30;
  });
  const [filterDiscrepancy, setFilterDiscrepancy] = useState(false);
  const [filterLowStock, setFilterLowStock] = useState(false);
  const [lowStockEquipments, setLowStockEquipments] = useState<number>(() => {
    const savedEq = localStorage.getItem("estoque_alerta_baixo_equipamentos");
    if (savedEq) return parseInt(savedEq, 10);
    const savedDays = localStorage.getItem("estoque_alerta_baixo_dias");
    return savedDays ? parseInt(savedDays, 10) : 30;
  });
  const [copiedCodes, setCopiedCodes] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<{ viewLink: string; rawSrc: string; name: string; formula: string } | null>(null);

  useEffect(() => {
    localStorage.setItem("estoque_page_size", String(pageSize));
  }, [pageSize]);

  useEffect(() => {
    localStorage.setItem("estoque_alerta_baixo_equipamentos", String(lowStockEquipments));
    localStorage.setItem("estoque_alerta_baixo_dias", String(lowStockEquipments));
  }, [lowStockEquipments]);

  // Filter Dropdown States
  const [selectedResponsavel, setSelectedResponsavel] = useState("");
  const [selectedCentro, setSelectedCentro] = useState("");
  const [selectedDeposito, setSelectedDeposito] = useState("");
  const [selectedUMB, setSelectedUMB] = useState("");
  const [selectedLocal, setSelectedLocal] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  // Reset to page 1 whenever any filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [deferredSearch, filterDiscrepancy, filterLowStock, selectedResponsavel, selectedCentro, selectedDeposito, selectedLocal, selectedUMB]);

  // PDF selection and generation states
  const [selectedMaterialIds, setSelectedMaterialIds] = useState<Set<string>>(new Set());
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Column Visibility States
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>(() => {
    const saved = localStorage.getItem("estoque_colunas_visiveis");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          return {
            movimentar: true, // Default to true if not present in saved state
            ...parsed
          };
        }
      } catch (e) {
        // Fallback
      }
    }
    return {
      reg: true,
      foto: true,
      codigo: true,
      descricao: true,
      estVirtual: true,
      estReal: true,
      ultAtualizacao: true,
      comparativo: true,
      estRealCopia: true,
      umb: true,
      local: true,
      responsavel: true,
      centro: true,
      deposito: true,
      equipMontaveis: true,
      precoUnit: true,
      valoresMov: true,
      movimentar: true,
      acoes: true
    };
  });

  const [showColumnToggle, setShowColumnToggle] = useState(false);
  const columnToggleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem("estoque_colunas_visiveis", JSON.stringify(visibleColumns));
  }, [visibleColumns]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (columnToggleRef.current && !columnToggleRef.current.contains(event.target as Node)) {
        setShowColumnToggle(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const columnsConfig = useMemo(() => {
    const firstItem = materials[0];
    return [
      { id: "reg", label: "Reg" },
      { id: "foto", label: "Foto" },
      { id: "codigo", label: "Código" },
      { id: "descricao", label: "Descrição do Material" },
      { id: "estVirtual", label: "Est. Virtual" },
      { id: "estReal", label: "Est. Real" },
      { id: "ultAtualizacao", label: "Últ. Atualização" },
      { id: "comparativo", label: "Comparativo C x N (P)" },
      { id: "estRealCopia", label: "Est. Real Cópia (N)" },
      { id: "umb", label: "UMB" },
      { id: "local", label: "Local" },
      { id: "responsavel", label: firstItem?.headerL || "Responsável" },
      { id: "centro", label: firstItem?.headerI || "Centro" },
      { id: "deposito", label: firstItem?.headerJ || "Depósito" },
      { id: "equipMontaveis", label: firstItem?.headerR || "Equip. Montáveis" },
      { id: "precoUnit", label: "Preço Unit." },
      { id: "valoresMov", label: "Valores em Movimentação" },
      { id: "movimentar", label: "Movimentar" },
      { id: "acoes", label: "Ações" }
    ];
  }, [materials]);

  const toggleSelectMaterial = useCallback((id: string) => {
    setSelectedMaterialIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  // Helper function to fetch image and convert to base64
  const fetchImageBase64 = async (photoFormula: string | undefined, token: string): Promise<string | null> => {
    if (!photoFormula) return null;
    const parsed = extractDrivePhotoUrl(photoFormula);
    const fileId = parsed ? (extractFileId(parsed.rawSrc) || extractFileId(parsed.viewLink)) : null;
    if (!fileId) return null;

    const tryFetch = async (url: string, headers: HeadersInit): Promise<string> => {
      const res = await fetch(url, { headers });
      if (!res.ok) throw new Error("Fetch failed");
      const blob = await res.blob();
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    };

    // Phase 1: Try alt=media with accessToken (most secure & high resolution)
    try {
      const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
      return await tryFetch(url, { Authorization: `Bearer ${token}` });
    } catch (err) {
      console.warn("alt=media fetch failed, trying high-res thumbnail metadata", err);
    }

    // Phase 2: Try fetching metadata thumbnailLink
    try {
      const metaUrl = `https://www.googleapis.com/drive/v3/files/${fileId}?fields=thumbnailLink`;
      const r = await fetch(metaUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (r.ok) {
        const meta = await r.json();
        if (meta.thumbnailLink) {
          const highRes = meta.thumbnailLink.replace(/=s\d+$/, "=s850");
          return await tryFetch(highRes, {});
        }
      }
    } catch (err) {
      console.warn("thumbnailLink fetch failed", err);
    }

    // Phase 3: Try public LH3 URL
    try {
      const publicUrl = `https://lh3.googleusercontent.com/d/${fileId}`;
      return await tryFetch(publicUrl, {});
    } catch (err) {
      console.warn("Public LH3 fetch failed", err);
    }

    return null;
  };

  const generateSelectedPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      const doc = new jsPDF("p", "mm", "a4");
      const selectedList = materials.filter(m => selectedMaterialIds.has(m.id));
      
      if (selectedList.length === 0) {
        alert("Nenhum material selecionado!");
        setIsGeneratingPdf(false);
        return;
      }

      const now = new Date();
      const formattedDate = now.toLocaleString("pt-BR");

      // Title / Header on Page 1
      doc.setFillColor(15, 23, 42); // slate-900
      doc.roundedRect(15, 15, 180, 18, 3, 3, "F");
      
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("ESTOQUE INTEGRADO - RELATÓRIO DE SELEÇÃO", 20, 23);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184); // slate-400
      doc.text(`Gerado em: ${formattedDate} | Total: ${selectedList.length} item(ns) | Planilha: ${spreadsheetTitle}`, 20, 28);

      let y = 38;
      let pageNum = 1;

      for (let index = 0; index < selectedList.length; index++) {
        const item = selectedList[index];
        
        // Check if we need a new page
        if (y + 52 > 280) {
          // Footer for previous page
          doc.setFont("helvetica", "italic");
          doc.setFontSize(8);
          doc.setTextColor(148, 163, 184);
          doc.text(`Página ${pageNum}`, 195, 288, { align: "right" });

          doc.addPage();
          pageNum++;
          y = 15;
        }

        const cardHeight = 52;
        const cardWidth = 180;

        // Draw Card Border
        doc.setDrawColor(203, 213, 225); // slate-300
        doc.setLineWidth(0.25);
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(15, y, cardWidth, cardHeight, 2, 2, "D");

        // Card Header background
        doc.setFillColor(248, 250, 252); // slate-50
        doc.roundedRect(15.2, y + 0.2, cardWidth - 0.4, 7, 2, 2, "F");
        
        // Draw separate line
        doc.setDrawColor(226, 232, 240); // slate-200
        doc.line(15, y + 7.2, 195, y + 7.2);

        // Card Header text
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105); // slate-600
        doc.text(`REGISTRO #${index + 1}`, 19, y + 5);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(16, 185, 129); // emerald-500
        doc.text(`CÓDIGO: ${item.codigo}`, 191, y + 5, { align: "right" });

        // Left Column: Photo Frame
        const photoX = 18;
        const photoY = y + 10;
        const photoW = 34;
        const photoH = 34;

        doc.setDrawColor(226, 232, 240);
        doc.setFillColor(248, 250, 252);
        doc.roundedRect(photoX, photoY, photoW, photoH, 1, 1, "FD");

        let hasPhoto = false;
        if (item.colunaK) {
          try {
            const base64Data = await fetchImageBase64(item.colunaK, accessToken);
            if (base64Data) {
              let format = "JPEG";
              if (base64Data.includes("image/png")) format = "PNG";
              else if (base64Data.includes("image/webp")) format = "WEBP";
              
              doc.addImage(base64Data, format, photoX + 0.5, photoY + 0.5, photoW - 1, photoH - 1);
              hasPhoto = true;
            }
          } catch (err) {
            console.error("Error embedding image for " + item.codigo, err);
          }
        }

        if (!hasPhoto) {
          doc.setFont("helvetica", "italic");
          doc.setFontSize(8);
          doc.setTextColor(148, 163, 184);
          doc.text("Sem Imagem", photoX + (photoW / 2), photoY + (photoH / 2) + 2, { align: "center" });
        }

        // Middle Column: Info Details
        doc.setTextColor(15, 23, 42); // slate-900
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        
        const textX = 56;
        doc.text("Descrição do Material:", textX, y + 13);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(51, 65, 85); // slate-700
        
        const descLines = doc.splitTextToSize(item.materia || "", 66);
        let descY = y + 17;
        descLines.forEach((line: string, i: number) => {
          if (i < 2) {
            doc.text(line, textX, descY + (i * 3.5));
          }
        });

        // Item attributes
        const attrYStart = y + 27;
        
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(71, 85, 105);
        doc.text("Est. Virtual:", textX, attrYStart);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(15, 23, 42);
        doc.text(formatNumber(item.estoqueVirtual), textX + 18, attrYStart);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(71, 85, 105);
        doc.text("UMB:", textX + 38, attrYStart);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(15, 23, 42);
        doc.text(item.umb || "-", textX + 48, attrYStart);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(71, 85, 105);
        doc.text("Centro:", textX, attrYStart + 5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(15, 23, 42);
        doc.text(item.colunaI || "-", textX + 18, attrYStart + 5);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(71, 85, 105);
        doc.text("Depósito:", textX + 38, attrYStart + 5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(15, 23, 42);
        doc.text(item.colunaJ || "-", textX + 53, attrYStart + 5);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(71, 85, 105);
        doc.text("Local/Almox:", textX, attrYStart + 10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(51, 65, 85);
        const localText = item.local || "-";
        const truncatedLocal = localText.length > 32 ? localText.substring(0, 32) + "..." : localText;
        doc.text(truncatedLocal, textX + 20, attrYStart + 10);

        // Right Column: Anotações space
        const notesX = 126;
        const notesY = y + 10;
        const notesW = 66;
        const notesH = 34;

        doc.setDrawColor(203, 213, 225); // slate-300
        doc.setLineDashPattern([2, 1.5], 0);
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(notesX, notesY, notesW, notesH, 1, 1, "FD");
        doc.setLineDashPattern([], 0);

        doc.setFont("helvetica", "italic");
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184); // slate-400
        doc.text("Anotações / Observações:", notesX + 3, notesY + 4);

        doc.setDrawColor(241, 245, 249);
        doc.line(notesX + 3, notesY + 13, notesX + notesW - 3, notesY + 13);
        doc.line(notesX + 3, notesY + 20, notesX + notesW - 3, notesY + 20);
        doc.line(notesX + 3, notesY + 27, notesX + notesW - 3, notesY + 27);

        y += cardHeight + 5;
      }

      // Footer for final page
      doc.setFont("helvetica", "italic");
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(`Página ${pageNum}`, 195, 288, { align: "right" });

      doc.save(`selecao-estoque-${now.toISOString().substring(0, 10)}.pdf`);
    } catch (error) {
      console.error("Erro ao gerar PDF:", error);
      alert("Erro ao gerar o PDF. Por favor tente novamente.");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const topScrollRef = useRef<HTMLDivElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const [tableScrollWidth, setTableScrollWidth] = useState(0);

  // Synchronize widths and handle resize/layout changes
  useEffect(() => {
    const updateWidth = () => {
      if (tableContainerRef.current) {
        setTableScrollWidth(tableContainerRef.current.scrollWidth);
      }
    };

    // A small delay to let table paint
    const timer = setTimeout(updateWidth, 150);

    const resizeObserver = new ResizeObserver(() => {
      updateWidth();
    });

    if (tableContainerRef.current) {
      resizeObserver.observe(tableContainerRef.current);
    }

    window.addEventListener("resize", updateWidth);

    return () => {
      clearTimeout(timer);
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateWidth);
    };
  }, [materials, search, filterDiscrepancy]);

  const handleTopScroll = () => {
    if (topScrollRef.current && tableContainerRef.current) {
      if (tableContainerRef.current.scrollLeft !== topScrollRef.current.scrollLeft) {
        tableContainerRef.current.scrollLeft = topScrollRef.current.scrollLeft;
      }
    }
  };

  const handleTableScroll = () => {
    if (topScrollRef.current && tableContainerRef.current) {
      if (topScrollRef.current.scrollLeft !== tableContainerRef.current.scrollLeft) {
        topScrollRef.current.scrollLeft = tableContainerRef.current.scrollLeft;
      }
    }
  };

  // Copy codes (Column A) to clipboard in a structure compatible with Excel/Sheets
  const handleCopyCodes = () => {
    const codes = filteredMaterials.map(m => m.codigo).filter(Boolean).join("\n");
    navigator.clipboard.writeText(codes).then(() => {
      setCopiedCodes(true);
      setTimeout(() => setCopiedCodes(false), 2000);
    }).catch((err) => {
      console.error("Erro ao copiar códigos:", err);
    });
  };

  // Extract unique values for filter dropdowns (ignoring empty/spaces and sorting) - MEMOIZED to prevent recalculation on every key stroke
  const uniqueResponsavel = useMemo(() => Array.from(new Set(materials.map(m => (m.colunaL || "").trim()).filter(Boolean))).sort(), [materials]);
  const uniqueCentro = useMemo(() => Array.from(new Set(materials.map(m => (m.colunaI || "").trim()).filter(Boolean))).sort(), [materials]);
  const uniqueDeposito = useMemo(() => Array.from(new Set(materials.map(m => (m.colunaJ || "").trim()).filter(Boolean))).sort(), [materials]);
  const uniqueLocal = useMemo(() => Array.from(new Set(materials.map(m => (m.local || "").trim()).filter(Boolean))).sort(), [materials]);
  const uniqueUMB = useMemo(() => Array.from(new Set(materials.map(m => (m.umb || "").trim()).filter(Boolean))).sort(), [materials]);

  const activeFiltersCount = 
    (selectedResponsavel ? 1 : 0) + 
    (selectedCentro ? 1 : 0) + 
    (selectedDeposito ? 1 : 0) + 
    (selectedLocal ? 1 : 0) + 
    (selectedUMB ? 1 : 0);

  const handleClearFilters = useCallback(() => {
    setSelectedResponsavel("");
    setSelectedCentro("");
    setSelectedDeposito("");
    setSelectedLocal("");
    setSelectedUMB("");
  }, []);

  // Search and dropdown filters matching - MEMOIZED with deferredSearch for 60fps mobile responsiveness
  const filteredMaterials = useMemo(() => {
    const searchLower = deferredSearch.toLowerCase().trim();
    return materials.filter((item) => {
      const matchesSearch =
        !searchLower ||
        item.codigo.toLowerCase().includes(searchLower) ||
        item.materia.toLowerCase().includes(searchLower) ||
        item.local.toLowerCase().includes(searchLower) ||
        (item.colunaL || "").toLowerCase().includes(searchLower);

      const matchesResponsavel = !selectedResponsavel || (item.colunaL || "").trim() === selectedResponsavel;
      const matchesCentro = !selectedCentro || (item.colunaI || "").trim() === selectedCentro;
      const matchesDeposito = !selectedDeposito || (item.colunaJ || "").trim() === selectedDeposito;
      const matchesLocal = !selectedLocal || (item.local || "").trim() === selectedLocal;
      const matchesUMB = !selectedUMB || (item.umb || "").trim() === selectedUMB;

      let matchesAllFilters = matchesSearch && matchesResponsavel && matchesCentro && matchesDeposito && matchesLocal && matchesUMB;

      if (filterDiscrepancy) {
        matchesAllFilters = matchesAllFilters && item.estoqueReal !== item.estoqueVirtual;
      }

      if (filterLowStock) {
        matchesAllFilters = matchesAllFilters && isMaterialLowStock(item, lowStockEquipments, reservations);
      }

      return matchesAllFilters;
    });
  }, [materials, reservations, deferredSearch, selectedResponsavel, selectedCentro, selectedDeposito, selectedLocal, selectedUMB, filterDiscrepancy, filterLowStock, lowStockEquipments]);

  // Lightweight paginated slice for maximum speed on mobile & tablet
  const totalPages = Math.max(1, Math.ceil(filteredMaterials.length / (pageSize || 30)));
  const paginatedMaterials = useMemo(() => {
    if (pageSize >= 9999) return filteredMaterials;
    const start = (currentPage - 1) * pageSize;
    return filteredMaterials.slice(start, start + pageSize);
  }, [filteredMaterials, currentPage, pageSize]);

  // Calculate totals for insights cards - MEMOIZED to prevent recalculation on every single render
  const totalItems = filteredMaterials.length;
  const totalValoresMovimentacao = useMemo(() => {
    return filteredMaterials.reduce((acc, item) => {
      if (!item) return acc;
      const val = typeof item.valoresMovimentacao === "number"
        ? item.valoresMovimentacao
        : parseFloat(String(item.valoresMovimentacao || "0"));
      return acc + (isNaN(val) ? 0 : val);
    }, 0);
  }, [filteredMaterials]);

  const totalValueReal = useMemo(() => {
    return filteredMaterials.reduce((acc, item) => acc + item.estoqueReal * item.precoUnitario, 0);
  }, [filteredMaterials]);

  const discrepancyCount = useMemo(() => {
    return filteredMaterials.filter(item => item.estoqueReal !== item.estoqueVirtual).length;
  }, [filteredMaterials]);

  const lowStockCount = useMemo(() => {
    return materials.filter(item => isMaterialLowStock(item, lowStockEquipments, reservations)).length;
  }, [materials, lowStockEquipments, reservations]);

  const renderPaginationControls = () => {
    if (filteredMaterials.length === 0) return null;

    const startItem = (currentPage - 1) * pageSize + 1;
    const endItem = Math.min(currentPage * pageSize, filteredMaterials.length);

    // Calculate visible page buttons (max 5)
    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, startPage + 4);
    if (endPage - startPage < 4) {
      startPage = Math.max(1, endPage - 4);
    }
    const pages = [];
    for (let p = startPage; p <= endPage; p++) {
      pages.push(p);
    }

    return (
      <div className="bg-slate-850 border-t border-slate-700/80 px-4 py-3 sm:py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs select-none">
        {/* Info */}
        <div className="flex items-center gap-2 text-slate-400 text-center sm:text-left text-[11px] sm:text-xs">
          <span>
            Mostrando <strong className="text-white font-mono">{pageSize >= 9999 ? 1 : startItem}</strong>–<strong className="text-white font-mono">{pageSize >= 9999 ? filteredMaterials.length : endItem}</strong> de <strong className="text-emerald-400 font-mono">{filteredMaterials.length}</strong> materiais
          </span>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {/* Page size select */}
          <div className="flex items-center gap-1.5 mr-1 sm:mr-2">
            <span className="text-[10px] uppercase font-bold text-slate-500 font-mono hidden sm:inline">Exibir:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 px-2 py-1.5 focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value={20}>20 / pág</option>
              <option value={30}>30 / pág</option>
              <option value={50}>50 / pág</option>
              <option value={100}>100 / pág</option>
              <option value={99999}>Todos ({filteredMaterials.length})</option>
            </select>
          </div>

          {pageSize < 9999 && totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Primeira Página"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Página Anterior"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center gap-1">
                {pages.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setCurrentPage(p)}
                    className={`w-7 h-7 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                      currentPage === p
                        ? "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 font-black ring-1 ring-emerald-400"
                        : "bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Próxima Página"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Última Página"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* Spreadsheet Info Area */}
      <div className="bg-slate-800/90 border border-slate-700 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded uppercase tracking-wider">
            Google Sheets Conectado
          </span>
          <h2 className="text-xl font-extrabold tracking-tight text-white mt-2 font-display">
            {spreadsheetTitle}
          </h2>
          <p className="text-slate-400 text-xs mt-1">
            Armazenamento em tempo real sincronizado. Todos os ajustes modificam esta planilha imediatamente.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {onOpenTechnicalArea && (
            <button
              onClick={onOpenTechnicalArea}
              className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 border border-indigo-500/50 text-white rounded-xl text-xs font-extrabold tracking-wider uppercase flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/20 transition-all hover:scale-[1.02] active:scale-95"
              title="Acessar a Área Técnica (Conjuntos, Cadastros e Laudos)"
            >
              <Wrench className="w-4 h-4 text-indigo-200" />
              <span>ÁREA TÉCNICA</span>
            </button>
          )}
          <a
            href={spreadsheetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 border border-slate-600 hover:border-slate-500 text-slate-100 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
          >
            <FileText className="w-4 h-4 text-emerald-400" />
            <span>Abrir no Google Sheets</span>
          </a>
          <button
            onClick={handleCopyCodes}
            className={`px-3.5 py-2 border rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs ${
              copiedCodes
                ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300"
                : "bg-slate-800 hover:bg-slate-750 border-slate-700 text-slate-300 hover:text-white"
            }`}
            title="Copiar todos os códigos (Coluna A) para colar no Excel"
          >
            <Copy className={`w-4 h-4 shrink-0 ${copiedCodes ? "text-emerald-400" : ""}`} />
            <span>{copiedCodes ? "Copiado!" : "CÓDIGO"}</span>
          </button>
          <button
            onClick={onRefreshClick}
            disabled={isRefreshing}
            className="p-2 border border-slate-700 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-xl transition-all cursor-pointer disabled:opacity-50"
            title="Atualizar dados"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Analytics Insights Dashboard Grid - Compact 2x2 on mobile for immediate visibility */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {/* Total cadastrados */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-3 sm:p-4 shadow-xl">
          <span className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">Itens Listados</span>
          <div className="flex items-baseline gap-1.5 sm:gap-2 mt-1 sm:mt-1.5 font-display">
            <span className="text-xl sm:text-2xl font-black text-white">{totalItems}</span>
            <span className="text-slate-400 text-[10px] sm:text-xs font-mono">materiais</span>
          </div>
        </div>

        {/* Mapeamento de Giro */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-3 sm:p-4 shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-[9px] sm:text-[10px] font-bold text-emerald-400 uppercase tracking-wider block truncate">Mapeamento de Giro</span>
            <span className="text-[8px] sm:text-[9px] text-slate-400 hidden sm:block mt-0.5 leading-tight truncate">Valores em Movimentação</span>
          </div>
          <div className="flex items-center gap-1 sm:gap-1.5 mt-1 sm:mt-2 min-w-0">
            <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
            <span className="text-base sm:text-2xl font-black text-white font-mono truncate" title={formatCurrency(totalValoresMovimentacao)}>
              {formatCurrency(totalValoresMovimentacao)}
            </span>
          </div>
        </div>

        {/* Divergência de estoques */}
        <button
          type="button"
          onClick={() => {
            setFilterDiscrepancy(!filterDiscrepancy);
            if (filterLowStock) setFilterLowStock(false);
          }}
          className={`text-left border rounded-2xl p-3 sm:p-4 shadow-xl cursor-pointer transition-all ${
            filterDiscrepancy
              ? "bg-amber-950/40 border-amber-500 text-white ring-1 ring-amber-500/50"
              : "bg-slate-800 border-slate-700 text-slate-200 hover:border-slate-600"
          }`}
        >
          <span className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">Divergências</span>
          <div className="flex items-center gap-1.5 sm:gap-2 mt-1 sm:mt-1.5">
            <BadgeAlert className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${discrepancyCount > 0 ? "text-amber-400 animate-pulse" : "text-slate-400"}`} />
            <span className="text-xl sm:text-2xl font-black font-display text-white">{discrepancyCount}</span>
            <span className={`text-[9px] border rounded px-1.5 py-0.5 font-semibold hidden sm:inline ${
              filterDiscrepancy ? "border-amber-500 bg-amber-500/20 text-amber-300" : "border-slate-700 bg-slate-900 text-slate-400"
            }`}>
              {filterDiscrepancy ? "Ativo" : "Filtrar"}
            </span>
          </div>
        </button>

        {/* QTE. EQUIP. MÊS (Estoque Baixo) */}
        <div
          className={`text-left border rounded-2xl p-3 sm:p-4 shadow-xl transition-all flex flex-col justify-between ${
            filterLowStock
              ? "bg-rose-950/40 border-rose-500 text-white ring-1 ring-rose-500/50"
              : "bg-slate-800 border-slate-700 text-slate-200 hover:border-slate-600"
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9px] sm:text-[10px] font-bold text-rose-400 uppercase tracking-wider block truncate">Estoque Baixo</span>
            <div className="flex items-center gap-0.5 sm:gap-1 bg-slate-950 border border-slate-750 px-1.5 py-0.5 rounded-lg shrink-0">
              <input
                type="number"
                value={lowStockEquipments}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setLowStockEquipments(isNaN(val) ? 0 : val);
                }}
                onClick={(e) => e.stopPropagation()}
                className="w-7 sm:w-8 text-[10px] sm:text-[11px] font-bold text-center bg-transparent text-emerald-400 focus:outline-none"
                min="1"
                max="10000"
                title="Configurar quantidade de equipamentos de referência"
              />
              <span className="text-[8px] sm:text-[9px] text-slate-400 font-bold uppercase">eq</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setFilterLowStock(!filterLowStock);
              if (filterDiscrepancy) setFilterDiscrepancy(false);
            }}
            className="flex items-center gap-1.5 sm:gap-2 mt-1 sm:mt-1.5 w-full text-left cursor-pointer"
          >
            <BadgeAlert className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${lowStockCount > 0 ? "text-rose-400 animate-pulse" : "text-slate-400"}`} />
            <span className="text-xl sm:text-2xl font-black font-display text-white">{lowStockCount}</span>
            <span className={`text-[9px] border rounded px-1.5 py-0.5 font-semibold hidden sm:inline ${
              filterLowStock ? "border-rose-500 bg-rose-500/20 text-rose-300" : "border-slate-700 bg-slate-900 text-slate-400"
            }`}>
              {filterLowStock ? "Ativo" : "Filtrar"}
            </span>
          </button>
        </div>
      </div>

      {/* Primary Toolbar: Search + Adding */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 bg-slate-800 border border-slate-700 rounded-2xl p-4 shadow-xl">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Pesquisar por Código, Nome do Material ou Almoxarifado..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs pl-10 pr-9 py-2.5 bg-slate-950 border border-slate-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 text-white rounded-xl transition-all placeholder:text-slate-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              title="Limpar pesquisa"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        
        {/* Buttons */}
        <div className="flex items-center gap-2.5 shrink-0 self-stretch md:self-auto justify-end">
          {/* PDF Seleção Button */}
          {selectedMaterialIds.size > 0 && (
            <>
              <button
                onClick={() => setSelectedMaterialIds(new Set())}
                className="flex-1 md:flex-initial px-4 py-2.5 bg-slate-800 border border-slate-700 hover:bg-slate-750 text-slate-300 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] animate-in zoom-in-95 duration-150"
                title="Limpar seleção atual de materiais"
              >
                <X className="w-4 h-4 text-slate-400" />
                <span>Limpar Seleção</span>
              </button>

              <button
                onClick={generateSelectedPdf}
                disabled={isGeneratingPdf}
                className="flex-1 md:flex-initial px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:bg-slate-750 disabled:text-slate-500 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all shadow-lg shadow-amber-500/10 active:scale-[0.98] animate-in zoom-in-95 duration-150"
                title="Gerar PDF para os materiais selecionados"
              >
                {isGeneratingPdf ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileDown className="w-4 h-4" />
                )}
                <span>PDF SELEÇÃO ({selectedMaterialIds.size})</span>
              </button>
            </>
          )}

          {/* Add material Button */}
          <button
            onClick={onAddMaterialClick}
            className="flex-1 md:flex-initial px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all shadow-lg shadow-emerald-500/15 active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Material</span>
          </button>

          {/* Column Toggle Dropdown */}
          <div ref={columnToggleRef} className="relative flex-initial">
            <button
              onClick={() => setShowColumnToggle(!showColumnToggle)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer border transition-all active:scale-[0.98] ${
                showColumnToggle || Object.values(visibleColumns).some(v => v === false)
                  ? "bg-slate-700/80 hover:bg-slate-650 text-emerald-400 border-emerald-500/40 shadow-emerald-950/25"
                  : "bg-slate-900 border-slate-700 hover:border-slate-650 text-slate-300 hover:text-white"
              }`}
              title="Ocultar ou Exibir colunas da tabela"
            >
              <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
              <span>Colunas</span>
              {Object.values(visibleColumns).some(v => v === false) && (
                <span className="bg-amber-500/15 border border-amber-500/30 text-amber-400 px-1.5 py-0.5 rounded-full text-[9px] font-black leading-none ml-1">
                  !
                </span>
              )}
            </button>

            {showColumnToggle && (
              <div className="absolute right-0 mt-2 w-72 bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-3 duration-200 max-h-96 overflow-y-auto">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-700">
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-400">Exibir Colunas</span>
                  <button 
                    onClick={() => {
                      const reset: Record<string, boolean> = {};
                      columnsConfig.forEach(col => reset[col.id] = true);
                      setVisibleColumns(reset);
                    }}
                    className="text-[9px] font-black uppercase text-slate-400 hover:text-white px-1.5 py-0.5 border border-slate-700 hover:border-slate-500 rounded bg-slate-900 transition-colors cursor-pointer"
                  >
                    Exibir Todas
                  </button>
                </div>
                <div className="space-y-0.5">
                  {columnsConfig.map((col) => {
                    const isVisible = visibleColumns[col.id] !== false;
                    return (
                      <label 
                        key={col.id}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-xl hover:bg-slate-700/50 cursor-pointer select-none transition-colors"
                      >
                        <span className="text-xs text-slate-200 font-medium truncate pr-2">{col.label}</span>
                        <input
                          type="checkbox"
                          checked={isVisible}
                          onChange={() => {
                            setVisibleColumns(prev => ({
                              ...prev,
                              [col.id]: !isVisible
                            }));
                          }}
                          className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-emerald-550 focus:ring-emerald-500/30 cursor-pointer accent-emerald-500"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Filter Button */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex-initial px-5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer border transition-all active:scale-[0.98] ${
              showFilters || activeFiltersCount > 0
                ? "bg-slate-700/80 hover:bg-slate-650 text-emerald-400 border-emerald-500/40 shadow-emerald-950/25"
                : "bg-slate-900 border-slate-700 hover:border-slate-650 text-slate-300 hover:text-white"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filtro</span>
            {activeFiltersCount > 0 && (
              <span className="bg-emerald-550 text-emerald-100 bg-emerald-500/35 border border-emerald-500/30 px-1.5 py-0.5 rounded-full text-[9px] font-black leading-none ml-1">
                {activeFiltersCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Filters options panel */}
      {showFilters && (
        <div className="bg-slate-850/95 border border-slate-700 rounded-2xl p-5 shadow-2xl space-y-4 animate-in fade-in slide-in-from-top-3 duration-200">
          <div className="flex items-center justify-between border-b border-slate-700/50 pb-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
              <h3 className="text-[10px] font-bold text-white uppercase tracking-wider font-mono">Filtros Ativos</h3>
              {activeFiltersCount > 0 && (
                <span className="bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded-full text-[9px] font-black border border-emerald-500/25">
                  {activeFiltersCount} ativo{activeFiltersCount > 1 ? "s" : ""}
                </span>
              )}
            </div>
            {activeFiltersCount > 0 && (
              <button
                onClick={handleClearFilters}
                className="text-[10px] font-extrabold text-rose-400 hover:text-rose-350 flex items-center gap-1 transition-colors uppercase tracking-wider font-mono cursor-pointer"
              >
                Limpar Filtros
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
            {/* Responsável Filter */}
            <div className="space-y-1.5">
              <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-wider font-mono">
                {materials[0]?.headerL || "Responsável"}
              </label>
              <select
                value={selectedResponsavel}
                onChange={(e) => setSelectedResponsavel(e.target.value)}
                className="w-full text-xs px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-550 text-slate-200 font-medium cursor-pointer transition-colors"
              >
                <option value="">(Todos)</option>
                {uniqueResponsavel.map((val) => (
                  <option key={val} value={val}>{val}</option>
                ))}
              </select>
            </div>

            {/* Centro Filter */}
            <div className="space-y-1.5">
              <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-wider font-mono">
                {materials[0]?.headerI || "Centro"}
              </label>
              <select
                value={selectedCentro}
                onChange={(e) => setSelectedCentro(e.target.value)}
                className="w-full text-xs px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-550 text-slate-200 font-medium cursor-pointer transition-colors"
              >
                <option value="">(Todos)</option>
                {uniqueCentro.map((val) => (
                  <option key={val} value={val}>{val}</option>
                ))}
              </select>
            </div>

            {/* Depósito Filter (colunaJ) */}
            <div className="space-y-1.5">
              <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-wider font-mono">
                {materials[0]?.headerJ || "Depósito"} (Col. J)
              </label>
              <select
                value={selectedDeposito}
                onChange={(e) => setSelectedDeposito(e.target.value)}
                className="w-full text-xs px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-550 text-slate-200 font-medium cursor-pointer transition-colors"
              >
                <option value="">(Todos)</option>
                {uniqueDeposito.map((val) => (
                  <option key={val} value={val}>{val}</option>
                ))}
              </select>
            </div>

            {/* Local / Almoxarifado Filter */}
            <div className="space-y-1.5">
              <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-wider font-mono">
                Almoxarifado / Local
              </label>
              <select
                value={selectedLocal}
                onChange={(e) => setSelectedLocal(e.target.value)}
                className="w-full text-xs px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-550 text-slate-200 font-medium cursor-pointer transition-colors"
              >
                <option value="">(Todos)</option>
                {uniqueLocal.map((val) => (
                  <option key={val} value={val}>{val}</option>
                ))}
              </select>
            </div>

            {/* UMB Filter */}
            <div className="space-y-1.5">
              <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-wider font-mono">
                UMB (Unidade)
              </label>
              <select
                value={selectedUMB}
                onChange={(e) => setSelectedUMB(e.target.value)}
                className="w-full text-xs px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-550 text-slate-200 font-medium cursor-pointer transition-colors"
              >
                <option value="">(Todos)</option>
                {uniqueUMB.map((val) => (
                  <option key={val} value={val}>{val}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Material Grid / Table Container */}
      <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden shadow-xl">
        {filteredMaterials.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center">
            <Search className="w-12 h-12 text-slate-600 mb-4" />
            <h3 className="font-bold text-white text-sm font-display">Nenhum material encontrado</h3>
            <p className="text-slate-400 text-xs mt-1 pr-6 pl-6 max-w-sm leading-relaxed">
              {search || filterDiscrepancy
                ? "Nenhum material corresponde aos seus filtros de busca. Tente alterar os termos."
                : "Excelente! Esta planilha está conectada, mas não contém materiais cadastrados ainda. Comece cadastrando um acima!"}
            </p>
          </div>
        ) : (
          <>
            {/* Horizontal Scroll Bar at the top of the table container */}
            <div className="bg-slate-850 border-b border-slate-700/60 px-4 py-2 hidden md:flex items-center gap-3.5 select-none shrink-0">
              <div className="flex items-center gap-1.5 shrink-0">
                <ArrowRightLeft className="w-3.5 h-3.5 text-emerald-450" />
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                  Barra Deslizante / Rolar Tabela:
                </span>
              </div>
              <div 
                ref={topScrollRef} 
                onScroll={handleTopScroll} 
                className="overflow-x-auto overflow-y-hidden flex-1 py-1"
                style={{ scrollbarWidth: "thin", WebkitOverflowScrolling: "touch" }}
              >
                <div style={{ width: `${tableScrollWidth}px`, minWidth: "100%", height: "2px" }} />
              </div>
            </div>

            <div 
              ref={tableContainerRef} 
              onScroll={handleTableScroll} 
              className="overflow-x-auto w-full"
            >
              {/* Desktop Table */}
              {(() => {
                const colSpanBeforeValoresMov = columnsConfig
                  .filter(col => col.id !== "valoresMov" && col.id !== "movimentar" && col.id !== "acoes")
                  .filter(col => visibleColumns[col.id] !== false)
                  .length;

                return (
                  <table className="hidden md:table w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-750/70 border-b border-slate-700 text-[10px] font-bold text-slate-350 uppercase tracking-wider font-mono">
                      {visibleColumns.reg !== false && <th className="py-4 px-5">Reg</th>}
                      {visibleColumns.foto !== false && <th className="py-4 px-5 text-center">Foto</th>}
                      {visibleColumns.codigo !== false && <th className="py-4 px-5">Código</th>}
                      {visibleColumns.descricao !== false && <th className="py-4 px-5">Descrição do Material</th>}
                      {visibleColumns.estVirtual !== false && <th className="py-4 px-5 text-right">Est. Virtual</th>}
                      {visibleColumns.estReal !== false && <th className="py-4 px-5 text-right">Est. Real</th>}
                      {visibleColumns.ultAtualizacao !== false && <th className="py-4 px-5 text-center">Últ. Atualização do Material</th>}
                      {visibleColumns.comparativo !== false && <th className="py-4 px-5 text-center text-amber-400 font-extrabold bg-slate-900/20">Comparativo C x N (P)</th>}
                      {visibleColumns.estRealCopia !== false && <th className="py-4 px-5 text-right text-slate-350">Est. Real Cópia (N)</th>}
                      {visibleColumns.umb !== false && <th className="py-4 px-5">UMB</th>}
                      {visibleColumns.local !== false && <th className="py-4 px-5">Local</th>}
                      {visibleColumns.responsavel !== false && <th className="py-4 px-5">{filteredMaterials[0]?.headerL || "Responsável"}</th>}
                      {visibleColumns.centro !== false && <th className="py-4 px-5">{filteredMaterials[0]?.headerI || "Coluna I"}</th>}
                      {visibleColumns.deposito !== false && <th className="py-4 px-5">{filteredMaterials[0]?.headerJ || "Coluna J"}</th>}
                      {visibleColumns.equipMontaveis !== false && <th className="py-4 px-5">{filteredMaterials[0]?.headerR || "Coluna R"}</th>}
                      {visibleColumns.precoUnit !== false && <th className="py-4 px-5 text-right font-semibold">Preço Unit.</th>}
                      {visibleColumns.valoresMov !== false && <th className="py-4 px-5 text-right text-emerald-400">VALORES EM MOVIMENTAÇÃO</th>}
                      {visibleColumns.movimentar !== false && <th className="py-4 px-5 text-center">Movimentar</th>}
                      {visibleColumns.acoes !== false && <th className="py-4 px-5 text-center">Ações</th>}
                    </tr>
                  </thead>
              <tbody className="divide-y divide-slate-700/50 text-xs text-slate-300">
                {paginatedMaterials.map((item, idx) => {
                  const absoluteIdx = (currentPage - 1) * (pageSize || 30) + idx + 1;
                  const hasDiscrepancy = item.estoqueReal !== item.estoqueVirtual;
                  const rowValuation = typeof item.valoresMovimentacao === "number"
                    ? item.valoresMovimentacao
                    : parseFloat(String(item.valoresMovimentacao || "0"));

                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-700/30 transition-colors ${
                        hasDiscrepancy ? "bg-amber-950/15" : ""
                      }`}
                    >
                      {/* Line Number / RowIndex */}
                      {visibleColumns.reg !== false && (
                        <td 
                          onClick={() => toggleSelectMaterial(item.id)}
                          className="py-3 px-4 font-mono select-none text-center" 
                          title={`Linha ${item.rowIndex} no Sheets. Clique para selecionar/deselecionar para o PDF.`}
                        >
                          <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full font-bold text-xs transition-all cursor-pointer ${
                            selectedMaterialIds.has(item.id)
                              ? "bg-emerald-500/25 text-emerald-400 border border-emerald-500/60 font-black shadow-[0_0_10px_rgba(16,185,129,0.3)] scale-110"
                              : "bg-slate-900/50 text-slate-500 border border-slate-700 hover:border-slate-500 hover:text-white"
                          }`}>
                            {absoluteIdx}
                          </span>
                        </td>
                      )}

                       {/* Foto Thumbnail & Quick Trigger */}
                       {visibleColumns.foto !== false && (
                         <td className="py-2.5 px-4 text-center">
                           {item.colunaK ? (() => {
                             const parsed = extractDrivePhotoUrl(item.colunaK);
                             return (
                               <div className="flex flex-col items-center justify-center gap-1.5">
                                 <div 
                                   className="w-20 h-20 rounded-2xl overflow-hidden shrink-0 shadow-md ring-2 ring-emerald-400 shadow-emerald-500/60 shadow-lg cursor-pointer hover:scale-105 active:scale-95 transition-transform"
                                   style={{
                                     boxShadow: "0 0 18px rgba(16,185,129,0.75), inset 0 0 10px rgba(16,185,129,0.5)",
                                     border: "2.5px solid #34d399"
                                   }}
                                   onClick={() => {
                                     if (parsed) {
                                       setLightboxPhoto({
                                         viewLink: parsed.viewLink,
                                         rawSrc: parsed.rawSrc,
                                         name: item.materia,
                                         formula: item.colunaK || ""
                                        });
                                      }
                                    }}
                                    title="Clique para ver foto ampliada do cadastro"
                                 >
                                   <MaterialPhoto
                                     photoFormula={item.colunaK}
                                     accessToken={accessToken}
                                     title={item.materia}
                                   />
                                 </div>
                                 <button
                                   onClick={() => onPhotoClick(item)}
                                   className="py-1 px-2.5 text-[10px] uppercase tracking-wider font-extrabold text-emerald-300 hover:text-emerald-200 border border-emerald-500/50 bg-slate-900 hover:bg-slate-750 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 shadow-[0_0_8px_rgba(52,211,153,0.3)] hover:scale-105 active:scale-95"
                                   title="Atualizar / Alterar Foto"
                                 >
                                   <Camera className="w-3 h-3 text-emerald-400" />
                                   <span>Alterar</span>
                                 </button>
                               </div>
                             );
                           })() : (
                             <button
                               onClick={() => onPhotoClick(item)}
                               className="border border-dashed border-slate-700 hover:border-emerald-500 bg-slate-900 hover:bg-slate-750/30 text-slate-500 hover:text-emerald-400 rounded-2xl transition-all cursor-pointer flex flex-col items-center justify-center mx-auto w-20 h-20 group gap-1 shadow-sm"
                               title="Cadastrar Foto do Material"
                             >
                               <Camera className="w-6 h-6 text-slate-500 group-hover:text-emerald-400 transition-colors group-hover:scale-110" />
                               <span className="text-[8px] font-bold uppercase tracking-wider text-slate-500 group-hover:text-emerald-400/90">Add Foto</span>
                             </button>
                           )}
                         </td>
                       )}
                      
                      {/* Código */}
                      {visibleColumns.codigo !== false && (
                        <td className="py-4 px-5 font-bold font-mono">
                          <span className="bg-slate-900 px-1.5 py-0.5 rounded border border-slate-700 text-emerald-400">
                            {item.codigo}
                          </span>
                        </td>
                      )}

                      {/* Descricao */}
                      {visibleColumns.descricao !== false && (
                        <td className="py-4 px-5 max-w-xs truncate font-medium text-slate-200" title={item.materia}>
                          {item.materia}
                        </td>
                      )}

                      {/* Estoque Virtual */}
                      {visibleColumns.estVirtual !== false && (
                        <td className={`py-4 px-5 text-right font-mono font-bold ${hasDiscrepancy ? "text-amber-400" : "text-slate-400"}`}>
                          {formatNumber(item.estoqueVirtual)}
                        </td>
                      )}

                      {/* Estoque Real */}
                      {visibleColumns.estReal !== false && (
                        <td className={`py-4 px-5 text-right font-mono font-black ${
                          hasDiscrepancy ? "text-amber-300 bg-amber-950/40 rounded border border-amber-500/20 px-1.5 py-0.5 font-extrabold" : "text-emerald-400"
                        }`}>
                          {formatNumber(item.estoqueReal)}
                        </td>
                      )}

                      {/* Últ. Atualização */}
                      {visibleColumns.ultAtualizacao !== false && (
                        <td className="py-4 px-5 text-center font-mono text-slate-400 text-[11px]" title="Data e hora da última atualização do Estoque Real">
                          {item.colunaM ? formatDateTimeBR(item.colunaM) : <span className="text-slate-600 italic">-</span>}
                        </td>
                      )}

                      {/* Comparativo C x N (P) */}
                      {visibleColumns.comparativo !== false && (
                        <td className="py-4 px-5 text-center bg-slate-900/10">
                          {item.colunaP ? (
                            (() => {
                              const valP = String(item.colunaP);
                              const isEntrou = valP.toLowerCase().includes("entrou");
                              const isSaiu = valP.toLowerCase().includes("saiu");
                              let badgeStyle = "bg-slate-900 text-slate-400 border-slate-700/60";
                              if (isEntrou) {
                                badgeStyle = "bg-emerald-950/50 text-emerald-400 border-emerald-500/30";
                              } else if (isSaiu) {
                                badgeStyle = "bg-rose-950/50 text-rose-400 border-rose-500/30";
                              }
                              return (
                                <span className={`inline-block px-2 py-0.5 rounded font-bold font-mono text-[11px] border ${badgeStyle}`} title={item.colunaO ? `Cópia realizada em: ${item.colunaO}` : undefined}>
                                  {valP}
                                </span>
                              );
                            })()
                          ) : (
                            <span className="text-slate-600 italic">-</span>
                          )}
                        </td>
                      )}

                      {/* Est. Real Cópia (N) */}
                      {visibleColumns.estRealCopia !== false && (
                        <td className="py-4 px-5 text-right font-mono text-slate-400">
                          {item.colunaN ? (
                            <div className="flex flex-col items-end">
                              <span className="font-bold text-slate-350">{formatNumber(parseFloat(String(item.colunaN)) || 0)}</span>
                              {item.colunaO && (
                                <span className="text-[9px] text-slate-500 font-normal mt-0.5">{item.colunaO}</span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-600 italic">-</span>
                          )}
                        </td>
                      )}

                      {/* UMB */}
                      {visibleColumns.umb !== false && (
                        <td className="py-4 px-5">
                          <span className="text-[10px] font-bold text-slate-300 border border-slate-750 rounded px-1 py-0.5 bg-slate-900">
                            {item.umb}
                          </span>
                        </td>
                      )}

                      {/* Local */}
                      {visibleColumns.local !== false && (
                        <td className="py-4 px-5 text-slate-300">
                          {item.local ? (
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              <span className="truncate max-w-[100px] text-slate-350">{item.local}</span>
                            </span>
                          ) : (
                            <span className="text-slate-500 italic">n/d</span>
                          )}
                        </td>
                      )}

                      {/* Responsável */}
                      {visibleColumns.responsavel !== false && (
                        <td className="py-4 px-5 text-slate-300 max-w-[150px] truncate" title={item.colunaL}>
                          {item.colunaL ? (
                            <span className="font-semibold text-teal-400">{item.colunaL}</span>
                          ) : (
                            <span className="text-slate-500 italic">-</span>
                          )}
                        </td>
                      )}

                      {/* Coluna I */}
                      {visibleColumns.centro !== false && (
                        <td className="py-4 px-5 text-slate-300 max-w-[150px] truncate" title={item.colunaI}>
                          {item.colunaI ? (
                            <span>{item.colunaI}</span>
                          ) : (
                            <span className="text-slate-500 italic">-</span>
                          )}
                        </td>
                      )}

                      {/* Coluna J */}
                      {visibleColumns.deposito !== false && (
                        <td className="py-4 px-5 text-slate-300 max-w-[150px] truncate" title={item.colunaJ}>
                          {item.colunaJ ? (
                            <span>{item.colunaJ}</span>
                          ) : (
                            <span className="text-slate-500 italic">-</span>
                          )}
                        </td>
                      )}

                      {/* Coluna R */}
                      {visibleColumns.equipMontaveis !== false && (
                        <td className="py-4 px-5 text-slate-350 max-w-[150px] truncate" title={item.colunaR}>
                          <div className="flex items-center gap-1.5">
                            {item.colunaRValue ? (
                              <span className="font-semibold text-emerald-400">{item.colunaRValue}</span>
                            ) : item.colunaR ? (
                              <span className="font-semibold text-emerald-400">{item.colunaR}</span>
                            ) : (
                              <span className="text-slate-500 italic">-</span>
                            )}
                            {isMaterialLowStock(item, lowStockEquipments, reservations) && (
                              <span className="bg-rose-500/20 text-rose-400 text-[9px] font-bold px-1 rounded border border-rose-500/30">
                                Baixo
                              </span>
                            )}
                          </div>
                        </td>
                      )}

                      {/* Preço Unitario */}
                      {visibleColumns.precoUnit !== false && (
                        <td className="py-4 px-5 text-right font-mono text-slate-300">
                          {formatCurrency(item.precoUnitario)}
                        </td>
                      )}

                      {/* Valor total */}
                      {visibleColumns.valoresMov !== false && (
                        <td className="py-4 px-5 text-right font-mono font-bold text-white bg-slate-900/10">
                          {formatCurrency(rowValuation)}
                        </td>
                      )}

                      {/* Movimentar Column */}
                      {visibleColumns.movimentar !== false && (
                        <td className="py-4 px-5 text-center">
                          <button
                            onClick={() => onTransactionClick(item)}
                            className="bg-slate-900 hover:bg-emerald-600 text-slate-300 hover:text-slate-950 px-3 py-1.5 border border-slate-700 hover:border-emerald-500 rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-xs cursor-pointer select-none transition-all"
                            title="Lançamento de Entrada ou Saída"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                            <span>Movimentar</span>
                          </button>
                        </td>
                      )}

                      {/* Ações */}
                      {visibleColumns.acoes !== false && (
                        <td className="py-4 px-5 text-center">
                          <div className="flex items-center justify-center gap-2">
                            {/* Reserva / Compra button */}
                            <button
                              onClick={() => onReserveClick(item)}
                              className="bg-slate-900 hover:bg-amber-600 text-amber-400 hover:text-slate-950 px-3 py-1.5 border border-slate-700 hover:border-amber-500 rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-xs cursor-pointer select-none transition-all font-sans"
                              title="Lançar Reserva / Pedido / Compra Direta"
                            >
                              <CalendarClock className="w-3.5 h-3.5 animate-pulse text-amber-500 hover:text-slate-950" />
                              <span>Reserva/Compra</span>
                            </button>
                            
                            {/* edit button */}
                            <button
                              onClick={() => onEditClick(item)}
                              className="p-1 px-2 bg-slate-900 hover:bg-slate-755 border border-slate-700 hover:border-slate-500 text-slate-300 rounded-lg cursor-pointer transition-colors"
                              title="Editar Todos os Campos"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-900/60 font-semibold border-t border-slate-700 text-xs">
                  {visibleColumns.valoresMov !== false ? (
                    <>
                      <td colSpan={colSpanBeforeValoresMov} className="py-4 px-5 text-right text-slate-400 uppercase tracking-wider font-bold">
                        Total em Valores em Movimentação:
                      </td>
                      <td className="py-4 px-5 text-right font-mono font-bold text-emerald-450 bg-emerald-950/20 text-sm">
                        {formatCurrency(totalValoresMovimentacao)}
                      </td>
                      {visibleColumns.movimentar !== false && <td className="py-4 px-5"></td>}
                      {visibleColumns.acoes !== false && <td className="py-4 px-5"></td>}
                    </>
                  ) : (
                    <td colSpan={colSpanBeforeValoresMov + (visibleColumns.movimentar !== false ? 1 : 0) + (visibleColumns.acoes !== false ? 1 : 0)} className="py-4 px-5 text-right text-slate-400 uppercase tracking-wider font-bold text-emerald-450">
                      Total em Valores em Movimentação: {formatCurrency(totalValoresMovimentacao)}
                    </td>
                  )}
                </tr>
              </tfoot>
            </table>
            );
          })()}
            <div className="md:hidden divide-y divide-slate-700/60">
              {paginatedMaterials.map((item, idx) => {
                const absoluteIdx = (currentPage - 1) * (pageSize || 30) + idx + 1;
                const hasDiscrepancy = item.estoqueReal !== item.estoqueVirtual;
                const rowValuation = typeof item.valoresMovimentacao === "number"
                  ? item.valoresMovimentacao
                  : parseFloat(String(item.valoresMovimentacao || "0"));

                return (
                  <div key={item.id} className="p-4 sm:p-5 space-y-3 bg-slate-800">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span 
                          onClick={() => toggleSelectMaterial(item.id)}
                          className={`font-mono text-xs font-bold px-2.5 py-0.5 rounded-full cursor-pointer select-none transition-all border ${
                            selectedMaterialIds.has(item.id)
                              ? "bg-emerald-500/25 text-emerald-400 border-emerald-500/60 font-black shadow-[0_0_8px_rgba(16,185,129,0.25)]"
                              : "bg-slate-900 text-slate-500 border-slate-700/80 hover:border-slate-500 hover:text-white"
                          }`}
                          title={`Linha ${item.rowIndex} no Sheets. Clique para selecionar/deselecionar para o PDF.`}
                        >
                          Reg {absoluteIdx}
                        </span>
                        <span className="bg-slate-900 text-emerald-450 border border-slate-700 px-2 py-0.5 rounded font-bold font-mono text-sm">
                          {item.codigo}
                        </span>
                      </div>
                      {hasDiscrepancy && (
                        <span className="text-[9px] bg-amber-950 text-amber-300 font-bold border border-amber-600/30 px-2 py-0.5 rounded flex items-center gap-1 animate-pulse">
                          Divergência
                        </span>
                      )}
                    </div>
                    
                    <div className="flex gap-3">
                      {/* Photo Thumbnail */}
                      {item.colunaK ? (() => {
                        const parsed = extractDrivePhotoUrl(item.colunaK);
                        return (
                          <div 
                            className="w-20 h-20 rounded-2xl overflow-hidden shrink-0 shadow-md ring-2 ring-emerald-400 shadow-emerald-500/60 shadow-lg cursor-pointer hover:scale-105 active:scale-95 transition-transform"
                            style={{
                              boxShadow: "0 0 15px rgba(16,185,129,0.7), inset 0 0 8px rgba(16,185,129,0.5)",
                              border: "2px solid #34d399"
                            }}
                            onClick={() => {
                              if (parsed) {
                                setLightboxPhoto({
                                  viewLink: parsed.viewLink,
                                  rawSrc: parsed.rawSrc,
                                  name: item.materia,
                                  formula: item.colunaK || ""
                                });
                              }
                            }}
                            title="Clique para ver foto ampliada do cadastro"
                          >
                            <MaterialPhoto
                              photoFormula={item.colunaK}
                              accessToken={accessToken}
                              title={item.materia}
                            />
                          </div>
                        );
                      })() : (
                        <button
                          onClick={() => onPhotoClick(item)}
                          className="w-20 h-20 rounded-2xl border border-dashed border-slate-700 hover:border-emerald-500/60 bg-slate-900 hover:bg-slate-750/30 text-slate-500 hover:text-emerald-450 flex flex-col items-center justify-center shrink-0 transition-all cursor-pointer gap-0.5"
                          title="Cadastrar Foto do Material"
                        >
                          <Camera className="w-5 h-5 text-slate-550" />
                          <span className="text-[8px] font-bold uppercase tracking-wider text-slate-500">Sem Foto</span>
                        </button>
                      )}
                      
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-white text-sm font-display truncate" title={item.materia}>{item.materia}</h4>
                        {item.local && (
                          <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1">
                            <MapPin className="w-3 h-3" />
                            <span>{item.local}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2 text-xs border-t border-slate-700">
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">Estoque Real</span>
                        <span className="font-extrabold font-mono text-emerald-400 text-sm">
                          {formatNumber(item.estoqueReal)} {item.umb}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">Estoque Virtual</span>
                        <span className="font-bold font-mono text-slate-300 text-sm">
                          {formatNumber(item.estoqueVirtual)} {item.umb}
                        </span>
                      </div>
                      <div className="col-span-2">
                        <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">Últ. Atualização do Material</span>
                        <span className="font-bold font-mono text-slate-300 text-[11px] block mt-0.5">
                          {item.colunaM ? formatDateTimeBR(item.colunaM) : <span className="text-slate-600 italic font-normal">-</span>}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">Preço Unitário</span>
                        <span className="font-semibold text-slate-300 font-mono">
                          {formatCurrency(item.precoUnitario)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">VALORES EM MOVIMENTAÇÃO</span>
                        <span className="font-bold text-white font-mono">
                          {formatCurrency(rowValuation)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">{item.headerL || "Responsável"}</span>
                        <span className="font-semibold text-teal-400 break-words block">
                          {item.colunaL || <span className="text-slate-500 italic">-</span>}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">{item.headerI || "Coluna I"}</span>
                        <span className="font-semibold text-slate-300 break-words block">
                          {item.colunaI || <span className="text-slate-500 italic">-</span>}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">{item.headerJ || "Coluna J"}</span>
                        <span className="font-semibold text-slate-300 break-words block">
                          {item.colunaJ || <span className="text-slate-500 italic">-</span>}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">{item.headerR || "Coluna R"}</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-semibold text-emerald-400 break-words block">
                            {item.colunaRValue || item.colunaR || <span className="text-slate-500 italic">-</span>}
                          </span>
                          {isMaterialLowStock(item, lowStockEquipments, reservations) && (
                            <span className="bg-rose-500/20 text-rose-400 text-[9px] font-bold px-1 rounded border border-rose-500/30 shrink-0">
                              Baixo
                            </span>
                          )}
                        </div>
                      </div>

                      {item.colunaP && (
                        <div className="col-span-2 bg-slate-900/50 p-2.5 rounded-xl border border-slate-700/60 flex items-center justify-between gap-2">
                          <div>
                            <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">Comparativo C x N (P)</span>
                            <span className="font-bold font-mono text-slate-300 text-xs mt-0.5 block">
                              {item.colunaN ? `Cópia Real (N): ${formatNumber(parseFloat(String(item.colunaN)) || 0)}` : ""}
                              {item.colunaO ? ` (${item.colunaO})` : ""}
                            </span>
                          </div>
                          <span className={`px-2.5 py-1 rounded-lg border font-mono text-[10px] font-black shrink-0 ${
                            item.colunaP.toLowerCase().includes("entrou")
                              ? "bg-emerald-950/40 text-emerald-400 border-emerald-500/20"
                              : item.colunaP.toLowerCase().includes("saiu")
                                ? "bg-rose-950/40 text-rose-400 border-rose-500/20"
                                : "bg-slate-900 text-slate-400 border-slate-750"
                          }`}>
                            {item.colunaP}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => onTransactionClick(item)}
                        className="flex-1 min-w-[130px] py-2 text-center bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-500/10"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        <span>Lançar Movimentação</span>
                      </button>
                      <button
                        onClick={() => onReserveClick(item)}
                        className="flex-1 min-w-[130px] py-2 text-center bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CalendarClock className="w-3.5 h-3.5" />
                        <span>Reserva/Compra</span>
                      </button>
                      <button
                        onClick={() => onPhotoClick(item)}
                        className={`py-2 px-3 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                          item.colunaK 
                            ? "bg-slate-900 text-emerald-350" 
                            : "bg-slate-700 hover:bg-slate-650 text-slate-200 border border-slate-650"
                        }`}
                        style={item.colunaK ? {
                          border: "2px solid #34d399",
                          boxShadow: "0 0 10px #10b981"
                        } : undefined}
                        title="Registrar / Ver Foto do Material"
                      >
                        <Camera className={`w-3.5 h-3.5 ${item.colunaK ? "text-emerald-300" : ""}`} />
                      </button>
                      <button
                        onClick={() => onEditClick(item)}
                        className="py-2 px-3 bg-slate-700 text-slate-200 border border-slate-650 hover:bg-slate-650 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        Editar
                      </button>
                    </div>
                  </div>

                );
              })}
              <div className="p-4 sm:p-5 bg-slate-900 border-t border-slate-700 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total em Valores em Movimentação:</span>
                  <span className="font-bold font-mono text-emerald-450 text-sm">{formatCurrency(totalValoresMovimentacao)}</span>
                </div>
              </div>
            </div>

            {/* Pagination Controls */}
            {renderPaginationControls()}
          </div>
          </>
        )}
      </div>

      {/* Lightbox / Visualizador de Fotos de Material */}
      {lightboxPhoto && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4 transition-all">
          <div className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl relative flex flex-col">
            
            {/* Lightbox Header */}
            <div className="p-4 px-6 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between">
              <div>
                <span className="text-[9px] uppercase tracking-wider font-extrabold text-emerald-400 font-mono">
                  Visualizador Integrado de Foto
                </span>
                <h3 className="text-sm md:text-base font-bold text-white font-display truncate max-w-sm md:max-w-md">
                  {lightboxPhoto.name}
                </h3>
              </div>
              
              <button
                onClick={() => setLightboxPhoto(null)}
                className="p-1.5 border border-slate-700 hover:border-slate-500 text-slate-400 hover:text-white rounded-lg transition-all cursor-pointer bg-slate-800 hover:bg-slate-700 focus:outline-none"
                title="Fechar Visualização"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Lightbox Body (Image Area) */}
            <div className="p-6 flex-1 flex items-center justify-center bg-slate-950 min-h-[300px] h-[50vh] max-h-[70vh] relative">
              <MaterialPhoto
                photoFormula={lightboxPhoto.formula}
                accessToken={accessToken}
                title={lightboxPhoto.name}
                className="max-w-full max-h-[50vh] object-contain rounded-xl select-none"
              />
            </div>

            {/* Lightbox Footer Actions */}
            <div className="p-4.5 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-3 flex-wrap">
              <span className="text-slate-400 text-[10px] italic">
                Foto armazenada na integração do Google Drive
              </span>

              <div className="flex items-center gap-2">
                <a
                  href={lightboxPhoto.viewLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Ver Original</span>
                </a>

                <button
                  onClick={() => setLightboxPhoto(null)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
                >
                  Fechar
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
