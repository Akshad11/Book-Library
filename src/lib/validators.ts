import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

export const bookCreateSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  author: z.string().trim().min(1, "Author is required").max(150),
  isbn: z.string().trim().min(5, "ISBN is required").max(32),
  rfidUid: z.string().trim().min(1, "RFID UID is required").max(100),
  barcode: z.string().trim().min(1, "Barcode is required").max(100),
  status: z.enum(["Available", "Issued", "Lost"]).default("Available"),
  shelfLocation: z.string().trim().min(1, "Shelf location is required").max(50),
});

export const bookUpdateSchema = bookCreateSchema.partial();

export const memberCreateSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  cardUid: z.string().trim().min(1, "Card UID is required").max(100),
  phone: z.string().trim().min(3, "Phone is required").max(40),
  email: z.string().trim().email("Valid email is required").max(150),
  active: z.boolean().default(true),
});

export const memberUpdateSchema = memberCreateSchema.partial();

export const circulationIssueSchema = z.object({
  memberId: z.string().trim().min(1, "Member ID is required"),
  bookIds: z
    .array(z.string().trim().min(1))
    .min(1, "At least one book is required")
    .max(50),
  loanDays: z.number().int().min(1).max(90).optional(),
});

export const circulationReturnSchema = z.object({
  bookIds: z
    .array(z.string().trim().min(1))
    .min(1, "At least one book is required")
    .max(50),
});

export const userCreateSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().email("Valid email is required").max(150),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
  role: z.enum(["admin", "staff"]),
});

export const userUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  email: z.string().trim().email().max(150).optional(),
  password: z.string().min(6).max(100).optional(),
  role: z.enum(["admin", "staff"]).optional(),
});
