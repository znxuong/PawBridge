# Hướng dẫn chạy PawBridge

Hướng dẫn này dùng PowerShell trên Windows. Backend chạy bằng Docker Compose, frontend chạy bằng Vite.

## 1. Chuẩn bị

- Git để lấy mã nguồn.
- Docker Desktop đang chạy Linux containers và có lệnh `docker compose`.
- Node.js 22.12 trở lên và npm. Docker tự cung cấp môi trường Java 25 cho backend.

Nếu chưa có mã nguồn, chạy:

```powershell
git clone https://github.com/znxuong/PawBridge.git
cd PawBridge
```

## 2. Khởi động backend

Mở terminal ở thư mục gốc dự án:

```powershell
cd Microservices
if (!(Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Trong `.env`, đặt mật khẩu riêng cho RabbitMQ. Để tạo tài khoản quản trị lần đầu, thêm hai dòng sau và thay giá trị ví dụ bằng thông tin của bạn:

```dotenv
AUTH_ADMIN_EMAIL=admin@example.test
AUTH_ADMIN_PASSWORD=REPLACE_WITH_YOUR_OWN_PASSWORD
```

Mật khẩu quản trị cần ít nhất 10 ký tự và tối đa 72 byte. Dùng email chưa đăng ký làm thành viên. Sau khi lưu file:

```powershell
docker compose up --build -d --wait
docker compose ps
Invoke-RestMethod http://localhost:8080/actuator/health
```

Gateway sẵn sàng khi lệnh kiểm tra trả về trạng thái `UP`. Compose chạy cùng Eureka, RabbitMQ và bốn service nghiệp vụ. Cổng backend công khai trên máy là `8080`.

## 3. Khởi động frontend

Mở terminal thứ hai ở thư mục gốc dự án:

```powershell
cd frontend
npm ci
npm run dev
```

| Trang | Địa chỉ |
| --- | --- |
| Trang chủ và báo cứu hộ | [localhost:5173](http://localhost:5173/) |
| Danh sách thú cưng | [localhost:5173/adopt/](http://localhost:5173/adopt/) |
| Đăng ký, đăng nhập và hồ sơ thành viên | [localhost:5173/account/](http://localhost:5173/account/) |
| Đăng nhập quản trị | [localhost:5173/admin/](http://localhost:5173/admin/) |

Mở web qua cổng `5173` để frontend và API dùng chung địa chỉ. Vite chuyển các yêu cầu `/api` đến Gateway trên cổng `8080`.

## 4. Kiểm tra nhanh

1. Vào trang nhận nuôi và kiểm tra danh sách thú cưng đã tải.
2. Đăng ký tài khoản thành viên tại `/account/`. Có thể cập nhật địa chỉ trong **Hồ sơ liên hệ**.
3. Mở một bé đang tìm nhà để kiểm tra thông tin liên hệ tự điền vào form nhận nuôi.
4. Đăng xuất rồi vào `/admin/` bằng tài khoản quản trị đã cấu hình.

Nếu backend báo lỗi, chạy các lệnh sau từ `Microservices/`:

```powershell
docker info
docker compose ps
docker compose logs --tail 100 api-gateway
```

Nếu báo cổng bị chiếm, kiểm tra tiến trình trên cổng `8080` hoặc `5173`, rồi dừng bản PawBridge cũ nếu đang chạy. Nếu mất kết nối Docker Engine, mở Docker Desktop và kiểm tra lại `docker info` trước khi chạy Compose.

## 5. Dừng ứng dụng

Nhấn `Ctrl+C` trong terminal frontend. Trong terminal backend, chạy:

```powershell
docker compose down
```

Lệnh trên giữ dữ liệu trong các volume. Cấu hình admin chỉ dùng để tạo tài khoản lần đầu. Tài khoản và phiên được lưu trong volume `auth-data`. Giữ `Microservices/.env` trên máy vì file này chứa thông tin đăng nhập local.

Để kiểm tra bản build frontend, chạy `npm run build` trong `frontend/`. Để build backend bằng Maven ngoài Docker, dùng JDK 25 và Maven 3.9 trở lên, rồi chạy `mvn -f Microservices/pom.xml clean package` từ thư mục gốc.
