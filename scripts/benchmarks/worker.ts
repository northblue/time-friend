import { compare } from "bcryptjs";
import { pbkdf2 } from "node:crypto";
import fixtures from "./fixtures.json";

function hex(bytes: ArrayBuffer) { return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join(""); }
const benchmark = {
  async fetch(request: Request, env: Pick<CloudflareEnv, "AUTH_SECRET">): Promise<Response> {
    // No user passwords, database bindings or production authentication code.
    if (!env.AUTH_SECRET || request.headers.get("Authorization") !== `Bearer ${env.AUTH_SECRET}`) return new Response(null, { status: 404 });
    const algorithm = new URL(request.url).pathname.slice(1);
    try {
      let verified: boolean;
      if (algorithm === "baseline") verified = true;
      else if (algorithm === "bcrypt12") verified = await compare(fixtures.password, fixtures.bcrypt);
      else if (algorithm === "node-pbkdf2-sha256") {
        const result = await new Promise<Buffer>((resolve, reject) => pbkdf2(fixtures.password, fixtures.salt, 600000, 32, "sha256", (error, value) => error ? reject(error) : resolve(value)));
        verified = result.toString("hex") === fixtures.sha256;
      } else if (algorithm === "web-pbkdf2-sha256" || algorithm === "web-pbkdf2-sha512" || algorithm === "web-pbkdf2-sha256-100k") {
        const diagnostic = algorithm.endsWith("100k");
        const sha256 = diagnostic || algorithm.endsWith("sha256");
        const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(fixtures.password), "PBKDF2", false, ["deriveBits"]);
        const result = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: new TextEncoder().encode(fixtures.salt), iterations: diagnostic ? 100000 : sha256 ? 600000 : 220000, hash: sha256 ? "SHA-256" : "SHA-512" }, key, 256);
        verified = hex(result) === (diagnostic ? fixtures.sha256Diagnostic : sha256 ? fixtures.sha256 : fixtures.sha512);
      } else return new Response(null, { status: 404 });
      return Response.json({ algorithm, verified });
    } catch (error) {
      return Response.json({ algorithm, error: error instanceof Error ? error.message : "Unknown error" }, { status: 422 });
    }
  },
};

export default benchmark;
