# PawBridge – Hệ thống Cứu hộ và Nhận nuôi Thú cưng (Microservices)

**PawBridge** là nền tảng web cứu hộ và nhận nuôi thú cưng xây dựng theo kiến trúc **Microservices** (Java 25, Spring Boot 3.5.16, Spring Cloud 2025.0.3) kết hợp giao diện **React 19 + Vite 8 + Tailwind CSS 4**.

Người dùng có thể khám phá các bé thú cưng, lọc theo loài/giống, nộp đơn nhận nuôi và báo ca cứu hộ kèm ghim tọa độ trực tiếp trên bản đồ. Nhân viên trạm quản trị toàn bộ hệ thống (Dashboard biểu đồ, Bản đồ cứu hộ, Thú nuôi, Đội & Ca cứu hộ, Người dùng & Đơn nhận nuôi) ngay trên một địa chỉ duy nhất.

---

## Tính năng chính

### 1. Giao diện người xem (`/` và `/adopt/`)
- **Trang chủ (`/`):** Giới thiệu quy trình nhận nuôi, quy trình cứu hộ, khám phá nhanh 6 loài thú cưng đồng bộ từ `pet-service`, cẩm nang chăm sóc, FAQ và hộp thoại **Báo cứu hộ** có **bản đồ tương tác (Leaflet + OpenStreetMap)** cho phép nhấp ghim vị trí trực tiếp.
- **Trang nhận nuôi (`/adopt/`):**
  - Thanh tìm kiếm nhanh theo tên/giống/tính cách, lọc theo loài, giống và danh sách **Đã lưu (`Saved`)**.
  - Hàng nút lọc nhanh theo từng loài (`Chó`, `Mèo`, `Thỏ`, `Chim`, `Hamster`, `Rùa`) kèm số lượng thực tế.
  - Mở hồ sơ chi tiết từng bé và gửi đơn đăng ký nhận nuôi trực tiếp sang `adoption-service`.
- **Song ngữ `VI | EN`:** Nút chuyển đổi Tiếng Việt ↔ Tiếng Anh ngay trên thanh điều hướng, tự động lưu lựa chọn và đồng bộ giữa các trang.
- **Hiệu ứng Animation mượt mà:** Hiệu ứng trượt xuất hiện khi cuộn trang (Scroll Reveal), stagger card và tôn trọng `prefers-reduced-motion`.
- **Tài khoản thành viên (`/account/`):** Đăng ký, đăng nhập, quản lý thông tin liên hệ và xem thú cưng đã lưu. Form nhận nuôi tự điền thông tin đã có trong hồ sơ và cho phép chỉnh sửa trước khi gửi.

### 2. Trang Quản trị Trạm cứu hộ (`/admin/`)
- **Dashboard Tổng quan:** 4 thẻ thống kê KPI, biểu đồ phân bổ thú nuôi theo loài, biểu đồ tròn tỷ lệ trạng thái nhận nuôi, bảng tình trạng 5 Microservices và lối tắt thao tác nhanh.
- **Bản đồ cứu hộ trực tuyến:** Hiển thị vị trí Trạm HQ và toàn bộ điểm báo cáo cứu hộ theo màu trạng thái; nhấp trực tiếp trên bản đồ để ghim tọa độ và tạo báo cáo mới.
- **Quản lý thú nuôi:** Xem/tìm kiếm toàn bộ hồ sơ (`AVAILABLE`, `RESERVED`, `ADOPTED`), chuyển trạng thái, thêm thú nuôi, thêm Loài/Giống mới và quản lý **Hồ sơ sức khỏe**.
- **Quản lý Đội & Ca cứu hộ:** Tạo đội cứu hộ, phân công báo cáo cho đội, hoàn tất ca cứu hộ (tự gọi sang `pet-service` qua **OpenFeign + LoadBalancer** để tạo hồ sơ thú nuôi mới).
- **Người dùng & Đơn nhận nuôi:** Xem danh sách người đăng ký (`Adopters`), duyệt/từ chối đơn, hẹn & hoàn tất bàn giao, hủy đơn và theo dõi nhật ký sự kiện AMQP từ `notification-service`.

---

## Kiến trúc Microservices

```mermaid
flowchart LR
    UI["Frontend React/Vite (:5173)\nUnified Proxy (/api/*)"]
    UI --> GATEWAY["API Gateway (:8080)"]
    GATEWAY --> RESCUE["rescue-service (:8081)"]
    GATEWAY --> PET["pet-service (:8082)"]
    GATEWAY --> ADOPT["adoption-service (:8083)"]
    GATEWAY --> NOTIF["notification-service (:8084)"]

    RESCUE -. "Register / Heartbeat" .-> EUREKA["eureka-server (:8761)"]
    PET -. "Register / Heartbeat" .-> EUREKA
    ADOPT -. "Register / Heartbeat" .-> EUREKA
    NOTIF -. "Register / Heartbeat" .-> EUREKA

    RESCUE -->|"OpenFeign + LoadBalancer\n(pet-service)"| PET
    ADOPT -->|"OpenFeign + LoadBalancer\n(pet-service)"| PET
    ADOPT -->|"ADOPTION_REQUEST_CREATED"| MQ["RabbitMQ (:5672 / :15672)"]
    MQ -->|"@RabbitListener"| NOTIF
```

| Module | Cổng | Cơ sở dữ liệu | Trách nhiệm |
| :--- | :---: | :--- | :--- |
| `api-gateway` | `8080` | H2 (`data/auth-db`) | Định tuyến API, quản lý tài khoản và kiểm tra quyền quản trị |
| `eureka-server` | `8761` | — | Service Discovery, quản lý instance & Heartbeat |
| `rescue-service` | `8081` | H2 (`data/rescue-db`) | Báo cáo cứu hộ, đội cứu hộ, ca cứu hộ & điều trị |
| `pet-service` | `8082` | H2 (`data/pet-db`) | Hồ sơ thú cưng (tự khởi tạo 6 bé mẫu khi DB trống), loài, giống, sức khỏe |
| `adoption-service` | `8083` | H2 (`data/adoption-db`) | Người nhận nuôi, đơn đăng ký, xét duyệt, hợp đồng & bàn giao |
| `notification-service` | `8084` | H2 (`data/notification-db`) | Lắng nghe sự kiện AMQP bất đồng bộ từ RabbitMQ |
| `frontend` (React/Vite) | `5173` | — | Giao diện người xem (`/`, `/adopt/`), quản trị (`/admin/`) & proxy `/api/*` |

---

## Chạy dự án

Xem [Hướng dẫn chạy PawBridge](HUONG_DAN_CHAY.md) để khởi động backend, frontend và tạo tài khoản quản trị.

## Danh sách API chính (đều đi qua `http://localhost:5173`)

| Phương thức & Đường dẫn | Service đích | Chức năng |
| :--- | :--- | :--- |
| `GET /api/pets`, `POST /api/pets/from-rescue`, `PUT /api/pets/{id}/status` | `pet-service` | Xem, thêm, cập nhật trạng thái thú nuôi |
| `GET/POST /api/species`, `GET/POST /api/breeds` | `pet-service` | Quản lý danh mục loài và giống |
| `GET/POST /api/pets/{id}/health-records` | `pet-service` | Quản lý hồ sơ sức khỏe thú nuôi |
| `GET/POST /api/rescue-reports` | `rescue-service` | Gửi và xem danh sách báo cáo cứu hộ |
| `GET/POST /api/rescue-teams`, `GET/POST /api/rescue-cases` | `rescue-service` | Quản lý đội cứu hộ & phân công ca |
| `POST /api/rescue-cases/{id}/complete` | `rescue-service` → `pet-service` | Hoàn tất cứu hộ và tự tạo hồ sơ thú nuôi (OpenFeign) |
| `GET/POST /api/adopters` | `adoption-service` | Đăng ký và quản lý người nhận nuôi |
| `GET/POST /api/adoption-requests` | `adoption-service` → `pet-service` | Nộp và xem đơn nhận nuôi (OpenFeign + RabbitMQ) |
| `POST /api/adoption-requests/{id}/review` | `adoption-service` | Duyệt hoặc từ chối đơn |
| `POST /api/adoption-requests/{id}/handover`, `POST /api/handovers/{id}/complete` | `adoption-service` | Hẹn lịch và hoàn tất bàn giao thú nuôi |
| `GET /api/notifications` | `notification-service` | Xem nhật ký thông báo sự kiện AMQP |

---

## Cấu trúc thư mục

```text
PawBridge/
├── HUONG_DAN_CHAY.md
├── BAO_CAO_TIEN_DO_PAWBRIDGE.md
├── frontend/
│   ├── index.html
│   ├── adopt/index.html
│   ├── account/index.html
│   ├── admin/index.html
│   └── src/
└── Microservices/
    ├── pom.xml
    ├── compose.yaml
    ├── api-gateway/
    ├── eureka-server/
    ├── event-contract/
    ├── rescue-service/
    ├── pet-service/
    ├── adoption-service/
    └── notification-service/
```

---

## Định hướng phát triển tiếp theo
- Chuyển từ H2 sang **MySQL** riêng cho từng service và tích hợp **Redis** (caching & rate limiting).
- Bổ sung **Outbox Pattern** cho RabbitMQ và chức năng tải ảnh thực tế lên cloud storage.
