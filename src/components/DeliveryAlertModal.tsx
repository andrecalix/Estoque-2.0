import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Material, Reservation } from "../sheetsApi";
import { X, Bell, Check, Loader2, Calendar, AlertTriangle, CheckCircle, Info, Trash2, Camera, Upload, RotateCcw, CameraOff, ArrowLeft, Printer, Image as ImageIcon, Edit, Save } from "lucide-react";
import { motion } from "motion/react";
import { MaterialPhoto } from "./MaterialPhoto";

const extractDrivePhotoUrl = (formula: string | undefined): { viewLink: string; rawSrc: string } | null => {
  if (!formula) return null;
  if (formula.startsWith("http")) {
    return { viewLink: formula, rawSrc: formula };
  }
  const linkRegex = /"([^"]+)"/g;
  const matches = [...formula.matchAll(linkRegex)];
  if (matches.length >= 1) {
    const viewLink = matches[0][1];
    const rawSrc = matches.length >= 2 ? matches[1][1] : viewLink;
    return { viewLink, rawSrc };
  }
  return null;
};

const extractFileId = (url: string | undefined): string | null => {
  if (!url) return null;
  const dRegex = /\/file\/d\/([a-zA-Z0-9_-]+)/;
  const dMatch = url.match(dRegex);
  if (dMatch) return dMatch[1];

  const lh3Regex = /\/d\/([a-zA-Z0-9_-]{28,45})/;
  const lhMatch = url.match(lh3Regex);
  if (lhMatch) return lhMatch[1];

  const idRegex = /[?&]id=([a-zA-Z0-9_-]+)/;
  const idMatch = url.match(idRegex);
  if (idMatch) return idMatch[1];

  const clean = url.trim();
  if (clean.length >= 28 && clean.length <= 45 && !clean.includes("/") && !clean.includes(".") && !clean.includes("=")) {
    return clean;
  }

  return null;
};

interface DeliveryAlertModalProps {
  materials: Material[];
  reservations: Reservation[];
  onClose: () => void;
  onConfirmArrival: (reservation: Reservation, addToStock: boolean, photoBase64?: string) => Promise<void>;
  onDeleteReservation?: (reservation: Reservation) => Promise<void>;
  onUpdateArrivalDetails?: (rowIndex: number, photoBase64: string | null, newArrivalDateTime: string | null) => Promise<void>;
  accessToken: string;
}

export const DeliveryAlertModal: React.FC<DeliveryAlertModalProps> = ({
  materials,
  reservations,
  onClose,
  onConfirmArrival,
  onDeleteReservation,
  onUpdateArrivalDetails,
  accessToken,
}) => {
  const [isConfirmingId, setIsConfirmingId] = useState<number | null>(null);
  const [isDeletingId, setIsDeletingId] = useState<number | null>(null);
  const [confirmDeleteIndex, setConfirmDeleteIndex] = useState<number | null>(null);
  const [autoAddStock, setAutoAddStock] = useState(true);
  const [activeTab, setActiveTab] = useState<"TODOS" | "ATRASADOS" | "PERTOS" | "PRAZO" | "CONFIRMADOS">("TODOS");
  const [pdfProgress, setPdfProgress] = useState<string | null>(null);

  // Camera & Prove photograph wizard states - File uploads only
  const [captureReservation, setCaptureReservation] = useState<any | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);

  // States for editing confirmed reservation's arrival details
  const [editingRowIndex, setEditingRowIndex] = useState<number | null>(null);
  const [editArrivalDateTime, setEditArrivalDateTime] = useState<string>("");
  const [editPhotoBase64, setEditPhotoBase64] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false);

  const hoje = new Date().toISOString().split("T")[0];

  // Load files from Google Drive folder 1Kn5NJIIdWesoDWIj3CgpR0x7vphZN779
  const [folderFiles, setFolderFiles] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    const fetchFolderFiles = async () => {
      try {
        const query = `'1Kn5NJIIdWesoDWIj3CgpR0x7vphZN779' in parents and trashed = false`;
        const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name)&pageSize=1000`;
        const res = await fetch(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });
        if (res.ok) {
          const data = await res.json();
          if (active && data.files) {
            setFolderFiles(data.files);
          }
        }
      } catch (err) {
        console.error("Erro ao buscar fotos da pasta do Drive:", err);
      }
    };
    fetchFolderFiles();
    return () => {
      active = false;
    };
  }, [accessToken]);

  // Precompute folder files map to optimize search from O(N) to O(1)
  const folderFilesMap = useMemo(() => {
    const codeMap = new Map<string, string>();
    const nameMap = new Map<string, string>();
    
    const removeExt = (filename: string) => {
      return filename.replace(/\.[^/.]+$/, "");
    };

    folderFiles.forEach((f) => {
      const cleanName = removeExt(f.name).trim().toUpperCase();
      if (cleanName) {
        codeMap.set(cleanName, f.id);
        nameMap.set(cleanName, f.id);
      }
    });

    return { codeMap, nameMap, rawFiles: folderFiles };
  }, [folderFiles]);

  // Helper to find and format matching file using the precomputed maps
  const getMaterialFolderPhoto = useCallback((materialCodigo: string, materialMateria: string) => {
    const code = String(materialCodigo || "").trim().toUpperCase();
    const name = String(materialMateria || "").trim().toUpperCase();
    if (!code && !name) return null;

    // 1. Direct match (O(1) lookup)
    if (code) {
      const directCodeId = folderFilesMap.codeMap.get(code);
      if (directCodeId) {
        return `=HYPERLINK("https://drive.google.com/file/d/${directCodeId}/view"; IMAGE("https://docs.google.com/uc?export=view&id=${directCodeId}"))`;
      }
    }
    if (name) {
      const directNameId = folderFilesMap.nameMap.get(name);
      if (directNameId) {
        return `=HYPERLINK("https://drive.google.com/file/d/${directNameId}/view"; IMAGE("https://docs.google.com/uc?export=view&id=${directNameId}"))`;
      }
    }

    // 2. Substring fallback
    const removeExt = (filename: string) => {
      return filename.replace(/\.[^/.]+$/, "");
    };

    if (code) {
      const found = folderFilesMap.rawFiles.find((f) => {
        const fn = removeExt(f.name).trim().toUpperCase();
        return fn.includes(code) || code.includes(fn);
      });
      if (found) {
        return `=HYPERLINK("https://drive.google.com/file/d/${found.id}/view"; IMAGE("https://docs.google.com/uc?export=view&id=${found.id}"))`;
      }
    }

    if (name) {
      const found = folderFilesMap.rawFiles.find((f) => {
        const fn = removeExt(f.name).trim().toUpperCase();
        return fn.includes(name) || name.includes(fn);
      });
      if (found) {
        return `=HYPERLINK("https://drive.google.com/file/d/${found.id}/view"; IMAGE("https://docs.google.com/uc?export=view&id=${found.id}"))`;
      }
    }

    return null;
  }, [folderFilesMap]);

  const parseSheetDateToDate = (val: string | number | undefined): Date | null => {
    if (!val) return null;
    const str = String(val).trim();
    if (!str) return null;

    const num = Number(str);
    if (!isNaN(num) && num > 30000 && num < 60000) {
      const msSinceEpoch = Math.round((num - 25569) * 86400 * 1000);
      const d = new Date(msSinceEpoch);
      if (!isNaN(d.getTime())) {
        return d;
      }
    }

    if (str.includes("/")) {
      const parts = str.split(" ");
      const dateParts = parts[0].split("/");
      if (dateParts.length === 3) {
        const day = parseInt(dateParts[0], 10);
        const month = parseInt(dateParts[1], 10) - 1;
        const year = parseInt(dateParts[2], 10);
        const d = new Date(year, month, day);
        if (!isNaN(d.getTime())) {
          return d;
        }
      }
    }

    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      return d;
    }
    return null;
  };

  // Map pending reservations and link material details
  const pendingReservations = useMemo(() => {
    return reservations
      .filter((r) => r.status !== "Chegou")
      .map((r) => {
        const mat = materials.find((m) => m.codigo === r.materialCodigo);
        const name = mat ? mat.materia : r.materialMateria || "Material Desconhecido";
        
        const dHoje = new Date(hoje);
        dHoje.setHours(0, 0, 0, 0);

        const dEst = parseSheetDateToDate(r.dataChegada);
        let diffDays = 999;
        if (dEst) {
          const dEstClean = new Date(dEst);
          dEstClean.setHours(0, 0, 0, 0);
          const diffMs = dEstClean.getTime() - dHoje.getTime();
          diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
        }

        let category: "ATRASADOS" | "PERTOS" | "PRAZO" = "PRAZO";
        if (diffDays < 0) {
          category = "ATRASADOS";
        } else if (diffDays <= 3) {
          category = "PERTOS";
        }

        let photoFormula = mat ? mat.colunaK : "";
        if (!photoFormula) {
          const folderPhoto = getMaterialFolderPhoto(r.materialCodigo, name);
          if (folderPhoto) {
            photoFormula = folderPhoto;
          }
        }

        return {
          ...r,
          materialName: name,
          umb: mat ? mat.umb : "UN",
          materialPhotoFormula: photoFormula,
          materialColunaI: mat ? mat.colunaI : "",
          diffDays,
          category,
        };
      });
  }, [reservations, materials, hoje, getMaterialFolderPhoto]);

  // Count metrics
  const delayedList = useMemo(() => pendingReservations.filter((r) => r.category === "ATRASADOS"), [pendingReservations]);
  const nearList = useMemo(() => pendingReservations.filter((r) => r.category === "PERTOS"), [pendingReservations]);
  const onTimeList = useMemo(() => pendingReservations.filter((r) => r.category === "PRAZO"), [pendingReservations]);

  const confirmedList = useMemo(() => {
    return reservations
      .filter((r) => r.status === "Chegou")
      .map((r) => {
        const mat = materials.find((m) => m.codigo === r.materialCodigo);
        const name = mat ? mat.materia : r.materialMateria || "Material Desconhecido";
        
        let photoFormula = mat ? mat.colunaK : "";
        if (!photoFormula) {
          const folderPhoto = getMaterialFolderPhoto(r.materialCodigo, name);
          if (folderPhoto) {
            photoFormula = folderPhoto;
          }
        }

        return {
          ...r,
          materialName: name,
          umb: mat ? mat.umb : "UN",
          materialPhotoFormula: photoFormula,
          materialColunaI: mat ? mat.colunaI : "",
        };
      })
      .sort((a, b) => b.rowIndex - a.rowIndex);
  }, [reservations, materials, getMaterialFolderPhoto]);

  const displayedReservations = useMemo(() => {
    return activeTab === "CONFIRMADOS"
      ? confirmedList
      : pendingReservations.filter((r) => {
          if (activeTab === "TODOS") return true;
          return r.category === activeTab;
        });
  }, [activeTab, confirmedList, pendingReservations]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCapturedPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleConfirmRow = async (resItem: any) => {
    setIsConfirmingId(resItem.rowIndex);
    try {
      const orig = reservations.find((item) => item.rowIndex === resItem.rowIndex);
      if (orig) {
        await onConfirmArrival(orig, autoAddStock);
      }
    } catch (err: any) {
      alert("Falha ao atualizar chegada: " + err.message);
    } finally {
      setIsConfirmingId(null);
    }
  };

  const handleConfirmDelete = async (resItem: any) => {
    if (!onDeleteReservation) return;
    setIsDeletingId(resItem.rowIndex);
    try {
      const orig = reservations.find((item) => item.rowIndex === resItem.rowIndex);
      if (orig) {
        await onDeleteReservation(orig);
        setConfirmDeleteIndex(null);
      }
    } catch (err: any) {
      alert("Falha ao excluir registro: " + err.message);
    } finally {
      setIsDeletingId(null);
    }
  };

  const handleEditFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditPhotoBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveEditArrivalDetails = async (rowIndex: number) => {
    if (!onUpdateArrivalDetails) return;
    setIsSavingEdit(true);
    try {
      await onUpdateArrivalDetails(rowIndex, editPhotoBase64, editArrivalDateTime);
      setEditingRowIndex(null);
      setEditPhotoBase64(null);
      setEditArrivalDateTime("");
    } catch (err: any) {
      alert("Erro ao salvar alterações: " + (err.message || err));
    } finally {
      setIsSavingEdit(false);
    }
  };

  const formatDateBR = (dateStr: string | number | undefined) => {
    if (!dateStr) return "-";
    const str = String(dateStr).trim();
    if (!str) return "-";

    const num = Number(str);
    if (!isNaN(num) && num > 30000 && num < 60000) {
      const msSinceEpoch = Math.round((num - 25569) * 86400 * 1000);
      const date = new Date(msSinceEpoch);
      if (!isNaN(date.getTime())) {
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
      }
    }

    if (str.includes("-")) {
      const parts = str.split("-");
      if (parts.length === 3) {
        if (parts[0].length === 4) {
          return `${parts[2]}/${parts[1]}/${parts[0]}`;
        }
        return `${parts[0]}/${parts[1]}/${parts[2]}`;
      }
    }
    return str;
  };

  const formatSheetDate = (val: string | number | undefined): string => {
    if (!val) return "";
    const str = String(val).trim();
    if (!str) return "";
    
    const num = Number(str);
    if (!isNaN(num) && num > 30000 && num < 60000) {
      // Google Sheets serial date start: Dec 30, 1899
      const msSinceEpoch = Math.round((num - 25569) * 86400 * 1000);
      const date = new Date(msSinceEpoch);
      if (!isNaN(date.getTime())) {
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
      }
    }
    return str;
  };

  const fetchBase64FromDriveUrl = async (formula: string | undefined): Promise<string | null> => {
    if (!formula) return null;
    const parsed = extractDrivePhotoUrl(formula);
    if (!parsed) return null;
    
    const fileId = extractFileId(parsed.rawSrc) || extractFileId(parsed.viewLink);
    if (!fileId) return null;

    const blobToDataURL = (blob: Blob): Promise<string> => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    };

    // Layer 1: Fetch Google Drive metadata to get public-signed thumbnailLink (lightning fast, super robust, no CORS)
    try {
      const metaUrl = `https://www.googleapis.com/drive/v3/files/${fileId}?fields=thumbnailLink`;
      const r = await fetch(metaUrl, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (r.ok) {
        const meta = await r.json();
        if (meta.thumbnailLink) {
          // Adjust thumbnail resolution to high-res (e.g., =s500 is pristine for PDF)
          const highResUrl = meta.thumbnailLink.replace(/=s\d+$/, "=s500");
          const thumbResp = await fetch(highResUrl);
          if (thumbResp.ok) {
            const thumbBlob = await thumbResp.blob();
            const thumbBase64 = await blobToDataURL(thumbBlob);
            if (thumbBase64 && thumbBase64.startsWith("data:image")) {
              return thumbBase64;
            }
          }
        }
      }
    } catch (metaErr) {
      console.warn("Could not retrieve base64 via thumbnailLink metadata for fileId:", fileId, metaErr);
    }

    // Layer 2: Fetch alternate media binary (authenticated blob download)
    try {
      const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (response.ok) {
        const blob = await response.blob();
        const base64 = await blobToDataURL(blob);
        if (base64 && base64.startsWith("data:image")) {
          return base64;
        }
      }
    } catch (err) {
      console.warn("Authed media binary fetch failed in PDF generator:", err);
    }

    // Layer 3: Final Fallback to LH3 Public Google Usercontent Proxy
    try {
      const proxyUrl = `https://lh3.googleusercontent.com/d/${fileId}`;
      const response = await fetch(proxyUrl);
      if (response.ok) {
        const blob = await response.blob();
        const base64 = await blobToDataURL(blob);
        if (base64 && base64.startsWith("data:image")) {
          return base64;
        }
      }
    } catch (e) {
      console.error("Direct public proxy base64 load also failed for PDF:", e);
    }

    return null;
  };

  const handleGeneratePDF = async (category: "TODOS" | "ATRASADOS" | "PERTOS" | "PRAZO" | "CONFIRMADOS") => {
    setPdfProgress("Iniciando a geração do PDF...");
    try {
      const { jsPDF } = await import("jspdf");
      
      const itemsToPrint = category === "CONFIRMADOS"
        ? confirmedList
        : pendingReservations.filter((r) => {
            if (category === "TODOS") return true;
            return r.category === category;
          });

      if (itemsToPrint.length === 0) {
        alert("Não existem registros nesta lista para gerar o PDF.");
        setPdfProgress(null);
        return;
      }

      setPdfProgress("Carregando recursos e fotos dos materiais...");

      const resolvedPhotos = await Promise.all(
        itemsToPrint.map(async (item, idx) => {
          setPdfProgress(`Buscando imagens (${idx + 1}/${itemsToPrint.length})...`);
          
          let materialPhoto: string | null = null;
          if (item.materialPhotoFormula) {
            materialPhoto = await fetchBase64FromDriveUrl(item.materialPhotoFormula);
          }
          
          let comprovantePhoto: string | null = null;
          if ((item as any).fotoComprovacao) {
            comprovantePhoto = await fetchBase64FromDriveUrl((item as any).fotoComprovacao);
          }

          let materialIPhoto: string | null = null;
          if ((item as any).materialColunaI) {
            materialIPhoto = await fetchBase64FromDriveUrl((item as any).materialColunaI);
          }

          return {
            materialPhoto,
            comprovantePhoto,
            materialIPhoto
          };
        })
      );

      setPdfProgress("Processando e desenhando o layout do PDF...");

      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

      const PAGE_WIDTH = 210;
      const PAGE_HEIGHT = 297;
      const MARGIN_LEFT = 15;
      const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_LEFT * 2; // 180mm

      let currentPage = 1;

      const drawHeader = (pageNum: number) => {
        // Slate-900 Block Header
        doc.setFillColor(15, 23, 42);
        doc.rect(MARGIN_LEFT, 15, CONTENT_WIDTH, 22, "F");

        // Emerald-500 Highlight line
        doc.setFillColor(16, 185, 129);
        doc.rect(MARGIN_LEFT, 37, CONTENT_WIDTH, 1.2, "F");

        // Title text
        doc.setTextColor(255, 255, 255);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(10);
        doc.text("EM ESTOQUE INTEGRADO", MARGIN_LEFT + 6, 23);

        doc.setFontSize(13);
        doc.text("NOTIFICAÇÃO DE PREVISÃO DE MATERIAIS", MARGIN_LEFT + 6, 31);

        // Metadata block
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);

        const filterLabels: Record<string, string> = {
          TODOS: "TODAS AS ENTREGAS PREVISTAS (GERAL)",
          ATRASADOS: "SINAL VERMELHO: ENTREGAS EM ATRASO",
          PERTOS: "SINAL AMARELO: PERTO DE CHEGAR (ATÉ 3 DIAS)",
          PRAZO: "SINAL VERDE: ENTREGAS NO PRAZO",
          CONFIRMADOS: "ENTREGAS RECEBIDAS (CONFIRMADOS FISICAMENTE)",
        };

        const todayBR = new Date().toLocaleDateString("pt-BR");
        const timeBR = new Date().toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' });

        doc.text(`Filtro Selecionado: ${filterLabels[category] || category}`, MARGIN_LEFT, 45);
        doc.text(`Data de Emissão: ${todayBR} às ${timeBR}   |   Total de Itens: ${itemsToPrint.length}`, MARGIN_LEFT, 49.5);
        doc.text(`Página ${pageNum}`, PAGE_WIDTH - MARGIN_LEFT - 16, 45, { align: "left" });

        // Table headers (Slate-800)
        doc.setFillColor(30, 41, 59);
        doc.rect(MARGIN_LEFT, 54, CONTENT_WIDTH, 8, "F");

        doc.setTextColor(255, 255, 255);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(7.5);

        doc.text("ID / DATA PREV.", MARGIN_LEFT + 1, 59.5);
        doc.text("CÓDIGO", MARGIN_LEFT + 25, 59.5);
        doc.text("DESCRIÇÃO DO MATERIAL", MARGIN_LEFT + 45, 59.5);
        doc.text("QTD / UMB", MARGIN_LEFT + 93, 59.5);
        doc.text("FOTO (K)", MARGIN_LEFT + 109, 59.5);
        doc.text("FOTO (I)", MARGIN_LEFT + 127, 59.5);
        doc.text(category === "CONFIRMADOS" ? "COMPROVANTE" : "SITUAÇÃO", MARGIN_LEFT + 145, 59.5);
      };

      let yCoord = 62;
      drawHeader(currentPage);

      for (let i = 0; i < itemsToPrint.length; i++) {
        const item = itemsToPrint[i];
        const rowHeight = 24;

        if (yCoord + rowHeight > PAGE_HEIGHT - 20) {
          doc.addPage();
          currentPage++;
          yCoord = 62;
          drawHeader(currentPage);
        }

        // Zebra striping
        if (i % 2 === 0) {
          doc.setFillColor(248, 250, 252);
          doc.rect(MARGIN_LEFT, yCoord, CONTENT_WIDTH, rowHeight, "F");
        }

        // Separator line
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.1);
        doc.line(MARGIN_LEFT, yCoord + rowHeight, PAGE_WIDTH - MARGIN_LEFT, yCoord + rowHeight);

        // Column 1: ID & Date
        doc.setFillColor(241, 245, 249);
        doc.roundedRect(MARGIN_LEFT + 1, yCoord + 4, 21, 4.5, 1, 1, "F");
        
        doc.setTextColor(51, 65, 85);
        doc.setFont("Courier", "bold");
        doc.setFontSize(7);
        doc.text(String(item.id), MARGIN_LEFT + 2.5, yCoord + 7.2);

        doc.setFont("Helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(15, 23, 42);
        doc.text(formatDateBR(item.dataChegada), MARGIN_LEFT + 1, yCoord + 15);
        
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(6);
        doc.setTextColor(148, 163, 184);
        doc.text("Previsão", MARGIN_LEFT + 1, yCoord + 18.2);

        // Actual arrival timestamp (only if confirmed)
        const formattedArrival = item.dataHoraChegadaReal ? formatSheetDate(item.dataHoraChegadaReal) : formatDateBR(item.dataRegistro);
        if (category === "CONFIRMADOS" && formattedArrival && formattedArrival !== "-") {
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(5);
          doc.setTextColor(16, 185, 129);
          doc.text("Real:", MARGIN_LEFT + 1, yCoord + 20.8);
          doc.text(formattedArrival.split(" ")[0], MARGIN_LEFT + 1, yCoord + 22.8);
        }

        // Column 2: Material Código
        doc.setFont("Courier", "bold");
        doc.setFontSize(8);
        doc.setTextColor(5, 150, 105);
        doc.text(item.materialCodigo, MARGIN_LEFT + 25, yCoord + 11.5);

        // Column 3: Material Descrição
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(15, 23, 42);
        const splitText = doc.splitTextToSize(item.materialName || "Material Desconhecido", 45);
        doc.text(splitText, MARGIN_LEFT + 45, yCoord + 8);

        doc.setFont("Helvetica", "normal");
        doc.setFontSize(6);
        doc.setTextColor(100, 116, 139);
        doc.text(`Registro: ${formatDateBR(item.dataRegistro) || "-"}`, MARGIN_LEFT + 45, yCoord + 17);
        doc.text(`Linha planilha: ${item.rowIndex}`, MARGIN_LEFT + 45, yCoord + 20.2);

        // Column 4: Qtd / UMB
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(15, 23, 42);
        doc.text(`${item.quantidade}`, MARGIN_LEFT + 93, yCoord + 11.5);
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(7);
        doc.setTextColor(71, 85, 105);
        doc.text(`${item.umb}`, MARGIN_LEFT + 93, yCoord + 16.5);

        // Column 5: Foto do Material K (Foto Mat.)
        const photos = resolvedPhotos[i];
        if (photos.materialPhoto) {
          try {
            doc.setFillColor(15, 23, 42);
            doc.rect(MARGIN_LEFT + 109, yCoord + 3, 15, 15, "F");
            doc.addImage(photos.materialPhoto, "JPEG", MARGIN_LEFT + 110, yCoord + 4, 13, 13);
          } catch (err) {
            console.warn(err);
            doc.setFont("Helvetica", "normal");
            doc.setFontSize(5);
            doc.setTextColor(148, 163, 184);
            doc.text("[Erro Foto]", MARGIN_LEFT + 110, yCoord + 10);
          }
        } else {
          doc.setFillColor(241, 245, 249);
          doc.roundedRect(MARGIN_LEFT + 109, yCoord + 3, 15, 15, 1, 1, "F");
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(5.5);
          doc.setTextColor(148, 163, 184);
          doc.text("Sem Foto", MARGIN_LEFT + 111.5, yCoord + 10.5);
        }

        // Column 6: Foto Registro Coluna I (Foto Reg.)
        if (photos.materialIPhoto) {
          try {
            doc.setFillColor(15, 23, 42);
            doc.rect(MARGIN_LEFT + 127, yCoord + 3, 15, 15, "F");
            doc.addImage(photos.materialIPhoto, "JPEG", MARGIN_LEFT + 128, yCoord + 4, 13, 13);
          } catch (err) {
            console.warn(err);
            doc.setFont("Helvetica", "normal");
            doc.setFontSize(5);
            doc.setTextColor(148, 163, 184);
            doc.text("[Erro Foto I]", MARGIN_LEFT + 128, yCoord + 10);
          }
        } else {
          doc.setFillColor(241, 245, 249);
          doc.roundedRect(MARGIN_LEFT + 127, yCoord + 3, 15, 15, 1, 1, "F");
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(5.5);
          doc.setTextColor(148, 163, 184);
          doc.text("Sem Foto I", MARGIN_LEFT + 129, yCoord + 10.5);
        }

        // Column 7: Comprovante OR Situação (Status)
        if (category === "CONFIRMADOS") {
          if (photos.comprovantePhoto) {
            try {
              doc.setFillColor(15, 23, 42);
              doc.rect(MARGIN_LEFT + 145, yCoord + 3, 18, 15, "F");
              doc.addImage(photos.comprovantePhoto, "JPEG", MARGIN_LEFT + 146, yCoord + 4, 16, 13);
            } catch (err) {
              console.warn(err);
              doc.setFont("Helvetica", "normal");
              doc.setFontSize(5);
              doc.text("[Erro Recibo]", MARGIN_LEFT + 146, yCoord + 10);
            }
          } else {
            doc.setFillColor(240, 253, 244);
            doc.roundedRect(MARGIN_LEFT + 145, yCoord + 3, 18, 15, 1, 1, "F");
            doc.setFont("Helvetica", "bold");
            doc.setFontSize(5.5);
            doc.setTextColor(22, 101, 52);
            doc.text("Recebido", MARGIN_LEFT + 147.5, yCoord + 8.5);
            doc.setFontSize(4.5);
            doc.setTextColor(100, 116, 139);
            doc.text("Sem comprov.", MARGIN_LEFT + 146, yCoord + 12.5);
          }
        } else {
          const cat = (item as any).category || category;
          let badgeText = "No Prazo";
          let bgR = 240, bgG = 253, bgB = 244;
          let textR = 21, textG = 128, textB = 61;

          if (cat === "ATRASADOS") {
            badgeText = `Atrasado\n(${Math.abs((item as any).diffDays || 0)}d)`;
            bgR = 254; bgG = 242; bgB = 242;
            textR = 185; textG = 28; textB = 28;
          } else if (cat === "PERTOS") {
            badgeText = `Perto\n(${(item as any).diffDays}d)`;
            bgR = 255; bgG = 251; bgB = 235;
            textR = 180; textG = 83; textB = 9;
          }

          doc.setFillColor(bgR, bgG, bgB);
          doc.roundedRect(MARGIN_LEFT + 145, yCoord + 4, 18, 12, 1, 1, "F");
          doc.setTextColor(textR, textG, textB);
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(6);
          const lines = badgeText.split("\n");
          if (lines.length > 1) {
            doc.text(lines[0], MARGIN_LEFT + 154, yCoord + 8, { align: "center" });
            doc.text(lines[1], MARGIN_LEFT + 154, yCoord + 12, { align: "center" });
          } else {
            doc.text(badgeText, MARGIN_LEFT + 154, yCoord + 10, { align: "center" });
          }
        }

        yCoord += rowHeight;
      }

      // Append Elegant footer to each page
      for (let p = 1; p <= currentPage; p++) {
        doc.setPage(p);
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(6.5);
        doc.setTextColor(148, 163, 184);
        doc.text("SISTEMA ESTOQUE INTEGRADO - RELATÓRIO DO CONTROLE DE PREVISÕES DE COMPRAS", MARGIN_LEFT, PAGE_HEIGHT - 10);
        doc.text(`Página ${p} de ${currentPage}`, PAGE_WIDTH - MARGIN_LEFT - 22, PAGE_HEIGHT - 10);
      }

      const categoryNames: Record<string, string> = {
        TODOS: "todos_previstos",
        ATRASADOS: "materiais_atrasados",
        PERTOS: "perto_de_chegar",
        PRAZO: "no_prazo",
        CONFIRMADOS: "confirmados_entregues",
      };
      
      const fileName = `relatorio_previsao_${categoryNames[category] || "geral"}_${new Date().toISOString().split("T")[0]}.pdf`;
      doc.save(fileName);
      setPdfProgress(null);
    } catch (err: any) {
      console.error(err);
      alert("Falha ao gerar o PDF: " + err.message);
      setPdfProgress(null);
    }
  };

  // Camera / photo-capture overlay wizard
  if (captureReservation) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/98 backdrop-blur-md flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden flex flex-col shadow-2xl relative"
        >
          {/* Header */}
          <div className="p-4 bg-slate-850 border-b border-slate-800 flex items-center justify-between">
            <button
              onClick={() => {
                setCaptureReservation(null);
                setCapturedPhoto(null);
              }}
              className="p-1 px-2.5 bg-slate-805 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer flex items-center gap-1 text-[10px] sm:text-xs font-bold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar</span>
            </button>
            <h3 className="font-extrabold text-white text-[11px] sm:text-xs tracking-tight font-display uppercase">
              Foto de Comprovação
            </h3>
            <span className="text-[9px] sm:text-[10px] bg-emerald-950 font-bold border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-lg font-mono">
              Pedido: {captureReservation.id}
            </span>
          </div>

          {/* Content */}
          <div className="p-5 flex-1 flex flex-col items-center justify-center space-y-4">
            <div className="text-center">
              <span className="text-[8px] sm:text-[9px] uppercase tracking-widest text-slate-500 font-black block">Material Selecionado</span>
              <p className="text-xs font-semibold text-slate-205 leading-relaxed">{captureReservation.materialName}</p>
              <p className="text-[10px] font-mono text-emerald-400 mt-0.5">Pendência: {captureReservation.quantidade} {captureReservation.umb}</p>
            </div>

            {/* Picture Select OR picture preview */}
            <div className="w-full aspect-video bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 relative flex items-center justify-center">
              {!capturedPhoto ? (
                <div className="w-full h-full p-4 flex flex-col items-center justify-center text-center relative hover:bg-slate-900/60 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    title="Selecione uma foto salva"
                  />
                  <div className="p-3 bg-emerald-550/10 border border-emerald-500/25 rounded-2xl text-emerald-400 mb-2.5">
                    <ImageIcon className="w-5.5 h-5.5 text-emerald-450" />
                  </div>
                  <strong className="text-white text-[11px] block">Clique para selecionar foto salva do comprovante</strong>
                  <span className="text-slate-500 text-[9px] mt-1 block uppercase font-mono">JPEG, PNG de arquivo salvo (Até 10MB)</span>
                </div>
              ) : (
                <>
                  {/* Snapshot Preview */}
                  <img
                    src={capturedPhoto}
                    alt="Captured Proof"
                    className="w-full h-full object-contain"
                  />
                  <span className="absolute top-3 left-3 bg-emerald-500 text-slate-950 font-black text-[9px] uppercase px-2 py-0.5 rounded-md shadow-md">
                    Foto Carregada
                  </span>

                  <button
                    onClick={() => {
                      setCapturedPhoto(null);
                    }}
                    className="absolute bottom-4 right-4 p-2 bg-slate-900/90 hover:bg-slate-800 text-white rounded-xl shadow-lg border border-slate-800 transition-colors flex items-center gap-1 text-[9px] font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-500" />
                    <span>Alterar Foto</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Footer actions */}
          <div className="p-4 bg-slate-850 border-t border-slate-800 flex items-center justify-end gap-2 shrink-0">
            <button
              onClick={() => {
                setCaptureReservation(null);
                setCapturedPhoto(null);
              }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-333 text-slate-300 font-bold rounded-xl text-xs cursor-pointer transition-colors"
            >
              Cancelar
            </button>

            <button
              onClick={async () => {
                if (!capturedPhoto) {
                  alert("Por favor, selecione uma foto de comprovação primeiro.");
                  return;
                }
                setIsConfirmingId(captureReservation.rowIndex);
                try {
                  const orig = reservations.find((item) => item.rowIndex === captureReservation.rowIndex);
                  if (orig) {
                    await onConfirmArrival(orig, autoAddStock, capturedPhoto);
                    setCaptureReservation(null);
                    setCapturedPhoto(null);
                  }
                } catch (err: any) {
                  alert("Erro ao enviar imagem do comprovante: " + err.message);
                } finally {
                  setIsConfirmingId(null);
                }
              }}
              disabled={!capturedPhoto || isConfirmingId === captureReservation.rowIndex}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-extrabold rounded-xl text-xs flex items-center gap-2 cursor-pointer transition-all disabled:cursor-not-allowed uppercase tracking-wider"
            >
              {isConfirmingId === captureReservation.rowIndex ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Enviando Comprovante...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 font-bold" />
                  <span>Confirmar Recebimento</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // If there are no reservations registered at all, don't show anything or skip
  if (reservations.length === 0) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98 }}
        className="w-full h-full bg-slate-900 flex flex-col"
      >
        {/* Header alert */}
        <div className="p-4 px-6 bg-gradient-to-r from-amber-500/20 via-slate-850 to-slate-850 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="p-2 bg-amber-500 text-slate-950 rounded-xl flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Bell className="w-4 h-4 animate-bounce" />
            </span>
            <div>
              <h3 className="font-extrabold text-white text-sm sm:text-base tracking-tight font-display flex items-center gap-2">
                NOTIFICAÇÃO DE MATERIAIS PREVISTOS
              </h3>
              <p className="text-slate-400 text-[10px] sm:text-xs mt-0.5">
                Existem <span className="font-bold text-amber-400">{pendingReservations.length} entregas agendadas</span> pendentes de recebimento físico.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 px-2.5 bg-slate-800 hover:bg-slate-700/85 text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic metrics Dashboard banner - HIGHLY COMPACT RESPONSIVE SLIM CARDS */}
        <div className="p-2 sm:p-3 bg-slate-950/30 border-b border-slate-800/60 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1.5 sm:gap-2.5 shrink-0 select-none">
          <div
            onClick={() => setActiveTab("TODOS")}
            className={`p-1.5 sm:p-2 px-1.5 sm:px-3 rounded-lg border cursor-pointer transition-all flex items-center justify-between gap-1 h-12 sm:h-11 ${
              activeTab === "TODOS" ? "bg-slate-800 border-slate-600 font-bold" : "bg-slate-900/65 border-slate-850 hover:border-slate-800"
            }`}
          >
            <span className="text-[8px] sm:text-[10px] font-bold text-slate-300 uppercase tracking-tight sm:tracking-wider leading-none text-left">TODOS</span>
            <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => handleGeneratePDF("TODOS")}
                className="p-1 hover:bg-slate-700/80 rounded-md text-slate-400 hover:text-emerald-400 transition-colors border border-transparent hover:border-slate-600 bg-slate-950/40 cursor-pointer"
                title="Gerar PDF de TODOS"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
              <span className="text-sm sm:text-base font-black text-white font-mono leading-none">{pendingReservations.length}</span>
            </div>
          </div>

          <div
            onClick={() => setActiveTab("ATRASADOS")}
            className={`p-1.5 sm:p-2 px-1.5 sm:px-3 rounded-lg border cursor-pointer transition-all flex items-center justify-between gap-1 h-12 sm:h-11 ${
              activeTab === "ATRASADOS" ? "bg-rose-950/40 border-rose-500/80" : "bg-slate-900/65 border-slate-850 hover:border-rose-950/30"
            }`}
          >
            <span className="text-[8px] sm:text-[10px] font-bold text-rose-450 uppercase tracking-tight sm:tracking-wider leading-none text-left">ATRASADOS</span>
            <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => handleGeneratePDF("ATRASADOS")}
                className="p-1 hover:bg-rose-900/40 rounded-md text-rose-400 hover:text-rose-300 transition-colors border border-transparent hover:border-rose-800 bg-slate-950/40 cursor-pointer"
                title="Gerar PDF de ATRASADOS"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
              <div className="flex items-center gap-1 leading-none">
                <span className="text-sm sm:text-base font-black text-rose-450 font-mono leading-none">{delayedList.length}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping inline-block"></span>
              </div>
            </div>
          </div>

          <div
            onClick={() => setActiveTab("PERTOS")}
            className={`p-1.5 sm:p-2 px-1.5 sm:px-3 rounded-lg border cursor-pointer transition-all flex items-center justify-between gap-1 h-12 sm:h-11 ${
              activeTab === "PERTOS" ? "bg-amber-955 border-amber-500/80" : "bg-slate-900/65 border-slate-850 hover:border-amber-955"
            }`}
          >
            <span className="text-[8px] sm:text-[10px] font-bold text-amber-400 uppercase tracking-tight sm:tracking-wider leading-none text-left overflow-hidden text-ellipsis whitespace-nowrap">
              <span className="inline sm:hidden">PERTO</span>
              <span className="hidden sm:inline">PERTO DE CHEGAR</span>
            </span>
            <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => handleGeneratePDF("PERTOS")}
                className="p-1 hover:bg-amber-900/40 rounded-md text-amber-400 hover:text-amber-305 transition-colors border border-transparent hover:border-amber-800 bg-slate-950/40 cursor-pointer"
                title="Gerar PDF de PERTO DE CHEGAR"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
              <span className="text-sm sm:text-base font-black text-amber-400 font-mono leading-none">{nearList.length}</span>
            </div>
          </div>

          <div
            onClick={() => setActiveTab("PRAZO")}
            className={`p-1.5 sm:p-2 px-1.5 sm:px-3 rounded-lg border cursor-pointer transition-all flex items-center justify-between gap-1 h-12 sm:h-11 ${
              activeTab === "PRAZO" ? "bg-emerald-950/20 border-emerald-555" : "bg-slate-900/65 border-slate-850 hover:border-emerald-955"
            }`}
          >
            <span className="text-[8px] sm:text-[10px] font-bold text-emerald-400 uppercase tracking-tight sm:tracking-wider leading-none text-left">NO PRAZO</span>
            <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => handleGeneratePDF("PRAZO")}
                className="p-1 hover:bg-emerald-900/40 rounded-md text-emerald-400 hover:text-emerald-305 transition-colors border border-transparent hover:border-emerald-800 bg-slate-950/40 cursor-pointer"
                title="Gerar PDF de NO PRAZO"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
              <span className="text-sm sm:text-base font-black text-emerald-450 font-mono leading-none">{onTimeList.length}</span>
            </div>
          </div>

          <div
            onClick={() => setActiveTab("CONFIRMADOS")}
            className={`p-1.5 sm:p-2 px-1.5 sm:px-3 rounded-lg border cursor-pointer transition-all flex items-center justify-between gap-1 h-12 sm:h-11 ${
              activeTab === "CONFIRMADOS" ? "bg-emerald-950/40 border-emerald-500/80" : "bg-slate-900/65 border-slate-850 hover:border-emerald-955"
            }`}
          >
            <span className="text-[8px] sm:text-[10px] font-bold text-emerald-400 uppercase tracking-tight sm:tracking-wider leading-none text-left">CONFIRMADOS</span>
            <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => handleGeneratePDF("CONFIRMADOS")}
                className="p-1 hover:bg-emerald-900/40 rounded-md text-emerald-400 hover:text-emerald-355 transition-colors border border-transparent hover:border-emerald-800 bg-slate-950/40 cursor-pointer"
                title="Gerar PDF de CONFIRMADOS"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
              <span className="text-sm sm:text-base font-black text-emerald-400 font-mono leading-none">{confirmedList.length}</span>
            </div>
          </div>
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-slate-900/40">

          {/* Caixa de Materiais Confirmados (Recebidos Recentes) */}
          <div className="bg-slate-950/70 border border-emerald-500/10 p-3 sm:p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-md">
            <div className="flex items-start sm:items-center gap-3">
              <span className="p-2 sm:p-2.5 bg-emerald-950/80 border border-emerald-500/20 text-emerald-400 rounded-xl flex items-center justify-center shrink-0">
                <CheckCircle className="w-5 h-5 text-emerald-400" />
              </span>
              <div>
                <h4 className="text-[11px] sm:text-xs font-black text-white hover:text-emerald-400 transition-colors uppercase tracking-wider font-display">
                  Painel de Materiais Confirmados (Chegadas)
                </h4>
                <p className="text-slate-400 text-[10px] mt-1 leading-relaxed">
                  Total de <span className="font-extrabold text-emerald-400">{confirmedList.length} lotes de compras</span> confirmados com chegada física no estoque.
                </p>
              </div>
            </div>
            
            {activeTab !== "CONFIRMADOS" && confirmedList.length > 0 && (
              <button
                onClick={() => setActiveTab("CONFIRMADOS")}
                className="w-full md:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-lg text-[9px] uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Ver Lista de Confirmados</span>
                <span className="bg-white text-emerald-800 font-black px-1.5 py-0.5 rounded text-[9px] leading-tight shrink-0">{confirmedList.length}</span>
              </button>
            )}
          </div>
          
          <div className="flex flex-row items-center justify-between gap-3 text-slate-400 text-[11px]">
            <div className="hidden sm:flex items-center gap-2">
              <Info className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>Verifique os lotes com entregas pendentes. O semáforo indica a urgência de entrada.</span>
            </div>

            {/* Global stock checkbox option */}
            <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-850 px-2.5 py-1 rounded-lg text-[9px] sm:text-[10px] w-full sm:w-auto justify-center sm:justify-start">
              <input
                id="alertAutoAddCheck"
                type="checkbox"
                checked={autoAddStock}
                onChange={(e) => setAutoAddStock(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-slate-700 bg-slate-950 accent-emerald-500 cursor-pointer"
              />
              <label htmlFor="alertAutoAddCheck" className="cursor-pointer font-bold select-none text-slate-350">
                Lançar entrada fiscal ao confirmar recebimento
              </label>
            </div>
          </div>

          <div className="space-y-3.5">
            {displayedReservations.length === 0 ? (
              <div className="p-12 border border-dashed border-slate-800 rounded-3xl bg-slate-950/20 text-center text-slate-500 text-xs">
                Nenhum registro de entrega pendente na categoria filtrada.
              </div>
            ) : (
              displayedReservations.map((item) => {
                if (activeTab === "CONFIRMADOS") {
                  const isEditing = editingRowIndex === item.rowIndex;

                  if (isEditing) {
                    return (
                      <div
                        key={item.rowIndex}
                        className="p-4 border-2 border-indigo-500 bg-slate-900/90 rounded-xl flex flex-col gap-4 shadow-xl"
                      >
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                          <div className="flex items-center gap-2">
                            <Edit className="w-4 h-4 text-indigo-400" />
                            <span className="text-xs font-bold text-white uppercase tracking-wider">
                              Editar Registro de Chegada — {item.id}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500 font-mono">Linha {item.rowIndex}</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Left Column: Input for Date/Time */}
                          <div className="space-y-1.5">
                            <label className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                              Data e Hora de Chegada Real
                            </label>
                            <input
                              type="text"
                              value={editArrivalDateTime}
                              onChange={(e) => setEditArrivalDateTime(e.target.value)}
                              placeholder="Ex: 30/06/2026 14:35:00"
                              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 font-mono"
                            />
                            <p className="text-[9px] text-slate-500 leading-normal">
                              Insira a data/hora no formato <code className="font-mono bg-slate-950 px-1 py-0.5 rounded text-indigo-300">DD/MM/AAAA HH:MM:SS</code> ou conforme preferir salvar na planilha.
                            </p>
                          </div>

                          {/* Right Column: Upload/Capture Photo */}
                          <div className="space-y-2">
                            <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                              <Camera className="w-3.5 h-3.5 text-indigo-400" />
                              Foto de Confirmação (Coluna H)
                            </span>
                            
                            <div className="flex items-center gap-3">
                              {/* Display current photo preview vs new uploaded photo */}
                              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-slate-950 border border-slate-800 overflow-hidden shrink-0 flex items-center justify-center relative shadow-inner ring-2 ring-indigo-500/50">
                                {editPhotoBase64 ? (
                                  <img
                                    src={editPhotoBase64}
                                    alt="Nova Foto"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (item.fotoComprovacao || item.materialPhotoFormula) ? (
                                  <MaterialPhoto
                                    photoFormula={item.fotoComprovacao || item.materialPhotoFormula}
                                    accessToken={accessToken}
                                    title="Foto de Chegada"
                                  />
                                ) : (
                                  <div className="text-center text-[10px] text-slate-500 uppercase font-bold">
                                    Sem Foto
                                  </div>
                                )}
                              </div>

                              <div className="flex-1 space-y-1.5">
                                <div className="flex flex-wrap gap-2">
                                  <label className="py-1.5 px-3 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-200 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all">
                                    <Upload className="w-3 h-3" />
                                    <span>Substituir Foto</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      onChange={handleEditFileChange}
                                      className="hidden"
                                    />
                                  </label>

                                  {(editPhotoBase64 || item.fotoComprovacao) && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (editPhotoBase64) {
                                          setEditPhotoBase64(null);
                                        } else {
                                          setEditPhotoBase64(""); // empty string clears the photo
                                        }
                                      }}
                                      className="py-1.5 px-3 border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>Excluir Foto</span>
                                    </button>
                                  )}
                                </div>
                                <p className="text-[9px] text-slate-500">
                                  {editPhotoBase64 === "" ? (
                                    <span className="text-rose-400 font-bold">A foto de comprovação será excluída.</span>
                                  ) : editPhotoBase64 ? (
                                    <span className="text-emerald-400 font-bold">Nova foto pronta para upload.</span>
                                  ) : (
                                    "Escolha uma imagem para substituir o comprovante físico."
                                  )}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                          <button
                            type="button"
                            disabled={isSavingEdit}
                            onClick={() => {
                              setEditingRowIndex(null);
                              setEditPhotoBase64(null);
                              setEditArrivalDateTime("");
                            }}
                            className="py-1.5 px-3 bg-slate-850 hover:bg-slate-750 text-slate-300 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                          >
                            Cancelar
                          </button>

                          <button
                            type="button"
                            disabled={isSavingEdit}
                            onClick={() => handleSaveEditArrivalDetails(item.rowIndex)}
                            className="py-1.5 px-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-55 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all"
                          >
                            {isSavingEdit ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                <span>Salvando...</span>
                              </>
                            ) : (
                              <>
                                <Save className="w-3 h-3" />
                                <span>Salvar Alterações</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={item.rowIndex}
                      className="p-3.5 border border-emerald-500/20 bg-emerald-950/5 hover:border-emerald-500/40 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all"
                    >
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 flex-1">
                        <div className="flex gap-4 items-center shrink-0">
                          {/* Foto de Identificação do Material (Catálogo) */}
                          <div className="flex flex-col items-center gap-1.5">
                            {item.materialPhotoFormula ? (() => {
                              const parsed = extractDrivePhotoUrl(item.materialPhotoFormula);
                              return (
                                <div 
                                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-slate-950 border overflow-hidden shrink-0 shadow-lg ring-2 ring-emerald-500/50 shadow-emerald-500/30 hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                                  onClick={() => {
                                    if (parsed) {
                                      window.open(parsed.viewLink, "_blank");
                                    }
                                  }}
                                  title="FOTO DE CATÁLOGO (K): Clique para ver original no Google Drive"
                                >
                                  <MaterialPhoto
                                    photoFormula={item.materialPhotoFormula}
                                    accessToken={accessToken}
                                    title={item.materialName}
                                  />
                                </div>
                              );
                            })() : (
                              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-slate-950 border border-dashed border-slate-800 flex flex-col items-center justify-center text-slate-600 shrink-0 gap-1 select-none">
                                <ImageIcon className="w-6 h-6 text-slate-550" />
                                <span className="text-[8px] uppercase tracking-wider font-extrabold text-slate-550">Sem Catálogo</span>
                              </div>
                            )}
                            <span className="text-[9px] uppercase tracking-wider font-bold text-emerald-400 px-1.5 py-0.5 bg-emerald-950/80 rounded border border-emerald-800/30">Catálogo</span>
                          </div>

                          {/* Foto de Registro de Chegada (Comprovante) */}
                          <div className="flex flex-col items-center gap-1.5">
                            {(item.fotoComprovacao || item.materialPhotoFormula) ? (() => {
                              const photoToUse = item.fotoComprovacao || item.materialPhotoFormula;
                              const parsedI = extractDrivePhotoUrl(photoToUse);
                              return (
                                <div 
                                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-slate-950 border overflow-hidden shrink-0 shadow-lg ring-2 ring-indigo-500/60 shadow-indigo-500/40 hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                                  onClick={() => {
                                    if (parsedI) {
                                      window.open(parsedI.viewLink, "_blank");
                                    }
                                  }}
                                  title="FOTO DE REGISTRO: Clique para ver original no Google Drive"
                                >
                                  <MaterialPhoto
                                    photoFormula={photoToUse}
                                    accessToken={accessToken}
                                    title="Foto de Chegada"
                                  />
                                </div>
                              );
                            })() : (
                              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-slate-950 border border-dashed border-slate-800 flex flex-col items-center justify-center text-slate-600 shrink-0 gap-1 select-none">
                                <ImageIcon className="w-6 h-6 text-indigo-400/40" />
                                <span className="text-[8px] uppercase tracking-wider font-extrabold text-indigo-400/50">Sem Foto</span>
                              </div>
                            )}
                            <span className="text-[9px] uppercase tracking-wider font-bold text-indigo-400 px-1.5 py-0.5 bg-indigo-950/80 rounded border border-indigo-800/30">Foto Chegada</span>
                          </div>
                        </div>

                        {/* Informações detalhadas do Material */}
                        <div className="space-y-1 flex-1 w-full">
                          <div className="flex items-center gap-2 flex-wrap pb-1 border-b border-emerald-950/40">
                            <span className="text-[10px] font-extrabold font-mono text-white bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">
                              {item.id}
                            </span>
                            <span className="font-bold text-xs text-white">
                              Código: <strong className="text-emerald-400 font-mono">{item.materialCodigo}</strong>
                            </span>
                            <span className="px-2 py-0.5 rounded text-[9px] uppercase font-black bg-emerald-950/80 text-emerald-400 border border-emerald-500/30">
                              Status: Recebido / Chegou
                            </span>
                          </div>

                          <p className="text-xs text-slate-200 font-bold tracking-tight">{item.materialName}</p>

                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1 text-[10px] text-slate-400">
                            <div>
                              <span className="text-slate-500 block text-[8px] uppercase font-black">Previsão Chegada</span>
                              <span className="font-bold text-emerald-405 font-mono text-xs">{formatDateBR(item.dataChegada)}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 block text-[8px] uppercase font-black">Quantidade Conf.</span>
                              <span className="font-bold text-slate-200 font-mono text-xs">{item.quantidade} {item.umb}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 block text-[8px] uppercase font-black font-semibold">Registrado em</span>
                              <span className="font-bold text-slate-300 font-mono text-xs">{formatDateBR(item.dataRegistro)}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 block text-[8px] uppercase font-black font-semibold">Registro Chegada</span>
                              <span className="text-emerald-400 font-mono font-bold text-xs">
                                {item.dataHoraChegadaReal ? formatSheetDate(item.dataHoraChegadaReal) : (formatDateBR(item.dataRegistro) || "-")}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-500 block text-[8px] uppercase font-black font-semibold">Linha Planilha</span>
                              <span className="font-bold text-slate-400 font-mono text-xs">Aba 3 (Linha {item.rowIndex})</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Photo verification & Edit Action Button */}
                      <div className="flex items-center gap-4 shrink-0">
                        {(item.fotoComprovacao || item.materialPhotoFormula) && (() => {
                          const photoToUse = item.fotoComprovacao || item.materialPhotoFormula;
                          const parsed = extractDrivePhotoUrl(photoToUse);
                          if (parsed) {
                            return (
                              <div className="flex items-center gap-2.5 border border-indigo-500/20 bg-slate-950 p-2 rounded-xl shrink-0 shadow-md ring-1 ring-indigo-500/10">
                                <a
                                  href={parsed.viewLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="group block relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-slate-900 border overflow-hidden transition-all duration-300"
                                  style={{
                                    border: "2.5px solid #818cf8",
                                    boxShadow: "0 0 10px rgba(129, 140, 248, 0.4)",
                                  }}
                                  title="Ver comprovante original no Google Drive"
                                >
                                  <MaterialPhoto
                                    photoFormula={photoToUse}
                                    accessToken={accessToken}
                                    title="Foto de Chegada"
                                  />
                                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/40 group-hover:bg-slate-950/0 transition-all pointer-events-none">
                                    <Camera className="w-5 h-5 text-indigo-300 font-extrabold drop-shadow" />
                                  </div>
                                </a>
                                <div className="flex flex-col text-[9px] leading-tight select-none pr-1">
                                  <span className="text-slate-400 font-extrabold uppercase">Comprovante</span>
                                  <a
                                    href={parsed.viewLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[10px] text-indigo-400 hover:underline font-extrabold transition-all flex items-center gap-0.5 mt-0.5"
                                  >
                                    <span>Abrir ↗</span>
                                  </a>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        })()}

                        <button
                          type="button"
                          onClick={() => {
                            setEditingRowIndex(item.rowIndex);
                            setEditArrivalDateTime(formatSheetDate(item.dataHoraChegadaReal || item.dataRegistro));
                            setEditPhotoBase64(null);
                          }}
                          className="py-2.5 px-4.5 border border-indigo-500/30 bg-indigo-950/40 text-indigo-300 hover:bg-indigo-600 hover:text-white hover:border-indigo-500 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                          title="Editar Foto de Confirmação e Data/Hora de Chegada"
                        >
                          <Edit className="w-4 h-4" />
                          <span>Editar</span>
                        </button>
                      </div>
                    </div>
                  );
                }

                const isBeingConfirmed = isConfirmingId === item.rowIndex;
                let cardBorderAndHeader = "border-emerald-900/40 bg-slate-900/80 hover:border-emerald-800/40";
                let colorBadge = (
                  <span className="px-2 py-0.5 rounded text-[9px] uppercase font-bold bg-emerald-950 text-emerald-400 border border-emerald-500/20">
                    Sinal Verde: No Prazo
                  </span>
                );

                if (item.category === "ATRASADOS") {
                  cardBorderAndHeader = "border-rose-900 bg-rose-950/5 hover:border-rose-800";
                  colorBadge = (
                    <span className="px-2 py-0.5 rounded text-[9px] uppercase font-bold bg-rose-950 text-rose-400 border border-rose-555 animate-pulse">
                      Sinal Vermelho: Atrasado ({Math.abs(item.diffDays)} dias)
                    </span>
                  );
                } else if (item.category === "PERTOS") {
                  cardBorderAndHeader = "border-amber-600/60 bg-amber-955 hover:border-amber-500";
                  colorBadge = (
                    <span className="px-2 py-0.5 rounded text-[9px] uppercase font-bold bg-amber-950 text-amber-400 border border-amber-600/30">
                      Sinal Amarelo: Perto de Chegar (em {item.diffDays} dias)
                    </span>
                  );
                }

                return (
                  <div
                    key={item.rowIndex}
                    className={`p-3.5 border rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3 transition-all ${cardBorderAndHeader}`}
                  >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 flex-1 w-full">
                      {/* Foto de Identificação do Material - Altamente Visual, Maior e Clicável */}
                      {item.materialPhotoFormula ? (() => {
                        const parsed = extractDrivePhotoUrl(item.materialPhotoFormula);
                        return (
                          <div 
                            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-slate-950 border overflow-hidden shrink-0 shadow-md ring-2 ring-emerald-400 shadow-emerald-500/60 shadow-lg cursor-pointer hover:scale-105 active:scale-95 transition-transform"
                            style={{
                              boxShadow: "0 0 15px rgba(16,185,129,0.7), inset 0 0 8px rgba(16,185,129,0.5)",
                              border: "2.5px solid #34d399"
                            }}
                            onClick={() => {
                              if (parsed) {
                                window.open(parsed.viewLink, "_blank");
                              }
                            }}
                            title="Clique para ver foto original do material no Google Drive"
                          >
                            <MaterialPhoto
                              photoFormula={item.materialPhotoFormula}
                              accessToken={accessToken}
                              title={item.materialName}
                            />
                          </div>
                        );
                      })() : (
                        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-slate-950 border border-dashed border-slate-800 flex flex-col items-center justify-center text-slate-600 shrink-0 gap-1 select-none">
                          <ImageIcon className="w-6 h-6 text-slate-550" />
                          <span className="text-[8px] uppercase tracking-wider font-extrabold text-slate-550">Sem Foto</span>
                        </div>
                      )}

                      {/* Informações detalhadas do Material */}
                      <div className="space-y-1 flex-1 w-full">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-extrabold font-mono text-white bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">
                            {item.id}
                          </span>
                          <span className="font-bold text-xs text-white">
                            Código: <strong className="text-emerald-400 font-mono">{item.materialCodigo}</strong>
                          </span>
                          {colorBadge}
                        </div>

                        <p className="text-xs text-slate-300 font-semibold">{item.materialName}</p>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-[10px] text-slate-400">
                          <div>
                            <span className="text-slate-500 block text-[8px] uppercase font-black font-semibold">Admissão Esperada</span>
                            <span className="font-bold text-amber-400 font-mono text-xs">{formatDateBR(item.dataChegada)}</span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[8px] uppercase font-black font-semibold">Quantidade Solicitada</span>
                            <span className="font-bold text-slate-200 font-mono text-xs">{item.quantidade} {item.umb}</span>
                          </div>
                          <div>
                            {item.diffDays < 0 ? (
                              <>
                                <span className="text-rose-500 block text-[8px] uppercase font-black font-semibold">Dias em Atraso</span>
                                <span className="font-bold text-rose-400 font-mono text-xs">{Math.abs(item.diffDays)} {Math.abs(item.diffDays) === 1 ? "dia" : "dias"}</span>
                              </>
                            ) : (
                              <>
                                <span className="text-emerald-500 block text-[8px] uppercase font-black font-semibold">Dias para Chegar</span>
                                <span className="font-bold text-emerald-400 font-mono text-xs">{item.diffDays} {item.diffDays === 1 ? "dia" : "dias"}</span>
                              </>
                            )}
                          </div>
                          <div>
                            <span className="text-slate-555 block text-[8px] uppercase font-black font-semibold">Registrado em</span>
                            <span className="text-slate-300 font-mono font-bold text-xs">{formatDateBR(item.dataRegistro)}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Receipt validation and Deletion buttons */}
                    <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap justify-end select-none shrink-0">
                      {confirmDeleteIndex === item.rowIndex ? (
                        <div className="flex items-center gap-2 bg-slate-950 p-2 border border-slate-800 rounded-lg">
                          <span className="text-[10px] font-bold text-rose-400 px-1">Excluir?</span>
                          <button
                            onClick={() => handleConfirmDelete(item)}
                            disabled={isDeletingId === item.rowIndex}
                            className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-[10px] rounded transition-colors cursor-pointer"
                          >
                            {isDeletingId === item.rowIndex ? "..." : "Sim"}
                          </button>
                          <button
                            onClick={() => setConfirmDeleteIndex(null)}
                            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-350 font-bold text-[10px] rounded transition-colors cursor-pointer"
                          >
                            Não
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => setCaptureReservation(item)}
                            disabled={isBeingConfirmed || isDeletingId !== null}
                            className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-extrabold text-[10px] uppercase tracking-wider px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-all shadow active:scale-[0.98] select-none cursor-pointer"
                          >
                            {isBeingConfirmed ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                <span>Confirmando...</span>
                              </>
                            ) : (
                              <>
                                <Check className="w-3 h-3 font-black" />
                                <span>Confirmar Já Chegou</span>
                              </>
                            )}
                          </button>

                          {onDeleteReservation && (
                            <button
                              onClick={() => setConfirmDeleteIndex(item.rowIndex)}
                              disabled={isBeingConfirmed || isDeletingId !== null}
                              className="p-2 bg-slate-950 border border-slate-800 hover:bg-rose-950 hover:border-rose-900 text-rose-500 hover:text-rose-400 rounded-lg transition-all cursor-pointer flex items-center justify-center"
                              title="Excluir Registro de Pedido / Reserva"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 flex items-center justify-between bg-slate-900">
          <div className="text-[10px] text-slate-400">
            Aba de consulta: <strong className="text-emerald-400 font-bold">Página de Reservas (Aba 3)</strong>
          </div>
          
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700/85 text-slate-200 font-bold rounded-xl text-xs cursor-pointer"
          >
            Fechar Janela de Alerta
          </button>
        </div>

        {/* PDF Processing Progress Overlay */}
        {pdfProgress && (
          <div className="absolute inset-0 z-[100] bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-fade-in">
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl max-w-sm w-full shadow-2xl flex flex-col items-center space-y-4">
              <div className="p-3 bg-emerald-500/10 rounded-full text-emerald-400 border border-emerald-500/20">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
              <h3 className="text-white font-extrabold text-sm uppercase tracking-wider font-display">Gerando PDF do Relatório</h3>
              <p className="text-slate-400 text-xs leading-relaxed">{pdfProgress}</p>
              <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
                <div className="bg-emerald-500 h-full w-full animate-pulse rounded-full"></div>
              </div>
            </div>
          </div>
        )}

      </motion.div>
    </div>
  );
};
