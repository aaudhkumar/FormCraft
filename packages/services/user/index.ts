import { db, eq } from "@repo/database";
import { users } from "@repo/database/schema";
import { env } from "../env";
import { googleOAuth2Client } from "../clients/google-oauth";
import {
  CreateUserWithEmailAndPasswordInputType,
  generateUserTokenPayload,
  GenerateUserTokenPayloadType,
  GetAuthenticationMethodOutputSchema,
} from "./model";
import * as JWT from "jsonwebtoken";
import { createHmac, randomBytes } from "crypto";

class UserService {
  private async getUserByEmail(email: string) {
    const result = await db.select().from(users).where(eq(users.email, email));
    if (result.length === 0 || !result) {
      return null;
    }
    return result[0];
  }

  private async generateUserToken(payload: GenerateUserTokenPayloadType) {
    const { id } = await generateUserTokenPayload.parseAsync(payload);

    const token = JWT.sign({ id }, env.JWT_SECRET);
    return {
      token,
    };
  }

  public async createUserWithEmailAndPassword(payload: CreateUserWithEmailAndPasswordInputType) {
    const existingUserWithEmail = await this.getUserByEmail(payload.email);
    if (existingUserWithEmail) {
      throw new Error(`User with email ${payload.email} already exists`);
    }

    const salt = randomBytes(16).toString("hex");
    const hashedPassword = createHmac("sha256", salt).update(payload.password).digest("hex");

    const userInsertResult = await db
      .insert(users)
      .values({
        name: payload.email.split("@")[0] ?? "Creator",
        email: payload.email,
        passwordHash: `${salt}:${hashedPassword}`,
      })
      .returning();
  }

  public async getAuthenticationMethods(): Promise<
    ReadonlyArray<GetAuthenticationMethodOutputSchema>
  > {
    const supportedAuthenticationProviders: GetAuthenticationMethodOutputSchema[] = [];

    const isGoogleConfigured = !!(env.GOOGLE_OAUTH_CLIENT_ID && env.GOOGLE_OAUTH_CLIENT_SECRET);

    if (isGoogleConfigured) {
      const url = googleOAuth2Client.generateAuthUrl();
      supportedAuthenticationProviders.push({
        provider: "GOOGLE_OAUTH",
        displayName: "Google",
        displayText: "Signin with Google",
        authUrl: url,
      });
    }

    return supportedAuthenticationProviders;
  }
}

export default UserService;
