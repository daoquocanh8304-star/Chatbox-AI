/**
 * Làm sạch chuỗi tìm kiếm trước khi nối vào filter PostgREST `.or(...)`.
 *
 * PostgREST phân tách filter bằng dấu phẩy và ngoặc đơn — nếu để nguyên,
 * người dùng gõ `,name.eq.x` có thể biến đổi câu truy vấn (filter injection).
 * `%` và `_` là wildcard của ILIKE nên cũng loại bỏ để khớp đúng nghĩa đen.
 */
export function escapeSearch(input: string): string {
  return input.replace(/[,()%_\\'"]/g, "").trim().slice(0, 100);
}
