import ComingSoon from "@/FRONTEND/components/common/ComingSoon";

export default function AIWebsite() {
  return (
    <ComingSoon
      icon="🌐"
      title="AI Website"
      description="Để AI tự sinh một website bán hàng hoàn chỉnh từ dữ liệu cửa hàng của bạn."
      features={[
        "Tạo website từ danh mục sản phẩm có sẵn",
        "AI tự viết nội dung giới thiệu, mô tả sản phẩm",
        "Tích hợp sẵn chatbot tư vấn",
        "Xuất bản với tên miền riêng",
      ]}
    />
  );
}
