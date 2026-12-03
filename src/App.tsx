import { useState, useEffect, useRef, useMemo } from "react";
import { User } from "firebase/auth";
import { initAuth, googleSignIn, logout } from "./firebase";
import {
  fetchMaterials,
  insertMaterial,
  updateStockCells,
  updateMaterialAllFields,
  deleteMaterialRow,
  loadSpreadsheetMetadata,
  Material,
  getOrCreateThirdSheet,
  fetchReservations,
  insertReservation,
  updateReservationStatus,
  deleteReservationRow,
  Reservation,
  updateReservationPhotoAndStatus,
  updateReservationArrivalDetails,
  updateReservationFields,
  updateMaterialArrivalPhoto,
  uploadPhotoToDrive,
  getOrCreateConfirmationFolder,
  updateMaterialPhoto,
  createBackupFile,
  extractSpreadsheetId,
  getNowTimestampString
} from "./sheetsApi";
import { LoginScreen } from "./components/LoginScreen";
import { SpreadsheetSelector } from "./components/SpreadsheetSelector";
import { MaterialTable } from "./components/MaterialTable";
import { MaterialForm } from "./components/MaterialForm";
import { TransactionModal } from "./components/TransactionModal";
import { EditMaterialModal } from "./components/EditMaterialModal";
import { BackupRestoreModal } from "./components/BackupRestoreModal";
import { ReserveModal } from "./components/ReserveModal";
import { DeliveryAlertModal } from "./components/DeliveryAlertModal";
import { MaterialPhotoModal } from "./components/MaterialPhotoModal";
import { SettingsModal } from "./components/SettingsModal";
import { PackageOpen, LogOut, ArrowRightLeft, FileSpreadsheet, Loader2, AlertCircle, RefreshCw, Layers, Cloud, Database, Bell, Settings, Calculator, ClipboardCheck, BadgeAlert, Wrench, Menu, X, MoreVertical } from "lucide-react";
import { CalculatorModal } from "./components/CalculatorModal";
import { InventoryAlertModal, isMaterialPastDue } from "./components/InventoryAlertModal";
import { LowStockAlertModal, isMaterialLowStock } from "./components/LowStockAlertModal";
import { TechnicalArea } from "./components/TechnicalArea";

export default function App() {
  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  // Sheet state
  const [spreadsheetId, setSpreadsheetId] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      if (localStorage.getItem("estoque_spreadsheet_id") === null) {
        localStorage.setItem("estoque_spreadsheet_id", "https://docs.google.com/spreadsheets/d/11ovfXByxRdbaKS3BjBkz1VBZb1dkUoVtysPCefl0aa8/edit?usp=drive_link");
      }
      if (localStorage.getItem("estoque_photo_folder_id") === null) {
        localStorage.setItem("estoque_photo_folder_id", "https://drive.google.com/drive/folders/1Pj-eWmpdqxxAJk1AxoHaO65kq1_mIvo0?usp=drive_link");
      }
      if (localStorage.getItem("estoque_backup_folder_id") === null) {
        localStorage.setItem("estoque_backup_folder_id", "https://drive.google.com/drive/folders/1J7H9212Gv5_ROaqWejeDr3IYcqgO1a0E?usp=drive_link");
      }
      if (localStorage.getItem("estoque_anterior_folder_id") === null) {
        localStorage.setItem("estoque_anterior_folder_id", "https://drive.google.com/drive/folders/1reSfRGczMDT3sVxy0r5iWYzjsQMdXbBA?usp=drive_link");
      }
      if (localStorage.getItem("estoque_idle_timeout") === null) {
        localStorage.setItem("estoque_idle_timeout", "2");
      }
      if (localStorage.getItem("estoque_backup_days_limit") === null) {
        localStorage.setItem("estoque_backup_days_limit", "30");
      }
    }
    const rawVal = localStorage.getItem("estoque_spreadsheet_id");
    return rawVal ? extractSpreadsheetId(rawVal) : null;
  });
  const [sheetName, setSheetName] = useState<string>(() => {
    return localStorage.getItem("estoque_sheet_name") || "Sheet1";
  });
  const [spreadsheetTitle, setSpreadsheetTitle] = useState<string>(() => {
    return localStorage.getItem("estoque_spreadsheet_title") || "Controle de Estoque";
  });
  const [spreadsheetUrl, setSpreadsheetUrl] = useState<string>(() => {
    return localStorage.getItem("estoque_spreadsheet_url") || "";
  });

  // Third page (logistics/reservas) state
  const [thirdSheetName, setThirdSheetName] = useState<string | null>(() => {
    return localStorage.getItem("estoque_third_sheet_name");
  });
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [isLoadingReservations, setIsLoadingReservations] = useState(false);
  const [showArrivalAlert, setShowArrivalAlert] = useState(false);
  const [hasShownArrivalAlert, setHasShownArrivalAlert] = useState(false);
  const [showInventoryAlert, setShowInventoryAlert] = useState(false);
  const [hasShownInventoryAlert, setHasShownInventoryAlert] = useState(false);
  const [showLowStockAlert, setShowLowStockAlert] = useState(false);
  const [hasShownLowStockAlert, setHasShownLowStockAlert] = useState(false);
  const [reserveMaterial, setReserveMaterial] = useState<Material | null>(null);

  // Materials data
  const [materials, setMaterials] = useState<Material[]>([]);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  // UI views & Modals
  const [currentView, setCurrentView] = useState<"MATERIALS" | "TECHNICAL_AREA">("MATERIALS");
  const [activeModal, setActiveModal] = useState<null | "INSERT" | "TRANSACTION" | "EDIT" | "BACKUP_RESTORE" | "PHOTO" | "SETTINGS" | "CALCULATOR">(null);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [backupModalTab, setBackupModalTab] = useState<"CREATE" | "RESTORE">("CREATE");
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Elegant notifications
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  // Monitor Auth on Mount
  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, accessToken) => {
        setUser(currentUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsLoadingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsLoadingAuth(false);
      }
    );
    return () => unsubscribe();
  }, []);

  // Fetch materials once sheets details are connected
  useEffect(() => {
    if (token && spreadsheetId && sheetName) {
      loadMaterialsData();
      loadReservationsData(token, spreadsheetId);
    }
  }, [token, spreadsheetId, sheetName]);

  // Handle toast timeout
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const lowStockCount = useMemo(() => {
    const savedEq = localStorage.getItem("estoque_alerta_baixo_equipamentos");
    const lowStockEquipmentsSaved = savedEq ? parseInt(savedEq, 10) : parseInt(localStorage.getItem("estoque_alerta_baixo_dias") || "30", 10);
    return materials.filter(m => isMaterialLowStock(m, lowStockEquipmentsSaved, reservations)).length;
  }, [materials, reservations]);

  const triggerToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
  };

  const loadMaterialsData = async () => {
    if (!token || !spreadsheetId || !sheetName) return;
    setIsLoadingMaterials(true);
    try {
      const photoFolderId = localStorage.getItem("estoque_photo_folder_id") || "";
      const data = await fetchMaterials(token, spreadsheetId, sheetName, photoFolderId);
      setMaterials(data);

      // Trigger automatic inventory warning modal at startup if any material is outdated
      const thresholdDays = parseInt(localStorage.getItem("estoque_inventory_days") || "7", 10);
      const hasOutdated = data.some(m => isMaterialPastDue(m, thresholdDays).isPast);
      if (hasOutdated && !hasShownInventoryAlert) {
        setShowInventoryAlert(true);
        setHasShownInventoryAlert(true);
      }

      // Trigger automatic low stock alert modal at startup if any material is low stock
      const savedEq = localStorage.getItem("estoque_alerta_baixo_equipamentos");
      const lowStockEquipmentsSaved = savedEq ? parseInt(savedEq, 10) : parseInt(localStorage.getItem("estoque_alerta_baixo_dias") || "30", 10);
      const hasLowStock = data.some(m => isMaterialLowStock(m, lowStockEquipmentsSaved, reservations));
      if (hasLowStock && !hasShownLowStockAlert) {
        setShowLowStockAlert(true);
        setHasShownLowStockAlert(true);
      }
    } catch (err: any) {
      console.error(err);
      triggerToast("Erro ao ler dados da planilha. Verifique o compartilhamento.", "error");
    } finally {
      setIsLoadingMaterials(false);
    }
  };

  const loadReservationsData = async (accessToken: string, spreadId: string) => {
    setIsLoadingReservations(true);
    try {
      // Ensure Page 3 / Reservas e Compras tab is verified and headers exist
      const sheetInfo = await getOrCreateThirdSheet(accessToken, spreadId);
      setThirdSheetName(sheetInfo.sheetName);
      localStorage.setItem("estoque_third_sheet_name", sheetInfo.sheetName);

      // Fetch reservations from Sheet 3
      const dat = await fetchReservations(accessToken, spreadId, sheetInfo.sheetName);
      setReservations(dat);

      // Trigger automatic receipt alert modal at startup
      if (!hasShownArrivalAlert) {
        setShowArrivalAlert(true);
        setHasShownArrivalAlert(true);
      }
    } catch (err: any) {
      console.error("Erro ao carregar aba 3 de reservas:", err);
    } finally {
      setIsLoadingReservations(false);
    }
  };

  const handleRefresh = async () => {
    if (!token || !spreadsheetId || !sheetName) return;
    setIsRefreshing(true);
    try {
      const photoFolderId = localStorage.getItem("estoque_photo_folder_id") || "";
      const data = await fetchMaterials(token, spreadsheetId, sheetName, photoFolderId);
      setMaterials(data);
      await loadReservationsData(token, spreadsheetId);
      triggerToast("Sincronizado com o Sheets com sucesso!");
    } catch (err: any) {
      console.error(err);
      triggerToast("Falha ao atualizar dados.", "error");
    } finally {
      setIsRefreshing(false);
    }
  };

  // Google Login click
  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setToken(result.accessToken);
        setUser(result.user);
        setNeedsAuth(false);
        triggerToast(`Bem vindo, ${result.user.displayName || "Usuário"}!`);
      }
    } catch (err: any) {
      console.error(err);
      triggerToast("Falha na autenticação Google.", "error");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const triggerAutoBackup = async (reason: string = "Autosave"): Promise<string | null> => {
    if (!token || !spreadsheetId || !sheetName || materials.length === 0) {
      return null;
    }
    try {
      const backupPayload = {
        backupType: `Estoque Integrado Backup (${reason})`,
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
      
      const result = await createBackupFile(token, backupPayload);
      return result.name;
    } catch (err) {
      console.error("Auto-backup failed:", err);
      return null;
    }
  };

  const handleLogout = async () => {
    if (token && spreadsheetId && sheetName && materials.length > 0) {
      triggerToast("Salvando backup de faturamento e estoque no Google Drive antes de sair...", "info");
      try {
        const backupName = await triggerAutoBackup("Logout");
        if (backupName) {
          triggerToast(`Backup de segurança gerado: ${backupName}`, "success");
        }
      } catch (err) {
        console.error("Erro no backup de logout:", err);
      }
    }
    await logout();
    setUser(null);
    setToken(null);
    setNeedsAuth(true);
    triggerToast("Usuário desconectado.", "info");
  };



  // Keep handleLogout reference up to date for idle timeout listener
  const logoutRef = useRef(handleLogout);
  useEffect(() => {
    logoutRef.current = handleLogout;
  }, [handleLogout]);

  // Monitor user inactivity (Idle/Inactivity Timeout logic)
  useEffect(() => {
    if (!token || !user) return;

    const timeoutMinutesStr = localStorage.getItem("estoque_idle_timeout");
    if (!timeoutMinutesStr) return;

    const minutes = parseInt(timeoutMinutesStr, 10);
    if (isNaN(minutes) || minutes <= 0) return;

    const timeoutMs = minutes * 60 * 1000;
    let timer: NodeJS.Timeout;

    const performAutoLogout = async () => {
      console.log(`Automatic logout triggered due to ${minutes} min of inactivity.`);
      await logoutRef.current();
      triggerToast(`Sua sessão expirou por inatividade (${minutes} min).`, "info");
    };

    const resetTimer = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(performAutoLogout, timeoutMs);
    };

    // User activity events to monitor
    const activityEvents = [
      "mousedown",
      "mousemove",
      "keypress",
      "scroll",
      "touchstart",
      "click"
    ];

    // Bind listeners
    activityEvents.forEach((evt) => {
      window.addEventListener(evt, resetTimer);
    });

    // Start initial countdown
    resetTimer();

    // Cleanup on unmount/dependency change
    return () => {
      if (timer) clearTimeout(timer);
      activityEvents.forEach((evt) => {
        window.removeEventListener(evt, resetTimer);
      });
    };
  }, [token, user]);

  // Handle spreadsheet selection
  const handleSpreadsheetSelect = (
    id: string,
    tabName: string,
    title: string,
    url: string
  ) => {
    setSpreadsheetId(id);
    setSheetName(tabName);
    setSpreadsheetTitle(title);
    setSpreadsheetUrl(url);

    // Persist in localstorage
    localStorage.setItem("estoque_spreadsheet_id", id);
    localStorage.setItem("estoque_sheet_name", tabName);
    localStorage.setItem("estoque_spreadsheet_title", title);
    localStorage.setItem("estoque_spreadsheet_url", url);

    triggerToast("Planilha vinculada com sucesso!");
  };

  // Remove linked sheet connection
  const handleDisconnectSpreadsheet = () => {
    const confirmed = window.confirm("Deseja desvincular a planilha atual? Seus dados continuarão salvos no Google Sheets.");
    if (!confirmed) return;

    setSpreadsheetId(null);
    setSheetName("Sheet1");
    setSpreadsheetTitle("Controle de Estoque");
    setSpreadsheetUrl("");

    localStorage.removeItem("estoque_spreadsheet_id");
    localStorage.removeItem("estoque_sheet_name");
    localStorage.removeItem("estoque_spreadsheet_title");
    localStorage.removeItem("estoque_spreadsheet_url");
    setMaterials([]);

    triggerToast("Planilha desvinculada.", "info");
  };

  // Create & Append new material
  const handleSaveNewMaterial = async (newMaterial: Omit<Material, "id" | "rowIndex">, photoBase64?: string) => {
    if (!token || !spreadsheetId || !sheetName) return;

    try {
      let photoFormula = "";
      if (photoBase64) {
        // Upload photo to Google Drive
        const fileName = `Foto_${newMaterial.codigo}_${Date.now()}.jpg`;
        const { fileId, viewLink } = await uploadPhotoToDrive(token, photoBase64, fileName);
        
        // Build Google Sheets photo formula
        photoFormula = `=HYPERLINK("${viewLink}"; IMAGE("https://docs.google.com/uc?export=view&id=${fileId}"))`;
        newMaterial.colunaK = photoFormula;
      } else {
        // Auto-link to existing photo of the same code if available
        const existingWithPhoto = materials.find(
          m => m.codigo.trim().toUpperCase() === newMaterial.codigo.trim().toUpperCase() && m.colunaK
        );
        if (existingWithPhoto && existingWithPhoto.colunaK) {
          newMaterial.colunaK = existingWithPhoto.colunaK;
        }
      }

      // Initialize Column M (Last Update) to the current timestamp on creation
      newMaterial.colunaM = getNowTimestampString();

      await insertMaterial(token, spreadsheetId, sheetName, newMaterial);

      // If a new photo was uploaded, propagate it to all other existing materials with the same code
      if (photoFormula) {
        const matchingExisting = materials.filter(
          m => m.codigo.trim().toUpperCase() === newMaterial.codigo.trim().toUpperCase()
        );
        if (matchingExisting.length > 0) {
          await Promise.all(
            matchingExisting.map(m => updateMaterialPhoto(token, spreadsheetId, sheetName, m.rowIndex, photoFormula))
          );
        }
      }

      triggerToast(`Material "${newMaterial.materia}" adicionado!`);
      // Reload in background
      loadMaterialsData();
    } catch (err: any) {
      console.error(err);
      throw new Error("Erro ao gravar dados no sheets.");
    }
  };

  // Edit / update all properties of an existing material
  const handleSaveEditMaterial = async (updatedMaterial: Material) => {
    if (!token || !spreadsheetId || !sheetName) return;
    try {
      // Find original material before edits to see if the code changed
      const original = materials.find(m => m.id === updatedMaterial.id);
      
      // Update timestamp to the exact moment of saving
      updatedMaterial.colunaM = getNowTimestampString();

      const codeChanged = original ? original.codigo.trim().toUpperCase() !== updatedMaterial.codigo.trim().toUpperCase() : false;
      
      if (codeChanged) {
        // Find if another material has a photo for this new code
        const otherWithPhoto = materials.find(
          m => m.id !== updatedMaterial.id && m.codigo.trim().toUpperCase() === updatedMaterial.codigo.trim().toUpperCase() && m.colunaK
        );
        if (otherWithPhoto && otherWithPhoto.colunaK) {
          updatedMaterial.colunaK = otherWithPhoto.colunaK;
        } else {
          // No other material has a photo for this new code, clear the old code's photo
          updatedMaterial.colunaK = "";
        }
      } else {
        // Code is unchanged, but let's make sure it's in sync with any other row's photo for the same code
        const otherWithPhoto = materials.find(
          m => m.id !== updatedMaterial.id && m.codigo.trim().toUpperCase() === updatedMaterial.codigo.trim().toUpperCase() && m.colunaK
        );
        if (otherWithPhoto && otherWithPhoto.colunaK) {
          updatedMaterial.colunaK = otherWithPhoto.colunaK;
        }
      }

      await updateMaterialAllFields(token, spreadsheetId, sheetName, updatedMaterial);
      triggerToast(`Material "${updatedMaterial.materia}" atualizado com sucesso!`);
      // Reload in background
      loadMaterialsData();
    } catch (err: any) {
      console.error(err);
      throw new Error("Erro de gravação no Google Sheets.");
    }
  };

  // Confirm inventory count (updates colunaM to now)
  const handleConfirmInventory = async (material: Material) => {
    if (!token || !spreadsheetId || !sheetName) return;
    try {
      const updatedMaterial = {
        ...material,
        colunaM: getNowTimestampString()
      };
      await updateMaterialAllFields(token, spreadsheetId, sheetName, updatedMaterial);
      triggerToast(`Contagem de inventário de "${material.materia}" confirmada com sucesso!`);
      // Reload in background
      await loadMaterialsData();
    } catch (err: any) {
      console.error(err);
      triggerToast("Erro ao atualizar contagem de inventário.", "error");
      throw err;
    }
  };

  // Delete a material row from Google Sheets and shift other rows
  const handleDeleteMaterial = async (materialToDelete: Material) => {
    if (!token || !spreadsheetId || !sheetName) return;
    try {
      await deleteMaterialRow(token, spreadsheetId, sheetName, materialToDelete.rowIndex);
      triggerToast(`Material "${materialToDelete.materia}" excluído com sucesso!`);
      // Reload in background
      loadMaterialsData();
    } catch (err: any) {
      console.error(err);
      throw new Error(`Erro ao excluir material da planilha: ${err.message}`);
    }
  };

  // Handle registering a new reservation/order for a material
  const handleSaveReservation = async (reservationInput: {
    id: string;
    quantidade: number;
    dataChegada: string;
  }) => {
    if (!token || !spreadsheetId || !thirdSheetName || !reserveMaterial) return;
    try {
      const newRes: Omit<Reservation, "rowIndex"> = {
        id: reservationInput.id,
        materialCodigo: reserveMaterial.codigo,
        materialMateria: reserveMaterial.materia,
        quantidade: reservationInput.quantidade,
        dataChegada: reservationInput.dataChegada,
        status: "Pendente",
        dataRegistro: new Date().toLocaleDateString("pt-BR")
      };

      await insertReservation(token, spreadsheetId, thirdSheetName, newRes);
      
      // Reload reservations to reflect in UI
      const updatedRes = await fetchReservations(token, spreadsheetId, thirdSheetName);
      setReservations(updatedRes);
      triggerToast("Registro de Reserva/Compra cadastrado com sucesso!");
    } catch (err: any) {
      console.error(err);
      triggerToast("Erro ao gravar pedido na planilha.", "error");
      throw err;
    }
  };

  // Handle confirming the physical arrival of a reservation/order
  const handleConfirmArrival = async (resItem: Reservation, addToStock: boolean, photoBase64?: string) => {
    if (!token || !spreadsheetId || !thirdSheetName) return;
    try {
      let photoFormula = "";
      if (photoBase64) {
        // Find or create the "FOTOS CONFIRMAÇÃO" folder in Google Drive
        const confirmationFolderId = await getOrCreateConfirmationFolder(token);
        // Upload photo to Google Drive (with targeted folder id)
        const fileName = `Comprovante_${resItem.id}_${resItem.materialCodigo}_${Date.now()}.jpg`;
        const { fileId, viewLink } = await uploadPhotoToDrive(token, photoBase64, fileName, confirmationFolderId);
        // Build Excel formula rendering the image inside Google Sheets with a clickable preview link
        photoFormula = `=HYPERLINK("${viewLink}"; IMAGE("https://docs.google.com/uc?export=view&id=${fileId}"))`;
      }

      // Find matching material in parent sheet
      const mat = materials.find((m) => m.codigo === resItem.materialCodigo);

      // 1. Update status in Page 3 sheet (with photo if captured)
      if (photoFormula) {
        await updateReservationPhotoAndStatus(token, spreadsheetId, thirdSheetName, resItem.rowIndex, "Chegou", photoFormula);
      } else {
        await updateReservationStatus(token, spreadsheetId, thirdSheetName, resItem.rowIndex, "Chegou");
      }

      // 2. Add to physical stock if requested
      if (addToStock) {
        if (mat) {
          // Calculate new values
          const newVirtual = Number(mat.estoqueVirtual) + Number(resItem.quantidade);
          const newReal = Number(mat.estoqueReal) + Number(resItem.quantidade);

          // Update the stock cells in Google Sheets
          await updateStockCells(token, spreadsheetId, sheetName, mat.rowIndex, {
            estoqueVirtual: newVirtual,
            estoqueReal: newReal
          });
        }
      }

      // Reload both materials and reservations to make sure the app picks up the registration photos right away
      await loadMaterialsData();

      // 3. Reload Page 3 reservations
      const updatedRes = await fetchReservations(token, spreadsheetId, thirdSheetName);
      setReservations(updatedRes);
      triggerToast(photoFormula ? "Lote recebido com comprovante de foto salvo em 'FOTOS CONFIRMAÇÃO' e estoque atualizado!" : "Lote entregue e estoque atualizado!");
    } catch (err: any) {
      console.error(err);
      triggerToast("Erro ao finalizar recebimento do lote: " + err.message, "error");
      throw err;
    }
  };

  // Handle deleting a reservation row and updating the UI state
  const handleDeleteReservation = async (resItem: Reservation) => {
    if (!token || !spreadsheetId || !thirdSheetName) return;
    try {
      await deleteReservationRow(token, spreadsheetId, thirdSheetName, resItem.rowIndex);
      
      // Reload reservations to sync UI instantly
      const updatedRes = await fetchReservations(token, spreadsheetId, thirdSheetName);
      setReservations(updatedRes);
      triggerToast("Reserva/Compra excluída com sucesso!");
    } catch (err: any) {
      console.error(err);
      triggerToast("Erro ao excluir reserva.", "error");
      throw err;
    }
  };

  // Handle updating arrival photo and/or date and time for a confirmed reservation
  const handleUpdateArrivalDetails = async (
    rowIndex: number,
    photoBase64: string | null,
    newArrivalDateTime: string | null
  ) => {
    if (!token || !spreadsheetId || !thirdSheetName) return;
    try {
      let photoFormula: string | null = null;
      if (photoBase64 !== null) {
        if (photoBase64 === "") {
          photoFormula = ""; // empty string clears the column H
        } else {
          // Find or create the folder
          const folderId = await getOrCreateConfirmationFolder(token);
          const fileName = `Comprovante_Edit_${rowIndex}_${Date.now()}.jpg`;
          const { fileId, viewLink } = await uploadPhotoToDrive(token, photoBase64, fileName, folderId);
          photoFormula = `=HYPERLINK("${viewLink}"; IMAGE("https://docs.google.com/uc?export=view&id=${fileId}"))`;
        }
      }

      await updateReservationArrivalDetails(
        token,
        spreadsheetId,
        thirdSheetName,
        rowIndex,
        photoFormula,
        newArrivalDateTime
      );

      // Reload Page 3 reservations
      const updatedRes = await fetchReservations(token, spreadsheetId, thirdSheetName);
      setReservations(updatedRes);
      triggerToast("Registro de chegada atualizado com sucesso!");
    } catch (err: any) {
      console.error(err);
      triggerToast("Erro ao atualizar registro de chegada: " + err.message, "error");
      throw err;
    }
  };

  // Handle editing/updating reservation fields (id, quantity, expected arrival date)
  const handleUpdateReservationFields = async (
    rowIndex: number,
    data: { id: string; quantidade: number; dataChegada: string; dataRegistro?: string }
  ) => {
    if (!token || !spreadsheetId || !thirdSheetName) return;
    try {
      await updateReservationFields(
        token,
        spreadsheetId,
        thirdSheetName,
        rowIndex,
        data.id,
        data.quantidade,
        data.dataChegada,
        data.dataRegistro
      );

      // Reload Page 3 reservations
      const updatedRes = await fetchReservations(token, spreadsheetId, thirdSheetName);
      setReservations(updatedRes);
      triggerToast("Registro de Reserva/Compra atualizado com sucesso!");
    } catch (err: any) {
      console.error(err);
      triggerToast("Erro ao atualizar registro de reserva/compra: " + err.message, "error");
      throw err;
    }
  };


  // Apply Entrada/Saída movement to cells
  const handleSaveTransaction = async (
    material: Material,
    updates: { estoqueVirtual?: number; estoqueReal?: number },
    type: "ENTRADA" | "SAIDA",
    quantity: number,
    target: "AMBOS" | "REAL" | "VIRTUAL"
  ) => {
    if (!token || !spreadsheetId || !sheetName) return;
    try {
      await updateStockCells(token, spreadsheetId, sheetName, material.rowIndex, updates);
      
      const opName = type === "ENTRADA" ? "de entrada de" : "de saída de";
      const targetName = target === "AMBOS" ? "ambos os estoques" : target === "REAL" ? "estoque real" : "estoque virtual";
      
      triggerToast(`Lancamento ${opName} ${quantity} ${material.umb} aplicado no ${targetName}!`);
      // Reload in background and update local copy
      loadMaterialsData();
    } catch (err: any) {
      console.error(err);
      throw new Error(`Falha ao registrar movimento: ${err.message}`);
    }
  };

  // Rendering screen routing
  if (isLoadingAuth) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-slate-200">
        <Loader2 className="w-10 h-10 text-emerald-400 animate-spin mb-4" />
        <h3 className="font-semibold text-slate-250 text-xs uppercase tracking-wider font-display">Iniciando Controle de Estoque</h3>
      </div>
    );
  }

  if (needsAuth) {
    return <LoginScreen onLogin={handleLogin} isLoggingIn={isLoggingIn} />;
  }

  if (!spreadsheetId) {
    return (
      <SpreadsheetSelector
        accessToken={token!}
        onSelect={handleSpreadsheetSelect}
        onLogout={handleLogout}
        userName={user?.displayName || undefined}
        userEmail={user?.email || undefined}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 pb-12">
      
      {/* Toast Alert Banner */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce">
          <div className={`p-4 rounded-xl border shadow-xl flex items-center gap-3 text-xs max-w-sm font-semibold select-none ${
            toast.type === "error"
              ? "bg-rose-950/90 border-rose-800 text-rose-200"
              : toast.type === "info"
              ? "bg-slate-800 border-slate-700 text-slate-200"
              : "bg-emerald-950/90 border-emerald-850 text-emerald-250"
          }`}>
            <div className={`w-2 h-2 rounded-full ${
              toast.type === "error" ? "bg-rose-500" : toast.type === "info" ? "bg-slate-400" : "bg-emerald-500"
            }`} />
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Main App Responsive Header */}
      <header className="bg-slate-800/80 backdrop-blur-md border-b border-slate-700/60 sticky top-0 z-40 px-3 sm:px-6 md:px-8 lg:px-12 py-3">
        <div className="max-w-none w-full flex items-center justify-between gap-2">
          {/* Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="p-2 bg-emerald-500 text-slate-950 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20 shrink-0">
              <PackageOpen className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h1 className="font-extrabold text-sm sm:text-base tracking-tight leading-none text-white font-display truncate">
                Estoque Integrado
              </h1>
              <p className="text-[9px] sm:text-[10px] text-slate-400 mt-1 uppercase tracking-wider font-semibold truncate hidden sm:block">
                Conectado ao seu Drive
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2 font-sans shrink-0">
            {/* Direct Alerts */}
            {reservations.length > 0 && (
              <button
                type="button"
                onClick={() => setShowArrivalAlert(true)}
                className="relative p-2 border border-slate-700 bg-slate-800/90 hover:bg-slate-700 rounded-xl text-slate-300 transition-colors cursor-pointer"
                title="Alertas de Entrega de Materiais"
              >
                <Bell className="w-4 h-4 text-amber-400 animate-pulse" />
                {reservations.filter(r => r.status !== "Chegou").length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-amber-500 text-slate-950 text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center border border-slate-900 leading-none shadow-sm">
                    {reservations.filter(r => r.status !== "Chegou").length}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowLowStockAlert(true)}
              className={`relative p-2 border rounded-xl transition-colors cursor-pointer ${
                lowStockCount > 0
                  ? "border-rose-500/40 bg-rose-500/15 text-rose-400 hover:bg-rose-500/25"
                  : "border-slate-700 bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white"
              }`}
              title="Controle de Equipamentos Montáveis / Estoque Baixo"
            >
              <BadgeAlert className={`w-4 h-4 ${lowStockCount > 0 ? "text-rose-400 animate-pulse" : "text-slate-400"}`} />
              {lowStockCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center border border-slate-900 leading-none shadow-sm">
                  {lowStockCount}
                </span>
              )}
            </button>

            {(() => {
              const thresholdDays = parseInt(localStorage.getItem("estoque_inventory_days") || "7", 10);
              const outdatedCount = materials.filter(m => isMaterialPastDue(m, thresholdDays).isPast).length;
              if (outdatedCount > 0) {
                return (
                  <button
                    type="button"
                    onClick={() => setShowInventoryAlert(true)}
                    className="relative p-2 border border-amber-600/40 bg-amber-500/15 hover:bg-amber-500/25 rounded-xl text-amber-400 transition-colors cursor-pointer"
                    title={`Existem ${outdatedCount} materiais com contagem de inventário vencida!`}
                  >
                    <ClipboardCheck className="w-4 h-4 text-amber-400" />
                    <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center border border-slate-900 leading-none shadow-sm">
                      {outdatedCount}
                    </span>
                  </button>
                );
              }
              return null;
            })()}

            {/* View Switcher Button (Estoque vs Área Técnica) */}
            <button
              type="button"
              onClick={() => setCurrentView(currentView === "TECHNICAL_AREA" ? "MATERIALS" : "TECHNICAL_AREA")}
              className={`px-2.5 sm:px-3 py-2 border rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                currentView === "TECHNICAL_AREA"
                  ? "bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-600/25 ring-1 ring-indigo-400"
                  : "bg-slate-800/90 hover:bg-slate-700 border-slate-700 text-slate-300 hover:text-white"
              }`}
              title={currentView === "TECHNICAL_AREA" ? "Voltar ao Estoque de Materiais" : "Ir para Área Técnica"}
            >
              <Wrench className="w-4 h-4 text-indigo-400" />
              <span className="hidden sm:inline">{currentView === "TECHNICAL_AREA" ? "Estoque" : "Área Técnica"}</span>
            </button>

            {/* Desktop Actions (lg+) */}
            <div className="hidden lg:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveModal("CALCULATOR")}
                className="p-2 border border-slate-700 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 hover:text-white transition-colors cursor-pointer"
                title="Calculadora Padrão & Científica"
              >
                <Calculator className="w-4 h-4 text-rose-400" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setBackupModalTab("CREATE");
                  setActiveModal("BACKUP_RESTORE");
                }}
                className="px-3 py-2 border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Gerar Backup no Google Drive"
              >
                <Cloud className="w-4 h-4 text-sky-400" />
                <span>Backup</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBackupModalTab("RESTORE");
                  setActiveModal("BACKUP_RESTORE");
                }}
                className="px-3 py-2 border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Restaurar Backup do Google Drive"
              >
                <Database className="w-4 h-4 text-amber-400" />
                <span>Restaurar</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal("SETTINGS")}
                className="px-3 py-2 border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Configurações do Sistema"
              >
                <Settings className="w-4 h-4 text-emerald-400" />
                <span>Configurações</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="p-2 border border-slate-700 bg-slate-800 hover:bg-rose-950/40 hover:text-rose-400 hover:border-rose-800 rounded-xl text-slate-400 transition-colors cursor-pointer"
                title="Sair da Conta Google"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            {/* Mobile / Tablet Menu Toggle (lg:hidden) */}
            <div className="lg:hidden relative">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className={`p-2 border rounded-xl transition-colors cursor-pointer ${
                  isMobileMenuOpen
                    ? "bg-slate-700 text-emerald-400 border-emerald-500/50"
                    : "border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
                }`}
                title="Mais Opções"
              >
                {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>

              {/* Mobile Drawer Dropdown */}
              {isMobileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs"
                    onClick={() => setIsMobileMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 bg-slate-850 border border-slate-700 rounded-2xl shadow-2xl p-3 z-50 animate-in fade-in slide-in-from-top-2 duration-150 space-y-1">
                    <div className="px-2.5 py-1.5 border-b border-slate-700/80 mb-1 flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Menu Rápido</span>
                      <span className="text-[9px] text-emerald-400 font-mono font-semibold">Online</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setActiveModal("CALCULATOR");
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-700/70 text-slate-200 text-xs font-semibold transition-colors cursor-pointer text-left"
                    >
                      <Calculator className="w-4 h-4 text-rose-400" />
                      <span>Calculadora Científica</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setBackupModalTab("CREATE");
                        setActiveModal("BACKUP_RESTORE");
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-700/70 text-slate-200 text-xs font-semibold transition-colors cursor-pointer text-left"
                    >
                      <Cloud className="w-4 h-4 text-sky-400" />
                      <span>Gerar Backup no Drive</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setBackupModalTab("RESTORE");
                        setActiveModal("BACKUP_RESTORE");
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-700/70 text-slate-200 text-xs font-semibold transition-colors cursor-pointer text-left"
                    >
                      <Database className="w-4 h-4 text-amber-400" />
                      <span>Restaurar Backup</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setActiveModal("SETTINGS");
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-700/70 text-slate-200 text-xs font-semibold transition-colors cursor-pointer text-left"
                    >
                      <Settings className="w-4 h-4 text-emerald-400" />
                      <span>Configurações</span>
                    </button>

                    <div className="border-t border-slate-700/80 pt-1 mt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          handleLogout();
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-rose-950/40 text-rose-400 text-xs font-semibold transition-colors cursor-pointer text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sair da Conta</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Workspace Container */}
      <main className="w-full px-4 md:px-8 lg:px-12 mt-8">
        {currentView === "TECHNICAL_AREA" ? (
          <TechnicalArea
            materials={materials}
            onBackToStock={() => setCurrentView("MATERIALS")}
            triggerToast={triggerToast}
          />
        ) : isLoadingMaterials && materials.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 min-h-[400px]">
            <Loader2 className="w-10 h-10 text-emerald-400 animate-spin mb-4" />
            <h3 className="font-semibold text-slate-200 text-xs uppercase tracking-wider font-display">Carregando dados do Google Sheets</h3>
            <p className="text-slate-400 text-[10px] mt-1 pr-6 pl-6 text-center leading-relaxed">
              Lendo as linhas da guia <strong className="text-emerald-400 font-mono">{sheetName}</strong> de sua planilha...
            </p>
          </div>
        ) : (
          <MaterialTable
            materials={materials}
            reservations={reservations}
            accessToken={token || ""}
            onAddMaterialClick={() => setActiveModal("INSERT")}
            onTransactionClick={(material) => {
              setSelectedMaterial(material);
              setActiveModal("TRANSACTION");
            }}
            onEditClick={(material) => {
              setSelectedMaterial(material);
              setActiveModal("EDIT");
            }}
            onReserveClick={(material) => {
              setReserveMaterial(material);
            }}
            onPhotoClick={(material) => {
              setSelectedMaterial(material);
              setActiveModal("PHOTO");
            }}
            onRefreshClick={handleRefresh}
            onOpenTechnicalArea={() => setCurrentView("TECHNICAL_AREA")}
            isRefreshing={isRefreshing}
            spreadsheetTitle={spreadsheetTitle}
            spreadsheetUrl={spreadsheetUrl}
          />
        )}
      </main>

      {/* Footer spacing for mobile bottom bar */}
      <div className="w-full h-20 md:h-8"></div>

      {/* Mobile Bottom Navigation Bar (md:hidden) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 px-3 py-2 flex items-center justify-around select-none shadow-2xl">
        <button
          type="button"
          onClick={() => setCurrentView("MATERIALS")}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all cursor-pointer ${
            currentView === "MATERIALS" ? "text-emerald-400 font-extrabold scale-105" : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <PackageOpen className="w-5 h-5" />
          <span className="text-[10px] uppercase font-bold tracking-wider">Estoque</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentView("TECHNICAL_AREA")}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all cursor-pointer ${
            currentView === "TECHNICAL_AREA" ? "text-indigo-400 font-extrabold scale-105" : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <Wrench className="w-5 h-5" />
          <span className="text-[10px] uppercase font-bold tracking-wider">Técnica</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (lowStockCount > 0) setShowLowStockAlert(true);
            else if (reservations.length > 0) setShowArrivalAlert(true);
            else setShowInventoryAlert(true);
          }}
          className="flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-slate-400 hover:text-slate-200 transition-all cursor-pointer relative"
        >
          <Bell className="w-5 h-5" />
          <span className="text-[10px] uppercase font-bold tracking-wider">Alertas</span>
          {(lowStockCount > 0 || reservations.filter(r => r.status !== "Chegou").length > 0) && (
            <span className="absolute top-0 right-2 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-slate-900" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(true)}
          className="flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
        >
          <MoreVertical className="w-5 h-5" />
          <span className="text-[10px] uppercase font-bold tracking-wider">Mais</span>
        </button>
      </nav>

      {/* Modals Mounting */}
      {activeModal === "INSERT" && (
        <MaterialForm
          onClose={() => setActiveModal(null)}
          onSave={handleSaveNewMaterial}
          headerI={materials[0]?.headerI}
          headerJ={materials[0]?.headerJ}
          headerL={materials[0]?.headerL}
          headerR={materials[0]?.headerR}
        />
      )}

      {activeModal === "TRANSACTION" && selectedMaterial && (
        <TransactionModal
          material={selectedMaterial}
          onClose={() => {
            setActiveModal(null);
            setSelectedMaterial(null);
          }}
          onSaveTransaction={handleSaveTransaction}
        />
      )}

      {activeModal === "EDIT" && selectedMaterial && (
        <EditMaterialModal
          material={selectedMaterial}
          onClose={() => {
            setActiveModal(null);
            setSelectedMaterial(null);
          }}
          onSave={handleSaveEditMaterial}
          onDelete={handleDeleteMaterial}
          onOpenCalculator={() => setIsCalculatorOpen(true)}
        />
      )}

      {activeModal === "BACKUP_RESTORE" && (
        <BackupRestoreModal
          accessToken={token!}
          spreadsheetId={spreadsheetId!}
          sheetName={sheetName}
          spreadsheetTitle={spreadsheetTitle}
          materials={materials}
          initialTab={backupModalTab}
          onClose={() => setActiveModal(null)}
          onBackupSuccess={(fileName) => {
            triggerToast(`Backup gerado com sucesso: ${fileName}`, "success");
          }}
          onRestoreSuccess={() => {
            triggerToast("Programa restaurado com sucesso!", "success");
            loadMaterialsData();
          }}
        />
      )}

      {/* Reserva e Compra Modal */}
      {reserveMaterial && (
        <ReserveModal
          material={reserveMaterial}
          reservations={reservations}
          isLoading={isLoadingReservations}
          onClose={() => setReserveMaterial(null)}
          onSave={handleSaveReservation}
          onConfirmArrival={handleConfirmArrival}
          onDeleteReservation={handleDeleteReservation}
          onUpdateReservation={handleUpdateReservationFields}
        />
      )}

      {/* Entrega alerta de materiais modal */}
      {showArrivalAlert && (
        <DeliveryAlertModal
          materials={materials}
          reservations={reservations}
          onClose={() => setShowArrivalAlert(false)}
          onConfirmArrival={handleConfirmArrival}
          onDeleteReservation={handleDeleteReservation}
          onUpdateArrivalDetails={handleUpdateArrivalDetails}
          accessToken={token!}
        />
      )}

      {/* Material photo capture/upload Modal */}
      {activeModal === "PHOTO" && selectedMaterial && (
        <MaterialPhotoModal
          material={selectedMaterial}
          materials={materials}
          accessToken={token!}
          spreadsheetId={spreadsheetId!}
          sheetName={sheetName}
          onClose={() => {
            setActiveModal(null);
            setSelectedMaterial(null);
          }}
          onSaveSuccess={() => {
            triggerToast("Foto do material cadastrada e enviada à Planilha com sucesso!", "success");
            loadMaterialsData();
          }}
        />
      )}

      {activeModal === "SETTINGS" && (
        <SettingsModal
          onClose={() => setActiveModal(null)}
          onSaveReload={() => {
            window.location.reload();
          }}
          accessToken={token}
        />
      )}

      {(activeModal === "CALCULATOR" || isCalculatorOpen) && (
        <CalculatorModal
          onClose={() => {
            if (activeModal === "CALCULATOR") {
              setActiveModal(null);
            }
            setIsCalculatorOpen(false);
          }}
        />
      )}

      {showInventoryAlert && (
        <InventoryAlertModal
          materials={materials}
          onClose={() => setShowInventoryAlert(false)}
          onConfirmInventory={handleConfirmInventory}
          onMoveMaterial={(material) => {
            setSelectedMaterial(material);
            setShowInventoryAlert(false);
            setActiveModal("TRANSACTION");
          }}
        />
      )}

      {showLowStockAlert && (
        <LowStockAlertModal
          materials={materials}
          reservations={reservations}
          thresholdEquipments={(() => {
            const savedEq = localStorage.getItem("estoque_alerta_baixo_equipamentos");
            if (savedEq) return parseInt(savedEq, 10);
            const savedDays = localStorage.getItem("estoque_alerta_baixo_dias");
            return savedDays ? parseInt(savedDays, 10) : 30;
          })()}
          onClose={() => setShowLowStockAlert(false)}
          onReserveClick={(material) => {
            setReserveMaterial(material);
          }}
        />
      )}

    </div>
  );
}
