import { z } from "zod";

export const RoleSchema = z.enum(["user", "admin"]);
export type Role = z.infer<typeof RoleSchema>;

export const UserSchema = z
  .object({
    id: z.uuid(),
    email: z.email(),
    role: RoleSchema,
    createdAt: z.string().datetime()
  })
  .strict();
export type User = z.infer<typeof UserSchema>;

const CredentialsSchema = z
  .object({
    email: z.email(),
    password: z.string().min(8)
  })
  .strict();

export const RegisterInputSchema = CredentialsSchema;
export type RegisterInput = z.infer<typeof RegisterInputSchema>;

export const LoginInputSchema = CredentialsSchema;
export type LoginInput = z.infer<typeof LoginInputSchema>;

export const MeResponseSchema = z.object({ user: UserSchema }).strict();
export type MeResponse = z.infer<typeof MeResponseSchema>;

export const TokenResponseSchema = z
  .object({
    accessToken: z.string().min(1),
    refreshToken: z.string().min(1),
    user: UserSchema
  })
  .strict();
export type TokenResponse = z.infer<typeof TokenResponseSchema>;

export const RefreshInputSchema = z
  .object({ refreshToken: z.string().min(1) })
  .strict();
export type RefreshInput = z.infer<typeof RefreshInputSchema>;

export const AnnouncementSchema = z
  .object({
    id: z.uuid(),
    title: z.string().min(1).max(200),
    body: z.string().min(1).max(10_000),
    publishedAt: z.string().datetime(),
    author: UserSchema
  })
  .strict();
export type Announcement = z.infer<typeof AnnouncementSchema>;

export const ListAnnouncementsResponseSchema = z
  .object({ announcements: z.array(AnnouncementSchema) })
  .strict();
export type ListAnnouncementsResponse = z.infer<
  typeof ListAnnouncementsResponseSchema
>;

export const PublishAnnouncementInputSchema = z
  .object({
    title: z.string().min(1).max(200),
    body: z.string().min(1).max(10_000)
  })
  .strict();
export type PublishAnnouncementInput = z.infer<
  typeof PublishAnnouncementInputSchema
>;

export const PublishAnnouncementResponseSchema = z
  .object({ announcement: AnnouncementSchema })
  .strict();
export type PublishAnnouncementResponse = z.infer<
  typeof PublishAnnouncementResponseSchema
>;

export const ErrorResponseSchema = z
  .object({
    error: z
      .object({
        code: z.string().min(1),
        message: z.string().min(1)
      })
      .strict()
  })
  .strict();
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
