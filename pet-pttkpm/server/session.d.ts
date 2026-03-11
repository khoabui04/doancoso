import "express-session";

declare module "express-session" {
  interface SessionData {
    userId?: string;
    userRole?: "admin" | "veterinarian" | "receptionist" | "customer";
    userName?: string;
  }
}
