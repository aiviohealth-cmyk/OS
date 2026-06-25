import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import type {
  GenerateRegistrationOptionsOpts,
  GenerateAuthenticationOptionsOpts,
} from "@simplewebauthn/server";
import type {
  RegistrationResponseJSON,
  AuthenticationResponseJSON,
  AuthenticatorTransportFuture,
} from "@simplewebauthn/types";
import { db } from "@orai/db";
import type { NewWebauthnCredential } from "@orai/db";
import { webauthnCredentials, webauthnChallenges } from "@orai/db";
import { eq, and } from "drizzle-orm";

const rpName = "Orai care";
const rpID = process.env["WEBAUTHN_RP_ID"] || "localhost";
const origin = process.env["WEBAUTHN_RP_ORIGIN"] || "http://localhost:3000";

export class WebAuthnService {
  async generateRegistrationOptions(userId: string, userName: string, userDisplayName: string) {
    const existingCredentials = await db
      .select({ credentialId: webauthnCredentials.credentialId })
      .from(webauthnCredentials)
      .where(eq(webauthnCredentials.userId, userId));

    const opts: GenerateRegistrationOptionsOpts = {
      rpName,
      rpID,
      userID: Buffer.from(userId),
      userName: userName,
      userDisplayName: userDisplayName,
      excludeCredentials: existingCredentials.map((cred) => ({
        id: cred.credentialId,
        type: "public-key",
      })),
      authenticatorSelection: {
        residentKey: "preferred",
        userVerification: "preferred",
      },
      attestationType: "none",
    };

    const options = await generateRegistrationOptions(opts);

    await db.insert(webauthnChallenges).values({
      userId,
      challenge: options.challenge,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    return options;
  }

  async verifyRegistration(userId: string, response: RegistrationResponseJSON) {
    const clientData = JSON.parse(
      Buffer.from(response.response.clientDataJSON, "base64url").toString("utf8")
    );
    const challenge = clientData.challenge;

    const challengeRecord = await db
      .select()
      .from(webauthnChallenges)
      .where(
        and(eq(webauthnChallenges.challenge, challenge), eq(webauthnChallenges.userId, userId))
      )
      .limit(1);

    if (!challengeRecord || challengeRecord.length === 0) {
      throw new Error("Invalid or expired challenge");
    }

    if (new Date(challengeRecord[0].expiresAt) < new Date()) {
      throw new Error("Challenge expired");
    }

    const verification = await verifyRegistrationResponse({
      response,
      expectedChallenge: challengeRecord[0].challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
    });

    const { verified, registrationInfo } = verification;

    if (!verified || !registrationInfo) {
      throw new Error("Registration verification failed");
    }

    const { credential, credentialDeviceType, credentialBackedUp } = registrationInfo;

    const newCredential: NewWebauthnCredential = {
      userId,
      credentialId: credential.id,
      publicKey: Buffer.from(credential.publicKey).toString("base64url"),
      counter: credential.counter,
      deviceType: credentialDeviceType,
      backedUp: credentialBackedUp,
      transports: response.response.transports || [],
    };

    await db.insert(webauthnCredentials).values(newCredential);

    await db.delete(webauthnChallenges).where(eq(webauthnChallenges.id, challengeRecord[0].id));

    return {
      verified: true,
      credentialId: credential.id,
    };
  }

  async generateAuthenticationOptions(userId?: string) {
    const opts: GenerateAuthenticationOptionsOpts = {
      rpID,
      userVerification: "preferred",
    };

    if (userId) {
      const credentials = await db
        .select({
          credentialId: webauthnCredentials.credentialId,
          transports: webauthnCredentials.transports,
        })
        .from(webauthnCredentials)
        .where(eq(webauthnCredentials.userId, userId));

      if (credentials.length > 0) {
        opts.allowCredentials = credentials.map((cred) => ({
          id: cred.credentialId,
          transports: (cred.transports || undefined) as AuthenticatorTransportFuture[] | undefined,
        }));
      }
    }

    const options = await generateAuthenticationOptions(opts);

    await db.insert(webauthnChallenges).values({
      challenge: options.challenge,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    return options;
  }

  async verifyAuthentication(response: AuthenticationResponseJSON) {
    const clientData = JSON.parse(
      Buffer.from(response.response.clientDataJSON, "base64url").toString("utf8")
    );
    const challenge = clientData.challenge;

    const challengeRecord = await db
      .select()
      .from(webauthnChallenges)
      .where(eq(webauthnChallenges.challenge, challenge))
      .limit(1);

    if (!challengeRecord || challengeRecord.length === 0) {
      throw new Error("Invalid or expired challenge");
    }

    if (new Date(challengeRecord[0].expiresAt) < new Date()) {
      throw new Error("Challenge expired");
    }

    const credential = await db
      .select()
      .from(webauthnCredentials)
      .where(eq(webauthnCredentials.credentialId, response.id))
      .limit(1);

    if (!credential || credential.length === 0) {
      throw new Error("Credential not found");
    }

    const cred = credential[0];
    const publicKey = Buffer.from(cred.publicKey, "base64url");

    const verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challengeRecord[0].challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      credential: {
        id: cred.credentialId,
        publicKey: publicKey,
        counter: cred.counter,
        transports: (cred.transports || undefined) as AuthenticatorTransportFuture[] | undefined,
      },
      requireUserVerification: true,
    });

    const { verified } = verification;

    if (!verified) {
      throw new Error("Authentication verification failed");
    }

    await db
      .update(webauthnCredentials)
      .set({ counter: verification.authenticationInfo.newCounter })
      .where(eq(webauthnCredentials.credentialId, response.id));

    await db.delete(webauthnChallenges).where(eq(webauthnChallenges.id, challengeRecord[0].id));

    return {
      verified: true,
      userId: cred.userId,
      newCounter: verification.authenticationInfo.newCounter,
    };
  }

  async getCredentialsByUserId(userId: string) {
    return db.select().from(webauthnCredentials).where(eq(webauthnCredentials.userId, userId));
  }

  async deleteCredential(credentialId: string) {
    await db.delete(webauthnCredentials).where(eq(webauthnCredentials.credentialId, credentialId));
  }
}
