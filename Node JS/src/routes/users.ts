import express from "express";
import { body, param, validationResult } from "express-validator";
import { AppDataSource } from "../data-source";
import { User } from "../entities/User";
import bcrypt from "bcryptjs";
import { authenticateJWT, AuthRequest } from "../middleware/auth";
import cache from "../utils/cache";

const router = express.Router();


router.post(
  "/",
  body("name").isLength({ min: 1 }),
  body("email").isEmail(),
  body("password").isLength({ min: 6 }),
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { name, email, phone, password } = req.body;
      const userRepo = AppDataSource.getRepository(User);

      const existing = await userRepo.findOneBy({ email });
      if (existing) return res.status(409).json({ message: "Email already exists" });

      const hashed = await bcrypt.hash(password, 10);
      const user = userRepo.create({ name, email, phone, password: hashed });
      await userRepo.save(user);


      const { password: _p, ...safe } = user as any;

      cache.del("users:all");
      res.status(201).json(safe);
    } catch (err) {
      next(err);
    }
  }
);


router.get("/", authenticateJWT, async (req: AuthRequest, res, next) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 10, 1), 100);

    const cacheKey = `users:all:page=${page}:ps=${pageSize}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);

    const userRepo = AppDataSource.getRepository(User);
    const [users, total] = await userRepo.findAndCount({
      select: ["id", "name", "email", "phone", "createdAt", "updatedAt"],
      skip: (page - 1) * pageSize,
      take: pageSize,
      order: { id: "ASC" }
    });

    const result = { total, page, pageSize, users };
    cache.set(cacheKey, result);
    res.json(result);
  } catch (err) {
    next(err);
  }
});


router.get("/:id", authenticateJWT, param("id").isInt(), async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const id = Number(req.params.id);
    const cacheKey = `users:${id}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);

    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOne({
      where: { id },
      select: ["id", "name", "email", "phone", "createdAt", "updatedAt"]
    });

    if (!user) return res.status(404).json({ message: "User not found" });
    cache.set(cacheKey, user);
    res.json(user);
  } catch (err) {
    next(err);
  }
});


router.put(
  "/:id",
  authenticateJWT,
  param("id").isInt(),
  body("name").optional().isLength({ min: 1 }),
  body("phone").optional().isLength({ min: 6 }),
  async (req: AuthRequest, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const id = Number(req.params.id);
      const userRepo = AppDataSource.getRepository(User);
      const user = await userRepo.findOneBy({ id });
      if (!user) return res.status(404).json({ message: "User not found" });

      const { name, phone, password } = req.body;
      if (name) user.name = name;
      if (phone) user.phone = phone;
      if (password) user.password = await bcrypt.hash(password, 10);

      await userRepo.save(user);

      cache.del("users:all");
      cache.del(`users:${id}`);

      const { password: _p, ...safe } = user as any;
      res.json(safe);
    } catch (err) {
      next(err);
    }
  }
);


router.delete("/:id", authenticateJWT, param("id").isInt(), async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const id = Number(req.params.id);
    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOneBy({ id });
    if (!user) return res.status(404).json({ message: "User not found" });

    await userRepo.remove(user);

    cache.del("users:all");
    cache.del(`users:${id}`);

    res.json({ message: "User deleted" });
  } catch (err) {
    next(err);
  }
});

export default router;
