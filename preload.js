const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // ⚡ THE NEW SECURITY BRIDGE (Required for Anti-Piracy)
  invoke: (channel, data) => ipcRenderer.invoke(channel, data),

  // ⚡ Receipts & Printing
  printReceipt: () => ipcRenderer.send('trigger-print'),
  downloadReceipt: () => ipcRenderer.send('download-pdf'),

  // ⚡ Database Queries (SQLite)
  getStudents: () => ipcRenderer.invoke('get-students'),
  addStudent: (student) => ipcRenderer.invoke('add-student', student),
  updateStudent: (student) => ipcRenderer.invoke('update-student', student),
  deleteStudent: (id) => ipcRenderer.invoke('delete-student', id),
  deleteStudentTransactions: (studentId) => ipcRenderer.invoke('delete-student-transactions', studentId),

  // ⚡ Settings Queries
  getSetting: (key) => ipcRenderer.invoke('get-setting', key),
  saveSetting: (key, value) => ipcRenderer.invoke('save-setting', key, value),

  // ⚡ Financial Ledger Queries
  addTransaction: (tx) => ipcRenderer.invoke('addTransaction', tx),
  getTransactions: () => ipcRenderer.invoke('getTransactions'),

  // ⚡ Room Management Queries
  getRooms: () => ipcRenderer.invoke('get-rooms'),
  addRoom: (room) => ipcRenderer.invoke('add-room', room),
  deleteRoom: (roomId) => ipcRenderer.invoke('delete-room', roomId),
  updateRoom: (room) => ipcRenderer.invoke('update-room', room),

  // ⚡ Activity Logs
  addLog: (log) => ipcRenderer.invoke('add-log', log),
  getLogs: () => ipcRenderer.invoke('get-logs'),

  // ⚡ Database Backup & Restore
  exportDatabase: () => ipcRenderer.invoke('export-database'),
  importDatabase: () => ipcRenderer.invoke('import-database'),
});