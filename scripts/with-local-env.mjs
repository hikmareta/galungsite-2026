import { spawn } from "node:child_process";
import { loadLocalEnv } from "./load-local-env.mjs";

const [command, ...args] = process.argv.slice(2);
if (!command) {
  console.error("A command is required.");
  process.exit(1);
}

const onWindows = process.platform === "win32";
const executable = onWindows ? (process.env.ComSpec ?? "cmd.exe") : command;
const spawnArgs = onWindows ? ["/d", "/s", "/c", [command, ...args].join(" ")] : args;
const child = spawn(executable, spawnArgs, {
  env: await loadLocalEnv(),
  stdio: "inherit",
  windowsHide: true,
});

child.on("error", (error) => {
  console.error(`Failed to start ${command}:`, error);
  process.exitCode = 1;
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exitCode = code ?? 1;
});
