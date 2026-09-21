import bcrypt from "bcryptjs";
import { pool } from "./db";

export type Admin = { id: number; email: string; password_hash: string };

export async function countAdmins(): Promise<number> {
  const { rows } = await pool.query(`SELECT count(*)::int AS n FROM admins`);
  return rows[0].n as number;
}

export async function getAdminByEmail(email: string): Promise<Admin | null> {
  const { rows } = await pool.query(`SELECT id, email, password_hash FROM admins WHERE email = lower($1)`, [email]);
  return rows[0] ?? null;
}

export async function getAdminById(id: number): Promise<Admin | null> {
  const { rows } = await pool.query(`SELECT id, email, password_hash FROM admins WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

export async function createAdmin(email: string, password: string) {
  const hash = bcrypt.hashSync(password, 10);
  const { rows } = await pool.query(
    `INSERT INTO admins (email, password_hash) VALUES (lower($1), $2)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, email`,
    [email, hash]
  );
  return rows[0] ?? null; // null if the email already exists
}

export async function listAdmins() {
  const { rows } = await pool.query(`SELECT id, email, created_at FROM admins ORDER BY created_at`);
  return rows;
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

export async function updatePassword(adminId: number, newPassword: string) {
  const hash = bcrypt.hashSync(newPassword, 10);
  await pool.query(`UPDATE admins SET password_hash = $1 WHERE id = $2`, [hash, adminId]);
}