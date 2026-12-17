import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { Innertube } from "youtubei.js";

export type OAuth2Tokens = NonNullable<
  Parameters<Innertube["session"]["signIn"]>[0]
>;
export type OAuth2ClientID = NonNullable<OAuth2Tokens["client"]>;
import { decryptJson, encryptJson } from "@/lib/innertube/crypto";

export const YT_OAUTH_COOKIE = "mt_yt_oauth";
export const YT_PENDING_COOKIE = "mt_yt_pending";

interface PendingDeviceAuth {
  device_code: string;
  client_id: string;
  client_secret: string;
  expires_at: number;
}

const COOKIE_BASE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export async function getInnertubeCredentials(): Promise<OAuth2Tokens | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(YT_OAUTH_COOKIE)?.value;
    if (!raw) return null;
    const parsed = decryptJson<OAuth2Tokens>(raw);
    if (!parsed?.access_token || !parsed?.refresh_token) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function setInnertubeCredentialsCookie(
  tokens: OAuth2Tokens
): Promise<void> {
  const cookieStore = await cookies();
  const encrypted = encryptJson(tokens);
  cookieStore.set(YT_OAUTH_COOKIE, encrypted, {
    ...COOKIE_BASE_OPTIONS,
    maxAge: 60 * 60 * 24 * 180,
  });
}

export async function clearInnertubeCookies(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(YT_OAUTH_COOKIE);
  cookieStore.delete(YT_PENDING_COOKIE);
}

export async function getInnertubeUserCacheKey(
  authUserId?: string | null
): Promise<string> {
  if (authUserId) {
    return `user:${authUserId}`;
  }
  const creds = await getInnertubeCredentials();
  if (creds?.refresh_token) {
    const digest = createHash("sha256")
      .update(creds.refresh_token)
      .digest("hex")
      .slice(0, 16);
    return `yt:${digest}`;
  }
  return "guest";
}

export async function createInnertubeClient(): Promise<{
  yt: Innertube;
  isConnected: boolean;
}> {
  const yt = await Innertube.create({ retrieve_player: false });
  const credentials = await getInnertubeCredentials();

  if (!credentials) {
    return { yt, isConnected: false };
  }

  yt.session.on("update-credentials", async ({ credentials: updated }) => {
    if (updated) {
      try {
        await setInnertubeCredentialsCookie(updated);
      } catch (err) {
        console.error("[innertube/client] Failed to persist refreshed credentials:", err);
      }
    }
  });

  try {
    await yt.session.signIn(credentials);
    return { yt, isConnected: true };
  } catch (err) {
    console.error("[innertube/client] Failed to sign in with stored credentials:", err);
    return { yt, isConnected: false };
  }
}

export async function startYouTubeDeviceAuth(): Promise<{
  userCode: string;
  verificationUrl: string;
  expiresIn: number;
  interval: number;
}> {
  const yt = await Innertube.create({ retrieve_player: false });
  const client: OAuth2ClientID = await yt.session.oauth.getClientID();
  yt.session.oauth.client_id = client;
  const codeData = await yt.session.oauth.getDeviceAndUserCode();

  const pending: PendingDeviceAuth = {
    device_code: codeData.device_code,
    client_id: client.client_id,
    client_secret: client.client_secret,
    expires_at: Date.now() + codeData.expires_in * 1000,
  };

  const cookieStore = await cookies();
  cookieStore.set(YT_PENDING_COOKIE, encryptJson(pending), {
    ...COOKIE_BASE_OPTIONS,
    maxAge: Math.max(60, codeData.expires_in),
  });

  return {
    userCode: codeData.user_code,
    verificationUrl: codeData.verification_url,
    expiresIn: codeData.expires_in,
    interval: codeData.interval || 5,
  };
}

export async function pollYouTubeDeviceAuth(): Promise<{
  status: "pending" | "connected" | "expired" | "denied" | "error";
  error?: string;
}> {
  const cookieStore = await cookies();
  const rawPending = cookieStore.get(YT_PENDING_COOKIE)?.value;
  if (!rawPending) {
    return { status: "expired", error: "No pending authorization session." };
  }

  const pending = decryptJson<PendingDeviceAuth>(rawPending);
  if (!pending || Date.now() > pending.expires_at) {
    cookieStore.delete(YT_PENDING_COOKIE);
    return { status: "expired", error: "Device code expired. Please try again." };
  }

  const response = await fetch("https://www.youtube.com/o/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: pending.client_id,
      client_secret: pending.client_secret,
      code: pending.device_code,
      grant_type: "http://oauth.net/grant_type/device/1.0",
    }),
  });

  const data = (await response.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
    token_type?: string;
    error?: string;
  };

  if (data.error) {
    if (data.error === "authorization_pending" || data.error === "slow_down") {
      return { status: "pending" };
    }
    if (data.error === "access_denied") {
      cookieStore.delete(YT_PENDING_COOKIE);
      return { status: "denied", error: "YouTube authorization was denied." };
    }
    if (data.error === "expired_token") {
      cookieStore.delete(YT_PENDING_COOKIE);
      return { status: "expired", error: "Device code expired." };
    }
    return { status: "error", error: data.error };
  }

  if (!data.access_token || !data.refresh_token) {
    return { status: "error", error: "Incomplete OAuth tokens returned." };
  }

  const tokens: OAuth2Tokens = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expiry_date: new Date(
      Date.now() + (data.expires_in ?? 3600) * 1000
    ).toISOString(),
    scope: data.scope,
    token_type: data.token_type,
    client: {
      client_id: pending.client_id,
      client_secret: pending.client_secret,
    },
  };

  await setInnertubeCredentialsCookie(tokens);
  cookieStore.delete(YT_PENDING_COOKIE);
  return { status: "connected" };
}
