# PawBridge – Hệ thống Cứu hộ và Nhận nuôi Thú cưng (Microservices)

**PawBridge** là nền tảng web cứu hộ và nhận nuôi thú cưng xây dựng theo kiến trúc **Microservices** (Java 21, Spring Boot 3.3.5, Spring Cloud 2023.0.3) kết hợp giao diện **React 19 + Vite 8 + Tailwind CSS 4**.

Người dùng có thể khám phá các bé thú cưng, lọc theo loài/giống, nộp đơn nhận nuôi và báo ca cứu hộ kèm ghim tọa độ trực tiếp trên bản đồ. Nhân viên trạm quản trị toàn bộ hệ thống (Dashboard biểu đồ, Bản đồ cứu hộ, Thú nuôi, Đội & Ca cứu hộ, Người dùng & Đơn nhận nuôi) ngay trên một địa chỉ duy nhất.

---

## Tính năng chính

### 1. Giao diện người xem (`/` và `/adopt/`)
- **Trang chủ (`/`):** Giới thiệu quy trình nhận nuôi, quy trình cứu hộ, khám phá nhanh 6 loài thú cưng đồng bộ từ `pet-service`, cẩm nang chăm sóc, FAQ và hộp thoại **Báo cứu hộ** có **bản đồ tương tác (Leaflet + OpenStreetMap)** cho phép nhấp ghim vị trí trực tiếp.
- **Trang nhận nuôi (`/adopt/`):**
  - Thanh tìm kiếm nhanh theo tên/giống/tính cách, lọc theo loài, giống và danh sách **Đã lưu (`Saved`)**.
  - Hàng nút lọc nhanh theo từng loài (`Chó`, `Mèo`, `Thỏ`, `Chim`, `Hamster`, `Rùa`) kèm số lượng thực tế.
  - Mở hồ sơ chi tiết từng bé và gửi đơn đăng ký nhận nuôi trực tiếp sang `adoption-service`.
- **Song ngữ `VI | EN`:** Nút chuyển đổi Tiếng Việt ↔ Tiếng Anh ngay trên thanh điều hướng, tự động lưu lựa chọn và đồng bộ trên cả 3 trang.
- **Hiệu ứng Animation mượt mà:** Hiệu ứng trượt xuất hiện khi cuộn trang (Scroll Reveal), stagger card và tôn trọng `prefers-reduced-motion`.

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
    UI["Frontend React/Vite (:5173)\nUnified Proxy (/api/*)"] --> RESCUE["rescue-service (:8081)"]
    UI --> PET["pet-service (:8082)"]
    UI --> ADOPT["adoption-service (:8083)"]
    UI --> NOTIF["notification-service (:8084)"]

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
| `eureka-server` | `8761` | — | Service Discovery, quản lý instance & Heartbeat |
| `rescue-service` | `8081` | H2 (`data/rescue-db`) | Báo cáo cứu hộ, đội cứu hộ, ca cứu hộ & điều trị |
| `pet-service` | `8082` | H2 (`data/pet-db`) | Hồ sơ thú cưng (tự khởi tạo 6 bé mẫu khi DB trống), loài, giống, sức khỏe |
| `adoption-service` | `8083` | H2 (`data/adoption-db`) | Người nhận nuôi, đơn đăng ký, xét duyệt, hợp đồng & bàn giao |
| `notification-service` | `8084` | H2 (`data/notification-db`) | Lắng nghe sự kiện AMQP bất đồng bộ từ RabbitMQ |
| `frontend` (React/Vite) | `5173` | — | Giao diện người xem (`/`, `/adopt/`), quản trị (`/admin/`) & proxy `/api/*` |

---

## Hướng dẫn cài đặt & sử dụng (HDSD)

### Yêu cầu môi trường
- **Java (JDK) 21+**
- **Node.js 22+** (đã kèm `npm`)
- **Maven 3.9+** *(nếu cần build lại file JAR)*
- **Docker Desktop** *(tùy chọn — dùng cho Cách 2 hoặc để chạy RabbitMQ)*

---

### Cách 1: Chạy trọn bộ Frontend + Microservices bằng 1 lệnh (Khuyên dùng trên Windows)

Mở thư mục gốc `PawBridge` và nhấp đúp hoặc chạy trong PowerShell/CMD:

```powershell
# Khởi động toàn bộ Eureka Server + 4 Microservices + Frontend
.\start.bat
```

Sau khi thấy thông báo `[OK]` cho tất cả các service, truy cập **1 địa chỉ duy nhất**:
- **Trang chủ & Báo cứu hộ:** `http://localhost:5173/`
- **Danh sách & Nhận nuôi thú cưng:** `http://localhost:5173/adopt/`
- **Trang Quản trị (Dashboard & Bản đồ):** `http://localhost:5173/admin/`
- **Eureka Dashboard (nội bộ):** `http://localhost:8761/`

Khi dùng xong, tắt sạch toàn bộ tiến trình bằng 1 lệnh:
```powershell
.\stop.bat
```
*(Log chạy của từng service được lưu gọn trong thư mục `.logs/`.)*

---

### Cách 2: Chạy Backend bằng Docker Compose (kèm RabbitMQ)

```powershell
cd Microservices

# 1. Tạo file biến môi trường RabbitMQ từ file mẫu
Copy-Item .env.example .env

# 2. Build và khởi chạy toàn bộ Eureka + 4 Microservices + RabbitMQ
docker compose up --build -d

# 3. Kiểm tra trạng thái healthy
docker compose ps
```

Sau đó mở terminal mới để chạy Frontend:
```powershell
cd frontend
npm ci
npm run dev
```

Truy cập `http://localhost:5173/` (RabbitMQ Management UI tại `http://localhost:15672/`).

---

### Cách 3: Build & chạy thủ công bằng Maven

```powershell
# Build toàn bộ 6 module backend
cd Microservices
mvn clean package -DskipTests

# Chạy từng service JAR (khởi động eureka-server trước)
java -jar eureka-server/target/eureka-server-0.0.1-SNAPSHOT.jar
java -jar pet-service/target/pet-service-0.0.1-SNAPSHOT.jar
java -jar rescue-service/target/rescue-service-0.0.1-SNAPSHOT.jar
java -jar adoption-service/target/adoption-service-0.0.1-SNAPSHOT.jar
java -jar notification-service/target/notification-service-0.0.1-SNAPSHOT.jar
```

> **Mẹo kiểm thử LoadBalancer (nhiều instance `pet-service`):**
> ```powershell
> java -jar pet-service/target/pet-service-0.0.1-SNAPSHOT.jar --SERVER_PORT=8092 --PET_DB_URL=jdbc:h2:file:./data/pet-db-2
> ```
> Sau đó gọi `GET http://localhost:5173/api/adoption-requests/pet-instance` để thấy OpenFeign + Spring Cloud LoadBalancer tự chia tải Round-Robin giữa cổng `8082` và `8092`.

---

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
├── start.bat / start-all.ps1       # Khởi động toàn bộ Backend + Frontend bằng 1 lệnh
├── stop.bat / stop-all.ps1         # Dừng sạch toàn bộ tiến trình
├── BaoCao_TongQuan_PawBridge.docx  # Báo cáo tổng quan hệ thống & lộ trình phát triển
├── frontend/                       # React 19 + Vite 8 + Tailwind CSS 4 + Leaflet Map
│   ├── index.html                  # Trang chủ (/)
│   ├── adopt/index.html            # Trang nhận nuôi (/adopt/)
│   ├── admin/index.html            # Trang quản trị (/admin/)
│   └── src/                        # Components, i18n (VI/EN), RescueMap, Animations
└── Microservices/                  # Multi-module Maven project (Spring Boot 3.3.5)
    ├── pom.xml                     # Parent POM + Spring Cloud 2023.0.3 BOM
    ├── compose.yaml                # Docker Compose (Eureka + 4 Services + RabbitMQ)
    ├── eureka-server/              # Service Discovery (:8761)
    ├── event-contract/             # Shared AMQP event DTO
    ├── rescue-service/             # (:8081) OpenFeign + LoadBalancer
    ├── pet-service/                # (:8082) Auto-seed 6 pets + Health records
    ├── adoption-service/           # (:8083) OpenFeign + LoadBalancer + RabbitMQ Producer
    ├── notification-service/       # (:8084) RabbitMQ Consumer
    └── NHOM5_Lab5.docx             # Báo cáo Lab 5 (Eureka + OpenFeign + LoadBalancer)
```

---

## Định hướng phát triển tiếp theo
- Bổ sung **Spring Cloud Gateway** thay cho proxy dev của Vite khi triển khai production.
- Bổ sung **Auth Service (Spring Security + JWT)** phân quyền Khách / Thành viên / Nhân viên trạm.
- Chuyển từ H2 sang **MySQL** riêng cho từng service và tích hợp **Redis** (caching & rate limiting).
- Bổ sung **Outbox Pattern** cho RabbitMQ và chức năng tải ảnh thực tế lên cloud storage.
