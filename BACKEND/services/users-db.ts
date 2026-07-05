import { supabaseAdmin } from "@/BACKEND/lib/supabase";

export interface User {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export type PublicUser = Omit<User, "password_hash">;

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
