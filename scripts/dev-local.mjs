import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

function getCommand(base) {
  return process.platform === "win32" ? `${base}.cmd` : base;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    encoding: "utf8",
    stdio: options.capture ? "pipe" : "inherit",
    shell: process.platform === "win32",
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }

  return result.stdout ?? "";
}

function parseEnvOutput(output) {
  const values = {};

  for (const line of output.split(/\r?\n/)) {
    const separatorIndex = line.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim();

    if (key) {
      values[key] = value;
    }
  }

  return values;
}

function ensureDockerAvailable() {
  const dockerVersion = spawnSync("docker", ["--version"], {
    cwd: process.cwd(),
    encoding: "utf8",
    stdio: "pipe",
  });

  if (!dockerVersion.error && dockerVersion.status === 0) {
    return;
  }

  fail(
    "Docker Desktop nao esta disponivel. Instale ou abra o Docker Desktop e rode novamente `npm.cmd run dev:local`.",
  );
}

function writeLocalEnvFile(values) {
  const apiUrl = values.API_URL;
  const anonKey = values.ANON_KEY;
  const serviceRoleKey = values.SERVICE_ROLE_KEY;

  if (!apiUrl || !anonKey || !serviceRoleKey) {
    fail("Nao foi possivel obter API_URL, ANON_KEY e SERVICE_ROLE_KEY do Supabase local.");
  }

  const appBaseUrl = process.env.APP_BASE_URL || "http://localhost:3000";
  const envPath = resolve(process.cwd(), ".env.local");
  const fileContent = [
    `NEXT_PUBLIC_SUPABASE_URL=${apiUrl}`,
    `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${anonKey}`,
    `SUPABASE_SERVICE_ROLE_KEY=${serviceRoleKey}`,
    `APP_BASE_URL=${appBaseUrl}`,
    "",
  ].join("\n");

  writeFileSync(envPath, fileContent, "utf8");
  console.log(`Arquivo .env.local atualizado em ${envPath}`);
}

function main() {
  ensureDockerAvailable();

  const npxCommand = getCommand("npx");
  const npmCommand = getCommand("npm");

  run(npxCommand, ["supabase", "start"]);

  const statusOutput = run(npxCommand, ["supabase", "status", "-o", "env"], {
    capture: true,
  });

  writeLocalEnvFile(parseEnvOutput(statusOutput));
  run(npmCommand, ["run", "dev"]);
}

main();
