# PawBridge – Cứu hộ và nhận nuôi thú cưng

PawBridge là đề tài xây dựng website theo kiến trúc Microservices. Người dùng báo ca cứu hộ, tìm thú cưng và nộp đơn nhận nuôi. Nhân viên trạm tiếp nhận ca, cập nhật quá trình chăm sóc và đưa thú cưng vào danh sách nhận nuôi khi đủ điều kiện.

**Trạng thái dự án:** Đã có trang PawBridge bằng React và Tailwind CSS với danh sách thú cưng, bộ lọc theo loài, form nhận nuôi và form báo cứu hộ dùng thử. Kiến trúc backend, API và kịch bản nghiệp vụ dưới đây là kế hoạch triển khai.

## Chạy giao diện

Dùng Node.js 22.12 trở lên, mở terminal ở thư mục gốc và chạy:

```sh
cd frontend
npm ci
npm run dev
```

Mở địa chỉ Vite hiển thị trong terminal. Chạy `npm run build` trong `frontend` để tạo bản build. Danh sách, ảnh và số liệu dùng để minh họa. Hai form xác nhận ngay trên giao diện và không gửi dữ liệu lên máy chủ.

- `/` giới thiệu PawBridge, quy trình nhận nuôi và chức năng báo cứu hộ.
- `/adopt/` hiển thị danh sách thú cưng, bộ lọc theo loài và thành phố, mục đã lưu và hồ sơ nhận nuôi.

## Phạm vi chức năng

| Vai trò | Chức năng |
| --- | --- |
| Khách | Xem danh sách, lọc theo loài và mở hồ sơ thú cưng. |
| Thành viên | Báo ca cứu hộ kèm vị trí, tình trạng và ảnh nếu có. Theo dõi báo cáo, gửi đơn nhận nuôi và xem kết quả. |
| Nhân viên trạm | Tiếp nhận ca, cập nhật tiến độ chăm sóc, công bố hồ sơ nhận nuôi, xét duyệt đơn và xác nhận bàn giao. |

- **Cứu hộ:** Chờ tiếp nhận → Đang cứu hộ → Đang chăm sóc → Đủ điều kiện nhận nuôi.
- **Hồ sơ thú cưng:** Chờ công bố → Đang tìm nhà → Đã nhận nuôi.
- **Đơn nhận nuôi:** Chờ xét duyệt → Đã duyệt hoặc Từ chối. Đơn đã duyệt có thể chuyển sang Đã bàn giao hoặc Đã đóng nếu một đơn khác hoàn tất bàn giao trước.

## Kiến trúc đề xuất

```mermaid
flowchart LR
    UI[React] --> GW[API Gateway]
    GW --> AUTH[Auth Service]
    GW --> RESCUE[Rescue Service]
    GW --> PET[Pet Service]
    GW --> ADOPT[Adoption Service]
    GW -. Tra cứu dịch vụ .-> EUREKA[Eureka Server]
    GW -->|Giới hạn tần suất| REDIS[(Redis)]
    PET -->|Cache hồ sơ công khai| REDIS
    ADOPT -->|REST qua OpenFeign| PET
    RESCUE -->|RescueReadyForAdoption| MQ[RabbitMQ]
    PET -->|PetAdopted| MQ
    MQ -->|Tạo hồ sơ| PET
    MQ -->|Cập nhật đơn| ADOPT
    AUTH --> AUTHDB[(auth_db)]
    RESCUE --> RESCUEDB[(rescue_db)]
    PET --> PETDB[(pet_db)]
    ADOPT --> ADOPTDB[(adoption_db)]
```

Các service Spring Boot đăng ký với Eureka và được build, triển khai riêng. API Gateway định tuyến theo tên service và cân bằng tải giữa các instance khi có nhiều bản chạy. Mỗi service sở hữu database và tài khoản truy cập riêng. Bản demo có thể dùng chung một máy chủ MySQL để chạy các database đó. Các service trao đổi dữ liệu qua API hoặc sự kiện RabbitMQ.

| Thành phần | Trách nhiệm và dữ liệu sở hữu |
| --- | --- |
| Auth Service | Tài khoản, vai trò, đăng nhập và phát JWT. Database `auth_db` lưu người dùng và vai trò. |
| Rescue Service | Báo cáo, vị trí, ảnh tham chiếu, trạng thái và lịch sử chăm sóc. Database `rescue_db` lưu ca cứu hộ và lịch sử trạng thái. |
| Pet Service | Hồ sơ, hình ảnh, trạng thái công bố và kết quả bàn giao. Database `pet_db` lưu hồ sơ và mã ca cứu hộ liên quan. |
| Adoption Service | Đơn, người nộp, quyết định xét duyệt và trạng thái bàn giao. Database `adoption_db` lưu đơn và lịch sử xét duyệt. |

### Giao tiếp và nhất quán dữ liệu

1. **Công bố hồ sơ.** Khi nhân viên xác nhận ca đủ điều kiện, Rescue Service lưu trạng thái và phát `RescueReadyForAdoption`. Pet Service tạo một hồ sơ chờ công bố, với ràng buộc duy nhất trên mã ca cứu hộ để xử lý sự kiện lặp.
2. **Nộp đơn.** Adoption Service gọi Pet Service qua OpenFeign để kiểm tra thú cưng đang nhận đơn, rồi lưu đơn vào database của mình. Có thể có nhiều đơn cho cùng một bé. Pet Service kiểm tra lại trạng thái khi bàn giao.
3. **Bàn giao.** Adoption Service yêu cầu Pet Service xác nhận bàn giao cho một đơn đã duyệt. Pet Service cập nhật trạng thái theo điều kiện `Đang tìm nhà` trong một giao dịch, lưu mã đơn thắng và trả lại cùng kết quả nếu đơn đó được gửi lại. Các đơn khác không thể xác nhận bàn giao cho cùng một bé.
4. **Đồng bộ kết quả.** Pet Service phát `PetAdopted` kèm mã đơn đã bàn giao. Adoption Service cập nhật đơn đó và đóng các đơn còn mở của cùng thú cưng. Consumer xử lý lặp theo mã sự kiện. Khi triển khai, dùng bảng outbox để lưu sự kiện cùng giao dịch nghiệp vụ và gửi lại nếu broker tạm gián đoạn.

### API dự kiến

| Phương thức và đường dẫn | Mục đích | Quyền |
| --- | --- | --- |
| `POST /api/auth/login` | Đăng nhập và nhận JWT | Công khai |
| `GET /api/pets` | Xem danh sách hồ sơ đã công bố | Công khai |
| `GET /api/pets/{id}` | Xem hồ sơ đã công bố | Công khai |
| `POST /api/rescues` | Gửi báo cáo cứu hộ | Thành viên |
| `GET /api/rescues/{id}` | Theo dõi ca | Người gửi hoặc nhân viên |
| `PATCH /api/rescues/{id}/status` | Cập nhật tiến độ cứu hộ | Nhân viên |
| `PATCH /api/pets/{id}/publication` | Công bố hồ sơ đủ điều kiện | Nhân viên |
| `POST /api/adoptions` | Nộp đơn nhận nuôi | Thành viên |
| `GET /api/adoptions/{id}` | Xem trạng thái đơn | Người nộp hoặc nhân viên |
| `PATCH /api/adoptions/{id}/decision` | Duyệt hoặc từ chối đơn | Nhân viên |
| `POST /api/adoptions/{id}/handover` | Xác nhận bàn giao | Nhân viên |

## Đối chiếu yêu cầu đồ án

| Yêu cầu | Phương án cho PawBridge |
| --- | --- |
| Spring Boot, Microservices, frontend | Java 21, Maven, Spring Boot và Spring Cloud ở backend. React cho giao diện người dùng và nhân viên. |
| SQL và NoSQL | MySQL với Spring Data JPA/Hibernate. Redis cho bộ nhớ đệm và giới hạn tần suất. |
| Xác thực và phân quyền | Spring Security và JWT. Gateway xác thực token, service kiểm tra vai trò và quyền truy cập từng bản ghi. |
| Discovery, cân bằng tải và mở rộng | Eureka Server, Spring Cloud Gateway và Spring Cloud LoadBalancer. Service xử lý request dựa trên JWT thay cho session cục bộ. |
| Giao tiếp đồng bộ và bất đồng bộ | REST/OpenFeign để kiểm tra trạng thái hồ sơ và xác nhận bàn giao. RabbitMQ để truyền sự kiện nghiệp vụ. |
| Logging và xử lý lỗi | Ghi log có request ID xuyên qua gateway và service. Trả JSON lỗi thống nhất, dùng `401` cho thiếu xác thực, `403` cho thiếu quyền và `409` cho xung đột trạng thái. |
| Rate limiting | Dùng Redis để giới hạn đăng nhập theo IP và gửi báo cáo theo tài khoản. Trả `429` khi vượt ngưỡng. |
| Caching | Cache hồ sơ công khai trong Redis với TTL. Xóa khóa khi công bố hoặc đổi trạng thái. Kiểm tra điều kiện bàn giao trực tiếp từ MySQL. |
| Docker | Dự kiến dùng Docker Compose để chạy React, gateway, Eureka, các service, MySQL, Redis và RabbitMQ. Hướng dẫn chạy và biến môi trường sẽ được bổ sung khi có cấu hình triển khai. |
| Báo cáo, demo và phản biện | Trình bày ranh giới service, cơ sở dữ liệu, luồng REST, luồng sự kiện và lý do chọn kiến trúc. Dùng kịch bản bên dưới để minh họa. |

**Hạng mục mở rộng:** Health check, thử khôi phục sau khi khởi động lại consumer, cấu hình tập trung với Spring Cloud Config và triển khai cloud nếu có điều kiện.

## Kịch bản demo

1. Thành viên gửi báo cáo ca của bé **Đốm**. Nhân viên đăng nhập và lần lượt cập nhật tiếp nhận, cứu hộ, chăm sóc.
2. Nhân viên xác nhận Đốm đủ điều kiện. RabbitMQ chuyển sự kiện sang Pet Service, hồ sơ được tạo và xuất hiện trên React sau khi nhân viên công bố.
3. Hai thành viên gửi đơn. Nhân viên xác nhận bàn giao theo một đơn đã duyệt. Đốm chuyển sang **Đã nhận nuôi**, đơn còn lại được đóng và lượt xác nhận thứ hai nhận lỗi `409 Conflict`.
4. Thử phát lại sự kiện đủ điều kiện để kiểm tra chỉ có một hồ sơ của Đốm. Dùng log theo request ID để đối chiếu các bước gọi qua gateway và service.

## Tài liệu tham khảo

- **Giới thiệu môn Web 3.pptx:** Mục tiêu học Microservices với Java và Spring Boot, phạm vi các chương và hình thức báo cáo đồ án.
- **CHƯƠNG-1- TỔNG QUAN KIẾN TRÚC MICROSERVICES.pptx:** Chia service theo nghiệp vụ, giảm phụ thuộc, database riêng, stateless, API-first, Eureka và gateway.
- **Lab 1-chuong1.docx:** Bài thực hành Product Service và Order Service minh họa cách phân dữ liệu và gọi API giữa hai service. PawBridge áp dụng cách phân tích này cho nghiệp vụ cứu hộ và nhận nuôi. Java 21 được chọn theo cấu hình mẫu của lab.
- **Ảnh yêu cầu đồ án và mô hình tham khảo:** Checklist cuối môn định hướng công nghệ. Sơ đồ bán hàng dùng Java 11, Zuul và Ribbon làm ví dụ kiến trúc. Thiết kế PawBridge chọn Spring Cloud Gateway, Spring Cloud LoadBalancer và RabbitMQ.
- [Mẫu giao diện Pet Adoption Website của Laiba Farooq](https://dribbble.com/shots/25444261-Pet-Adoption-Website)

Website Cứu hộ và Nhận nuôi thú cưng phù hợp với Microservices vì:
1. Nghiệp vụ độc lập: Quản lý thú cưng, cứu hộ, nhận nuôi, người dùng và thông báo.
2. Dễ mở rộng: Có thể thêm chức năng mới mà ít ảnh hưởng đến các dịch vụ khác.
3. Dễ bảo trì: Mỗi dịch vụ được phát triển và quản lý riêng.
4. Giao tiếp linh hoạt: Các dịch vụ kết nối qua REST API hoặc RabbitMQ.
5. Tính thực tế: Hỗ trợ nhiều trung tâm cứu hộ hoạt động trên cùng nền tảng.
Service	Ý nghĩa	Chức năng
Rescue Service	Dịch vụ cứu hộ	Tiếp nhận báo cáo, quản lý quá trình cứu hộ và chăm sóc thú cưng.
Pet Service	Dịch vụ quản lý thú cưng	Lưu thông tin, hình ảnh, sức khỏe và trạng thái thú cưng.
Adoption Service	Dịch vụ nhận nuôi	Tiếp nhận đơn đăng ký, xét duyệt và bàn giao thú cưng.
