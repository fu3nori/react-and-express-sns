import mysql from 'mysql2/promise';

const {
  DB_HOST = 'db',
  DB_PORT = '3306',
  DB_NAME = 'sns',
  DB_USER = 'storch',
  DB_PASS = '2010abcd',
} = process.env;

export async function getPool() {
  return mysql.createPool({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASS,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    namedPlaceholders: true,
  });
}
