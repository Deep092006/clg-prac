// database connection, one client for the whole app
import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import * as schema from "./schema/index.js";

const sql = neon(process.env.DATABASE_URL!);

const db = drizzle(sql, { schema });

export default db;
