import dotenv from "dotenv";
import { runMigrations } from "./migrations.js";

dotenv.config();

await runMigrations();
console.log("Migration completed.");
