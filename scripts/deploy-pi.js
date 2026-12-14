import { execFileSync, execSync } from "child_process";

const target = process.argv[2] || process.env.PI_HOST;
const remoteDir = "/tmp/tunehub-update";

console.log("[*] Building...");
execSync("pnpm run build", {
  stdio: "inherit",
  env: {
    ...process.env,
    VITE_WEBSOCKET_URL: "ws://localhost:8000/ws",
    VITE_API_BASE_URL: "http://localhost:8000",
  },
});

console.log(`[*] Copying build to ${target}...`);
execFileSync("ssh", [target, `rm -rf ${remoteDir}`], { stdio: "inherit" });
execFileSync("scp", ["-q", "-r", "dist", `${target}:${remoteDir}`], { stdio: "inherit" });

console.log("[*] Installing...");
execFileSync(
  "ssh",
  [
    target,
    // Strip Windows line endings (git autocrlf) so the shell scripts and unit files work on the Pi
    `cd ${remoteDir} && sed -i 's/\\r$//' *.sh *.py *.service *.toml *.txt && chmod +x install.sh && ./install.sh; status=$?; rm -rf ${remoteDir}; exit $status`,
  ],
  { stdio: "inherit" }
);

console.log("[✓] Pi updated. Triple-click the time in the header to reload the kiosk.");
