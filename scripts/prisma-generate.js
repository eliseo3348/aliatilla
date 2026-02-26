import { execSync } from "child_process";

try {
  execSync("npx prisma generate", {
    cwd: "/vercel/share/v0-project",
    stdio: "inherit",
    env: {
      ...process.env,
      DATABASE_URL: process.env.DATABASE_URL || "postgresql://placeholder:placeholder@localhost:5432/placeholder",
    },
  });
  console.log("Prisma client generated successfully");
} catch (error) {
  console.error("Failed to generate Prisma client:", error.message);
  process.exit(1);
}
