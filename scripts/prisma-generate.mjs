import { execSync } from "child_process"

try {
  // prisma generate only reads the schema, it doesn't need a real DB connection
  // Set a dummy DATABASE_URL if not present so the generator doesn't fail
  const env = {
    ...process.env,
    DATABASE_URL: process.env.DATABASE_URL || "postgresql://dummy:dummy@localhost:5432/dummy",
  }
  execSync("npx prisma generate", { stdio: "inherit", env })
  console.log("Prisma client generated successfully!")
} catch (error) {
  console.error("Error generating Prisma client:", error.message)
  process.exit(1)
}
