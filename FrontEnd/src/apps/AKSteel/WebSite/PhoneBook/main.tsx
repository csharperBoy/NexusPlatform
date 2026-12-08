// src/apps/AKSteel/Website/PhoneBook/main.tsx
import "@/index.css";
import { bootstrapApp } from "@/core/router/bootstrap";
import { buildRouter } from "./routes";

bootstrapApp({ buildRouter });