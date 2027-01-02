import crypto from "crypto";

function getKey(): Buffer {
  const secret =
    process.env.PASSWORD_ENC_KEY ||
    process.env.JWT_SECRET ||
    "al-mustaqim-erapor-secret-key-2026";
  return crypto.createHash("sha256").update(secret).digest();
}

export function encryptPassword(plain: string): string {
  if (!plain) return "";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${enc.toString("hex")}`;
}

export function decryptPassword(encoded: string | null | undefined): string {
  if (!encoded) return "";
  try {
    const [ivHex, tagHex, dataHex] = encoded.split(":");
    if (!ivHex || !tagHex || !dataHex) return "";
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      getKey(),
      Buffer.from(ivHex, "hex")
    );
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const dec = Buffer.concat([
      decipher.update(Buffer.from(dataHex, "hex")),
      decipher.final(),
    ]);
    return dec.toString("utf8");
  } catch {
    return "";
  }
}
