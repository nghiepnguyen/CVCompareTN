# Trạng thái tạo thư ứng tuyển ngày 12/12/2026

## Hiện trạng

Box **Tạo thư ứng tuyển** trong **Phân tích chi tiết** cần JD gốc trong phiên và CV đã chuẩn hóa. Lỗi được tái hiện với một CV mới ngay trong phiên đang mở. Gemini tạo bản nháp và thử lại, nhưng khi cả hai bản không đạt kiểm tra, API trả HTTP 200 với `fidelityFallback: true` và nội dung rỗng. Thông báo “Không thể tạo thư ứng tuyển đủ an toàn từ thông tin hiện có” có thể khiến người dùng hiểu rằng CV thiếu dữ liệu.

Log production ghi 5 cờ `unsupported-term` ở bản đầu và 1 cờ ở bản tạo lại. Log chỉ có số lượng. Khi chạy lại cùng payload tại local, cả ba bản tạo lại ban đầu đều bị chặn duy nhất vì `PO`, trong khi CV chuẩn hóa ghi `POs`.

## Phát hiện và hướng xử lý

| Cờ | Kết luận | Trạng thái |
| --- | --- | --- |
| `PO` khi CV ghi `POs` | Bắt nhầm biến thể số ít và số nhiều của cùng vai trò. | Đã sửa đối chiếu hai chiều trong kiểm tra thuật ngữ. So khớp phân biệt hoa thường để tách `POS` (point of sale). |
| `Owner` trong `Product Owner` | Bắt nhầm cách viết đầy đủ của `PO`. Câu tạo lại nói về hợp tác với Tech Lead trong chiến lược MVP, có căn cứ trong CV. | Đã sửa cho đúng cụm số ít khi CV có `PO` hoặc `POs`. Test xác nhận vẫn chặn `Business Owner`, `POS` và `Kubernetes` khi CV thiếu bằng chứng. |
| `Owners` trong `Product Owners` | Đã xác nhận bắt nhầm ở lượt tạo lại. Vai trò và ngữ cảnh phối hợp với Tech Leads đều có trong CV. | Chưa sửa. Hướng xử lý là mở rộng đối chiếu đúng cụm số nhiều khi CV có `PO` hoặc `POs`, với test chặn `Business Owners` và thuật ngữ tự thêm. |
| `6` trong “hơn 6 năm” | Gemini tự diễn giải thời lượng từ mốc bắt đầu và trạng thái đang làm việc. CV không ghi con số đó dưới dạng thời lượng. Quy tắc hiện tại chặn đúng số liệu suy ra. | Chưa sửa. Giữ kiểm tra số liệu và hướng lượt tạo lại dùng mốc có trong CV hoặc bỏ thời lượng suy ra. |
| `CV` | Một lượt tạo lại từng bị gắn cờ. Câu gốc chưa được thu lại nên chưa xác nhận ngữ cảnh. | Chưa sửa. Thu lại câu thực tế trước khi cân nhắc ngoại lệ cho cụm chỉ tài liệu ứng tuyển. |

## Xác minh và phần còn dang dở

- Test cover letter guard đạt **47/47** và handler đạt **28/28**. Hai bộ application review và follow-up đạt **208/208**. Kiểm tra kiểu TypeScript và `git diff --check` đạt.
- Sau bản sửa số ít, benchmark Gemini gồm **16 lượt** trả thư ở **12 lượt**. Một bản nháp đầu có `Product Owner` và cụm này không bị gắn cờ. Hai câu tạo lại có `Product Owner` từ lần chạy trước đều đạt khi chạy lại qua bộ kiểm tra mới. Đợt 16 lượt chưa sinh lại cụm số ít ở lượt tạo lại.
- Đợt kiểm tra sau đó gồm **24 lượt** trả thư ở **20 lượt**. Bốn lượt còn bị giữ sau khi tạo lại, gồm ba lượt có cờ `6` và một lượt có cờ `Owners`.
- Cần xử lý `Product Owners`, giảm số liệu suy ra trong lượt tạo lại và thu ngữ cảnh thực tế cho `CV`. Sau đó cần xác minh lại trên cùng payload và kiểm tra thông báo trong hộp thoại để phản ánh đúng lý do thư bị giữ.
- Bản sửa mới được xác minh local. Chưa deploy hoặc kiểm thử lại trên production sau deploy.

Báo cáo dùng trích đoạn kỹ thuật tối thiểu. Payload, bản nháp đầy đủ và khóa benchmark nằm ngoài commit.
