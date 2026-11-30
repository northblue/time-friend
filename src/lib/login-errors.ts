export function loginErrorCode(status?: number) {
  if (status === 401) return "credentials";
  if (status === 403) return "origin";
  if (status === 429) return "limited";
  if (status === 400 || status === 422) return "invalid";
  return "unavailable";
}
export const loginErrorMessages = {
  credentials: "The code is invalid or expired. Request a new code and try again.",
  origin: "Sign-in was blocked for this address. Refresh the page and try again.",
  limited: "Too many attempts. Please wait a minute and try again.",
  invalid: "Enter a valid email address and a 6-digit code.",
  unavailable: "Sign-in is temporarily unavailable. Please try again.",
};
