import { randomBytes, scryptSync } from "node:crypto";
import { writeFile } from "node:fs/promises";

const [credentialFile, loginFile] = process.argv.slice(2);
if (!credentialFile || !loginFile || credentialFile === loginFile) {
  console.error(
    "Usage: node scripts/create-admin-credentials.mjs HASHED_CREDENTIAL_FILE PRIVATE_LOGIN_FILE",
  );
  process.exit(1);
}
const username = "novneet";
const password = randomBytes(24).toString("base64url");
const salt = randomBytes(16).toString("hex");
await writeFile(
  credentialFile,
  JSON.stringify(
    { username, salt, hash: scryptSync(password, salt, 64).toString("hex") },
    null,
    2,
  ),
  { flag: "wx", mode: 0o600 },
);
await writeFile(
  loginFile,
  `NovaAI Academy — private dashboard login\n\nURL: https://academy.novaceptai.com/admin\nUsername: ${username}\nPassword: ${password}\n\nKeep these details private. Save the password in your password manager.\nSessions last 12 hours; use Sign out when finished on a shared device.\n`,
  { flag: "wx", mode: 0o600 },
);
console.log(
  "Created hashed credentials and a private login file. Password was not printed.",
);
