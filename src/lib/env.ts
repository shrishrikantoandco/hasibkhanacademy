const required = ["DATABASE_URL", "AUTH_SECRET"] as const;

const aiEnv = ["GEMINI_API_KEY", "GROQ_API_KEY", "OPENROUTER_API_KEY"] as const;
const uploadEnv = [
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
] as const;

export function validateEnv() {
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length) {
    throw new Error(`Missing required env: ${missing.join(", ")}`);
  }
}

export function getMissingAiEnv() {
  return aiEnv.filter((k) => !process.env[k]);
}

export function getMissingUploadEnv() {
  return uploadEnv.filter((k) => !process.env[k]);
}

export function hasAnyAiProvider() {
  return aiEnv.some((k) => !!process.env[k]);
}
