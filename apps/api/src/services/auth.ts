import type {
  LoginInput,
  RegisterInput,
  TokenResponse,
  User
} from "@starter/contracts";

import type { Deps } from "../deps.js";
import { conflict, unauthorized } from "../errors.js";

const webSessionLifetimeMs = 7 * 24 * 60 * 60 * 1000;
const accessLifetimeMs = 15 * 60 * 1000;
const refreshLifetimeMs = 30 * 24 * 60 * 60 * 1000;

export type AuthenticatedUser = User & {
  tokenId: string;
  familyId: string | null;
  kind: string;
};

const iso = (date: Date) => date.toISOString();
const later = (clock: Date, milliseconds: number) =>
  new Date(clock.getTime() + milliseconds).toISOString();
const publicUser = (user: {
  id: string;
  email: string;
  role: "user" | "admin";
  createdAt: string;
}): User => user;
type AuthResult = { user: User; sessionToken?: string; tokens?: TokenResponse };

export const register = async (
  deps: Pick<Deps, "users" | "hashPassword" | "createId" | "clock">,
  input: RegisterInput
) => {
  if (await deps.users.findByEmail(input.email))
    throw conflict("Email is already registered");
  return deps.users.create({
    id: deps.createId(),
    email: input.email,
    passwordHash: await deps.hashPassword(input.password),
    role: "user",
    createdAt: iso(deps.clock())
  });
};

export const issueCredentials = async (
  deps: Pick<
    Deps,
    "tokens" | "createId" | "createToken" | "hashToken" | "clock"
  >,
  user: User,
  platform: "web" | "mobile"
): Promise<AuthResult> => {
  const now = deps.clock();
  const createdAt = iso(now);
  if (platform === "web") {
    const sessionToken = deps.createToken();
    await deps.tokens.create({
      id: deps.createId(),
      userId: user.id,
      kind: "web_session",
      secretHash: deps.hashToken(sessionToken),
      familyId: null,
      expiresAt: later(now, webSessionLifetimeMs),
      usedAt: null,
      revokedAt: null,
      createdAt
    });
    return { user, sessionToken };
  }
  const familyId = deps.createId();
  const accessToken = deps.createToken();
  const refreshToken = deps.createToken();
  await Promise.all([
    deps.tokens.create({
      id: deps.createId(),
      userId: user.id,
      kind: "mobile_access",
      secretHash: deps.hashToken(accessToken),
      familyId,
      expiresAt: later(now, accessLifetimeMs),
      usedAt: null,
      revokedAt: null,
      createdAt
    }),
    deps.tokens.create({
      id: deps.createId(),
      userId: user.id,
      kind: "mobile_refresh",
      secretHash: deps.hashToken(refreshToken),
      familyId,
      expiresAt: later(now, refreshLifetimeMs),
      usedAt: null,
      revokedAt: null,
      createdAt
    })
  ]);
  return { user, tokens: { accessToken, refreshToken, user } };
};

export const login = async (
  deps: Pick<
    Deps,
    | "users"
    | "tokens"
    | "verifyPassword"
    | "createId"
    | "createToken"
    | "hashToken"
    | "clock"
  >,
  input: LoginInput,
  platform: "web" | "mobile"
): Promise<AuthResult> => {
  const user = await deps.users.findByEmail(input.email);
  if (
    !user ||
    !(await deps.verifyPassword(user.password_hash, input.password))
  ) {
    throw unauthorized("Invalid email or password");
  }
  const value = publicUser({
    id: user.id,
    email: user.email,
    role: user.role,
    createdAt: user.created_at
  });
  return issueCredentials(deps, value, platform);
};

export const authenticate = async (
  deps: Pick<Deps, "tokens" | "hashToken" | "clock">,
  token: string,
  kinds: ("web_session" | "mobile_access")[]
): Promise<AuthenticatedUser> => {
  const found = await deps.tokens.findActiveUser(
    deps.hashToken(token),
    kinds,
    iso(deps.clock())
  );
  if (!found) throw unauthorized();
  return {
    id: found.id,
    email: found.email,
    role: found.role,
    createdAt: found.createdAt,
    tokenId: found.tokenId,
    familyId: found.familyId,
    kind: found.kind
  };
};

export const logout = async (
  deps: Pick<Deps, "tokens" | "clock">,
  actor: AuthenticatedUser
) => {
  const at = iso(deps.clock());
  if (actor.familyId) await deps.tokens.revokeFamily(actor.familyId, at);
  else await deps.tokens.revoke(actor.tokenId, at);
};

export const refresh = async (
  deps: Pick<
    Deps,
    "tokens" | "users" | "createId" | "createToken" | "hashToken" | "clock"
  >,
  refreshToken: string
): Promise<TokenResponse> => {
  const now = deps.clock();
  const createdAt = iso(now);
  const accessToken = deps.createToken();
  const nextRefreshToken = deps.createToken();
  // The repository preserves the existing family after it atomically consumes the current token.
  const userId = await deps.tokens.rotateRefresh({
    refreshHash: deps.hashToken(refreshToken),
    now: createdAt,
    access: {
      id: deps.createId(),
      kind: "mobile_access",
      secretHash: deps.hashToken(accessToken),
      expiresAt: later(now, accessLifetimeMs),
      createdAt
    },
    refresh: {
      id: deps.createId(),
      kind: "mobile_refresh",
      secretHash: deps.hashToken(nextRefreshToken),
      expiresAt: later(now, refreshLifetimeMs),
      createdAt
    }
  });
  if (!userId) throw unauthorized("Invalid refresh token");
  const user = await deps.users.findPublicById(userId);
  if (!user) throw unauthorized();
  return {
    accessToken,
    refreshToken: nextRefreshToken,
    user: publicUser(user)
  };
};
