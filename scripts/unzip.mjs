import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

/** Unpacks a zip file (both arguments are file URLs) with a tool the system already has. */
export function unzip(zip, into) {
  const from = fileURLToPath(zip), to = fileURLToPath(into);
  // Windows and macOS ship bsdtar, which reads zip files. On Windows it is named in full,
  // because Git Bash puts GNU tar first and that one cannot. Most Linux systems have unzip.
  if (process.platform === "linux") execFileSync("unzip", ["-oq", from, "-d", to]);
  else execFileSync(process.platform === "win32" ? `${process.env.SystemRoot}\\System32\\tar.exe` : "tar", ["-xf", from, "-C", to]);
}
