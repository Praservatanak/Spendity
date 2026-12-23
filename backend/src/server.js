import mongoose from "mongoose";
import app from "./app.js";
import connectDB from "./config/db.js";

let server;

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
  process.exit(1);
});

process.on("unhandledRejection", (err) => {
  console.error("Unhandled Rejection:", err);
  if (!server) process.exit(1);
  server.close(() => process.exit(1));
});

try {
  await connectDB();
  server = app.listen(process.env.PORT, () => {
    console.log(`Spendity is running on port ${process.env.PORT}`);
  });
} catch (err) {
  console.error("Failed to start server:", err.message);
  process.exit(1);
}

process.on("SIGTERM", () => {
  console.log("SIGTERM received, shutting down");
  server.close(async () => {
    await mongoose.connection.close();
    process.exit(0);
  });
});
