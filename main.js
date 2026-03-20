/* eslint-disable */
const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const serve = require('electron-serve');
const path = require('path');
const fs = require('fs');
const { initDb, db } = require('./lib/db'); // SQLite setup

const appServe = app.isPackaged ? serve({ directory: path.join(__dirname, 'out') }) : null;

const createWindow = () => {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 768,
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  if (app.isPackaged) {
    appServe(win).then(() => {
      win.loadURL('app://-');
    });
  } else {
    win.loadURL('http://localhost:3000');
  }
};

// ⚡ INITIALIZATION ⚡
app.on('ready', () => {
  initDb(); 
  try { db.prepare("ALTER TABLE students ADD COLUMN paymentHistory TEXT").run(); } catch(e) {}
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ⚡ PDF PRINTING ⚡
ipcMain.on('download-pdf', async (event) => {
  const webContents = event.sender;
  const win = BrowserWindow.fromWebContents(webContents);
  if (!win) return;
  try {
    const { filePath } = await dialog.showSaveDialog(win, {
      title: 'Save Receipt as PDF',
      defaultPath: `Receipt_${Date.now()}.pdf`,
      filters: [{ name: 'PDF Documents', extensions: ['pdf'] }]
    });
    if (filePath) {
      const pdfData = await webContents.printToPDF({ printBackground: true, pageSize: 'A4' });
      fs.writeFileSync(filePath, pdfData);
    }
  } catch (error) {
    console.error('Failed to generate PDF:', error);
  }
});

// ⚡ STUDENT MANAGEMENT ⚡
ipcMain.handle('get-students', () => {
  const rows = db.prepare("SELECT * FROM students WHERE status = 'active'").all();
  return rows.map(row => {
    try {
      row.paymentHistory = row.paymentHistory ? JSON.parse(row.paymentHistory) : [];
    } catch(e) {
      row.paymentHistory = [];
    }
    return row;
  });
});

ipcMain.handle('add-student', (event, student) => {
  const historyJson = student.paymentHistory ? JSON.stringify(student.paymentHistory) : '[]';
  const info = db.prepare(`
    INSERT INTO students (name, phone, seatNumber, slot, planType, joinDate, duration, totalFees, amountPaid, balanceDue, paymentHistory)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    student.name, student.phone, student.seatNumber, student.slot, 
    student.planType, student.joinDate, student.duration, 
    student.totalFees, student.amountPaid || student.amount, student.balanceDue, historyJson
  );
  return info.lastInsertRowid;
});

ipcMain.handle('update-student', (event, student) => {
  const historyJson = student.paymentHistory ? JSON.stringify(student.paymentHistory) : '[]';
  db.prepare(`
    UPDATE students 
    SET name = ?, phone = ?, seatNumber = ?, slot = ?, planType = ?, joinDate = ?, duration = ?, totalFees = ?, amountPaid = ?, balanceDue = ?, paymentHistory = ?
    WHERE id = ?
  `).run(
    student.name, student.phone, student.seatNumber, student.slot, 
    student.planType, student.joinDate, student.duration, 
    student.totalFees, student.amountPaid, student.balanceDue, historyJson,
    student.id
  );
  return true;
});

ipcMain.handle('delete-student', (event, id) => {
  db.prepare("DELETE FROM students WHERE id = ?").run(id);
  return true;
});

ipcMain.handle('delete-student-transactions', (event, studentId) => {
  db.prepare("DELETE FROM transactions WHERE studentId = ?").run(studentId);
  return true;
});

// ⚡ SETTINGS ⚡
ipcMain.handle('get-setting', (event, key) => {
  db.prepare(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`).run();
  const row = db.prepare("SELECT value FROM settings WHERE key = ?").get(key);
  return row ? row.value : null;
});

ipcMain.handle('save-setting', (event, key, value) => {
  db.prepare(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`).run();
  db.prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`).run(key, value);
  return true;
});

// ⚡ TRANSACTIONS ⚡
ipcMain.handle('addTransaction', (event, tx) => {
  db.prepare(`CREATE TABLE IF NOT EXISTS transactions (id TEXT PRIMARY KEY, studentId INTEGER, studentName TEXT, amount REAL, date TEXT, type TEXT)`).run();
  db.prepare(`INSERT INTO transactions (id, studentId, studentName, amount, date, type) VALUES (?, ?, ?, ?, ?, ?)`).run(tx.id, tx.studentId, tx.studentName, tx.amount, tx.date, tx.type);
  return { success: true };
});

ipcMain.handle('getTransactions', () => {
  db.prepare(`CREATE TABLE IF NOT EXISTS transactions (id TEXT PRIMARY KEY, studentId INTEGER, studentName TEXT, amount REAL, date TEXT, type TEXT)`).run();
  return db.prepare("SELECT * FROM transactions ORDER BY date DESC").all();
});

// ⚡ ROOMS ⚡
ipcMain.handle('get-rooms', () => {
  db.prepare(`CREATE TABLE IF NOT EXISTS rooms (id TEXT PRIMARY KEY, name TEXT, capacity INTEGER, startSeat INTEGER, endSeat INTEGER)`).run();
  return db.prepare("SELECT * FROM rooms").all();
});

ipcMain.handle('add-room', (event, room) => {
  db.prepare(`INSERT INTO rooms (id, name, capacity, startSeat, endSeat) VALUES (?, ?, ?, ?, ?)`).run(room.id, room.name, room.capacity, room.startSeat, room.endSeat);
  return true;
});

ipcMain.handle('update-room', (event, room) => {
  db.prepare(`UPDATE rooms SET name = ?, capacity = ?, startSeat = ?, endSeat = ? WHERE id = ?`).run(room.name, room.capacity, room.startSeat, room.endSeat, room.id);
  return true;
});

ipcMain.handle('delete-room', (event, roomId) => {
  db.prepare("DELETE FROM rooms WHERE id = ?").run(roomId);
  return true;
});

// ⚡ LOGS ⚡
ipcMain.handle('add-log', (event, log) => {
  db.prepare(`CREATE TABLE IF NOT EXISTS logs (id TEXT PRIMARY KEY, timestamp TEXT, role TEXT, action TEXT, details TEXT)`).run();
  db.prepare(`INSERT INTO logs (id, timestamp, role, action, details) VALUES (?, ?, ?, ?, ?)`).run(log.id, log.timestamp, log.role, log.action, log.details);
  return true;
});

ipcMain.handle('get-logs', () => {
  db.prepare(`CREATE TABLE IF NOT EXISTS logs (id TEXT PRIMARY KEY, timestamp TEXT, role TEXT, action TEXT, details TEXT)`).run();
  return db.prepare("SELECT * FROM logs ORDER BY timestamp DESC LIMIT 1000").all();
});

// ⚡ BACKUP/RESTORE ⚡
ipcMain.handle('export-database', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  try {
    const { filePath } = await dialog.showSaveDialog(win, {
      title: 'Export Database Backup',
      defaultPath: `ZenSeats_Backup_${new Date().toISOString().split('T')[0]}.db`,
      filters: [{ name: 'Database Files', extensions: ['db', 'sqlite'] }]
    });
    if (!filePath) return { success: false, canceled: true };
    await db.backup(filePath);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('import-database', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  try {
    const { filePaths } = await dialog.showOpenDialog(win, {
      title: 'Import Database Backup',
      properties: ['openFile'],
      filters: [{ name: 'Database Files', extensions: ['db', 'sqlite'] }]
    });
    if (!filePaths || filePaths.length === 0) return { success: false, canceled: true };
    const sourcePath = filePaths[0];
    const currentDbPath = db.name;
    db.close();
    fs.copyFileSync(sourcePath, currentDbPath);
    app.relaunch();
    app.quit();
    return { success: true }; 
  } catch (error) {
    return { success: false, error: error.message };
  }
});