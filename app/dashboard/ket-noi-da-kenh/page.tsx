import ComingSoon from "@/FRONTEND/components/common/ComingSoon";

export default function KetNoiDaKenh() {
  return (
    <ComingSoon
      icon="🔗"
      title="Kết nối đa kênh"
      description="Đưa chatbot AI ra nhiều kênh nhắn tin, gom hội thoại về một nơi quản lý."
      features={[
        "Kết nối Facebook Messenger, Zalo OA",
        "Đồng bộ hội thoại từ mọi kênh về Hộp thư chung",
        "AI trả lời tự động trên tất cả các kênh",
        "Chuyển cho nhân viên khi cần",
      ]}
    />
  );
}
