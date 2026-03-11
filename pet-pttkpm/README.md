# Pet Clinic Pro (MySQL)

Hệ thống quản lý phòng khám thú y dùng React + Express + MySQL (Drizzle ORM).

## Tính năng chính

- Quản lý khách hàng, thú cưng, bác sĩ, ca trực
- Đặt lịch khám, quản lý lịch hẹn, hồ sơ khám
- Quản lý kho thuốc/vật tư, cảnh báo sắp hết
- Quản lý hóa đơn, thanh toán, trừ tồn tự động
- Báo cáo doanh thu theo tuần/tháng/năm
- Nhắc lịch tự động qua email/SMS (cấu hình qua `.env`)
- Đăng nhập/đăng xuất, quên mật khẩu

## Công nghệ

- Frontend: React + Vite + TanStack Query
- Backend: Express + TypeScript
- Database: MySQL + Drizzle ORM

## Chạy local

1. Cài dependencies:

```bash
npm install
```

2. Chuẩn bị MySQL:

- Cách 1 (Docker): `docker compose up -d db`
- Cách 2 (MySQL local): tự tạo DB và cập nhật `DATABASE_URL` trong `.env`

3. Tạo file môi trường:

```bash
cp .env.example .env
```

4. Đồng bộ schema và seed dữ liệu mẫu:

```bash
npm run db:setup
```

5. Chạy dự án:

```bash
npm run dev
```

Truy cập:

- Giao diện: `http://localhost:5000`
- API stats: `http://localhost:5000/api/dashboard/stats`

## Tài khoản mẫu

- Email: `admin@petclinic.local`
- Mật khẩu: `123456`

(Các tài khoản seed khác cũng dùng mật khẩu `123456`.)

## Khởi tạo DB bằng file SQL

Nếu cần khởi tạo nhanh một lần bằng script:

```bash
mysql -u root -p < database/petclinic_init.sql
```

## Deploy Docker (app + db)

```bash
docker compose up -d --build
```

## Cấu hình nhắc lịch

- `ENABLE_AUTO_REMINDER=true`
- `REMINDER_WINDOW_MINUTES=1440` (nhắc trước 1 ngày)
- `REMINDER_INTERVAL_SECONDS=60`
- SMTP: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `REMINDER_EMAIL_FROM`
- SMS (Twilio): `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`

## Scripts

- `npm run dev`: chạy môi trường phát triển
- `npm run build`: build frontend + backend
- `npm run start`: chạy bản production từ `dist`
- `npm run check`: kiểm tra TypeScript
- `npm run db:up`: bật container MySQL
- `npm run db:push`: đẩy schema vào DB
- `npm run db:seed`: nạp dữ liệu mẫu
- `npm run db:setup`: `db:push` + `db:seed`
