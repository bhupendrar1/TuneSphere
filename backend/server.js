require("dotenv").config({ path: require("node:path").join(__dirname, ".env") });
const connectDB = require("./src/db/db");

async function start() {
  for (const key of ["MONGODB_URI", "JWT_SECRET", "IMAGEKIT_PRIVATE_KEY"]) {
    if (!process.env[key]?.trim()) throw new Error("Missing " + key);
  }
  const app = require("./src/app");
  const port = Number(process.env.PORT || 3000);
  await connectDB();
  app.listen(port, (error) => {
    if (error) {
      console.error("Cannot listen on port", port, error.code);
      process.exit(1);
    }
    console.log("Server running on port", port);
  });
}

start().catch(error => {
  console.error("Startup failed", error.message.startsWith("Missing ") ? error.message : error.name);
  process.exit(1);
});
