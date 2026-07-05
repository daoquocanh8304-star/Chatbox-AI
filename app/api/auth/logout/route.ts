export async function POST() {
  const response = Response.json({ message: "Đăng xuất thành công" });
  response.headers.set(
    "Set-Cookie",
    "auth_token=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax"
  );
  return response;
}
