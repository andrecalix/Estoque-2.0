// Google Sheets and Google Drive API integration helper.
// All requests are performed client-side using the retrieved Google OAuth accessToken.

export interface SpreadsheetInfo {
  id: string;
  name: string;
  webViewLink?: string;
}

export const extractSpreadsheetId = (input: string | null | undefined): string => {
  if (!input) return "";
  const trimmed = input.trim();
  if (trimmed.includes("/d/")) {
    const parts = trimmed.split("/d/");
    if (parts[1]) {
      return parts[1].split("/")[0];
    }
  }
  return trimmed;
};

export const extractFolderId = (input: string | null | undefined): string => {
  if (!input) return "";
  const trimmed = input.trim();
  if (trimmed.includes("/folders/")) {
    const parts = trimmed.split("/folders/");
    if (parts[1]) {
      return parts[1].split("?")[0].split("/")[0];
    }
  }
  return trimmed;
};

export const extractDrivePhotoUrl = (formula: string | undefined): { viewLink: string; rawSrc: string } | null => {
  if (!formula) return null;
  const str = String(formula).trim();
  if (str.startsWith("http")) {
    return { viewLink: str, rawSrc: str };
  }
  const linkRegex = /"([^"]+)"/g;
  const matches = [...str.matchAll(linkRegex)];
  if (matches.length >= 1) {
    const viewLink = matches[0][1];
    const rawSrc = matches.length >= 2 ? matches[1][1] : viewLink;
    return { viewLink, rawSrc };
  }
  return null;
};

export interface Material {
  id: string; // Internal or index
  rowIndex: number; // 1-based Row Index in the Sheet
  codigo: string;
  materia: string;
  estoqueVirtual: number;
  estoqueReal: number;
  umb: string;
  local: string;
  centro?: string;
  deposito?: string;
  precoUnitario: number;
  valoresMovimentacao: number;
  colunaI?: string;
  colunaJ?: string;
  colunaK?: string;
  colunaL?: string;
  colunaM?: string;
  colunaN?: string;
  colunaO?: string;
  colunaP?: string;
  colunaQ?: string;
  colunaQValue?: string;
  colunaR?: string;
  colunaRValue?: string;
  headerI?: string;
  headerJ?: string;
  headerK?: string;
  headerL?: string;
  headerM?: string;
  headerQ?: string;
  headerR?: string;
}

export interface Reservation {
  rowIndex: number;
  id: string; // Número de Reserva / Pedido / Compra Direta
  materialCodigo: string;
  materialMateria: string;
  quantidade: number;
  dataChegada: string; // YYYY-MM-DD
  status: "Pendente" | "Chegou";
  dataRegistro: string;
  fotoComprovacao?: string;
  dataHoraChegadaReal?: string;
}

// 1. Fetch recent spreadsheets from Google Drive
export const getRecentSpreadsheets = async (accessToken: string): Promise<SpreadsheetInfo[]> => {
  const query = "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false";
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&orderBy=modifiedTime desc&fields=files(id,name,webViewLink)&pageSize=20`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`Erro ao buscar planilhas do Google Drive: ${res.statusText}`);
  }

  const data = await res.json();
  return data.files || [];
};

// 2. Create a new Google Sheet and set up headers
export const createStockSpreadsheet = async (accessToken: string, title: string): Promise<{ spreadsheetId: string; sheetName: string; url: string }> => {
  // Create spreadsheet
  const createRes = await fetch("https://sheets.googleapis.com/v4/spreadsheets", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      properties: {
        title: title || "Controle de Estoque - Materiais",
      },
    }),
  });

  if (!createRes.ok) {
    throw new Error(`Falha ao criar nova planilha: ${createRes.statusText}`);
  }

  const spreadsheet = await createRes.json();
  const spreadsheetId = spreadsheet.spreadsheetId;
  const webViewLink = spreadsheet.spreadsheetUrl;
  // Read first tab name dynamically to avoid any hardcoded language issues ("Sheet1" vs "Página1")
  const sheetName = spreadsheet.sheets?.[0]?.properties?.title || "Sheet1";

  // Write headers to the first sheet row 1
  const headers = [
    "Codigo",
    "Materia",
    "Estoque Virtual",
    "Estoque Real",
    "UMB",
    "Local",
    "Preços Unitario",
    "Valores em Movimentacao"
  ];

  const updateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName)}!A1:H1?valueInputOption=USER_ENTERED`;
  const updateRes = await fetch(updateUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      range: `${sheetName}!A1:H1`,
      majorDimension: "ROWS",
      values: [headers],
    }),
  });

  if (!updateRes.ok) {
    throw new Error(`Falha ao gravar cabeçalhos na planilha: ${updateRes.statusText}`);
  }

  return {
    spreadsheetId,
    sheetName,
    url: webViewLink || `https://docs.google.com/spreadsheets/d/${spreadsheetId}`,
  };
};

// 3. Fetch sheet details to get dynamic sheetName and values
export const loadSpreadsheetMetadata = async (accessToken: string, spreadsheetId: string): Promise<{ sheetName: string; title: string }> => {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=properties(title),sheets(properties(title))`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`Erro ao carregar detalhes da planilha: ID inválido ou sem permissão.`);
  }

  const data = await res.json();
  const title = data.properties?.title || "Planilha de Estoque";
  const sheetName = data.sheets?.[0]?.properties?.title || "Sheet1";
  return { sheetName, title };
};

// Helper to sanitize float/number inputs and support currency formatting (like R$ 15,50)
const parseValue = (val: any): number => {
  if (val === undefined || val === null) return 0;
  
  let s = String(val).trim();
  if (!s) return 0;

  // Keep only digits, negative signs, dots, and commas
  s = s.replace(/[^\d.,-]/g, "");
  if (!s) return 0;

  const commaIdx = s.lastIndexOf(",");
  const dotIdx = s.lastIndexOf(".");

  if (commaIdx !== -1 && dotIdx !== -1) {
    if (commaIdx > dotIdx) {
      // 1.250,55 -> dot is thousands, comma is decimal
      s = s.replace(/\./g, "").replace(",", ".");
    } else {
      // 1,250.55 -> comma is thousands, dot is decimal
      s = s.replace(/,/g, "");
    }
  } else if (commaIdx !== -1) {
    // only comma exists: e.g. 1250,55 -> 1250.55
    s = s.replace(",", ".");
  }

  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
};

// Helper to locate header column securely with loose case and wording matching
const getHeaderIndex = (headers: string[], searchTerms: string[], defaultIndex: number): number => {
  const lowerHeaders = headers.map(h => String(h || "").toLowerCase().trim());
  // 1. Try exact matches first
  for (const term of searchTerms) {
    const idx = lowerHeaders.indexOf(term.toLowerCase().trim());
    if (idx !== -1) return idx;
  }
  // 2. Try partial/includes matches next
  for (const term of searchTerms) {
    const idx = lowerHeaders.findIndex(h => h.includes(term.toLowerCase().trim()));
    if (idx !== -1) return idx;
  }
  // 3. Fallback to default index directly
  return defaultIndex;
};

// Helper to format float to standard display or localized
export const formatNumber = (val: number): string => {
  return new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 3 }).format(val);
};

export const formatCurrency = (val: number): string => {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val);
};

// Helper to extract file ID from Google Sheets IMAGE/HYPERLINK formula
export const extractFileIdFromFormula = (formula: string): string | null => {
  if (!formula) return null;
  const match = formula.match(/id=([a-zA-Z0-9_-]+)/);
  if (match) return match[1];
  const viewMatch = formula.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (viewMatch) return viewMatch[1];
  const clean = formula.trim();
  if (clean.length >= 28 && clean.length <= 45 && !clean.includes("/") && !clean.includes(".") && !clean.includes("=")) {
    return clean;
  }
  return null;
};

// Helper to extract material code from a photo file name (e.g. Foto_CODIGO_TIMESTAMP.jpg)
export const extractCodeFromPhotoName = (fileName: string): string | null => {
  if (!fileName.startsWith("Foto_")) return null;
  const base = fileName.substring(0, fileName.lastIndexOf(".")) || fileName;
  const parts = base.split("_");
  if (parts.length < 3) return null;
  // First part is "Foto", last is TIMESTAMP. Join everything in between with "_"
  const codeParts = parts.slice(1, parts.length - 1);
  return codeParts.join("_");
};

// Helper to fetch all files inside a Drive folder
export const fetchDriveFolderFiles = async (
  accessToken: string,
  folderId: string
): Promise<{ id: string; name: string }[]> => {
  const query = `'${folderId}' in parents and trashed = false`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name)&pageSize=1000`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Erro ao listar arquivos da pasta do Drive: ${res.statusText}`);
  }
  const data = await res.json();
  return data.files || [];
};

// Batch update material photos (Column K) in Google Sheets
export const batchUpdateMaterialPhotos = async (
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  updates: { rowIndex: number; photoFormula: string }[]
): Promise<void> => {
  if (updates.length === 0) return;
  
  const data = updates.map(u => ({
    range: `${sheetName}!K${u.rowIndex}`,
    majorDimension: "ROWS",
    values: [[u.photoFormula]]
  }));

  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      valueInputOption: "USER_ENTERED",
      data
    }),
  });
  if (!res.ok) {
    throw new Error(`Erro ao atualizar em lote fotos na planilha: ${res.statusText}`);
  }
};

// 4. Load materials list from Google Sheet and automatically align photos by material code
export const fetchMaterials = async (
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  photoFolderId?: string
): Promise<Material[]> => {
  // Pre-load file list from the photos folder in Google Drive to build code <-> file mappings
  const codeToPhotoFormula = new Map<string, string>();
  const fileIdToCode = new Map<string, string>();

  if (photoFolderId) {
    try {
      const folderId = extractFolderId(photoFolderId);
      if (folderId) {
        const files = await fetchDriveFolderFiles(accessToken, folderId);
        for (const file of files) {
          const code = extractCodeFromPhotoName(file.name);
          if (code) {
            const upperCode = code.toUpperCase();
            const viewLink = `https://drive.google.com/file/d/${file.id}/view`;
            const formula = `=HYPERLINK("${viewLink}"; IMAGE("https://docs.google.com/uc?export=view&id=${file.id}"))`;
            codeToPhotoFormula.set(upperCode, formula);
            fileIdToCode.set(file.id, upperCode);
          }
        }
      }
    } catch (err) {
      console.warn("Could not load photos from Drive folder to sync by code:", err);
    }
  }

  // We'll read up to row 2000 for materials list
  const range = `${sheetName}!A1:R2000`;
  const urlFormulas = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueRenderOption=FORMULA`;
  const urlValues = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueRenderOption=FORMATTED_VALUE`;

  const [resFormulas, resValues] = await Promise.all([
    fetch(urlFormulas, { headers: { Authorization: `Bearer ${accessToken}` } }),
    fetch(urlValues, { headers: { Authorization: `Bearer ${accessToken}` } })
  ]);

  if (!resFormulas.ok) {
    throw new Error(`Erro ao carregar fórmulas dos materiais: ${resFormulas.statusText}`);
  }
  if (!resValues.ok) {
    throw new Error(`Erro ao carregar valores dos materiais: ${resValues.statusText}`);
  }

  const dataFormulas = await resFormulas.json();
  const dataValues = await resValues.json();

  const rows: any[][] = dataFormulas.values || [];
  const rowsValues: any[][] = dataValues.values || [];

  if (rows.length === 0) {
    return [];
  }

  // Row 0 is the headers
  // Verify columns positions to be flexible and align correctly with robust search terms
  const headers = rows[0].map(h => String(h).trim().toLowerCase());
  const colIndex = {
    codigo: getHeaderIndex(headers, ["codigo", "código", "cod", "ref", "id"], 0),
    materia: getHeaderIndex(headers, ["materia", "matéria", "material", "materiais", "desc", "descricao", "descrição", "nome", "produto"], 1),
    estoqueVirtual: getHeaderIndex(headers, ["estoque virtual", "est virtual", "est. virtual", "virtual", "est_virtual"], 2),
    estoqueReal: getHeaderIndex(headers, ["estoque real", "est real", "est. real", "real", "físico", "fisico", "est_real"], 3),
    umb: getHeaderIndex(headers, ["umb", "unidade", "un", "medida", "um"], 4),
    local: getHeaderIndex(headers, ["local", "localização", "localizacao", "almoxarifado", "box", "prateleira"], 5),
    centro: getHeaderIndex(headers, ["centro", "ctro", "ctr", "centro de custo"], -1),
    deposito: getHeaderIndex(headers, ["deposito", "depósito", "dep", "deposit"], -1),
    precoUnitario: getHeaderIndex(headers, ["preço", "preco", "preços", "precos", "price", "unit", "valor", "val", "vlr"], 6),
    valoresMovimentacao: getHeaderIndex(headers, ["valores em movimentação", "valores em movimentacao", "valores_em_movimentacao", "movimentacao", "movimentação", "valores"], 7)
  };

  const headerI = rows[0] && rows[0].length > 8 && String(rows[0][8]).trim() ? String(rows[0][8]).trim() : "Coluna I";
  const headerJ = rows[0] && rows[0].length > 9 && String(rows[0][9]).trim() ? String(rows[0][9]).trim() : "Coluna J";
  const headerK = rows[0] && rows[0].length > 10 && String(rows[0][10]).trim() ? String(rows[0][10]).trim() : "Foto";
  const headerL = rows[0] && rows[0].length > 11 && String(rows[0][11]).trim() ? String(rows[0][11]).trim() : "Responsável";
  const headerM = rows[0] && rows[0].length > 12 && String(rows[0][12]).trim() ? String(rows[0][12]).trim() : "Data/Hora de Atualização";
  const headerQ = rows[0] && rows[0].length > 16 && String(rows[0][16]).trim() ? String(rows[0][16]).trim() : "Coluna Q";
  const headerR = rows[0] && rows[0].length > 17 && String(rows[0][17]).trim() ? String(rows[0][17]).trim() : "Coluna R";

  const materials: Material[] = [];
  const sheetUpdates: { rowIndex: number; photoFormula: string }[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    // Skip empty lines
    if (!row || row.length === 0 || (row[colIndex.codigo] === undefined && row[colIndex.materia] === undefined)) {
      continue;
    }

    const valOf = (idx: number, def = ""): string => {
      if (idx === -1 || row[idx] === undefined) return def;
      return String(row[idx]).trim();
    };

    const valOfValue = (idx: number, def = ""): string => {
      if (i >= rowsValues.length || idx === -1 || rowsValues[i][idx] === undefined) return def;
      return String(rowsValues[i][idx]).trim();
    };

    const rawCode = valOf(colIndex.codigo);
    const upperCode = rawCode.trim().toUpperCase();
    const estVirtual = parseValue(valOf(colIndex.estoqueVirtual, "0"));
    const prUnitario = parseValue(valOf(colIndex.precoUnitario, "0"));

    const rawValoresMov = colIndex.valoresMovimentacao !== -1 ? valOf(colIndex.valoresMovimentacao) : "";
    const isFormula = rawValoresMov.startsWith("=");
    let valoresMov = 0;
    if (rawValoresMov !== "" && !isFormula) {
      valoresMov = parseValue(rawValoresMov);
    } else {
      // Recalcular no client se vazio ou se for fórmula não processada
      valoresMov = estVirtual * prUnitario;
    }

    // Photo alignment verification
    const currentK = row[10] !== undefined ? String(row[10]).trim() : "";
    let finalK = currentK;
    let needsUpdateInSheet = false;

    if (photoFolderId && upperCode) {
      const folderFormula = codeToPhotoFormula.get(upperCode);
      if (folderFormula) {
        if (currentK) {
          const currentFileId = extractFileIdFromFormula(currentK);
          if (currentFileId) {
            const mappedCode = fileIdToCode.get(currentFileId);
            if (mappedCode && mappedCode !== upperCode) {
              // Mismatch! Photo in K belongs to a different code (code position or line has changed)
              finalK = folderFormula;
              needsUpdateInSheet = true;
            }
          } else {
            // Unrecognized or old formula but we have the correct direct formula. Overwrite.
            finalK = folderFormula;
            needsUpdateInSheet = true;
          }
        } else {
          // Row has no photo in Column K, but a photo for this code exists in Drive. Auto-incorporate!
          finalK = folderFormula;
          needsUpdateInSheet = true;
        }
      } else {
        // No official photo in the folder for this code
        if (currentK) {
          const currentFileId = extractFileIdFromFormula(currentK);
          if (currentFileId) {
            const mappedCode = fileIdToCode.get(currentFileId);
            if (mappedCode && mappedCode !== upperCode) {
              // Current photo belongs to another code, and this code has no photo. Clear it!
              finalK = "";
              needsUpdateInSheet = true;
            }
          }
        }
      }
    }

    if (needsUpdateInSheet) {
      sheetUpdates.push({
        rowIndex: i + 1,
        photoFormula: finalK
      });
    }

    materials.push({
      id: `mat-${i}`,
      rowIndex: i + 1, // 1-based index (e.g. Row 2 in sheets is index 1 of sheet rows)
      codigo: rawCode,
      materia: valOf(colIndex.materia),
      estoqueVirtual: estVirtual,
      estoqueReal: parseValue(valOf(colIndex.estoqueReal, "0")),
      umb: valOf(colIndex.umb, "UN"),
      local: valOf(colIndex.local),
      centro: colIndex.centro !== -1 ? valOf(colIndex.centro) : "",
      deposito: colIndex.deposito !== -1 ? valOf(colIndex.deposito) : valOf(colIndex.local),
      precoUnitario: prUnitario,
      valoresMovimentacao: valoresMov,
      colunaI: row[8] !== undefined ? String(row[8]).trim() : "",
      colunaJ: row[9] !== undefined ? String(row[9]).trim() : "",
      colunaK: finalK,
      colunaL: row[11] !== undefined ? String(row[11]).trim() : "",
      colunaM: row[12] !== undefined ? String(row[12]).trim() : "",
      colunaN: row[13] !== undefined ? String(row[13]).trim() : "",
      colunaO: row[14] !== undefined ? String(row[14]).trim() : "",
      colunaP: row[15] !== undefined ? String(row[15]).trim() : "",
      colunaQ: row[16] !== undefined ? String(row[16]).trim() : "",
      colunaQValue: valOfValue(16, ""),
      colunaR: row[17] !== undefined ? String(row[17]).trim() : "",
      colunaRValue: valOfValue(17, ""),
      headerI,
      headerJ,
      headerK,
      headerL,
      headerM,
      headerQ,
      headerR
    });
  }

  // Async background update to correct the misalignment in Google Sheets automatically!
  if (sheetUpdates.length > 0) {
    console.log(`Auto-sincronizando ${sheetUpdates.length} fotos desalinhadas de código no Google Sheets...`);
    batchUpdateMaterialPhotos(accessToken, spreadsheetId, sheetName, sheetUpdates).catch(err => {
      console.error("Erro ao sincronizar fotos automáticas no Sheets:", err);
    });
  }

  return materials;
};

// 5. Insert new Material alphabetically (sorted A-Z by Material description)
export const insertMaterial = async (
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  material: Omit<Material, "id" | "rowIndex">
): Promise<void> => {
  // 1. Fetch current materials from Google Sheets to ensure correctness
  const currentMaterials = await fetchMaterials(accessToken, spreadsheetId, sheetName);
  
  // 2. Append new material
  const updatedList = [...currentMaterials, material];

  // 3. Sort A to Z by 'materia' case/accent insensitive with natural numbers order
  updatedList.sort((a, b) => {
    const nameA = a.materia ? String(a.materia).trim() : "";
    const nameB = b.materia ? String(b.materia).trim() : "";
    return nameA.localeCompare(nameB, "pt-BR", { sensitivity: "base", numeric: true });
  });

  // 4. Clear current range starting from row A2. Clear more than current row count to clean trailing rows
  const maxRowsToClear = Math.max(currentMaterials.length * 2, 500); 
  const clearRange = `${sheetName}!A2:P${maxRowsToClear}`;
  const clearUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(clearRange)}:clear`;
  
  const clearRes = await fetch(clearUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });

  if (!clearRes.ok) {
    throw new Error(`Erro ao limpar planilha para reordenação: ${clearRes.statusText}`);
  }

  // 5. Write the sorted list starting from range A2
  const rows = updatedList.map((m, idx) => {
    const rNum = idx + 2;
    return [
      m.codigo,
      m.materia,
      m.estoqueVirtual,
      m.estoqueReal,
      m.umb,
      m.local,
      m.precoUnitario,
      `=C${rNum}*G${rNum}`,
      m.colunaI || "",
      m.colunaJ || "",
      m.colunaK || "",
      m.colunaL || "",
      m.colunaM || "",
      m.colunaN || "",
      m.colunaO || "",
      m.colunaP || "",
      m.colunaQ || "",
      m.colunaR || ""
    ];
  });

  const writeRange = `${sheetName}!A2:R${updatedList.length + 1}`;
  const writeUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(writeRange)}?valueInputOption=USER_ENTERED`;
  
  const writeRes = await fetch(writeUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      range: writeRange,
      majorDimension: "ROWS",
      values: rows,
    }),
  });

  if (!writeRes.ok) {
    throw new Error(`Erro ao salvar materiais ordenados de A-Z: ${writeRes.statusText}`);
  }
};

// 6. Update single material row (replaces row content fully)
export const updateMaterialAllFields = async (
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  material: Material
): Promise<void> => {
  const nowStr = getNowTimestampString();
  const rowValues = [
    material.codigo,
    material.materia,
    material.estoqueVirtual,
    material.estoqueReal,
    material.umb,
    material.local,
    material.precoUnitario,
    `=C${material.rowIndex}*G${material.rowIndex}`,
    material.colunaI || "",
    material.colunaJ || "",
    material.colunaK || "",
    material.colunaL || "",
    material.colunaM || nowStr,
    material.colunaN || "",
    material.colunaO || "",
    material.colunaP || "",
    material.colunaQ || "",
    material.colunaR || ""
  ];

  const range = `${sheetName}!A${material.rowIndex}:R${material.rowIndex}`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`;

  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      range,
      majorDimension: "ROWS",
      values: [rowValues],
    }),
  });

  if (!res.ok) {
    throw new Error(`Erro ao atualizar material na linha ${material.rowIndex}: ${res.statusText}`);
  }
};

// 6c. Specific helper to update just the material photo under Column K
export const updateMaterialPhoto = async (
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  rowIndex: number,
  photoFormula: string
): Promise<void> => {
  const range = `${sheetName}!K${rowIndex}`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`;
  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      range,
      majorDimension: "ROWS",
      values: [[photoFormula]],
    }),
  });

  if (!res.ok) {
    throw new Error(`Erro ao salvar foto do material na linha K${rowIndex}: ${res.statusText}`);
  }
};

// 6d. Specific helper to update just the material arrival photo under Column I
export const updateMaterialArrivalPhoto = async (
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  rowIndex: number,
  photoFormula: string
): Promise<void> => {
  const range = `${sheetName}!I${rowIndex}`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`;
  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      range,
      majorDimension: "ROWS",
      values: [[photoFormula]],
    }),
  });

  if (!res.ok) {
    throw new Error(`Erro ao salvar foto de registro de chegada na coluna I${rowIndex}: ${res.statusText}`);
  }
};

// 6b. Delete a material row from Google Sheets and shift other rows up
export const deleteMaterialRow = async (
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  rowIndex: number
): Promise<void> => {
  // Fetch sheetId corresponding to sheetName to specify details in deleteDimension request
  const metaUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets(properties(sheetId,title))`;
  const metaRes = await fetch(metaUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!metaRes.ok) {
    throw new Error(`Erro ao buscar ID da aba na planilha.`);
  }
  const metaData = await metaRes.json();
  const matchedSheet = metaData.sheets?.find(
    (s: any) => s.properties?.title === sheetName
  );
  const sheetId = matchedSheet ? matchedSheet.properties.sheetId : (metaData.sheets?.[0]?.properties?.sheetId || 0);

  // rowIndex is 1-based, sheets deleteDimension uses 0-based indices.
  const startIndex = rowIndex - 1;
  const endIndex = rowIndex;

  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId,
              dimension: "ROWS",
              startIndex,
              endIndex,
            },
          },
        },
      ],
    }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    const detail = errorData.error?.message || res.statusText;
    throw new Error(`Erro ao excluir linha ${rowIndex} da planilha: ${detail}`);
  }
};

export const getNowTimestampString = (): string => {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, "0");
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const year = now.getFullYear();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const seconds = String(now.getSeconds()).padStart(2, "0");
  return `'${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
};

// 7. Update specific cells representing stocks (e.g., column C for virtual, column D for real)
// Headers indexes helper
export const updateStockCells = async (
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  rowIndex: number,
  updates: { estoqueVirtual?: number; estoqueReal?: number }
): Promise<void> => {
  // Let's retrieve headers to ensure we do not assume standard column indexes,
  // or we can write directly to C (Virtual) and D (Real) which correspond to the default column schema
  // Let's use direct cell range updates for maximum performance and stability is standard.
  // Column letters: A=Codigo, B=Materia, C=Estoque Virtual, D=Estoque Real, E=UMB, F=Local, G=Preços Unitario
  
  const promises: Promise<any>[] = [];

  if (updates.estoqueVirtual !== undefined) {
    const range = `${sheetName}!C${rowIndex}`;
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`;
    const resPromise = fetch(url, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        range,
        majorDimension: "ROWS",
        values: [[updates.estoqueVirtual]],
      }),
    }).then(async (res) => {
      if (!res.ok) throw new Error(`Erro ao atualizar estoque virtual: ${res.statusText}`);
    });
    promises.push(resPromise);

    // Update/Restore the live formula in Column H
    const rangeH = `${sheetName}!H${rowIndex}`;
    const urlH = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(rangeH)}?valueInputOption=USER_ENTERED`;
    const resHPromise = fetch(urlH, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        range: rangeH,
        majorDimension: "ROWS",
        values: [[`=C${rowIndex}*G${rowIndex}`]],
      }),
    });
    promises.push(resHPromise);
  }

  if (updates.estoqueReal !== undefined) {
    const range = `${sheetName}!D${rowIndex}`;
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`;
    const resPromise = fetch(url, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        range,
        majorDimension: "ROWS",
        values: [[updates.estoqueReal]],
      }),
    }).then(async (res) => {
      if (!res.ok) throw new Error(`Erro ao atualizar estoque real: ${res.statusText}`);
    });
    promises.push(resPromise);

    // Write date and time to Column M whenever physical stock is updated
    const nowStr = getNowTimestampString();
    const rangeM = `${sheetName}!M${rowIndex}`;
    const urlM = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(rangeM)}?valueInputOption=USER_ENTERED`;
    const resMPromise = fetch(urlM, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        range: rangeM,
        majorDimension: "ROWS",
        values: [[nowStr]],
      }),
    }).then(async (res) => {
      if (!res.ok) throw new Error(`Erro ao atualizar timestamp em M: ${res.statusText}`);
    });
    promises.push(resMPromise);
  }

  await Promise.all(promises);
};

// Helper to resolve the main "backup" and the sub-folder "BACKUP ANTERIOR"
export const resolveBackupFolderStructure = async (
  accessToken: string,
  keepalive?: boolean
): Promise<{ backupFolderId: string; anteriorFolderId: string | null }> => {
  let parentId = "root";
  const storedFolderId = typeof window !== "undefined" ? localStorage.getItem("estoque_backup_folder_id") : null;
  const extracted = extractFolderId(storedFolderId);
  if (extracted) {
    parentId = extracted;
  }

  // 1. Find or create the "backup" folder inside parentId
  let backupFolderId = parentId;
  try {
    const query = `name = 'backup' and '${parentId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
    const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id)`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
      keepalive
    });
    if (res.ok) {
      const data = await res.json();
      if (data.files && data.files.length > 0) {
        backupFolderId = data.files[0].id;
      } else {
        // Create "backup"
        const metadata = {
          name: "backup",
          mimeType: "application/vnd.google-apps.folder",
          parents: [parentId]
        };
        const createRes = await fetch("https://www.googleapis.com/drive/v3/files", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(metadata),
          keepalive
        });
        if (createRes.ok) {
          const created = await createRes.json();
          backupFolderId = created.id;
        }
      }
    }
  } catch (e) {
    console.error("Error resolving/creating 'backup' folder:", e);
  }

  // 2. Find or create the "BACKUP ANTERIOR" folder inside "backup" folder
  let anteriorFolderId: string | null = null;
  const storedAnteriorId = typeof window !== "undefined" ? localStorage.getItem("estoque_anterior_folder_id") : null;
  const extractedAnterior = extractFolderId(storedAnteriorId);
  if (extractedAnterior) {
    anteriorFolderId = extractedAnterior;
  } else {
    try {
      const query = `(name = 'BACKUP ANTERIOR' or name = 'Backup Anterior') and '${backupFolderId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
      const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id)`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
        keepalive
      });
      if (res.ok) {
        const data = await res.json();
        if (data.files && data.files.length > 0) {
          anteriorFolderId = data.files[0].id;
        } else {
          // Create "BACKUP ANTERIOR" in uppercase
          const metadata = {
            name: "BACKUP ANTERIOR",
            mimeType: "application/vnd.google-apps.folder",
            parents: [backupFolderId]
          };
          const createRes = await fetch("https://www.googleapis.com/drive/v3/files", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify(metadata),
            keepalive
          });
          if (createRes.ok) {
            const created = await createRes.json();
            anteriorFolderId = created.id;
          }
        }
      }
    } catch (e) {
      console.error("Error resolving/creating 'BACKUP ANTERIOR' folder:", e);
    }
  }

  return { backupFolderId, anteriorFolderId };
};

// 8. Create a backup file in Google Drive with Rotation and constant name "BACKUP ESTOQUE.json"
export const createBackupFile = async (
  accessToken: string,
  backupData: any,
  keepalive?: boolean
): Promise<{ fileId: string; name: string }> => {
  // Execute Column D to N copy operation
  try {
    const originSpreadsheetId = backupData.originSpreadsheetId;
    const originSheetName = backupData.originSheetName;
    if (originSpreadsheetId && originSheetName) {
      await backupColumnDToN(accessToken, originSpreadsheetId, originSheetName, keepalive);
    }
  } catch (err) {
    console.error("Erro ao realizar backup de Coluna D para Coluna N/O:", err);
  }

  const { backupFolderId, anteriorFolderId } = await resolveBackupFolderStructure(accessToken, keepalive);

  let oldFileId: string | null = null;
  let oldFileCreatedTime: string | null = null;

  try {
    // 1. Search for existing "BACKUP ESTOQUE.json" in the backup folder
    const searchFileQuery = `name = 'BACKUP ESTOQUE.json' and '${backupFolderId}' in parents and mimeType = 'application/json' and trashed = false`;
    const searchFileUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(searchFileQuery)}&fields=files(id,createdTime,name)`;
    const searchFileRes = await fetch(searchFileUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
      keepalive
    });
    if (searchFileRes.ok) {
      const searchFileData = await searchFileRes.json();
      if (searchFileData.files && searchFileData.files.length > 0) {
        oldFileId = searchFileData.files[0].id;
        oldFileCreatedTime = searchFileData.files[0].createdTime || new Date().toISOString();
      }
    }
  } catch (err) {
    console.error("Error searching old backup file:", err);
  }

  // 2. If an old "BACKUP ESTOQUE.json" exists and we have "BACKUP ANTERIOR" folder, move and rename it
  if (oldFileId && anteriorFolderId) {
    try {
      // Generate timestamp for the old backup file (to make it unique in BACKUP ANTERIOR folder)
      const parsedTime = oldFileCreatedTime ? new Date(oldFileCreatedTime) : new Date();
      const timestamp = parsedTime.toISOString()
        .replace(/T/, "_")
        .replace(/\..+/, "")
        .replace(/:/g, "-");
      const rotatedName = `BACKUP ESTOQUE_${timestamp}.json`;

      // Move and rename the file
      const moveUrl = `https://www.googleapis.com/drive/v3/files/${oldFileId}?addParents=${anteriorFolderId}&removeParents=${backupFolderId}`;

      await fetch(moveUrl, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: rotatedName }),
        keepalive
      });
    } catch (moveErr) {
      console.error("Error moving/renaming old backup to 'BACKUP ANTERIOR':", moveErr);
    }
  }

  // 3. Create the new backup file named exactly "BACKUP ESTOQUE.json" inside "backup" folder
  const title = "BACKUP ESTOQUE.json";
  const backupMetadata: any = {
    name: title,
    mimeType: "application/json",
    parents: [backupFolderId]
  };

  // Step 1: Create file metadata
  const createRes = await fetch("https://www.googleapis.com/drive/v3/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(backupMetadata),
    keepalive
  });

  if (!createRes.ok) {
    throw new Error(`Falha ao iniciar backup no Google Drive: ${createRes.statusText}`);
  }

  const fileInfo = await createRes.json();
  const fileId = fileInfo.id;

  // Step 2: Upload raw JSON file content
  const uploadUrl = `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`;
  const uploadRes = await fetch(uploadUrl, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(backupData, null, 2),
    keepalive
  });

  if (!uploadRes.ok) {
    throw new Error(`Falha ao enviar arquivo de backup para o Google Drive: ${uploadRes.statusText}`);
  }

  // Trigger automatic background cleanup of older backups if configured
  try {
    const daysLimitStr = typeof window !== "undefined" ? localStorage.getItem("estoque_backup_days_limit") : null;
    const daysLimit = daysLimitStr ? parseInt(daysLimitStr, 10) : 30; // Default 30 days
    const cleanDays = isNaN(daysLimit) ? 30 : daysLimit;
    if (cleanDays > 0) {
      cleanupOldBackups(accessToken, cleanDays, keepalive).catch(err => {
        console.error("Erro na auto-limpeza de backups obsoletos:", err);
      });
    }
  } catch (cleanErr) {
    console.error("Falha ao analisar limite de retenção:", cleanErr);
  }

  return { fileId, name: title };
};

// 9. List backup files in Google Drive
export interface BackupFile {
  id: string;
  name: string;
  createdTime?: string;
}

export const listBackupFiles = async (accessToken: string): Promise<BackupFile[]> => {
  const { backupFolderId, anteriorFolderId } = await resolveBackupFolderStructure(accessToken);

  let query = "(name contains 'estoque_backup_' or name contains 'BACKUP ESTOQUE') and mimeType = 'application/json' and trashed = false";
  if (anteriorFolderId) {
    query += ` and ('${backupFolderId}' in parents or '${anteriorFolderId}' in parents)`;
  } else {
    query += ` and '${backupFolderId}' in parents`;
  }

  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&orderBy=createdTime desc&fields=files(id,name,createdTime)&pageSize=50`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`Falha ao listar backups do Google Drive: ${res.statusText}`);
  }

  const data = await res.json();
  return data.files || [];
};

// 9.5. Cleanup old backups from "Backup Anterior" or "BACKUP ANTERIOR" folder
export const cleanupOldBackups = async (
  accessToken: string,
  daysLimit: number,
  keepalive?: boolean
): Promise<number> => {
  if (daysLimit <= 0) return 0;
  
  const { anteriorFolderId } = await resolveBackupFolderStructure(accessToken, keepalive);

  if (!anteriorFolderId) {
    return 0; // No "BACKUP ANTERIOR" folder exists yet, so nothing to clean up
  }

  // Get all files inside "BACKUP ANTERIOR"
  const query = `'${anteriorFolderId}' in parents and mimeType = 'application/json' and trashed = false`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name,createdTime)&pageSize=100`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    keepalive
  });

  if (!res.ok) {
    throw new Error(`Falha ao carregar lista para limpeza de backups: ${res.statusText}`);
  }

  const data = await res.json();
  const files = data.files || [];
  
  const now = new Date().getTime();
  const limitMs = daysLimit * 24 * 60 * 60 * 1000;
  let deletedCount = 0;

  for (const file of files) {
    const createdTime = file.createdTime ? new Date(file.createdTime).getTime() : now;
    if (now - createdTime > limitMs) {
      // Delete this old backup file
      try {
        const deleteUrl = `https://www.googleapis.com/drive/v3/files/${file.id}`;
        const delRes = await fetch(deleteUrl, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${accessToken}` },
          keepalive
        });
        if (delRes.ok) {
          deletedCount++;
        }
      } catch (delErr) {
        console.error("Failed to delete file ID " + file.id, delErr);
      }
    }
  }

  return deletedCount;
};

// 10. Download backup file from Google Drive
export const downloadBackupFile = async (accessToken: string, fileId: string): Promise<any> => {
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`Falha ao baixar backup do Google Drive: ${res.statusText}`);
  }

  return await res.json();
};

// 11. Overwrite Google Sheets data with backup materials list
export const restoreBackupToSheet = async (
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  materials: Omit<Material, "id" | "rowIndex">[]
): Promise<void> => {
  // Clear currently populated materials in spreadsheet (rows A2 down to H1500)
  const clearRange = `${sheetName}!A2:H1500`;
  const clearUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(clearRange)}:clear`;
  const clearRes = await fetch(clearUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });

  if (!clearRes.ok) {
    throw new Error(`Falha ao limpar planilha antes da restauração: ${clearRes.statusText}`);
  }

  if (materials.length === 0) return;

  // Build matrix of values matching: [Codigo, Materia, Estoque Virtual, Estoque Real, UMB, Local, Preços Unitario, Valores em Movimentacao]
  const rows = materials.map((m, idx) => {
    const rNum = idx + 2;
    return [
      m.codigo,
      m.materia,
      m.estoqueVirtual,
      m.estoqueReal,
      m.umb,
      m.local,
      m.precoUnitario,
      `=C${rNum}*G${rNum}`
    ];
  });

  const writeRange = `${sheetName}!A2:H${materials.length + 1}`;
  const writeUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(writeRange)}?valueInputOption=USER_ENTERED`;
  const writeRes = await fetch(writeUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      range: writeRange,
      majorDimension: "ROWS",
      values: rows,
    }),
  });

  if (!writeRes.ok) {
    throw new Error(`Falha ao escrever materiais restaurados na planilha: ${writeRes.statusText}`);
  }
};

// 12. Retrieve list of sheets, ensure at least 3 pages/tabs exist, and returns the 3rd tab title
export const getOrCreateThirdSheet = async (
  accessToken: string,
  spreadsheetId: string
): Promise<{ sheetName: string; title: string }> => {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets(properties(sheetId,title))`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`Erro ao carregar metadados da planilha: ${res.statusText}`);
  }

  const data = await res.json();
  const sheets = data.sheets || [];

  // If there are already at least 3 sheets, return sheets[2]
  if (sheets.length >= 3) {
    return {
      sheetName: sheets[2].properties.title,
      title: sheets[2].properties.title,
    };
  }

  // Otherwise, we need to create one or more sheets to reach 3 sheets
  const requests: any[] = [];
  
  if (sheets.length === 1) {
    requests.push({
      addSheet: {
        properties: {
          title: "Movimentações",
        },
      },
    });
    requests.push({
      addSheet: {
        properties: {
          title: "Reservas e Compras",
        },
      },
    });
  } else if (sheets.length === 2) {
    requests.push({
      addSheet: {
        properties: {
          title: "Reservas e Compras",
        },
      },
    });
  }

  const batchUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`;
  const updateRes = await fetch(batchUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ requests }),
  });

  if (!updateRes.ok) {
    throw new Error(`Erro ao criar a terceira aba automática na planilha.`);
  }

  // Reload metadata of sheets to obtain the exact name assigned
  const reloadRes = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const reloadData = await reloadRes.json();
  const reloadedSheets = reloadData.sheets || [];
  const thirdSheetTitle = reloadedSheets[2]?.properties?.title || "Reservas e Compras";

  // Write the table headers to the 3rd sheet
  const headers = [
    "Numero Reserva/Pedido/Compra",
    "Codigo Material",
    "Nome Material",
    "Quantidade Solicitada",
    "Data de Chegada",
    "Status",
    "Data Registro",
    "Foto Comprovacao",
    "Data/Hora Chegada"
  ];

  const writeUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(thirdSheetTitle)}!A1:I1?valueInputOption=USER_ENTERED`;
  await fetch(writeUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      range: `${thirdSheetTitle}!A1:I1`,
      majorDimension: "ROWS",
      values: [headers],
    }),
  });

  return {
    sheetName: thirdSheetTitle,
    title: thirdSheetTitle,
  };
};

// 13. Fetch all reservations from the third page (index 2)
export const fetchReservations = async (
  accessToken: string,
  spreadsheetId: string,
  thirdSheetName: string
): Promise<Reservation[]> => {
  const range = `${thirdSheetName}!A1:I2000`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueRenderOption=FORMULA`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`Erro ao buscar reservas da aba "${thirdSheetName}": ${res.statusText}`);
  }

  const data = await res.json();
  const rows = data.values || [];

  if (rows.length <= 1) return [];

  const reservations: Reservation[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0) continue;

    const id = row[0] !== undefined ? String(row[0]).trim() : "";
    const materialCodigo = row[1] !== undefined ? String(row[1]).trim() : "";

    // Skip fully placeholder or empty entries
    if (!id && !materialCodigo) continue;

    const materialMateria = row[2] !== undefined ? String(row[2]).trim() : "";
    const qtyStr = row[3] !== undefined ? String(row[3]).trim() : "0";
    const dataChegada = row[4] !== undefined ? String(row[4]).trim() : "";
    const statusVal = row[5] !== undefined ? String(row[5]).trim() : "Pendente";
    const dataRegistro = row[6] !== undefined ? String(row[6]).trim() : "";
    const fotoComprovacao = row[7] !== undefined ? String(row[7]).trim() : "";
    const dataHoraChegadaReal = row[8] !== undefined ? String(row[8]).trim() : "";

    reservations.push({
      rowIndex: i + 1, // Row number (1-based)
      id,
      materialCodigo,
      materialMateria,
      quantidade: parseFloat(qtyStr.replace(",", ".")) || 0,
      dataChegada,
      status: (statusVal === "Chegou" || statusVal === "CHEGOU" || statusVal === "Sim") ? "Chegou" : "Pendente",
      dataRegistro,
      fotoComprovacao,
      dataHoraChegadaReal,
    });
  }

  return reservations;
};

// 14. Append a new reservation row
export const insertReservation = async (
  accessToken: string,
  spreadsheetId: string,
  thirdSheetName: string,
  reservation: Omit<Reservation, "rowIndex">
): Promise<void> => {
  const current = await fetchReservations(accessToken, spreadsheetId, thirdSheetName);
  const nextRow = current.length + 2; // Write on row next to length + 1 (header)

  const range = `${thirdSheetName}!A${nextRow}:I${nextRow}`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`;

  const rowValues = [
    reservation.id,
    reservation.materialCodigo,
    reservation.materialMateria,
    reservation.quantidade,
    reservation.dataChegada,
    reservation.status,
    reservation.dataRegistro || new Date().toLocaleDateString("pt-BR"),
    reservation.fotoComprovacao || "",
    reservation.dataHoraChegadaReal || ""
  ];

  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      range,
      majorDimension: "ROWS",
      values: [rowValues],
    }),
  });

  if (!res.ok) {
    throw new Error(`Erro ao inserir registro de reserva na planilha: ${res.statusText}`);
  }
};

// 14.5. Update reservation details (ID, Quantity, Delivery Date) in Page 3 sheet
export const updateReservationFields = async (
  accessToken: string,
  spreadsheetId: string,
  thirdSheetName: string,
  rowIndex: number,
  id: string,
  quantidade: number,
  dataChegada: string,
  dataRegistro?: string
): Promise<void> => {
  const promises: Promise<any>[] = [];

  // Update ID in Column A
  const rangeA = `${thirdSheetName}!A${rowIndex}`;
  const urlA = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(rangeA)}?valueInputOption=USER_ENTERED`;
  promises.push(
    fetch(urlA, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        range: rangeA,
        majorDimension: "ROWS",
        values: [[id]],
      }),
    }).then(async (res) => {
      if (!res.ok) throw new Error(`Erro ao atualizar ID do documento: ${res.statusText}`);
    })
  );

  // Update Quantidade in Column D
  const rangeD = `${thirdSheetName}!D${rowIndex}`;
  const urlD = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(rangeD)}?valueInputOption=USER_ENTERED`;
  promises.push(
    fetch(urlD, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        range: rangeD,
        majorDimension: "ROWS",
        values: [[quantidade]],
      }),
    }).then(async (res) => {
      if (!res.ok) throw new Error(`Erro ao atualizar quantidade: ${res.statusText}`);
    })
  );

  // Update Previsão de Chegada in Column E
  const rangeE = `${thirdSheetName}!E${rowIndex}`;
  const urlE = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(rangeE)}?valueInputOption=USER_ENTERED`;
  promises.push(
    fetch(urlE, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        range: rangeE,
        majorDimension: "ROWS",
        values: [[dataChegada]],
      }),
    }).then(async (res) => {
      if (!res.ok) throw new Error(`Erro ao atualizar previsão de chegada: ${res.statusText}`);
    })
  );

  // Update Data Registro in Column G if provided
  if (dataRegistro !== undefined) {
    let formattedDataRegistro = dataRegistro;
    if (dataRegistro.includes("-")) {
      const parts = dataRegistro.split("-");
      if (parts.length === 3 && parts[0].length === 4) {
        formattedDataRegistro = `${parts[2]}/${parts[1]}/${parts[0]}`;
      }
    }
    const rangeG = `${thirdSheetName}!G${rowIndex}`;
    const urlG = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(rangeG)}?valueInputOption=USER_ENTERED`;
    promises.push(
      fetch(urlG, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          range: rangeG,
          majorDimension: "ROWS",
          values: [[formattedDataRegistro]],
        }),
      }).then(async (res) => {
        if (!res.ok) throw new Error(`Erro ao atualizar data de registro: ${res.statusText}`);
      })
    );
  }

  await Promise.all(promises);
};

// 15. Update reservation status at specific rowIndex in Sheet Page 3
export const updateReservationStatus = async (
  accessToken: string,
  spreadsheetId: string,
  thirdSheetName: string,
  rowIndex: number,
  status: "Chegou" | "Pendente"
): Promise<void> => {
  const promises: Promise<any>[] = [];

  // Update Status in column F
  const rangeF = `${thirdSheetName}!F${rowIndex}`;
  const urlF = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(rangeF)}?valueInputOption=USER_ENTERED`;
  promises.push(
    fetch(urlF, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        range: rangeF,
        majorDimension: "ROWS",
        values: [[status]],
      }),
    }).then(async (res) => {
      if (!res.ok) throw new Error(`Erro ao atualizar status: ${res.statusText}`);
    })
  );

  // Se o status for "Chegou", registra a data e hora na coluna I
  if (status === "Chegou") {
    const arrivalDateTime = new Date().toLocaleString("pt-BR");
    const rangeI = `${thirdSheetName}!I${rowIndex}`;
    const urlI = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(rangeI)}?valueInputOption=USER_ENTERED`;
    promises.push(
      fetch(urlI, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          range: rangeI,
          majorDimension: "ROWS",
          values: [[arrivalDateTime]],
        }),
      }).then(async (res) => {
        if (!res.ok) throw new Error(`Erro ao salvar data de chegada: ${res.statusText}`);
      })
    );
  } else {
    // Se voltar para Pendente, limpa a data de chegada na coluna I
    const rangeI = `${thirdSheetName}!I${rowIndex}`;
    const urlI = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(rangeI)}?valueInputOption=USER_ENTERED`;
    promises.push(
      fetch(urlI, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          range: rangeI,
          majorDimension: "ROWS",
          values: [[""]],
        }),
      }).then(async (res) => {
        if (!res.ok) throw new Error(`Erro ao limpar data de chegada: ${res.statusText}`);
      })
    );
  }

  await Promise.all(promises);
};

// 16. Delete a reservation row from Sheet Page 3
export const deleteReservationRow = async (
  accessToken: string,
  spreadsheetId: string,
  thirdSheetName: string,
  rowIndex: number
): Promise<void> => {
  return deleteMaterialRow(accessToken, spreadsheetId, thirdSheetName, rowIndex);
};

// 17. Upload captured photo to Google Drive
export const uploadPhotoToDrive = async (
  accessToken: string,
  base64Data: string, // data:image/jpeg;base64,...
  fileName: string,
  parentFolderId?: string
): Promise<{ fileId: string; viewLink: string }> => {
  const arr = base64Data.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  const blob = new Blob([u8arr], { type: mime });

  const photoMetadata: any = {
    name: fileName,
    mimeType: mime,
  };
  const rawFolderId = parentFolderId && parentFolderId.trim() ? parentFolderId.trim() : (typeof window !== "undefined" ? localStorage.getItem("estoque_photo_folder_id") : null);
  const activeFolderId = extractFolderId(rawFolderId);
  if (activeFolderId) {
    photoMetadata.parents = [activeFolderId];
  }

  // Create file metadata
  const createRes = await fetch("https://www.googleapis.com/drive/v3/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(photoMetadata),
  });

  if (!createRes.ok) {
    throw new Error(`Falha ao criar arquivo de imagem no Drive: ${createRes.statusText}`);
  }

  const fileInfo = await createRes.json();
  const fileId = fileInfo.id;

  // Upload image bytes
  const uploadUrl = `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`;
  const uploadRes = await fetch(uploadUrl, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": mime,
    },
    body: blob,
  });

  if (!uploadRes.ok) {
    throw new Error(`Falha ao carregar bytes da imagem para o Drive: ${uploadRes.statusText}`);
  }

  // Make available to anyone with link (so =IMAGE() works)
  try {
    const permUrl = `https://www.googleapis.com/drive/v3/files/${fileId}/permissions`;
    await fetch(permUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        role: "reader",
        type: "anyone",
      }),
    });
  } catch (err) {
    console.warn("Could not set permission to public:", err);
  }

  return {
    fileId,
    viewLink: `https://drive.google.com/file/d/${fileId}/view`
  };
};

// 18. Update reservation status at Specific rowIndex and set Column H
export const updateReservationPhotoAndStatus = async (
  accessToken: string,
  spreadsheetId: string,
  thirdSheetName: string,
  rowIndex: number,
  status: "Chegou" | "Pendente",
  photoFormula: string
): Promise<void> => {
  const promises: Promise<any>[] = [];

  // Update Status in column F
  const rangeF = `${thirdSheetName}!F${rowIndex}`;
  const urlF = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(rangeF)}?valueInputOption=USER_ENTERED`;
  promises.push(
    fetch(urlF, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        range: rangeF,
        majorDimension: "ROWS",
        values: [[status]],
      }),
    }).then(async (res) => {
      if (!res.ok) throw new Error(`Erro ao atualizar status: ${res.statusText}`);
    })
  );

  // Update Photo in column H
  const rangeH = `${thirdSheetName}!H${rowIndex}`;
  const urlH = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(rangeH)}?valueInputOption=USER_ENTERED`;
  promises.push(
    fetch(urlH, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        range: rangeH,
        majorDimension: "ROWS",
        values: [[photoFormula]],
      }),
    }).then(async (res) => {
      if (!res.ok) throw new Error(`Erro ao salvar foto: ${res.statusText}`);
    })
  );

  // Update Arrival Date and Time in column I
  if (status === "Chegou") {
    const arrivalDateTime = new Date().toLocaleString("pt-BR");
    const rangeI = `${thirdSheetName}!I${rowIndex}`;
    const urlI = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(rangeI)}?valueInputOption=USER_ENTERED`;
    promises.push(
      fetch(urlI, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          range: rangeI,
          majorDimension: "ROWS",
          values: [[arrivalDateTime]],
        }),
      }).then(async (res) => {
        if (!res.ok) throw new Error(`Erro ao salvar data de chegada: ${res.statusText}`);
      })
    );
  } else {
    const rangeI = `${thirdSheetName}!I${rowIndex}`;
    const urlI = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(rangeI)}?valueInputOption=USER_ENTERED`;
    promises.push(
      fetch(urlI, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          range: rangeI,
          majorDimension: "ROWS",
          values: [[""]],
        }),
      }).then(async (res) => {
        if (!res.ok) throw new Error(`Erro ao limpar data de chegada: ${res.statusText}`);
      })
    );
  }

  await Promise.all(promises);
};

// 19. Get or create a "FOTOS CONFIRMAÇÃO" folder in Google Drive
export const getOrCreateConfirmationFolder = async (accessToken: string): Promise<string> => {
  const cachedId = typeof window !== "undefined" ? localStorage.getItem("estoque_photo_confirmacao_folder_id") : null;
  if (cachedId) return cachedId;

  // Search in Drive for FOTOS CONFIRMAÇÃO folder
  const query = "name = 'FOTOS CONFIRMAÇÃO' and mimeType = 'application/vnd.google-apps.folder' and trashed = false";
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id)`;
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (res.ok) {
      const data = await res.json();
      if (data.files && data.files.length > 0) {
        const folderId = data.files[0].id;
        if (typeof window !== "undefined") {
          localStorage.setItem("estoque_photo_confirmacao_folder_id", folderId);
        }
        return folderId;
      }
    }
  } catch (err) {
    console.error("Error searching for confirmation folder:", err);
  }

  // Create folder if not found
  const createUrl = "https://www.googleapis.com/drive/v3/files";
  const createRes = await fetch(createUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: "FOTOS CONFIRMAÇÃO",
      mimeType: "application/vnd.google-apps.folder",
    }),
  });

  if (!createRes.ok) {
    throw new Error(`Falha ao criar a pasta "FOTOS CONFIRMAÇÃO": ${createRes.statusText}`);
  }

  const created = await createRes.json();
  const newFolderId = created.id;

  // Make folder readable by anyone with the link so files inside are accessible
  try {
    const permUrl = `https://www.googleapis.com/drive/v3/files/${newFolderId}/permissions`;
    await fetch(permUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        role: "reader",
        type: "anyone",
      }),
    });
  } catch (err) {
    console.warn("Could not set folder permission to public:", err);
  }

  if (typeof window !== "undefined") {
    localStorage.setItem("estoque_photo_confirmacao_folder_id", newFolderId);
  }
  return newFolderId;
};

// 20. Clear all material photos in Column K of the main material sheet (rows 2 to 2000)
export const clearAllMaterialPhotos = async (
  accessToken: string,
  spreadsheetId: string,
  sheetName: string
): Promise<void> => {
  const range = `${sheetName}!K2:K2000`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:clear`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    throw new Error(`Erro ao limpar fotos dos materiais na planilha: ${res.statusText}`);
  }
};

// 21. Update specific arrival details (Photo and/or Date/Time) for an arrived reservation
export const updateReservationArrivalDetails = async (
  accessToken: string,
  spreadsheetId: string,
  thirdSheetName: string,
  rowIndex: number,
  photoFormula: string | null,
  arrivalDateTime: string | null
): Promise<void> => {
  const promises: Promise<any>[] = [];

  if (photoFormula !== null) {
    const rangeH = `${thirdSheetName}!H${rowIndex}`;
    const urlH = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(rangeH)}?valueInputOption=USER_ENTERED`;
    promises.push(
      fetch(urlH, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          range: rangeH,
          majorDimension: "ROWS",
          values: [[photoFormula]],
        }),
      }).then(async (res) => {
        if (!res.ok) throw new Error(`Erro ao atualizar foto: ${res.statusText}`);
      })
    );
  }

  if (arrivalDateTime !== null) {
    const rangeI = `${thirdSheetName}!I${rowIndex}`;
    const urlI = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(rangeI)}?valueInputOption=USER_ENTERED`;
    promises.push(
      fetch(urlI, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          range: rangeI,
          majorDimension: "ROWS",
          values: [[arrivalDateTime]],
        }),
      }).then(async (res) => {
        if (!res.ok) throw new Error(`Erro ao atualizar data de chegada: ${res.statusText}`);
      })
    );
  }

  await Promise.all(promises);
};

// 22. Copy Column D to Column N on Page 1 (sheetName), write current date in Column O, and comparative in Column P
export const backupColumnDToN = async (
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  keepalive?: boolean
): Promise<void> => {
  if (!accessToken || !spreadsheetId || !sheetName) return;

  const readRange = `${sheetName}!A1:P2000`;
  const readUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(readRange)}`;

  const readRes = await fetch(readUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
    keepalive,
  });

  if (!readRes.ok) {
    throw new Error(`Erro ao ler dados para cópia e comparativo: ${readRes.statusText}`);
  }

  const readData = await readRes.json();
  const rows: any[][] = readData.values || [];
  if (rows.length === 0) return;

  const currentDate = new Date().toLocaleDateString("pt-BR");
  
  // Array to collect materials with changes
  const alteredMaterials: any[] = [];

  const writeValues = rows.map((row, idx) => {
    if (idx === 0) {
      return ["Estoque Real (Cópia)", "Data de Cópia", "Comparativo C x N"];
    }
    
    // Column C is index 2, Column D is index 3
    const valC_raw = row[2] !== undefined ? row[2] : "";
    const valD_raw = row[3] !== undefined ? row[3] : "";
    
    const valC = parseValue(valC_raw);
    const valD = parseValue(valD_raw);
    
    // Column N gets Column D's value
    const valN_str = valD_raw !== undefined ? String(valD_raw).trim() : "";
    const dateVal = valN_str !== "" ? currentDate : "";
    
    let compResult = "";
    if (valN_str !== "" || valC_raw !== "") {
      const diff = valC - valD; // C (Virtual) minus N (which is equal to D - Real)
      if (diff > 0) {
        compResult = `Entrou: +${formatNumber(diff)}`;
        alteredMaterials.push({
          codigo: row[0] !== undefined ? String(row[0]).trim() : "",
          materia: row[1] !== undefined ? String(row[1]).trim() : "",
          estoqueVirtual: valC,
          estoqueReal: valD,
          compResult,
          umb: row[4] !== undefined ? String(row[4]).trim() : "UN"
        });
      } else if (diff < 0) {
        compResult = `Saiu: ${formatNumber(diff)}`;
        alteredMaterials.push({
          codigo: row[0] !== undefined ? String(row[0]).trim() : "",
          materia: row[1] !== undefined ? String(row[1]).trim() : "",
          estoqueVirtual: valC,
          estoqueReal: valD,
          compResult,
          umb: row[4] !== undefined ? String(row[4]).trim() : "UN"
        });
      } else {
        compResult = "Sem alteração";
      }
    }
    
    return [valN_str, dateVal, compResult];
  });

  const writeRange = `${sheetName}!N1:P${rows.length}`;
  const writeUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(writeRange)}?valueInputOption=USER_ENTERED`;

  const writeRes = await fetch(writeUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      range: writeRange,
      majorDimension: "ROWS",
      values: writeValues,
    }),
    keepalive,
  });

  if (!writeRes.ok) {
    throw new Error(`Erro ao escrever Colunas N, O e P: ${writeRes.statusText}`);
  }

  // Generate and save PDF automatically if any alteration is found
  if (alteredMaterials.length > 0) {
    try {
      console.log(`Alterações de entrada/saída encontradas (${alteredMaterials.length} itens). Gerando PDF...`);
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const currentDateBR = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
      const currentTimeBR = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

      const currentDateFile = `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()}`;
      const currentTimeFile = `${pad(now.getHours())}_${pad(now.getMinutes())}_${pad(now.getSeconds())}`;
      
      const pdfFileName = `Lista de Saída_Entreda - ${currentDateFile} ${currentTimeFile}.pdf`;
      const targetFolderId = "1ZdJ1ke5Y6wvGSPjChkt6XC6cCW0TC9h5";

      const pdfBlob = await generateComparisonPdfBlob(alteredMaterials, currentDateBR, currentTimeBR);
      await uploadPdfToDrive(accessToken, targetFolderId, pdfFileName, pdfBlob, keepalive);
      console.log(`PDF "${pdfFileName}" salvo com sucesso na pasta do Drive.`);
    } catch (pdfErr) {
      console.error("Erro ao gerar ou salvar PDF de comparativo no Drive:", pdfErr);
    }
  }
};

// Generates a professional, modern PDF list of altered materials
export const generateComparisonPdfBlob = async (
  alteredMaterials: any[],
  currentDateBR: string,
  currentTimeBR: string
): Promise<Blob> => {
  const { jsPDF } = await import("jspdf");
  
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
    if (pageNum === 1) {
      // Elegant Slate-900 banner background
      doc.setFillColor(15, 23, 42);
      doc.rect(MARGIN_LEFT, 15, CONTENT_WIDTH, 22, "F");

      // Amber-500 highlight line
      doc.setFillColor(245, 158, 11);
      doc.rect(MARGIN_LEFT, 37, CONTENT_WIDTH, 1.2, "F");

      // Title & Branding
      doc.setTextColor(255, 255, 255);
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(9);
      doc.text("SISTEMA DE ESTOQUE INTEGRADO", MARGIN_LEFT + 6, 22);

      doc.setFontSize(12);
      doc.text("RELATÓRIO DE ALTERAÇÕES DE ESTOQUE (C x N)", MARGIN_LEFT + 6, 30);

      // Metadata information
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);

      doc.text("Destino: Pasta de Comparativo no Google Drive", MARGIN_LEFT, 45);
      doc.text(`Data de Emissão: ${currentDateBR} às ${currentTimeBR}   |   Total de Alterações: ${alteredMaterials.length}`, MARGIN_LEFT, 49.5);
      
      // Table Header row (Slate-800)
      doc.setFillColor(30, 41, 59);
      doc.rect(MARGIN_LEFT, 54, CONTENT_WIDTH, 8, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(7.5);

      doc.text("CÓDIGO", MARGIN_LEFT + 2, 59.2);
      doc.text("DESCRIÇÃO DO MATERIAL", MARGIN_LEFT + 25, 59.2);
      doc.text("EST. VIRTUAL (C)", MARGIN_LEFT + 105, 59.2, { align: "right" });
      doc.text("EST. REAL (N)", MARGIN_LEFT + 130, 59.2, { align: "right" });
      doc.text("COMPARATIVO (P)", MARGIN_LEFT + 140, 59.2);
      doc.text("UMB", MARGIN_LEFT + 172, 59.2, { align: "center" });
    } else {
      // Smaller header for continuation pages
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(`Relatório de Alterações de Materiais (C x N) - Continuação`, MARGIN_LEFT, 15);
      
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(7.5);
      doc.text(`Gerado em: ${currentDateBR} às ${currentTimeBR}`, PAGE_WIDTH - MARGIN_LEFT, 15, { align: "right" });

      // Divider line
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.2);
      doc.line(MARGIN_LEFT, 17, PAGE_WIDTH - MARGIN_LEFT, 17);

      // Table Header row
      doc.setFillColor(30, 41, 59);
      doc.rect(MARGIN_LEFT, 21, CONTENT_WIDTH, 8, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(7.5);

      doc.text("CÓDIGO", MARGIN_LEFT + 2, 26.2);
      doc.text("DESCRIÇÃO DO MATERIAL", MARGIN_LEFT + 25, 26.2);
      doc.text("EST. VIRTUAL (C)", MARGIN_LEFT + 105, 26.2, { align: "right" });
      doc.text("EST. REAL (N)", MARGIN_LEFT + 130, 26.2, { align: "right" });
      doc.text("COMPARATIVO (P)", MARGIN_LEFT + 140, 26.2);
      doc.text("UMB", MARGIN_LEFT + 172, 26.2, { align: "center" });
    }
  };

  let yCoord = 62;
  drawHeader(currentPage);

  for (let i = 0; i < alteredMaterials.length; i++) {
    const item = alteredMaterials[i];
    const rowHeight = 12;

    const limit = PAGE_HEIGHT - 20;
    if (yCoord + rowHeight > limit) {
      doc.addPage();
      currentPage++;
      yCoord = currentPage === 2 ? 29 : 29;
      drawHeader(currentPage);
    }

    // Zebra striping
    if (i % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(MARGIN_LEFT, yCoord, CONTENT_WIDTH, rowHeight, "F");
    }

    // Separator line
    doc.setDrawColor(241, 245, 249);
    doc.setLineWidth(0.1);
    doc.line(MARGIN_LEFT, yCoord + rowHeight, PAGE_WIDTH - MARGIN_LEFT, yCoord + rowHeight);

    // Column 1: Código
    doc.setFont("Courier", "bold");
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text(String(item.codigo), MARGIN_LEFT + 2, yCoord + 7.5);

    // Column 2: Descrição (text wrap)
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    const splitText = doc.splitTextToSize(item.materia || "Material Sem Descrição", 75);
    const linesCount = splitText.length;
    const textY = linesCount > 1 ? yCoord + 5.2 : yCoord + 7.5;
    doc.text(splitText, MARGIN_LEFT + 25, textY);

    // Column 3: Est. Virtual
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text(formatNumber(item.estoqueVirtual), MARGIN_LEFT + 105, yCoord + 7.5, { align: "right" });

    // Column 4: Est. Real
    doc.text(formatNumber(item.estoqueReal), MARGIN_LEFT + 130, yCoord + 7.5, { align: "right" });

    // Column 5: Comparativo Badge
    const isEntrou = item.compResult.toLowerCase().includes("entrou");
    const isSaiu = item.compResult.toLowerCase().includes("saiu");
    
    let badgeBg = [241, 245, 249]; // light gray
    let badgeText = [71, 85, 105];  // dark slate
    
    if (isEntrou) {
      badgeBg = [209, 250, 229]; // light emerald
      badgeText = [5, 150, 105];  // dark emerald
    } else if (isSaiu) {
      badgeBg = [254, 226, 226]; // light rose
      badgeText = [220, 38, 38];  // dark red
    }

    // Draw Badge Rounded Rect
    doc.setFillColor(badgeBg[0], badgeBg[1], badgeBg[2]);
    doc.roundedRect(MARGIN_LEFT + 138, yCoord + 3.8, 28, 5.5, 1, 1, "F");

    // Print Badge Text
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(badgeText[0], badgeText[1], badgeText[2]);
    doc.text(item.compResult, MARGIN_LEFT + 152, yCoord + 7.6, { align: "center" });

    // Column 6: UMB
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(String(item.umb), MARGIN_LEFT + 172, yCoord + 7.5, { align: "center" });

    yCoord += rowHeight;
  }

  // Draw Page Numbers and Footers
  const totalPages = doc.getNumberOfPages();
  for (let j = 1; j <= totalPages; j++) {
    doc.setPage(j);
    
    // Bottom border line above footer
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(MARGIN_LEFT, PAGE_HEIGHT - 15, PAGE_WIDTH - MARGIN_LEFT, PAGE_HEIGHT - 15);

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    
    doc.text("Gerado por Estoque Integrado - Pasta Drive de Comparativo", MARGIN_LEFT, PAGE_HEIGHT - 10);
    doc.text(`Página ${j} de ${totalPages}`, PAGE_WIDTH - MARGIN_LEFT, PAGE_HEIGHT - 10, { align: "right" });
  }

  return doc.output("blob");
};

// Uploads a PDF file directly to Google Drive folder
export const uploadPdfToDrive = async (
  accessToken: string,
  folderId: string,
  fileName: string,
  pdfBlob: Blob,
  keepalive?: boolean
): Promise<string> => {
  const metadata = {
    name: fileName,
    mimeType: "application/pdf",
    parents: [folderId]
  };

  const createRes = await fetch("https://www.googleapis.com/drive/v3/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(metadata),
    keepalive
  });

  if (!createRes.ok) {
    throw new Error(`Falha ao criar metadados do PDF no Drive: ${createRes.statusText}`);
  }

  const fileInfo = await createRes.json();
  const fileId = fileInfo.id;

  const uploadUrl = `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`;
  const uploadRes = await fetch(uploadUrl, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/pdf",
    },
    body: pdfBlob,
    keepalive
  });

  if (!uploadRes.ok) {
    throw new Error(`Falha ao carregar conteúdo do PDF no Drive: ${uploadRes.statusText}`);
  }

  return fileId;
};


