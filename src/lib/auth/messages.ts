/**
 * Spanish messages for the sign-in and sign-up forms, plus sign-up validation.
 * Pure functions (no Firebase import) so they can be unit tested.
 */

/** Firebase's own minimum is 6; we ask for a little more. */
export const MIN_PASSWORD_LENGTH = 8;

function authCode(e: unknown): string {
  if (typeof e === "object" && e !== null && "code" in e && typeof e.code === "string") return e.code;
  return "";
}

function commonMessage(code: string): string | null {
  if (code === "auth/too-many-requests") return "Demasiados intentos. Espera un momento e inténtalo de nuevo.";
  if (code === "auth/network-request-failed") return "Sin conexión. Revisa tu internet.";
  return null;
}

export function signInError(e: unknown): string {
  const code = authCode(e);
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found")
    return "El correo o la contraseña no coinciden.";
  return commonMessage(code) ?? "No pudimos iniciar sesión. Inténtalo de nuevo.";
}

export type SignUpField = "email" | "password" | "confirm";

export function signUpError(e: unknown): { field?: SignUpField; message: string } {
  const code = authCode(e);
  switch (code) {
    case "auth/email-already-in-use":
      return { field: "email", message: "Ya hay una cuenta con ese correo. Entra con tu contraseña." };
    case "auth/invalid-email":
      return { field: "email", message: "Revisa el correo; parece incompleto." };
    case "auth/weak-password":
    case "auth/password-does-not-meet-requirements":
      return { field: "password", message: "Esa contraseña es muy débil. Usa una más larga o con números." };
    case "auth/operation-not-allowed": // email/password provider off
    case "auth/admin-restricted-operation": // "Enable create (sign-up)" unchecked
      return { message: "Por ahora no se pueden crear cuentas nuevas." };
  }
  return { message: commonMessage(code) ?? "No pudimos crear tu cuenta. Inténtalo de nuevo." };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateSignUp(input: {
  email: string;
  password: string;
  confirm: string;
}): Partial<Record<SignUpField, string>> {
  const errors: Partial<Record<SignUpField, string>> = {};
  const email = input.email.trim();
  if (!email) errors.email = "Escribe tu correo.";
  else if (!EMAIL_RE.test(email)) errors.email = "Revisa el correo; parece incompleto.";
  if (input.password.length < MIN_PASSWORD_LENGTH) errors.password = `Usa al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  else if (input.confirm !== input.password) errors.confirm = "Las contraseñas no coinciden.";
  return errors;
}
