import { BagingRecord, ReceiveRecord } from '../types';

/**
 * Creates a brand new Google Spreadsheet with structured sheets for both Baging and Receive
 */
export async function createNewSpreadsheet(accessToken: string): Promise<string> {
  const currentDateStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  
  const payload = {
    properties: {
      title: `Monitoring High-Value Cikarang Barat DC (${currentDateStr})`
    },
    sheets: [
      {
        properties: {
          title: "Baging High Value"
        }
      },
      {
        properties: {
          title: "Receive High Value"
        }
      }
    ]
  };

  const response = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gagal membuat Spreadsheet: ${errText}`);
  }

  const data = await response.json();
  const spreadsheetId = data.spreadsheetId;

  if (!spreadsheetId) {
    throw new Error('Gagal mendapatkan ID Spreadsheet baru dari Google API.');
  }

  // Initialize sheet headers
  await initializeHeaders(accessToken, spreadsheetId);

  return spreadsheetId;
}

/**
 * Write spreadsheet headers to both sheets
 */
async function initializeHeaders(accessToken: string, spreadsheetId: string): Promise<void> {
  const bagingHeaders = [
    ["TANGGAL (YYYY-MM-DD)", "WAKTU WIB", "TO NUMBER", "QTY PARCEL", "DESTINATION", "TEAM", "PIC", "PROJECT IBOX", "STATUS"]
  ];
  
  const receiveHeaders = [
    ["TANGGAL (YYYY-MM-DD)", "RT NUMBER", "QTY PARCEL", "TEAM", "PIC"]
  ];

  // Write Baging headers
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Baging High Value!A1:I1?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      range: "Baging High Value!A1:I1",
      majorDimension: "ROWS",
      values: bagingHeaders
    })
  });

  // Write Receive headers
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Receive High Value!A1:E1?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      range: "Receive High Value!A1:E1",
      majorDimension: "ROWS",
      values: receiveHeaders
    })
  });
}

/**
 * Clear existing values and overwrite them with current records
 */
export async function syncAllToSheets(
  accessToken: string,
  spreadsheetId: string,
  bagingRecords: BagingRecord[],
  receiveRecords: ReceiveRecord[]
): Promise<void> {
  // 1. Clear both tabs (excluding headers in A1)
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Baging High Value!A2:I9999:clear`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    }
  });

  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Receive High Value!A2:E9999:clear`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    }
  });

  // 2. Map data to rows
  const bagingRows = bagingRecords.map((b) => [
    b.tanggal,
    b.waktu,
    b.toNumber,
    Number(b.qtyParcel),
    b.destination,
    b.team,
    b.pic,
    b.projectIbox || 'No',
    b.status
  ]);

  const receiveRows = receiveRecords.map((r) => [
    r.tanggal,
    r.rtNumber,
    Number(r.qtyParcel),
    r.team,
    r.pic
  ]);

  // 3. Write data back if any rows exist
  if (bagingRows.length > 0) {
    const bagingResponse = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Baging High Value!A2:I${bagingRows.length + 1}?valueInputOption=USER_ENTERED`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        range: `Baging High Value!A2:I${bagingRows.length + 1}`,
        majorDimension: "ROWS",
        values: bagingRows
      })
    });
    
    if (!bagingResponse.ok) {
      const err = await bagingResponse.text();
      throw new Error(`Gagal menulis data Bagging ke Google Sheets: ${err}`);
    }
  }

  if (receiveRows.length > 0) {
    const receiveResponse = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Receive High Value!A2:E${receiveRows.length + 1}?valueInputOption=USER_ENTERED`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        range: `Receive High Value!A2:E${receiveRows.length + 1}`,
        majorDimension: "ROWS",
        values: receiveRows
      })
    });

    if (!receiveResponse.ok) {
      const err = await receiveResponse.text();
      throw new Error(`Gagal menulis data Receive ke Google Sheets: ${err}`);
    }
  }
}
