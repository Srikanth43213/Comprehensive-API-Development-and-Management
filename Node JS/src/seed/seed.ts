import { AppDataSource } from "../data-source";
import { User } from "../entities/User";
import bcrypt from "bcryptjs";

async function run() {
  await AppDataSource.initialize();
  const userRepo = AppDataSource.getRepository(User);

  await userRepo.clear();

  const users = [
    { name: "Alice", email: "alice@example.com", phone: "1111111111", password: "password1" },
    { name: "Bob", email: "bob@example.com", phone: "2222222222", password: "password2" }
  ];

  for (const u of users) {
    const hashed = await bcrypt.hash(u.password, 10);
    const user = userRepo.create({ name: u.name, email: u.email, phone: u.phone, password: hashed });
    await userRepo.save(user);
  }

  console.log("Seed completed");
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
