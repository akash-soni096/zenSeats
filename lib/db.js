const Database = require('better-sqlite3');
const path = require('path');
const { app } = require('electron');

// We store the DB file in the User Data folder so it survives app updates
const dbPath = app.isPackaged 
  ? path.join(app.getPath('userData'), 'library.db') 
  : path.join(__dirname, '../library.db');

const db = new Database(dbPath, { verbose: console.log });

// Initialize the Tables
const initDb = () => {
  // 1. Students Table
  db.prepare(`
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT UNIQUE NOT NULL,
      seatNumber TEXT,
      slot TEXT,
      planType TEXT,
      joinDate TEXT,
      duration TEXT,
      totalFees REAL,
      amountPaid REAL,
      balanceDue REAL,
      status TEXT DEFAULT 'active'
    )
  `).run();

  // 2. Transactions Table (The Permanent Ledger)
  db.prepare(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      studentId INTEGER,
      studentName TEXT,
      amount REAL,
      date TEXT,
      type TEXT
    )
  `).run();

  // 3. Rooms Table
  db.prepare(`
    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      startSeat INTEGER,
      endSeat INTEGER,
      capacity INTEGER
    )
  `).run();

  console.log("Database initialized at:", dbPath);
};

module.exports = { db, initDb };