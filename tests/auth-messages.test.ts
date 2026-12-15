import { describe, expect, it } from "vitest";
import { MIN_PASSWORD_LENGTH, signInError, signUpError, validateSignUp } from "@/lib/auth/messages";

const err = (code: string) => Object.assign(new Error(code), { code });

describe("signInError", () => {
  it("keeps the existing sign-in messages", () => {
    expect(signInError(err("auth/invalid-credential"))).toBe("El correo o la contraseña no coinciden.");
    expect(signInError(err("auth/user-not-found"))).toBe("El correo o la contraseña no coinciden.");
    expect(signInError(err("auth/too-many-requests"))).toMatch(/Demasiados intentos/);
    expect(signInError(err("auth/network-request-failed"))).toMatch(/Sin conexión/);
    expect(signInError(new Error("boom"))).toBe("No pudimos iniciar sesión. Inténtalo de nuevo.");
    expect(signInError(undefined)).toBe("No pudimos iniciar sesión. Inténtalo de nuevo.");
  });
});

describe("signUpError", () => {
  it("points a taken email to the email field", () => {
    expect(signUpError(err("auth/email-already-in-use"))).toEqual({
      field: "email",
      message: "Ya hay una cuenta con ese correo. Entra con tu contraseña.",
    });
    expect(signUpError(err("auth/invalid-email")).field).toBe("email");
  });

  it("points a weak password to the password field", () => {
    expect(signUpError(err("auth/weak-password")).field).toBe("password");
    expect(signUpError(err("auth/password-does-not-meet-requirements")).field).toBe("password");
  });

  it("says plainly when sign-up is turned off in Firebase", () => {
    for (const code of ["auth/operation-not-allowed", "auth/admin-restricted-operation"]) {
      expect(signUpError(err(code))).toEqual({ message: "Por ahora no se pueden crear cuentas nuevas." });
    }
  });

  it("falls back to a generic message", () => {
    expect(signUpError(err("auth/too-many-requests")).message).toMatch(/Demasiados intentos/);
    expect(signUpError(err("auth/network-request-failed")).message).toMatch(/Sin conexión/);
    expect(signUpError(new Error("boom"))).toEqual({ message: "No pudimos crear tu cuenta. Inténtalo de nuevo." });
  });
});

describe("validateSignUp", () => {
  const ok = { email: "tienda@example.com", password: "a".repeat(MIN_PASSWORD_LENGTH), confirm: "a".repeat(MIN_PASSWORD_LENGTH) };

  it("accepts a valid form", () => {
    expect(validateSignUp(ok)).toEqual({});
    expect(validateSignUp({ ...ok, email: "  tienda@example.com " })).toEqual({});
  });

  it("asks for a valid email", () => {
    expect(validateSignUp({ ...ok, email: "" }).email).toBe("Escribe tu correo.");
    expect(validateSignUp({ ...ok, email: "tienda" }).email).toBe("Revisa el correo; parece incompleto.");
  });

  it("asks for a long enough password", () => {
    const short = "a".repeat(MIN_PASSWORD_LENGTH - 1);
    expect(validateSignUp({ ...ok, password: short, confirm: short }).password).toBe(
      `Usa al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    );
  });

  it("asks for matching passwords", () => {
    expect(validateSignUp({ ...ok, confirm: "otra-cosa-123" }).confirm).toBe("Las contraseñas no coinciden.");
  });
});
