/**
 * DYNAMIC CERTIFICATE ENGINE (AUTOCRAT ALTERNATIVE)
 * Version: 2.0
 * Features: Dynamic Folders, QR Code Live Preview (Drive API), HTML Email, No-Code Operator Ready.
 */

// ==========================================
// 1. PENGATURAN UTAMA (Wajib Diisi)
// ==========================================
const ROOT_FOLDER_ID = 'MASUKKAN_ID_FOLDER_INDUK_SERTIFIKAT_DISINI'; 
const SHEET_PROSES = 'Proses Sertifikat';
const SHEET_MASTER_EVENT = 'Master Event';

// ==========================================
// 2. CONFIGURATION CENTER (Mapping Kolom Data)
// Catatan: Array dimulai dari 0 (Kolom A = 0, Kolom B = 1, dst)
// ==========================================
const CONFIG = {
  COL_NO            : 0,  // Kolom A
  COL_NAMA          : 1,  // Kolom B
  COL_EMAIL         : 5,  // Kolom F
  COL_JUDUL_EVENT   : 7,  // Kolom H
  COL_TGL_MULAI     : 8,  // Kolom I
  COL_TGL_SELESAI   : 9,  // Kolom J
  COL_LINK_MATERI   : 11, // Kolom L
  COL_LINK_REC      : 12, // Kolom M
  COL_NO_SERTIFIKAT : 13, // Kolom N
  COL_MERGED_ID     : 14, // Kolom O (Menyimpan ID File PDF)
  COL_MERGED_URL    : 15, // Kolom P (Menyimpan URL File PDF)
  COL_HYPERLINK     : 16, // Kolom Q (Menulis Formula Hyperlink)
  COL_STATUS        : 17  // Kolom R (Status Pengiriman)
};

// ==========================================
// MEMBUAT MENU KUSTOM DI SPREADSHEET
// ==========================================
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('🚀 Menu Automasi')
    .addItem('Kirim Sertifikat Otomatis', 'generateDynamicCertificates')
    .addToUi();
}

// ==========================================
// FUNGSI UTAMA PENGIRIMAN SERTIFIKAT
// ==========================================
function generateDynamicCertificates() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheetProses = ss.getSheetByName(SHEET_PROSES);
  const sheetMaster = ss.getSheetByName(SHEET_MASTER_EVENT);
  
  const dataProses = sheetProses.getDataRange().getDisplayValues();
  const dataMaster = sheetMaster.getDataRange().getDisplayValues();
  
  // 1. Petakan Data Master Event (Key: Judul Event -> Value: ID Template Slides)
  const eventTemplateMap = {};
  for (let m = 1; m < dataMaster.length; m++) {
    const judulEventMaster = dataMaster[m][1]; 
    const idTemplateMaster = dataMaster[m][10]; 
    if (judulEventMaster) {
      eventTemplateMap[judulEventMaster] = idTemplateMaster;
    }
  }
  
  const rootFolder = DriveApp.getFolderById(ROOT_FOLDER_ID);
  const folderCache = {}; // Mencegah pencarian folder berulang

  // 2. Loop data peserta
  for (let i = 1; i < dataProses.length; i++) {
    const row = dataProses[i];
    
    const noPeserta    = row[CONFIG.COL_NO];
    const namaLengkap  = row[CONFIG.COL_NAMA];
    const email        = row[CONFIG.COL_EMAIL];
    const judulEvent   = row[CONFIG.COL_JUDUL_EVENT];
    const tglMulai     = row[CONFIG.COL_TGL_MULAI];
    const tglSelesai   = row[CONFIG.COL_TGL_SELESAI];
    const linkMateri   = row[CONFIG.COL_LINK_MATERI];
    const linkRec      = row[CONFIG.COL_LINK_REC];
    const noSertifikat = row[CONFIG.COL_NO_SERTIFIKAT];
    const status       = row[CONFIG.COL_STATUS];
    
    // Validasi: Jalankan jika status kosong, email terisi, dan Judul Event terdaftar
    if (status === "" && email !== "" && judulEvent !== "") {
      const templateId = eventTemplateMap[judulEvent];
      
      if (!templateId) {
        sheetProses.getRange(i + 1, CONFIG.COL_STATUS + 1).setValue("ERROR: Template tidak ditemukan");
        continue; 
      }
      
      try {
        // 3. Manajemen Folder Dinamis
        const folderName = `${judulEvent} - ${tglSelesai}`;
        let targetFolder = folderCache[folderName];
        
        if (!targetFolder) {
          const existingFolders = rootFolder.getFoldersByName(folderName);
          targetFolder = existingFolders.hasNext() ? existingFolders.next() : rootFolder.createFolder(folderName);
          folderCache[folderName] = targetFolder;
        }
        
        const fileNamingFormat = `${noPeserta} - ${namaLengkap} | Sertifikat ${judulEvent}`;
        
        // 4. Duplikasi Template & Replace Tag
        const tempFile = DriveApp.getFileById(templateId).makeCopy(fileNamingFormat, targetFolder);
        const tempSlide = SlidesApp.openById(tempFile.getId());
        
        tempSlide.replaceAllText('<<Nama Peserta>>', namaLengkap);
        tempSlide.replaceAllText('<<Nomor Sertifikat>>', noSertifikat);
        tempSlide.replaceAllText('<<Judul Event>>', judulEvent);
        tempSlide.replaceAllText('<<Tgl Mulai>>', tglMulai);
        tempSlide.replaceAllText('<<Tgl Selesai>>', tglSelesai);
        
        // 5. SOLUSI "AYAM & TELUR" UNTUK QR CODE KE PREVIEW PDF (Drive API Required)
        const dummyBlob = Utilities.newBlob('Memproses sertifikat...', MimeType.PDF, `${fileNamingFormat}.pdf`);
        const pdfFile = targetFolder.createFile(dummyBlob);
        pdfFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        
        const pdfUrl = pdfFile.getUrl();
        const qrApiUrl = `https://quickchart.io/qr?text=${encodeURIComponent(pdfUrl)}&margin=1&size=300`;
        const qrBlob = UrlFetchApp.fetch(qrApiUrl).getBlob();
        
        const slideUtama = tempSlide.getSlides()[0];
        const shapes = slideUtama.getShapes();
        for (let s = 0; s < shapes.length; s++) {
          const shape = shapes[s];
          if (shape.getText().asString().includes('<<QR>>')) {
            slideUtama.insertImage(qrBlob, shape.getLeft(), shape.getTop(), shape.getWidth(), shape.getHeight());
            shape.remove(); 
            break; 
          }
        }
        
        tempSlide.saveAndClose(); 
        
        // 6. Overwrite PDF dummy dengan PDF asli
        const pdfBlob = tempFile.getAs(MimeType.PDF);
        Drive.Files.update({}, pdfFile.getId(), pdfBlob);
        tempFile.setTrashed(true);
        
        // 7. Pengiriman Email HTML
        const emailSubject = `Sertifikat ${judulEvent} | Indonesia Cosmetics Academy (ICA)`;
        const emailBody = `Halo Kak <strong>${namaLengkap}</strong>,<br><br>
        Terima kasih atas partisipasi Anda dalam kegiatan <strong>${judulEvent}</strong>.<br><br>
        Bersama email ini kami lampirkan Sertifikat Resmi Anda dengan data berikut:<br>
        📌 <strong>No. Sertifikat:</strong> ${noSertifikat}<br>
        📌 <strong>Nama Lengkap:</strong> ${namaLengkap}<br><br>
        Tautan akses materi:<br>
        📚 <strong>Materi:</strong> <a href="${linkMateri}">${linkMateri}</a><br>
        🎥 <strong>Recording:</strong> <a href="${linkRec}">${linkRec}</a><br><br>
        Hormat kami,<br><strong>Indonesia Cosmetics Academy</strong>`;
        
        MailApp.sendEmail({
          to: email,
          subject: emailSubject,
          htmlBody: emailBody,
          attachments: [pdfBlob],
          name: 'Indonesia Cosmetics Academy'
        });
        
        // 8. Update data log ke Sheet
        sheetProses.getRange(i + 1, CONFIG.COL_MERGED_ID + 1).setValue(pdfFile.getId());
        sheetProses.getRange(i + 1, CONFIG.COL_MERGED_URL + 1).setValue(pdfFile.getUrl());
        sheetProses.getRange(i + 1, CONFIG.COL_HYPERLINK + 1).setFormula(`=HYPERLINK("${pdfFile.getUrl()}", "${fileNamingFormat}")`);
        sheetProses.getRange(i + 1, CONFIG.COL_STATUS + 1).setValue("Berhasil Terkirim: " + new Date().toLocaleString('id-ID')); 
        
      } catch (e) {
        sheetProses.getRange(i + 1, CONFIG.COL_STATUS + 1).setValue("ERROR: " + e.message);
      }
    }
  }
}
