import { supabaseAdmin } from "@/BACKEND/lib/supabase";

export interface User {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  company?: string | null;
  phone?: string | null;
  address?: string | null;
  avatar?: string | null;
  plan?: string | null;
  created_at: string;
}

export type PublicUser = Omit<User, "password_hash">;

const PUBLIC_COLS = "id, name, email, company, phone, address, avatar, plan, created_at";

export async function findUserByEmail(email: string): Promise<User | null> {
  const { data, error } = await supabaseAdmin
    .from("users")
    .select("*")
    .eq("email", email.toLowerCase())
    .single();

  if (error || !data) return null;
  return data as User;
}

export async function findUserById(id: string): Promise<User | null> {
  const { data, error } = await supabaseAdmin
    .from("users")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) return null;
  return data as User;
}

export async function createUser(data: {
  name: string;
  email: string;
  passwordHash: string;
}): Promise<PublicUser> {
  const { data: newUser, error } = await supabaseAdmin
    .from("users")
    .insert({
      name: data.name,
      email: data.email.toLowerCase(),
      password_hash: data.passwordHash,
    })
    .select("id, name, email, created_at")
    .single();

  if (error || !newUser) throw new Error(error?.message ?? "Không thể tạo user");
  return newUser as PublicUser;
}

export function toPublicUser(user: User): PublicUser {
  const { password_hash: _, ...publicUser } = user;
  return publicUser;
}

/** Cập nhật hồ sơ (tên/công ty/SĐT/địa chỉ/email). Chỉ ghi field được truyền. */
export async function updateUserProfile(
  id: string,
  fields: { name?: string; company?: string; phone?: string; address?: string; email?: string; avatar?: string }
): Promise<PublicUser> {
  const patch: Record<string, string> = {};
  if (fields.name !== undefined) patch.name = fields.name;
  if (fields.company !== undefined) patch.company = fields.company;
  if (fields.phone !== undefined) patch.phone = fields.phone;
  if (fields.address !== undefined) patch.address = fields.address;
  if (fields.email !== undefined) patch.email = fields.email.toLowerCase();
  if (fields.avatar !== undefined) patch.avatar = fields.avatar;

  const { data, error } = await supabaseAdmin
    .from("users")
    .update(patch)
    .eq("id", id)
    .select(PUBLIC_COLS)
    .single();

  if (error || !data) throw new Error(error?.message ?? "Không thể cập nhật hồ sơ");
  return data as PublicUser;
}

/** Đổi mật khẩu (đã hash sẵn). */
export async function updateUserPassword(id: string, passwordHash: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from("users")
    .update({ password_hash: passwordHash })
    .eq("id", id);
  if (error) throw new Error(error.message);
}
