// src/utils/logger.js
const fs = require('fs');
const path = require('path');

const logFile = path.join(process.cwd(), 'logs', 'applied.csv');

if (!fs.existsSync(path.dirname(logFile))) fs.mkdirSync(path.dirname(logFile), { recursive: true });
if (!fs.existsSync(logFile)) fs.writeFileSync(logFile, 'timestamp,site,jobTitle,resumePath,status,message\n');

function log(row) {
  const line = `${new Date().toISOString()},${row.site || ''},"${(row.jobTitle || '').replace(/"/g, '""')}","${row.resumePath || ''}",${row.status || ''},"${(row.message || '').replace(/"/g, '""')}"\n`;
  fs.appendFileSync(logFile, line);
}

module.exports = { log };
