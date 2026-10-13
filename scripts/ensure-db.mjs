// Ensures the Postgres database is running before `next dev` starts.
//
// Why this exists: the app talks to Postgres (localhost:5432) via Prisma. If the
// container isn't up, every data API throws a connection error that surfaces as a
// confusing 400. This script makes the DB a hard prerequisite of `npm run dev` so
// that failure mode can't happen. It is idempotent and safe to run repeatedly.

import { execSync, spawnSync } from "node:child_process";
import net from "node:net";
import process from "node:process";

const DB_HOST = "localhost";
const DB_PORT = 5432;
const IS_WINDOWS = process.platform === "win32";

function log(msg) {
  console.log(`[ensure-db] ${msg}`);
}

function canConnect(host, port, timeoutMs = 1000) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    const done = (result) => {
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(timeoutMs);
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
    socket.connect(port, host);
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function dockerDaemonUp() {
  const res = spawnSync("docker", ["info"], { stdio: "ignore", shell: IS_WINDOWS });
  return res.status === 0;
}

function tryStartDockerDesktop() {
  if (!IS_WINDOWS) return false;
  const candidates = [
    `${process.env.ProgramFiles ?? "C:\\Program Files"}\\Docker\\Docker\\Docker Desktop.exe`,
    `${process.env.LOCALAPPDATA ?? ""}\\Docker\\Docker Desktop.exe`,
  ];
  for (const path of candidates) {
    const res = spawnSync("cmd", ["/c", "start", "", path], { stdio: "ignore" });
    if (res.status === 0) {
      log("Launching Docker Desktop...");
      return true;
    }
  }
  return false;
}

async function main() {
  // Already reachable? Nothing to do.
  if (await canConnect(DB_HOST, DB_PORT)) {
    log("Postgres already reachable on :5432.");
    return;
  }

  // Make sure the Docker daemon is up (start Docker Desktop if we can).
  if (!dockerDaemonUp()) {
    log("Docker daemon is not running.");
    const launched = tryStartDockerDesktop();
    if (!launched) {
      console.error(
        "[ensure-db] Could not start Docker automatically. " +
          "Please start Docker Desktop, then run `docker compose up -d` and retry.",
      );
      process.exit(1);
    }
    // Wait for the daemon to come alive (Docker Desktop can take a while).
    const deadline = Date.now() + 120_000;
    while (Date.now() < deadline) {
      if (dockerDaemonUp()) break;
      await sleep(2000);
    }
    if (!dockerDaemonUp()) {
      console.error("[ensure-db] Docker did not become ready in time. Start it manually and retry.");
      process.exit(1);
    }
    log("Docker daemon is ready.");
  }

  // Bring the Postgres service up (compose is idempotent).
  log("Starting Postgres container (docker compose up -d)...");
  execSync("docker compose up -d", { stdio: "inherit", shell: IS_WINDOWS });

  // Wait for Postgres to accept TCP connections.
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (await canConnect(DB_HOST, DB_PORT)) {
      log("Postgres is accepting connections.");
      const databaseUrl = new URL(process.env.DATABASE_URL ?? "");
      if (!["localhost", "127.0.0.1", "::1"].includes(databaseUrl.hostname)) {
        console.error(
          "[ensure-db] Refusing `prisma db push`: DATABASE_URL must point to local PostgreSQL. Check your .env before syncing the schema.",
        );
        process.exit(1);
      }

      // Apply schema only to the local development database.
      log("Syncing Prisma schema (db push)...");
      execSync("npx prisma db push", { stdio: "inherit", shell: IS_WINDOWS });
      return;
    }
    await sleep(1500);
  }

  console.error("[ensure-db] Postgres did not come up in time. Check `docker compose logs postgres`.");
  process.exit(1);
}

main().catch((err) => {
  console.error("[ensure-db] Unexpected error:", err);
  process.exit(1);
});
