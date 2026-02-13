import { getDb } from "./Database";
import type { Client } from "@/types";

export type { Client };

export async function getClients(): Promise<Client[]> {
  const db = await getDb();
  return await db.select<Client[]>("SELECT * FROM clients ORDER BY name");
}

export async function getClientById(id: number): Promise<Client | undefined> {
  const db = await getDb();
  const rows = await db.select<Client[]>(
    "SELECT * FROM clients WHERE id = $1",
    [id]
  );
  return rows[0];
}

export async function createClient(
  name: string,
  price: string
): Promise<number> {
  const db = await getDb();
  const result = await db.execute(
    "INSERT INTO clients (name, price) VALUES ($1, $2)",
    [name, price]
  );
  return result.lastInsertId ?? 0;
}

export async function updateClient(
  id: number,
  name: string,
  price: string
): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE clients SET name = $1, price = $2 WHERE id = $3", [
    name,
    price,
    id,
  ]);
}

export async function deleteClient(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM clients WHERE id = $1", [id]);
}
