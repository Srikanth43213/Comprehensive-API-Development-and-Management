import "reflect-metadata";
import { DataSource } from "typeorm";
import path from "path";
import { User } from "./entities/User";

export const AppDataSource = new DataSource({
  type: "sqlite",
  database: path.join(__dirname, "../data/database.sqlite"),
  synchronize: true, 
  logging: false,
  entities: [User]
});
