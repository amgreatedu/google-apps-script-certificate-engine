# 🚀 Google Apps Script - Dynamic Certificate Engine

A powerful, native Google Workspace automation script built as a reliable, zero-cost alternative to third-party add-ons like AutoCrat. Ideal for training institutions, competency assessors, and event organizers to manage mass certificate generation and dispatch.

**Author:** Muhammad Amrullah  

## ✨ Core Features
* **No-Code Operator Ready:** Managed entirely via a Google Sheets custom menu. Team members simply click a button without ever touching the code.
* **Dynamic Folder Architecture:** Automatically creates subfolders in Google Drive based on the Event Name and Date.
* **Live Preview QR Code:** Solves the classic "Chicken-and-Egg" URL problem. The script embeds a QR code in the certificate that links directly to the final PDF in Google Drive, utilizing the Advanced `Drive API` for real-time file overwriting.
* **Multi-Template Engine:** Connects multiple event names to different Google Slides templates. Missing tags in templates are safely ignored without throwing errors.
* **Smart Logging:** Automatically writes `=HYPERLINK` formulas into the spreadsheet for easy, 1-click access to the generated PDFs.

## 🛠️ Installation & Setup Guide

### 1. Spreadsheet Preparation
Ensure you have two sheets in your Google Spreadsheet:
1.  **`Master Event`**: Contains the Event Name and its corresponding Google Slides Template ID.
2.  **`Proses Sertifikat`**: The main database of participants (Name, Email, Certificate No, etc.).

### 2. Google Slides Template
Create a certificate template in Google Slides. Use tags like `<<Nama Peserta>>`, `<<Judul Event>>`, etc.
**To add a QR Code:** Create a small Text Box and type `<<QR>>` inside it. The script will replace this box with a generated QR image.

### 3. Deploying the Script
1. Open your Spreadsheet > Click **Extensions** > **Apps Script**.
2. Copy and paste the code from `Code.gs` in this repository.
3. Fill in the `ROOT_FOLDER_ID` at the top of the script.
4. **CRITICAL STEP:** On the left panel of the Apps Script editor, click **Services (`+`)**, search for **Drive API**, and click Add. (This is required for the QR code PDF overwrite feature).
5. Save the project and refresh your Spreadsheet. A new `🚀 Menu Automasi` will appear at the top.

## ⚙️ Configuration Customization
The script uses a `CONFIG` object to map spreadsheet columns. If your client's database has a different structure, simply change the index numbers (0-based) in the configuration section without modifying the core logic.

## 📄 License
This project is open-source and free to adapt for personal and commercial client use.
