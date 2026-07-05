import ComingSoon from "@/FRONTEND/components/common/ComingSoon";

export default function NhanVien() {
  return (
    <ComingSoon
      icon="👥"
      title="Quản lý nhân viên"
      description="Mời và phân quyền cho nhiều nhân viên cùng quản lý cửa hàng và hội thoại."
      features={[
        "Mời nhân viên qua email",
        "Phân quyền theo vai trò (chủ shop, nhân viên hỗ trợ)",
        "Gán hội thoại cho từng nhân viên phụ trách",
        "Theo dõi hiệu suất xử lý của mỗi người",
      ]}
    />
  );
}
