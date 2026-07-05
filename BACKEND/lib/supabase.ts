import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Client dùng ở server/API routes (toàn quyền, bypass RLS).
// Toàn bộ truy cập DB đi qua đây — không dùng client anon ở phía client.
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
