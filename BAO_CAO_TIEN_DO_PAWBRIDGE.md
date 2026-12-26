# Báo cáo tiến độ PawBridge

Đây là bản rà soát trước khi bổ sung tài khoản, quyền quản trị và tự điền thông tin nhận nuôi. Xem [README](README.md) và [hướng dẫn chạy](HUONG_DAN_CHAY.md) để biết cách dùng bản hiện tại.

PawBridge là website hỗ trợ báo cứu hộ, quản lý thú cưng và tiếp nhận đơn nhận nuôi. Bản hiện tại có đủ ba trang và các chức năng chính để chuẩn bị demo nội bộ. Việc cần ưu tiên là kiểm thử trọn luồng cứu hộ và nhận nuôi, bổ sung xác thực cho phần quản trị và cập nhật hướng dẫn chạy theo cấu hình hiện tại.

## 1. Website đã làm được gì

| Khu vực | Chức năng đã triển khai |
| --- | --- |
| Trang chủ `/` | Giới thiệu quy trình cứu hộ và nhận nuôi, hiển thị danh mục loài, cẩm nang và câu hỏi thường gặp. Người dùng có thể mở biểu mẫu báo cứu hộ, nhập vị trí hoặc ghim tọa độ trên bản đồ Leaflet và gửi báo cáo. |
| Trang nhận nuôi `/adopt/` | Tải danh sách thú cưng từ API, tìm theo tên hoặc thông tin hồ sơ, lọc theo loài và giống, xem chi tiết và gửi đơn. Danh sách yêu thích được lưu trên trình duyệt. |
| Trang quản trị `/admin/` | Hiển thị thống kê và biểu đồ theo dữ liệu API, bản đồ báo cáo cứu hộ, danh sách thú cưng và hồ sơ sức khỏe. Có thao tác quản lý đội cứu hộ, phân công và hoàn tất ca, quản lý người đăng ký, duyệt hoặc từ chối đơn, hẹn và xác nhận bàn giao, xem nhật ký sự kiện. |
| Giao diện chung | Có chuyển đổi tiếng Việt và tiếng Anh, giữ lựa chọn ngôn ngữ khi chuyển trang. Có bố cục cho màn hình nhỏ và hỗ trợ tùy chọn giảm chuyển động của thiết bị. |
| Backend và tích hợp | Vite chuyển `/api` sang Spring Cloud Gateway. Gateway tìm service qua Eureka. Service cứu hộ và nhận nuôi gọi `pet-service` qua OpenFeign. Sự kiện tạo đơn được gửi qua RabbitMQ để service thông báo lưu nhật ký. Bốn service nghiệp vụ dùng cơ sở dữ liệu H2 riêng. |
| Công cụ chạy và kiểm thử | Backend có Docker Compose, Postman collection cho các API và Lab 6, kịch bản kiểm thử tải cho Gateway và hai lớp kiểm thử đơn vị cho phần gửi và nhận sự kiện. |

## 2. Kiểm tra trong đợt rà soát

| Hạng mục | Kết quả |
| --- | --- |
| Build frontend | `npm run build` thành công và tạo đủ ba trang trong `frontend/dist`. |
| Truy cập trang | Vite Preview trả HTTP 200 cho `/`, `/adopt/` và `/admin/`. Phép kiểm tra xác nhận máy chủ phục vụ các trang HTML. |
| Gateway và API đọc | `/actuator/health`, `/api/pets`, `/api/rescue-reports`, `/api/adoption-requests` và `/api/notifications` đều trả HTTP 200 qua Gateway. |
| RabbitMQ | Lần khởi động backend trước đó xác nhận hàng đợi nhận nuôi có một consumer. Đợt rà soát này chưa gửi đơn mới để xác nhận sự kiện xuất hiện trong trang quản trị. |

Chưa xác nhận thao tác trên trình duyệt, hiển thị bản đồ và giao diện trên thiết bị thật, các API ghi dữ liệu, quy trình nhiều bước từ đầu đến cuối hoặc kết quả kiểm thử tải.

## 3. Phần còn thiếu và thứ tự hoàn thiện

| Ưu tiên | Hạng mục | Việc còn lại |
| --- | --- | --- |
| Cao | Kiểm thử quy trình demo | Chạy hai kịch bản trên dữ liệu thử. Kịch bản cứu hộ đi từ gửi báo cáo, phân đội đến hoàn tất ca và tạo hồ sơ thú cưng. Kịch bản nhận nuôi đi từ nộp đơn, xác nhận nhật ký RabbitMQ, duyệt đơn, hẹn lịch đến bàn giao và kiểm tra trạng thái thú cưng. Ghi lại kết quả từng bước. |
| Cao | Xác thực và phân quyền | Chưa thấy cơ chế đăng nhập hoặc kiểm tra quyền cho trang quản trị và các API quản lý. Bổ sung quyền nhân viên cho các thao tác đọc thông tin người đăng ký, duyệt đơn và sửa dữ liệu trước khi chia sẻ web ra ngoài. |
| Cao | Hướng dẫn khởi động | README gốc còn ghi Java 21, mô tả luồng proxy cũ và trỏ tới các script Windows hiện vắng trong thư mục gốc. Cập nhật theo Java 25, Gateway cổng 8080 và cách chạy hiện hành. Xác nhận lại Docker Compose trên máy có Docker Engine hoạt động. |
| Trung bình | Phản hồi lỗi ở trang quản trị | Nhiều lời gọi lấy dữ liệu bỏ qua lỗi, khiến danh sách có thể trông như đang trống. Bảng tình trạng service hiển thị đèn xanh cố định. Bổ sung phản hồi lỗi, nút tải lại và trạng thái lấy từ kiểm tra thực tế. |
| Trung bình | Lịch bàn giao và điều trị | Nút hẹn bàn giao hiện gửi thời điểm mặc định sau 24 giờ. Cần cho nhân viên chọn ngày giờ. API và hàm gọi để ghi điều trị ca cứu hộ đã có, nhưng trang quản trị chưa nối chúng vào giao diện theo dõi ca. |
| Trung bình | Độ tin cậy của sự kiện nhận nuôi | Backend lưu đơn rồi mới gửi sự kiện RabbitMQ. Cần kiểm tra tình huống broker ngắt kết nối và bổ sung cơ chế lưu sự kiện chờ gửi lại để tránh thiếu nhật ký hoặc gửi lặp khi thử lại. |
| Sau bản demo | Dữ liệu và triển khai lâu dài | Đánh giá cơ sở dữ liệu cho môi trường dùng chung, lưu ảnh ngoài ứng dụng và triển khai web trên máy chủ. Hiện bản local dùng H2 và trường ảnh hỗ trợ ảnh mẫu, URL hoặc ảnh đọc từ tệp trên máy. |

## 4. Mốc tiếp theo

Hoàn tất hai kịch bản demo, cập nhật README và lưu minh chứng kết quả. Nếu cần mở web cho người ngoài nhóm, hoàn thành xác thực và phân quyền trước.

## Tệp đối chiếu

- [Mã trang chủ và biểu mẫu cứu hộ](frontend/src/AdoptionContent.jsx), [trang nhận nuôi](frontend/src/PetLookbook.jsx), [trang quản trị](frontend/src/AdminDashboard.jsx) và [các lời gọi API](frontend/src/api.js).
- [Cấu hình Vite](frontend/vite.config.js), [Maven](Microservices/pom.xml), [API Gateway](Microservices/api-gateway/src/main/resources/application.yml) và [Docker Compose](Microservices/compose.yaml).
- [README dự án](README.md), [Postman Lab 6](Microservices/postman/PawMate-Lab6.postman_collection.json) và [kịch bản kiểm thử tải](Microservices/scripts/lab6-load-test.py).
