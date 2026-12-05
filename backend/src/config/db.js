const mysql = require('mysql2/promise');

const base = {
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true, // fechas como 'YYYY-MM-DD' para evitar líos de zona horaria
  multipleStatements: false,
  // MySQL 8/9 (Railway) usa caching_sha2_password: sin SSL hay que pedir la llave pública
  allowPublicKeyRetrieval: true,
};

const pool = process.env.DATABASE_URL
  ? mysql.createPool({ uri: process.env.DATABASE_URL, ...base })
  : mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      ...base,
    });

module.exports = pool;
