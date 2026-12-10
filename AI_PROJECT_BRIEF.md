# 🤖 AI PROJECT BRIEF — Life Planner RESTful API
> **Mục đích file này:** Đây là tài liệu ngữ cảnh toàn diện dành cho AI. Khi bắt đầu làm việc với dự án này, hãy đọc file này để hiểu toàn bộ kiến trúc, tech stack, cấu trúc code, luồng nghiệp vụ và quy ước coding trước khi thực hiện bất kỳ thay đổi nào.

---

## 1. THÔNG TIN TỔNG QUAN

| Thuộc tính | Giá trị |
|---|---|
| **Tên dự án** | Life Planner RESTful API Server |
| **Mô tả** | Backend + Frontend tích hợp — Ứng dụng quản lý đời sống toàn diện cho sinh viên và người đi làm |
| **Port mặc định** | `3000` (process.env.PORT hoặc 3000) |
| **Entry point** | `server.js` |
| **Ngôn ngữ** | JavaScript (CommonJS — `"type": "commonjs"`) |
| **Node.js** | v18+ |

---

## 2. TECH STACK

### Backend
| Thư viện | Phiên bản | Vai trò |
|---|---|---|
| `express` | ^5.2.1 | Web framework |
| `mongoose` | ^9.10.3 | ODM cho MongoDB |
| `bcryptjs` | ^3.0.3 | Mã hóa mật khẩu (salt rounds = 10) |
| `jsonwebtoken` | ^9.0.3 | Tạo & xác thực JWT (hết hạn 7 ngày) |
| `express-validator` | ^7.3.2 | Validate dữ liệu đầu vào |
| `web-push` | ^3.6.7 | Gửi Web Push Notification (VAPID) |
| `cors` | ^2.8.6 | Cho phép cross-origin requests |
| `dotenv` | ^18.0.5 | Quản lý biến môi trường |
| `swagger-jsdoc` + `swagger-ui-express` | - | API docs (tích hợp sẵn) |

### Dev Dependencies
| Thư viện | Vai trò |
|---|---|
| `nodemon` | Auto-restart server khi dev |
| `concurrently` | Chạy song song server + client + ngrok tunnel |

### Frontend (nằm trong `client/`)
| Công nghệ | Vai trò |
|---|---|
| React 19 + Vite | SPA frontend |
| `vite-plugin-pwa` | Chuyển app thành PWA (Progressive Web App) |
| Service Worker + Workbox | Offline cache, nhận Push Notification |

---

## 3. CẤU TRÚC THƯ MỤC

```
test_backend/
├── server.js                      ← Entry point: khởi Express, mount routers, serve client/dist
├── package.json
├── .env                           ← Biến môi trường (MONGO_URI, JWT_SECRET, VAPID keys)
│
├── Config/
│   ├── db.js                      ← Kết nối MongoDB, gọi seedAdmin()
│   └── seedAdmin.js               ← Tự động tạo tài khoản admin@lifeplanner.com khi khởi server
│
├── Controller/api/                 ← Business logic (12 controllers)
│   ├── authController.js          ← Đăng ký, đăng nhập, profile, đổi mật khẩu
│   ├── suKienController.js        ← Sự kiện lịch (CRUD + lặp ngày/tuần/tháng)
│   ├── monHocController.js        ← Môn học, GPA, bài tập, danh sách gia sư
│   ├── duAnController.js          ← Dự án, công việc, ca làm part-time + lương
│   ├── tapLuyenController.js      ← Giáo án PPL 7 ngày, Share Code, community
│   ├── chatTapLuyenController.js  ← Chat cộng đồng gymmer + reactions
│   ├── banBeController.js         ← Kết bạn, lời mời, unfriend
│   ├── tinNhanRiengController.js  ← Chat 1-1, đếm unread, trigger Web Push
│   ├── chuyenGiaController.js     ← Nộp/hủy hồ sơ gia sư/PT
│   ├── adminController.js         ← KPI, duyệt hồ sơ, ban user, broadcast
│   ├── dashboardController.js     ← Tổng hợp dữ liệu trang chủ
│   └── pushNotificationController.js ← VAPID subscribe, Daily Briefing config
│
├── Middleware/
│   ├── authMiddleware.js          ← Xác thực Bearer JWT + chặn banned 
│   ├── roleMiddleware.js          ← RBAC: checkRole('admin') / checkRole('tutor','pt')
│   └── errorMiddleware.js        ← notFound (404) + errorHandler toàn cục
│
├── Model/                         ← 22 Mongoose Schemas
│   ├── User.js
│   ├── SuKien.js
│   ├── MonHoc.js / LichHoc.js / BaiTap.js / GiaSu.js
│   ├── DuAn.js / CongViec.js / CaLamViec.js
│   ├── KeHoachTapLuyen.js / BuoiTap.js / ChiTietBuoiTap.js
│   ├── BaiTapTheChat.js / LichSuTapLuyen.js / HuanLuyenVien.js
│   ├── BanBe.js / TinNhanRieng.js / TinNhanTapLuyen.js
│   ├── DangKyChuyenGia.js
│   ├── ThongBao.js / PushSubscription.js / MucTieu.js
│   └── (tổng 22 models)
│
├── Router/                        ← 12 Express routers
│   ├── authRouter.js              → /api/auth
│   ├── suKienRouter.js            → /api/su-kien
│   ├── monHocRouter.js            → /api (mon-hoc, bai-tap, gia-su, bao-cao-hoc-tap)
│   ├── duAnRouter.js              → /api (du-an, cong-viec, ca-lam-viec)
│   ├── tapLuyenRouter.js          → /api/tap-luyen
│   ├── chatTapLuyenRouter.js      → /api/chat-tap-luyen
│   ├── banBeRouter.js             → /api/ban-be
│   ├── tinNhanRiengRouter.js      → /api/tin-nhan-rieng
│   ├── chuyenGiaRouter.js         → /api/chuyen-gia
│   ├── adminRouter.js             → /api/admin
│   ├── dashboardRouter.js         → /api (dashboard, thong-bao)
│   └── pushRouter.js              → /api/push
│
├── Utils/
│   ├── pushService.js             ← Hàm sendPushToUser(userId, payload) dùng web-push
│   ├── dailyBriefingScheduler.js  ← setInterval mỗi 60s, gửi tóm tắt lịch buổi sáng
│   └── syncExpertUsers.js         ← Đồng bộ tài khoản gia sư/PT khi server khởi động
│
├── Public/                        ← File tĩnh: avatar, chứng chỉ upload
│
├── client/                        ← React 19 + Vite Frontend
│   ├── src/
│   │   ├── App.jsx                ← Router chính, guard route admin
│   │   ├── main.jsx               ← Entry point React
│   │   ├── context/AuthContext.jsx← State toàn cục: user, token, role
│   │   ├── services/api.js        ← fetch-based instance với baseURL và interceptor token
│   │   ├── services/pushNotificationClient.js ← Logic đăng ký Web Push
│   │   ├── services/notificationService.js ← Browser notification & âm thanh nhắc nhở
│   │   ├── views/                 ← 8 màn hình chính
│   │   │   ├── CalendarView.jsx   ← Xem lịch tháng/tuần/ngày
│   │   │   ├── StudyGpaView.jsx   ← Môn học, GPA, bài tập deadline
│   │   │   ├── ProjectsView.jsx   ← Dự án, công việc, ca part-time
│   │   │   ├── WorkoutView.jsx    ← Giáo án PPL, tập luyện
│   │   │   ├── MessagesView.jsx   ← Chat 1-1 kiểu Messenger
│   │   │   ├── TutorView.jsx      ← Danh sách gia sư/PT
│   │   │   ├── ProfileView.jsx    ← Hồ sơ cá nhân, cài đặt
│   │   │   ├── AdminDashboardView.jsx ← Trang quản trị
│   │   │   └── AdminLoginView.jsx
│   │   └── components/            ← 14 components tái sử dụng
│   │       ├── WorkoutCommunityChat.jsx ← Floating chat cộng đồng
│   │       ├── DangKyChuyenGiaModal.jsx ← Form nộp hồ sơ gia sư/PT
│   │       ├── PwaInstallPrompt.jsx     ← Prompt cài đặt PWA
│   │       ├── NotificationWatcher.jsx  ← Polling thông báo real-time
│   │       └── ...
│   └── public/
│       ├── sw.js                  ← Service Worker: nhận push, điều hướng click
│       └── push-handler.js        ← Xử lý self.addEventListener("push")
│
├── scripts/
│   ├── cleanup_sample_data.js     ← Dọn dẹp dữ liệu mẫu trong DB
│   └── inspect_data.js            ← Kiểm tra dữ liệu trong DB
│
└── life_planner_DB/               ← Backup/export dữ liệu MongoDB local
```

---

## 4. BIẾN MÔI TRƯỜNG (.env)

```env
MONGO_URI=mongodb://localhost:27017/life_planner_DB
# hoặc MongoDB Atlas: mongodb+srv://<user>:<pass>@cluster0.xxxx.mongodb.net/life_planner

JWT_SECRET=life_planner_secret_key_2026

VAPID_PUBLIC_KEY=BPzDQMMjP6YHh_C1jnypACZdF3PqWVb5qlwobOK0dnY-aFieR-g5bfeZpZvHXY6iu7tfV1Xy3znfo7tEsz2Gzwg
VAPID_PRIVATE_KEY=sjRrETYsNAw928TrHvCsIYAvCxZokevwxojeMu2DPOE
VAPID_EMAIL=mailto:support@lifeplanner.com  // ✅ VAPID_EMAIL luôn bắt đầu bằng "mailto:" để tương thích Chrome Android & Apple Safari iOS

# Tùy chọn — tài khoản admin mặc định
ADMIN_DEFAULT_EMAIL=admin@lifeplanner.com
ADMIN_DEFAULT_PASSWORD=admin123456

PORT=3000
```

---

## 5. NPM SCRIPTS

```bash
npm run dev       # Chạy đồng thời: nodemon server + Vite client + ngrok tunnel
npm run server    # Chỉ chạy backend (nodemon server.js)
npm run client    # Chỉ chạy frontend (Vite dev)
npm start         # Production: node server.js (client phải đã build)
npm run build     # Build React client vào client/dist/
npm run prod      # Build + Start (dùng khi deploy)
```

> **Ngrok tunnel:** `npm run tunnel` → dùng URL cố định `spent-problem-relocate.ngrok-free.dev` để test Web Push trên điện thoại thật (HTTPS bắt buộc cho Service Worker).

---

## 6. LUỒNG REQUEST (Request Lifecycle)

```
Client (React / Postman)
    │
    │  Header: "Authorization: Bearer <token>"
    ▼
server.js
    │  cors() (allowed origins: https://life-planner-lemon.vercel.app, http://localhost:5173, http://localhost:5000, http://localhost:3000) → express.json({limit:"25mb"}) → express.urlencoded()
    ▼
authMiddleware.js         ← XÁC THỰC: giải mã JWT, tìm user DB, chặn "banned"
    ▼
roleMiddleware.js          ← PHÂN QUYỀN: checkRole('admin') / checkRole('tutor','pt')  [chỉ khi cần]
    ▼
Router → Controller
    │  Validate input → Business logic → Gọi Mongoose Model
    ▼
MongoDB ←→ Mongoose Model
    ▼
JSON Response (200/201/400/401/403/404/500)
```

---

## 7. DATABASE SCHEMA (22 Models)

### 7.1 User Schema (Model/User.js)
```js
{
  name: String (required),
  email: String (required, unique, lowercase),
  password: String (bcrypt hash),
  avatar: String (null),
  theme_mode: enum["light","dark","system"] default "system",
  language: String default "vi",
  notify_events: Boolean default true,
  notify_deadlines: Boolean default true,
  notify_workouts: Boolean default true,
  notify_sound: Boolean default true,
  notify_lead_time: Number default 15,           // phút nhắc trước
  daily_briefing_enabled: Boolean default false,
  daily_briefing_time: String default "07:00",   // HH:mm
  daily_briefing_last_sent: String default null, // YYYY-MM-DD
  workout_default_initialized: Boolean default false,
  role: enum["user","tutor","gia_su","pt","admin"] default "user",
  status: enum["active","banned"] default "active",
  phone: String,
  bio: String,
  is_expert_verified: Boolean default false,
  timestamps: true
}
```

### 7.2 Quan hệ giữa các Models
```
[User]
  ├── 1:N → [SuKien]             (Hub lịch trình trung tâm)
  ├── 1:N → [MonHoc]
  │           ├── 1:N → [LichHoc]
  │           └── 1:N → [BaiTap]  (auto tạo SuKien loại "deadline")
  ├── 1:N → [DuAn]
  │           ├── 1:N → [CongViec]
  │           └── 1:N → [CaLamViec] (auto tạo SuKien loại "cong-viec")
  ├── 1:N → [KeHoachTapLuyen]
  │           └── 1:N → [BuoiTap]
  │                       └── 1:N → [ChiTietBuoiTap] → ref [BaiTapTheChat]
  ├── 1:N → [LichSuTapLuyen]
  ├── 1:N → [DangKyChuyenGia]    (đơn xin làm gia sư/PT)
  ├── 1:1 → [GiaSu] / [HuanLuyenVien]  (hồ sơ công khai sau khi duyệt)
  ├── N:N → [BanBe]
  ├── 1:N → [TinNhanRieng]
  ├── 1:N → [TinNhanTapLuyen]    (chat cộng đồng + reactions)
  ├── 1:N → [PushSubscription]
  ├── 1:N → [ThongBao]
  └── 1:N → [MucTieu]
```

### 7.3 SuKien (Calendar Hub)
Bảng **trung tâm** — tất cả loại lịch trình đều ghi vào đây:
- `loai_su_kien`: `"hoc-tap"` | `"tap-luyen"` | `"deadline"` | `"cong-viec"` | `"ca-nhan"`
- `quy_tac_lap`: `"once"` | `"daily"` | `"weekly"` | `"monthly"` | `"yearly"`
- `nhom_lap_id`: string dùng để nhóm chuỗi sự kiện lặp (VD: `"monhoc_<id>"`, `"repeat_<timestamp>_<random>"`)
- `is_deleted`: Boolean (soft delete)
- Frontend chỉ cần gọi **1 API** `GET /api/su-kien` để hiển thị toàn bộ Calendar

---

## 8. TOÀN BỘ API ENDPOINTS

### 8.1 Auth — `/api/auth`
| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Đăng ký (bcrypt + JWT) |
| POST | `/api/auth/login` | Public | Đăng nhập |
| POST | `/api/auth/admin-login` | Public | Đăng nhập riêng cho admin |
| GET | `/api/auth/me` | User | Lấy thông tin cá nhân |
| PUT | `/api/auth/me` | User | Cập nhật profile, theme, cài đặt thông báo |
| PUT | `/api/auth/me/password` | User | Đổi mật khẩu (verify mật khẩu cũ) |
| POST | `/api/auth/forgot-password` | Public | Quên mật khẩu: gửi link reset qua email (Google Apps Script Web App qua fetch, token 1 giờ) |
| POST | `/api/auth/reset-password` | Public | Đặt lại mật khẩu bằng token (bcrypt hash, xóa token sau khi dùng) |

### 8.2 Sự kiện — `/api/su-kien`
| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| GET | `/api/su-kien` | User | Lấy sự kiện (filter: start_date, end_date, loai_su_kien) |
| POST | `/api/su-kien` | User | Tạo sự kiện (hỗ trợ quy tắc lặp: once, daily, weekly, monthly, yearly cùng cấu hình số lần lặp linh hoạt `so_lan_lap`, safe-clamp ngày cuối tháng và năm nhuận) |
| PUT | `/api/su-kien/:id` | User | Sửa sự kiện: `update_mode=single` (tách riêng thành sự kiện độc lập) hoặc `update_mode=all` (tính timeShift dịch chuyển cả chuỗi lặp hoặc tái tạo chuỗi khi đổi quy tắc) |
| DELETE | `/api/su-kien/:id` | User | Xóa soft (delete_mode: "single" xóa 1 buổi hoặc "all" xóa cả chuỗi) |

### 8.3 Học tập — `/api`
| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| GET | `/api/mon-hoc` | User | Danh sách môn học |
| POST | `/api/mon-hoc` | User | Tạo môn học → **auto sinh lịch học vào SuKien** |
| PUT | `/api/mon-hoc/:id` | User | Cập nhật môn học |
| DELETE | `/api/mon-hoc/:id` | User | Xóa + dọn SuKien liên quan |
| GET | `/api/bao-cao-hoc-tap` | User | **Tính GPA hệ 4 & hệ 10, xếp loại học lực** |
| GET | `/api/bai-tap` | User | Danh sách bài tập |
| POST | `/api/bai-tap` | User | Tạo bài tập → **auto tạo SuKien loại "deadline"** |
| PUT | `/api/bai-tap/:id` | User | Cập nhật (trạng thái + deadline) + sync SuKien |
| DELETE | `/api/bai-tap/:id` | User | Xóa + xóa SuKien deadline |
| GET | `/api/gia-su` | Public | Danh sách gia sư (filter: tên, môn, giá, rating) |

### 8.4 Dự án & Part-time — `/api`
| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| GET/POST | `/api/du-an` | User | Danh sách / Tạo dự án |
| PUT/DELETE | `/api/du-an/:id` | User | Sửa (re-tính lương ca) / Xóa cascade (không đồng bộ tự động vào Lịch) |
| GET/POST | `/api/cong-viec` | User | Công việc (tasks) |
| PUT/DELETE | `/api/cong-viec/:id` | User | Cập nhật status / Xóa |
| GET | `/api/ca-lam-viec` | User | Ca làm việc + tổng lương dự kiến |
| POST | `/api/ca-lam-viec` | User | Tạo ca → **auto tính lương + sync SuKien** |
| POST | `/api/ca-lam-viec/bulk` | User | **Tạo hàng loạt ca theo tuần/tháng** |
| PUT/DELETE | `/api/ca-lam-viec/:id` | User | Sửa / Xóa + dọn SuKien |

### 8.5 Tập luyện — `/api/tap-luyen`
| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| GET | `/api/tap-luyen/schedule` | User | Lịch 7 ngày giáo án đang active |
| POST | `/api/tap-luyen/hoan-thanh` | User | Lưu lịch sử hoàn thành buổi tập |
| GET | `/api/tap-luyen/report` | User | Thống kê: số buổi, streak, phân bổ cơ bắp |
| GET/POST | `/api/tap-luyen/plans` | User | Danh sách / Tạo kế hoạch tập |
| PUT/DELETE | `/api/tap-luyen/plans/:id` | User | Sửa / Xóa kế hoạch |
| PATCH | `/api/tap-luyen/plans/:id/activate` | User | Kích hoạt giáo án |
| POST | `/api/tap-luyen/plans/:id/dong-bo-lich` | User | Sync buổi tập vào Calendar |
| POST | `/api/tap-luyen/plans/:id/share-code` | User | **Sinh Share Code (VD: PLAN-K8J2Q9)** |
| GET | `/api/tap-luyen/community/preview/:code` | User | Xem trước giáo án từ share code |
| POST | `/api/tap-luyen/community/import` | User | **Clone giáo án về tài khoản** |
| GET | `/api/tap-luyen/community/explore` | User | Khám phá giáo án cộng đồng |
| POST | `/api/tap-luyen/community/:id/like` | User | Like/unlike giáo án |
| PUT | `/api/tap-luyen/buoi-tap/:id` | User | Sửa buổi tập / đánh dấu nghỉ |
| POST | `/api/tap-luyen/buoi-tap/:id/exercises` | User | Thêm bài tập vào buổi |
| PUT/DELETE | `/api/tap-luyen/chi-tiet/:id` | User | Sửa / Xóa bài tập trong buổi |
| GET | `/api/tap-luyen/exercises` | User | Danh mục bài tập thể chất chuẩn |

### 8.6 Chat Cộng đồng — `/api/chat-tap-luyen`
| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| GET | `/api/chat-tap-luyen` | User | 60 tin nhắn mới nhất |
| POST | `/api/chat-tap-luyen` | User | Gửi tin nhắn |
| POST | `/api/chat-tap-luyen/:id/react` | User | Reaction emoji (toggle) |
| DELETE | `/api/chat-tap-luyen/:id` | User | Xóa tin của mình |

### 8.7 Bạn bè — `/api/ban-be`
| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| GET | `/api/ban-be` | User | Danh sách bạn bè (accepted) |
| GET | `/api/ban-be/loi-moi` | User | Lời mời đến & đi |
| GET | `/api/ban-be/tim-kiem` | User | Tìm kiếm user |
| POST | `/api/ban-be/loi-moi` | User | Gửi lời mời kết bạn |
| PATCH | `/api/ban-be/loi-moi/:id/chap-nhan` | User | Chấp nhận lời mời |
| DELETE | `/api/ban-be/loi-moi/:id` | User | Từ chối / Hủy lời mời |
| DELETE | `/api/ban-be/:friendUserId` | User | Unfriend |

### 8.8 Tin nhắn 1-1 — `/api/tin-nhan-rieng`
| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| GET | `/api/tin-nhan-rieng/hoi-thoai` | User | Danh sách hội thoại + unread count |
| GET | `/api/tin-nhan-rieng/chua-doc/count` | User | Tổng tin chưa đọc |
| GET | `/api/tin-nhan-rieng/user/:partnerId` | User | Lịch sử chat + tự động đánh dấu đã đọc |
| POST | `/api/tin-nhan-rieng` | User | Gửi tin → **trigger Web Push tới người nhận** |
| DELETE | `/api/tin-nhan-rieng/:id` | User | Xóa tin nhắn của mình |

### 8.9 Chuyên gia — `/api/chuyen-gia`
| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| POST | `/api/chuyen-gia/dang-ky` | User | Nộp hồ sơ gia sư/PT |
| GET | `/api/chuyen-gia/trang-thai-ho-so` | User | Xem trạng thái hồ sơ (pending/approved/rejected) |
| DELETE | `/api/chuyen-gia/huy-ho-so/:id` | User | Hủy hồ sơ pending |
| GET | `/api/chuyen-gia/pt` | Public | Danh sách PT công khai đã thẩm định |

### 8.10 Admin — `/api/admin` *(yêu cầu role: admin)*
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/admin/thong-ke` | KPI toàn hệ thống (users, gia sư, biểu đồ 7 ngày) |
| GET | `/api/admin/ho-so` | Hồ sơ chuyên gia cần duyệt |
| POST | `/api/admin/duyet-ho-so/:id` | **Duyệt → auto đổi role + tạo profile công khai + push thông báo** |
| POST | `/api/admin/tu-choi-ho-so/:id` | Từ chối hồ sơ kèm lý do |
| GET | `/api/admin/users` | Danh sách users (search, phân trang, filter role) |
| PUT | `/api/admin/users/:id` | Đổi role / Khóa-Mở tài khoản |
| POST | `/api/admin/notifications/broadcast` | Broadcast thông báo (all/students/tutors/pts/single) |
| GET | `/api/admin/notifications/history` | Lịch sử broadcast |
| POST | `/api/admin/users/:id/reset-password` | Cấp lại mật khẩu cho bất kỳ user (admin nhập raw password, min 6 ký tự) |

### 8.11 Dashboard & Thông báo — `/api`
| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| GET | `/api/dashboard` | User | Tổng hợp trang chủ: sự kiện hôm nay, deadline, mục tiêu |
| GET | `/api/thong-bao` | User | Danh sách thông báo nội bộ |
| PATCH | `/api/thong-bao/:id/read` | User | Đánh dấu đã đọc |
| PATCH | `/api/thong-bao/read-all` | User | Đánh dấu tất cả đã đọc |
| DELETE | `/api/thong-bao/:id` | User | Xóa thông báo |

### 8.12 Web Push & Daily Briefing — `/api/push`
| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| GET | `/api/push/public-key` | Public | Lấy VAPID Public Key |
| POST | `/api/push/subscribe` | User | Đăng ký nhận push (lưu endpoint + auth keys) |
| POST | `/api/push/unsubscribe` | User | Hủy đăng ký push |
| POST | `/api/push/test` | User | Gửi test push tới thiết bị |
| GET | `/api/push/daily-briefing` | User | Lấy cài đặt Daily Briefing |
| PUT | `/api/push/daily-briefing` | User | Cập nhật giờ nhận Daily Briefing |
| POST | `/api/push/daily-briefing/test` | User | Test gửi tóm tắt lịch hôm nay |

---

## 9. LUỒNG NGHIỆP VỤ ĐẶC THÙ

### 9.1 Calendar Hub Auto-Sync
Bảng `SuKien` là **Hub trung tâm** — tất cả module đều ghi vào đây:
- Tạo **Môn học** → sinh hàng loạt `SuKien` loại `"hoc-tap"` với `nhom_lap_id: "monhoc_<id>"`
- Tạo **Bài tập** → sinh 1 `SuKien` loại `"deadline"` với `bai_tap_id`
- Tạo **Ca làm việc** → tính lương tự động + sinh `SuKien` loại `"cong-viec"`
- Tạo/Sửa **Dự án** → KHÔNG tự động tạo SuKien (chỉ lưu `ngay_bat_dau`, `ngay_ket_thuc`; sự kiện trên Lịch chỉ tạo khi setup ca làm hoặc đặt giờ Task)
- Frontend chỉ cần **1 call** `GET /api/su-kien` để render toàn bộ Calendar

#### Cơ chế Quy tắc Lặp (Recurrence Rules) trong SuKien:
- **Tách bạch Thời gian trong ngày & Giới hạn chuỗi ngày lặp trên UI:**
  - **Khóa cố định Ngày bắt đầu:** Không cho người dùng sửa Ngày bắt đầu (`ngay_bat_dau`). Ngày bắt đầu được hệ thống tự động khóa và neo cứng theo đúng ngày người dùng đã click chọn trên giao diện lịch.
  - **Chỉ cho phép setup Ngày kết thúc:** Người dùng có toàn quyền thiết lập Ngày kết thúc (`ngay_ket_thuc`).
    + Khi chọn quy tắc lặp (`daily`, `weekly`, `monthly`, `yearly`), hệ thống hiện ô nhập số chu kỳ lặp (`Số ngày`, `Số tuần`, `Số tháng`, `Số năm`) và tự động tính ra Ngày kết thúc tương ứng.
    + Người dùng có thể tự do bấm chọn/thay đổi Ngày kết thúc trực tiếp trên ô chọn ngày (`type="date"`). Hệ thống sẽ tự động cập nhật số chu kỳ lặp tương ứng.
  - **Thời gian bắt đầu & Thời gian kết thúc của sự kiện trong ngày:**
    + Sử dụng các trường chọn giờ (`type="time"`) riêng biệt: **Giờ bắt đầu** (`gio_bat_dau`) và **Giờ kết thúc** (`gio_ket_thuc`) thể hiện khung giờ sự kiện diễn ra trong ngày (ví dụ: `09:00 - 10:30`), chứ KHÔNG PHẢI là ngày bắt đầu và ngày kết thúc của cả chuỗi lặp.
    + Với loại sự kiện `deadline`, hiển thị **Giờ hạn chót Deadline** (`type="time"`).
- **Phát hiện và Cảnh báo Trùng lịch Thời gian thực (Schedule Conflict Detection):**
  - Trong quá trình người dùng thiết lập lịch (chọn giờ, chọn ngày, đổi quy tắc lặp), hệ thống tự động tính toán toàn bộ các buổi dự kiến sinh ra và đối chiếu theo thời gian thực (`useMemo`) với danh sách sự kiện hiện có của người dùng.
  - **Cảnh báo trực quan trong Modal:** Nếu phát hiện khung giờ bị trùng lấn (`session.start < evtEnd && session.end > evtStart`), giao diện lập tức hiển thị huy hiệu `⚠️ Trùng giờ` cạnh trường nhập thời gian và một banner cảnh báo màu vàng nổi bật liệt kê chi tiết các sự kiện bị trùng (tên sự kiện, ngày tháng, khung giờ trùng lặp).
  - **Xác nhận khi Lưu:** Khi người dùng bấm Tạo/Lưu sự kiện, nếu có xung đột trùng lịch, hệ thống sẽ bật hộp thoại xác nhận chi tiết để người dùng có thể chọn quay lại điều chỉnh giờ hoặc tiếp tục lưu nếu có chủ đích.
- **Tạo sự kiện lặp (`createSuKien`):**
  - Hỗ trợ 5 quy tắc: `once`, `daily`, `weekly`, `monthly`, `yearly`.
  - Nhận tham số `ngay_ket_thuc_lap` làm mốc cutoff chuỗi lặp, trong khi `thoi_gian_bat_dau` và `thoi_gian_ket_thuc` xác định khung giờ chuẩn xác trong ngày (`sessionDurationMs = endDate - startDate`). Mỗi sự kiện sinh ra trong DB đều có thời gian bắt đầu và kết thúc nằm gọn trong ngày đó.
  - Nhận tham số `so_lan_lap` từ client để linh hoạt giới hạn vòng lặp `maxIterations` theo đúng mong muốn của người dùng.
  - Thuật toán **Safe Clamping**:
    + Hàng tháng (`monthly`): Tự động lấy `Math.min(origDate, lastDayOfTargetMonth)` để tránh tràn ngày cuối tháng sang tháng sau (ví dụ ngày 31/01 lặp sang tháng 2 sẽ rơi chuẩn xác vào ngày 28/02).
    + Hàng năm (`yearly`): Tự động bảo vệ năm nhuận (ngày 29/02 ở năm thường sẽ rơi an toàn vào ngày 28/02).
- **Cập nhật chuỗi lặp (`updateSuKien`):**
  - **Mở quyền chỉnh sửa Quy tắc lặp & Số chu kỳ khi Edit:** Cho phép người dùng chỉnh sửa trực tiếp dropdown `Quy tắc lặp lại`, số chu kỳ lặp và ngày kết thúc ngay tại modal Chỉnh sửa sự kiện.
  - **Khi chọn `update_mode === "all"`:** 
    + Nếu đổi quy tắc lặp thành `once`: Hủy chuỗi lặp, xóa mềm các buổi khác và giữ lại sự kiện hiện tại làm sự kiện đơn lẻ.
    + Nếu đổi sang quy tắc lặp khác (ví dụ: `weekly` sang `daily` hoặc `yearly`): Xóa mềm chuỗi cũ và tự động tái tạo chuỗi sự kiện mới theo chu kỳ và số lần lặp vừa cấu hình.
    + Nếu giữ nguyên quy tắc lặp: Tính độ lệch thời gian `timeShift = newStartMs - oldStartMs` và `newDuration = newEndMs - newStartMs`, sau đó cập nhật bulk cho tất cả sự kiện trong chuỗi (`nhom_lap_id`) cả thông tin nội dung lẫn dịch chuyển ngày giờ chính xác.
  - **Khi chọn `update_mode === "single"`:** Tách riêng sự kiện đó ra khỏi nhóm lặp cũ (`nhom_lap_id = null`), cập nhật theo quy tắc lặp mới được chọn, đảm bảo sự kiện độc lập không bị ghi đè hay xóa nhầm bởi các thao tác sửa/xóa cả chuỗi sau này.
  - **Chuyển từ đơn lẻ thành chuỗi lặp:** Tự động gán `nhom_lap_id` mới và sinh các sự kiện tiếp theo tương ứng.
- **Xóa sự kiện lặp (`deleteSuKien`):**
  - Hỗ trợ `delete_mode = "single"` (chỉ soft delete 1 buổi) hoặc `delete_mode = "all"` (soft delete toàn bộ `nhom_lap_id`).

### 9.2 Luồng Thẩm định Chuyên gia (Gia sư / PT)
```
User POST /api/chuyen-gia/dang-ky  →  DangKyChuyenGia {trang_thai: "pending"}
           ↓
Admin GET /api/admin/ho-so  →  Xem xét hồ sơ bằng cấp
           ↓
Admin POST /api/admin/duyet-ho-so/:id
    → DangKyChuyenGia.trang_thai = "approved"
    → User.role = "tutor" | "pt"
    → User.is_expert_verified = true
    → Tạo GiaSu {} hoặc HuanLuyenVien {} (hồ sơ công khai)
    → Tạo ThongBao (nội bộ)
    → sendPushToUser() (Web Push ra màn hình khóa điện thoại)
```

### 9.3 Chat: HTTP Short-Polling (không dùng WebSocket)
- **Lý do:** Ổn định hơn trên cloud free tier (Render, Vercel serverless ngắt WS sau 30-60s)
- Chat 1-1: Client poll `GET /api/tin-nhan-rieng/user/:id` mỗi **3.0 giây**
- Chat Cộng đồng: Client poll `GET /api/chat-tap-luyen` mỗi **3.5 giây** (chỉ khi cửa sổ đang mở)
- **Định hướng tương lai:** Nâng cấp lên Socket.IO (< 50ms latency, typing indicator)

### 9.4 Daily Briefing Scheduler
```js
// Utils/dailyBriefingScheduler.js
setInterval(async () => {
  const nowVN = getCurrentTimeVN(); // múi giờ Asia/Ho_Chi_Minh
  const users = await User.find({
    daily_briefing_enabled: true,
    daily_briefing_time: nowVN,        // "HH:mm"
    daily_briefing_last_sent: { $ne: todayStr }  // chống gửi 2 lần
  });
  // Quét SuKien trong ngày → format thông điệp → sendPushToUser()
  // Ghi daily_briefing_last_sent = todayStr
}, 60_000); // mỗi 60 giây
```

> **Logs chẩn đoán (2026):** Mỗi chu kỳ quét in `[Reminder Scan] 🕛 giờ VN` + `[Scheduler] 👤 ...` + `[PushService] 🚀 ...`; lỗi gửi in `statusCode/body/message`. Dùng log này để debug trên Render tab Logs.

> **Sửa lỗi Web Push Reminder (11/2026):**
> 1. **Nguyên nhân chính:** `dailyBriefingScheduler.js` dùng `ev.user_id` (MongoDB ObjectId) làm key Map, nhưng `userMap` dùng key `u._id.toString()` (String) → `userMap.get(userId)` trả về `undefined` → mọi sự kiện bị bỏ qua (`if (!user) continue`). Đã sửa bằng cách ép `ev.user_id.toString()` khi gom nhóm và truy xuất.
> 2. **Grace period 5 phút:** Truy vấn DB đổi từ `thoi_gian_bat_dau: { $gt: now }` sang `{ $gt: graceStart, $lte: now + 24h }` để bắt sự kiện nếu scheduler chạy trễ. Filter `diffMinutes > -5` (catch-up) thay vì `> -1`.
> 3. **`thoi_gian_nhac_truoc = 0`:** Đổi `event.thoi_gian_nhac_truoc || ...` thành `event.thoi_gian_nhac_truoc ?? ...` để không bị bỏ qua giá trị 0.
> 4. **Chống double send:** Dùng `SuKien.findOneAndUpdate({ _id, push_reminded: false }, { $set: { push_reminded: true } })` atomic claim trước khi gửi. Nếu gửi thất bại, hoàn tác `push_reminded = false`.
> 5. **pushService.js:** Xóa VAPID keys hardcode (chỉ đọc từ env), không log hardcode `statusCode: 201`, không xóa subscription khi lỗi 403 (chỉ xóa 410/404).

> **Lưu ý iOS/Android khi tắt đa nhiệm (kill app):**
> - iOS Safari: PWA phải được **"Add to Home Screen"**, người dùng bật quyền Notification, và chỉ hoạt động trên iOS 16.4+. Nếu chỉ mở Safari thường hoặc tắt app từ switcher, Service Worker có thể không đánh thức.
> - Android Chrome: Service Worker vẫn nhận push trong nền, nhưng nếu tắt hẳn trình duyệt hoặc tắt thông báo hệ thống cho Chrome, push sẽ bị chặn.
> - `push-handler.js` dùng `requireInteraction: true` để giữ thông báo trên màn hình khóa và luôn gọi `showNotification` trong `event.waitUntil` (không kiểm tra tab mở/đóng).
> - `sw.js` nạp `push-handler.js` qua `importScripts` với query `?v=` để cache-bust; nếu file không nạp được, SW sẽ dùng **fallback handler** tối giản để đảm bảo `showNotification` vẫn được gọi.
> - Lỗi `ReferenceError: currentApplicationServerKey` (biến chưa khai báo) trong `pushNotificationClient.js` đã được sửa thành `applicationServerKey` để tránh crash khi đăng ký lại subscription trên iOS/Android.

### 9.5 PWA Web Push (VAPID)
```
Trình duyệt xin quyền Notification
    → navigator.serviceWorker.register('sw.js')
    → pushManager.subscribe({ applicationServerKey: VAPID_PUBLIC_KEY })
    → POST /api/push/subscribe  (lưu {endpoint, keys.p256dh, keys.auth})
    
Khi cần gửi thông báo:
    → Utils/pushService.js: webpush.sendNotification(subscription, payload)
    → Service Worker (sw.js): self.addEventListener("push") → showNotification()
    → Người dùng click thông báo → notificationclick → mở đúng trang đích

- Nếu VAPID Public Key thay đổi, frontend `subscribeToPushNotifications()` phải unsubscribe subscription cũ (so sánh `applicationServerKey`) rồi subscribe lại.
- Nếu `web-push` trả lỗi `403/410/404`, backend tự động xóa subscription khỏi `PushSubscription`.
```

### 9.6 Workout Share Code
```
User A: POST /api/tap-luyen/plans/:id/share-code  →  { share_code: "PLAN-K8J2Q9" }
User B: GET  /api/tap-luyen/community/preview/PLAN-K8J2Q9  →  xem trước
User B: POST /api/tap-luyen/community/import  →  clone toàn bộ KeHoachTapLuyen + BuoiTap + ChiTietBuoiTap
```

---

## 10. BẢO MẬT & PHÂN QUYỀN

### 10.1 RBAC — 4 Vai trò
| Role | Quyền |
|---|---|
| `user` | Toàn bộ tính năng cá nhân: lịch, GPA, dự án, tập gym, chat, kết bạn, nộp hồ sơ chuyên gia |
| `tutor` | = `user` + huy hiệu 🎓 Gia sư Xác thực + hiển thị trong danh bạ gia sư |
| `pt` | = `user` + huy hiệu 🏋️ HLV PT Xác thực + hiển thị trong danh bạ PT |
| `admin` | Toàn quyền hệ thống: KPI, duyệt hồ sơ, ban user, broadcast, xem full data user |

### 10.2 Xử lý tài khoản Banned
- `authMiddleware` → trả `403 Forbidden` với mọi request
- Toàn bộ hồ sơ, tin nhắn, giáo án, kết quả tìm kiếm của user bị banned bị **ẩn** khỏi hệ thống
- Chỉ Admin có thể xem full data qua `GET /api/admin/users/:id/full-data`

### 10.3 Mã hóa & Token
- Mật khẩu: `bcrypt.hash(password, 10)` — không bao giờ lưu plaintext
- JWT: `{ id: userId }`, ký bằng `JWT_SECRET`, hết hạn `7d`
- Response luôn dùng `.select("-password")` khi trả User object

### 10.4 Global Error Handler (Middleware/errorMiddleware.js)
| Lỗi | HTTP Status |
|---|---|
| Route không tồn tại | 404 Not Found |
| Mongoose CastError (sai ObjectId) | 400 Bad Request |
| Mongoose ValidationError | 400 Bad Request + chi tiết từng trường |
| TokenExpiredError / JsonWebTokenError | 401 Unauthorized |
| Lỗi không xác định | 500 Internal Server Error |

---

## 11. FRONTEND ARCHITECTURE

### Cấu trúc màn hình (client/src/views/)
| View | Route / Hash | Mô tả |
|---|---|---|
| `CalendarView` | `#calendar` | Lịch tháng/tuần/ngày — gọi `/api/su-kien` |
| `StudyGpaView` | `#study` | Môn học, GPA, bài tập deadline |
| `ProjectsView` | `#projects` | Dự án, công việc, ca part-time — top bar gọn (tiêu đề `Dự án & Việc làm` + nút `+ Dự án` dạng pill); thẻ dự án theme-aware (sử dụng CSS vars `var(--card-bg)`, `var(--border-color)`, `var(--neu-card-shadow)`: nền trắng trong Light mode, tối trong Dark mode); nội dung badge/ngày bắt đầu tối ưu cho cả 2 chế độ; nút Sửa/Xóa 28×28px tròn, dùng `background: transparent` thay vì `rgba(255,255,255,0.1)` (gỡ bỏ hiệu ứng ánh sáng trắng lỗi); giữ logic state/API hiện có |
| `WorkoutView` | `#workout` | Giáo án PPL, tập luyện, share code |
| `MessagesView` | `#messages` | Chat 1-1 kiểu Messenger (2 cột) |
| `TutorView` | `#tutors` | Danh sách gia sư/PT công khai |
| `ProfileView` | `#profile` | Hồ sơ, cài đặt, đăng ký chuyên gia |
| `AdminDashboardView` | `#admin` | Trang quản trị (chỉ role admin) |

### State Management
- `AuthContext.jsx` — Context API: lưu `user`, `token`, hàm `login()`, `logout()`
- `localStorage` — lưu JWT token giữa các lần reload
- `api.js` (fetch-based) — instance với `baseURL` và `Authorization` header tự động

### Smart Auto-Scroll (MessagesView)
- Chỉ tự cuộn xuống đáy khi `isNearBottom === true`
- Giữ nguyên vị trí khi user đang cuộn lên xem tin cũ

### WorkoutCommunityChat
- Floating popup, có thể mở ở mọi màn hình
- Poll mỗi 3.5s **chỉ khi popup đang mở** (`isOpen === true`) → `clearInterval` khi đóng

---

## 12. KHỞI ĐỘNG DỰ ÁN

### Lần đầu cài đặt
```bash
# 1. Backend
npm install

# 2. Frontend
cd client && npm install && cd ..

# 3. Tạo file .env (xem mục 4 ở trên)

# 4. Chạy development (server + client + ngrok tunnel)
npm run dev
```

### Yêu cầu hệ thống
- MongoDB đang chạy local (port 27017) **hoặc** có MongoDB Atlas connection string
- Node.js v18+
- (Optional) ngrok CLI để tunnel HTTPS cho Web Push test trên điện thoại

### Tài khoản Admin mặc định (tự tạo khi server khởi động)
```
Email:    admin@lifeplanner.com
Password: admin123456
```
> Đăng nhập admin **chỉ** qua `POST /api/auth/admin-login` hoặc trang riêng `http://localhost:5000/quangdeptrai` (màn hình `AdminLoginView`). Đường dẫn bí mật lấy từ env: `ADMIN_PATH` (backend, đặt trong `.env` gốc) và `VITE_ADMIN_PATH` (frontend, **bắt buộc đặt trong `client/.env`** vì Vite chỉ đọc `.env` tại thư mục `client/`). Màn hình đăng nhập người dùng (`AuthModal`) **đã bỏ nút chuyển cổng Admin** để ngăn user thông thường bấm nhầm. **Lưu ý:** sau khi đổi `VITE_ADMIN_PATH` phải chạy lại `npm run build` trong `client/` để Vite nhúng biến mới vào bundle.

---

## 13. TRIỂN KHAI (DEPLOYMENT)

### Render.com (Miễn phí)
```
Build Command: npm install && npm run build
Start Command: node server.js
Environment Variables: MONGO_URI, JWT_SECRET, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_EMAIL
```
- Sau khi deploy: Setup cron-job ping `/` mỗi 10 phút (cron-job.org) để tránh sleep mode
- HTTPS tự động được cấp bởi Render → PWA và Web Push hoạt động bình thường
### Vercel (Miễn phí)
- Triển khai frontend PWA/React lên **Vercel** (miễn phí, CDN toàn cầu, HTTPS tự động).
- Cấu hình: Root Directory = `client`, Build Command = `npm install && npm run build`, Output Directory = `dist`.
- Thiết lập biến môi trường: `VITE_API_BASE_URL=https://<backend-render-url>.onrender.com/api`.
- File `client/vercel.json` đã tạo sẵn (SPA rewrites → `/index.html`).
- Kích hoạt HTTPS và Domain tùy chỉnh.

### Phát triển local
- `npm run dev` — chạy backend (localhost:5000) + frontend (localhost:5173, Vite proxy `/api` → `localhost:5000`).
- `npm run dev:full` — thêm ngrok tunnel, chỉ dùng khi test Web Push trên thiết bị di động.

### VPS (Production)
```bash
# PM2 + Nginx reverse proxy
pm2 start server.js --name lifeplanner --cluster max
pm2 startup && pm2 save
```

---

## 14. QUY ƯỚC CODE

- **Ngôn ngữ:** CommonJS (`require` / `module.exports`), không dùng ES Modules
- **Async:** `async/await` với `try/catch` trong tất cả controllers
- **Response format chuẩn:**
  ```json
  { "success": true/false, "message": "...", "data": {} }
  ```
- **Tên biến:** `snake_case` cho fields MongoDB, `camelCase` cho biến JS
- **Tên file:** PascalCase cho Models (`User.js`), camelCase cho Controllers/Routers
- **Middleware chain:** `authMiddleware` → `roleMiddleware` → Controller
- **Soft delete:** Dùng `is_deleted: true` (không xóa thật) cho `SuKien`
- **Populate:** Dùng `.populate()` để join dữ liệu thay cho JOIN query thủ công

---

## 15. CÁC ĐIỂM CẦN CHÚ Ý KHI PHÁT TRIỂN

> [!IMPORTANT]
> **SuKien là Hub trung tâm.** Khi sửa logic tạo/cập nhật MonHoc, BaiTap, CaLamViec — phải nhớ sync SuKien tương ứng để Calendar không bị lỗi.

> [!IMPORTANT]
> **Daily Briefing Scheduler** chạy `setInterval` trong tiến trình Node.js. Nếu dùng hosting serverless (Vercel Functions), scheduler này sẽ **không hoạt động** vì mỗi request là 1 process riêng. Phải dùng hosting có persistent process (Render Web Service, Railway, VPS).

> [!WARNING]
> **Web Push VAPID keys** đã được hardcode trong `.env` mẫu ở trên. Trong production thực tế phải generate keys mới bằng `npx web-push generate-vapid-keys` và thay thế vào `.env`.

> [!NOTE]
> **Chat sử dụng HTTP Polling** (không phải WebSocket). Nếu muốn nâng cấp lên real-time WebSocket, cần thêm `socket.io` vào `server.js` và refactor `tinNhanRiengController` + `chatTapLuyenController`.

> [!TIP]
> **Thứ tự load biến môi trường trong `server.js`:** `dotenv.config()` phải được gọi **ngay sau `require("dotenv")` và trước mọi `require` Router/Controller/Util đọc `process.env`** (ví dụ `pushService.js` cần `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY` ngay khi khởi động). Nếu đặt sau các router, các module sẽ nhận `undefined` và server sẽ crash.

> [!TIP]
> **Khi thêm API mới:** Tạo route trong Router → khai báo hàm xử lý trong Controller → export và mount trong `server.js` (nếu là router mới). Luôn wrap trong `try/catch` và return JSON chuẩn format `{success, message, data}`.

---

*File này được cập nhật ngày **02/11/2026**: Hoàn thiện tính năng Cảnh báo Trùng lịch thời gian thực (Real-time Schedule Conflict Detection): Tự động tính toán các buổi dự kiến (kể cả chuỗi lặp) và phát hiện chồng lấn thời gian với sự kiện đã có; hiển thị huy hiệu `⚠️ Trùng giờ` cùng banner cảnh báo danh sách sự kiện bị trùng chi tiết ngay trên modal setup lịch; bật hộp thoại xác nhận khi bấm Lưu để người dùng quyết định điều chỉnh lại hoặc tiếp tục.*

* **11/2026** — Sửa lệch 7h múi giờ cho `deadline` (và mọi loại sự kiện): Frontend gửi ISO có offset `+07:00` (`toVnIso` helper); Backend parse an toàn với `ensureVnOffset` (append `+07:00` nếu thiếu offset); Hiển thị dùng `new Date(iso).toLocaleTimeString("vi-VN")` — không thêm `"Z"`.
 * **12/08/2026** — **Fix lệch +7h giờ khi tạo/sửa Ca làm việc (đồng bộ SuKien):**
   - `client/src/views/ProjectsView.jsx`: thêm helper `toVnIso` + `buildShiftRange` (tự sang ngày hôm sau nếu ca qua đêm) và gửi `thoi_gian_bat_dau`/`thoi_gian_ket_thuc` dạng `YYYY-MM-DDTHH:mm:00+07:00` khi tạo 1 ca và khi set lịch làm việc cho Task.
   - Kết quả: ca `08:00 - 22:00` lưu instant `01:00Z - 15:00Z` → hiển thị đúng `08:00 - 22:00` (VN), không còn `15:00 - 05:00` ngày hôm sau. `node --check` backend + `vite build` client OK.
 * **11/26/2026** — Thiết kế lại cụm nút điều hướng thời gian trong `client/src/views/CalendarView.jsx` theo chuẩn **Neumorphism** & nhỏ gọn hơn: gộp `[ < | Hôm nay | > ]` thành 1 thanh `inline-flex` liền mạch, nền `var(--neu-bg)`, viền `1px solid var(--border-color)`, `border-radius: 10px`, padding `2px`, shadow `inset` (`--neu-inset-dark/light`); nút mũi trái/phải **28×28px**, SVG Lucide stroke-based 14×14, hover nổi lên `--neu-shadow-dark/light` + màu `var(--primary)`; nút "Hôm nay" ở giữa **padding 0 10px**, font `0.8rem` `font-weight 600`, `white-space: nowrap`; divider flush giữa các phần (`borderRight`). Hỗ trợ Dark Mode toàn qua biến CSS, giữ nguyên logic `handlePrev`/`handleNext`/`handleToday`; nằm trong khối `{!isMobile && ...}` (Bootstrap responsive, chỉ hiển thị Laptop/Desktop).
 * **11/26/2026** — Thiết kế lại nút **Dark/Light Mode** thành thanh gạt viên thuốc Neumorphism trong `client/src/components/Topbar.jsx`: pill `rounded-full` nền `var(--neu-bg)` viền `var(--border-color)`, shadow `inset` (`--neu-inset-dark/light`); viên bi tròn trượt `transform` (0 → 32px), `transition-transform 300ms`, nền `#6366f1` (Light) / `#fbbf24` (Dark), icon `bi-moon-stars-fill` / `bi-sun-fill`.
 * **11/26/2026** — Nút **Đăng xuất** trong dropdown Topbar chuyển sang nút Neumorphism riêng biệt: `rounded-xl`, `px-3 py-1.5`, nền `var(--neu-bg)`, viền `var(--border-color)`, shadow `neumorphic` mềm, hover nền đỏ nhạt `rgba(239,68,68,0.08)` + viền/border `#ef4444`, `:active` inset shadow, icon `bi-box-arrow-right fs-6` + nhãn **"Thoát"**.
 * **11/26/2026** — Đồng bộ 2 nút Dark/Light Mode + Đăng xuất trong `client/src/App.jsx` (header chính hiển thị trên màn hình): nút theme thành Toggle Pill Neumorphism `56×28px`, viên bi trượt `transform` 0→32px, `transition 300ms`, icon `bi-sun-fill` / `bi-moon-stars-fill`; nút logout thành nút `rounded-xl px-3 py-1.5`, nền `var(--neu-bg)`, hover màu đỏ nhạt `#ef4444`, icon `bi-box-arrow-right fs-6` + nhãn **"Thoát"**. Giữ nguyên logic `toggleTheme` và `logout`.
 * **11/26/2026** — Thiết kế lại cụm nút điều hướng thời gian trong `client/src/views/CalendarView.jsx` theo chuẩn **Neumorphism** & nhỏ gọn hơn: gộp `[ < | Hôm nay | > ]` thành 1 thanh `inline-flex` liền mạch, nền `var(--neu-bg)`, viền `1px solid var(--border-color)`, `border-radius: 10px`, padding `2px`, shadow `inset` (`--neu-inset-dark/light`); nút mũi trái/phải **28×28px**, SVG Lucide stroke-based 14×14, hover nổi lên `--neu-shadow-dark/light` + màu `var(--primary)`; nút "Hôm nay" ở giữa **padding 0 10px**, font `0.8rem` `font-weight 600`, `white-space: nowrap`; divider flush giữa các phần (`borderRight`). Hỗ trợ Dark Mode toàn qua biến CSS, giữ nguyên logic `handlePrev`/`handleNext`/`handleToday`; nằm trong khối `{!isMobile && ...}` (Bootstrap responsive, chỉ hiển thị Laptop/Desktop).
 * **11/26/2026** — Thiết kế lại nút **Dark/Light Mode** thành thanh gạt viên thuốc Neumorphism trong `client/src/components/Topbar.jsx`: pill `rounded-full` nền `var(--neu-bg)` viền `var(--border-color)`, shadow `inset` (`--neu-inset-dark/light`); viên bi tròn trượt `transform` (0 → 32px), `transition-transform 300ms`, nền `#6366f1` (Light) / `#fbbf24` (Dark), icon `bi-moon-stars-fill` / `bi-sun-fill`.
 * **11/26/2026** — Nút **Đăng xuất** trong dropdown Topbar chuyển sang nút Neumorphism riêng biệt: `rounded-xl`, `px-3 py-1.5`, nền `var(--neu-bg)`, viền `var(--border-color)`, shadow `neumorphic` mềm, hover nền đỏ nhạt `rgba(239,68,68,0.08)` + viền/border `#ef4444`, `:active` inset shadow, icon `bi-box-arrow-right fs-6` + nhãn **\"Thoát\"**.
Giữ nguyên logic `toggleTheme` và `logout`.
 * **11/26/2026** — Đồng bộ 2 nút Dark/Light Mode + Đăng xuất trong `client/src/App.jsx` (header chính hiển thị trên màn hình): nút theme thành Toggle Pill Neumorphism `56×28px`, viên bi trượt `transform` 0→32px, `transition 300ms`, icon `bi-sun-fill` / `bi-moon-stars-fill`; nút logout thành nút `rounded-xl px-3 py-1.5`, nền `var(--neu-bg)`, hover màu đỏ nhạt `#ef4444`, icon `bi-box-arrow-right fs-6` + nhãn **"Thoát"**. Giữ nguyên logic `toggleTheme` và `logout`.
 * **11/26/2026** — Nút **Đăng xuất** trong dropdown Topbar chuyển sang nút Neumorphism riêng biệt: `rounded-xl`, `px-3 py-1.5`, nền `var(--neu-bg)`, viền `var(--border-color)`, shadow `neumorphic` mềm, hover nền đỏ nhạt `rgba(239,68,68,0.08)` + viền/border `#ef4444`, `:active` inset shadow, icon `bi-box-arrow-right fs-6` + nhãn **"Thoát"**.
 * **11/26/2026** — **Fix hiển thị** Toggle theme + nút Đăng xuất ở `client/src/App.jsx` và `client/src/components/Topbar.jsx`: thay các class **Tailwind không tồn tại trong Bootstrap** (`rounded-full`, `top-2`, `start-2`, `rounded-xl`, `px-3`, `py-1.5`) bằng **inline style thuần** (`borderRadius: "9999px"/"50%"/"12px"`, `padding`, `position`/`top`/`left`, `transform: translate(...)`). Nhờ đó pill bo tròn đúng, viên bi trượt mượt (0→28px), nút "Thoát" bo góc 12px. Giữ nguyên logic `toggleTheme` và `logout`.

* **12/03/2026** — **Thay đổi tính lương và giờ làm theo tháng**:
  - Thêm bộ chọn tháng (`selectedMonth`) mặc định chọn tháng/năm hiện tại theo múi giờ `Asia/Ho_Chi_Minh`.
  - Đặt bộ chọn tháng gọn gàng (các nút[← Tháng trước], "Tháng MM/YYYY", [Tháng sau →]) ngay trên thanh tiêu đề **📅 Lịch Ca Làm & Lương**, kế bên các nút `+ Thêm 1 Ca Làm` và `+ Setup Lịch Tuần`, đảm bảo responsive trên mobile.
  - Tính toán `tổng giờ đã làm`, `lương tích lũy`, `lương dự kiến toàn ca`, `số ca đã hoàn thành`, `số ca sắp tới` và `ca tiếp theo` chỉ cho các ca có `ngay_lam` nằm trong khoảng từ `00:00:00 ngày 01` đến `23:59:59 ngày cuối tháng` được chọn.
  - KPI card (Tổng Giờ Đã Làm, Lương Đã Kiếm Được, Lương Dự Kiến Toàn Ca, Ca Làm Tiếp Theo) hiện hiển thị số liệu chỉ dựa trên tháng được chọn thay vì tổng cộng tất cả các ca từ trước.
  - Logic tính toán được triển khai qua `useMemo` (`monthlyStats`) trong `ProjectsView.jsx`, lọc `projectShifts` bằng so sánh năm/tháng của trường `ngay_lam`.
  - Ca Làm Tiếp Theo vẫn hoạt động theo cùng nguyên tính tìm ca sắp tới tính từ thời điểm hiện tại nhưng chỉ xét trong tháng chọn.

 * **12/08/2026** — **Fix ProjectsView để hỗ trợ cả Light Mode và Dark Mode** (`client/src/views/ProjectsView.jsx`):
   - Thay thế `linear-gradient(145deg, rgba(30,41,59,0.75), rgba(15,23,42,0.9))` bằng `var(--card-bg)` → nền trắng `#ffffff` trong Light mode, tối `#161f30` trong Dark mode.
   - Thay `border: 1px solid rgba(255,255,255,0.08)` bằng `1px solid var(--border-color)` → viền mảnh `#e2e8f0` (Light) / màu mịn (Dark).
   - Thay `boxShadow` có hiệu ứng ánh sáng trắng `rgba(255,255,255,0.05) inset` bằng `var(--neu-card-shadow)` → đổ bóng Neumorphism phù hợp cả 2 chế độ.
   - Thay `background: rgba(255,255,255,0.1)` của nút Sửa/Xóa bằng `background: transparent`, hover dùng `var(--bg-surface)` → gỡ bỏ hiệu ứng ánh sáng trắng loang lổ trên nút `+ Thêm Task` và badge.
   - Giảm opacity badge từ `0.15` xuống `0.12` và tối màu text (ví dụ `#f59e0b` → `#d97706`) để chữ dễ đọc trên nền trắng Light mode.
   - Cập nhật `AI_PROJECT_BRIEF.md` mục mô tả `ProjectsView`.

 * **11/26/2026** — **Thiết kế lại modal "Sự Kiện Trong Ngày" trong `client/src/views/CalendarView.jsx` + `client/src/index.css` (Neumorphism):**
   - **Fix lỗi hiển thị**: `onClick`/`title` bị đặt **ngoài thẻ div** của card → render thành text rác `onClick=title="..."` trên giao diện. Đưa vào đúng thuộc tính của thẻ card.
   - **Layout thẻ sự kiện mới**: thanh accent dọc 5px theo màu loại sự kiện (`--accent`), card bo tròn 18px nền `var(--card-bg)`, shadow kép Neumorphism, hover nâng lên.
   - **Thông tin trình bày gọn**: pill loại sự kiện (icon Bootstrap `bi-book`/… thay emoji), pill lặp lại + chuông thông báo, chip thời gian/địa điểm dạng lõm (`dme-meta-chip`), ghi chú lõm 3 dòng (`dme-note`).
   - **Header modal**: icon tile, số liệu "X sự kiện", ngày, nút X bo tròn; footer 2 nút Neumorphism (Đóng mờ / Thêm Sự Kiện gradient).
   - **Trạng thái trống**: icon ly cà phê + mô tả khuyến khích thêm sự kiện.
   - **Thu gọn nút & pills**: nút thao tác (chuông/sửa/xóa) xuống 32×32px bo góc 10px, gap 6px; 2 nút footer (Đóng / Thêm Sự Kiện) padding 6px 12px, font-size 0.85rem, không còn dính viền 2 bên; pill loại sự kiện & chip giờ/địa điểm giảm padding/font-size nhỏ hơn để không gây rối mắt; `vite build` thành công (47 modules, 0 lỗi).


 * **11/27/2026** — **Thiết kế lại ô \"Giờ & Ngày học\" + xóa tín chỉ trong `client/src/views/StudyGpaView.jsx` + `client/src/index.css` (Neumorphism):**

## 15.1 MOBILE LAYOUT & OVERFLOW FIXES (2026-11/26)

- **Global CSS reset** added in `client/src/index.css`:
  ```css
  html, body, #root {
    max-width: 100vw;
    overflow-x: hidden;
    box-sizing: border-box;
  }
  img, table, pre, input, select {
    max-width: 100%;
  }
  ```

- **Heatmap grid** (`heatmap-grid`) collapsed to single column on ≤768px:
  ```css
  @media (max-width: 768px) {
    .heatmap-grid {
      grid-template-columns: 1fr;
      gap: 12px;
    }
  }
  ```

- **Modal dialog** resized for mobile:
  ```css
  @media (max-width: 768px) {
    .modal-content {
      width: 95vw;
      max-height: 90vh;
    }
  }
  ```
  Keeps `overflow-y: auto`.

- **Input font size** raised to `16px` on screens ≤768px to prevent iOS auto‑zoom:
  ```css
  @media (max-width: 768px) {
    .form-group input,
    .form-group select,
    .form-group textarea,
    .form-control {
      font-size: 16px;
    }
  }
  ```

- **StudyGpaView môn học card** (mobile): nút `✏️ Sửa` và `🗑️ Xóa` thu nhỏ (padding 5px 12px, height 30px, font-size 12.5px, border-radius 8px, gap 4px, width auto, không kéo giãn) gọn gàng hơn trên mobile.

- **MessagesView & WorkoutCommunityChat responsive mobile** (12/2026):
  - Chuyển đổi Master-Detail 1 cột khi màn hình < 768px: sidebar thu gọn (width 100%), khung chat full màn hình, nút `← Quay lại` ở góc trái tiêu đề để quay về danh sách.
  - Bubble chat (`chat bubble`) đặt `max-width: 78%; word-break: break-word;` để chữ hoặc link dài không bao giờ làm tràn viền ngang.
  - Ô `input` nhập tin nhắn đặt `font-size: 16px` để chống lỗi tự động zoom màn hình trên iOS Safari.
  - Các tab và nút hành động (`Kết bạn`, `Chấp nhận`, `Từ chối`, `Nhắn tin`, `Hủy kết bạn`) thu gọn kích thước `padding: 5px 10px; font-size: 12.5px; white-space: nowrap` để không đẩy tên người dùng bị bóp méo hay tràn ra ngoài thẻ.

- Other components (`bài tập & deadline` cards) already use `flex-wrap: wrap` and responsive utilities; no horizontal scroll observed on mobile viewports 375‑430 px.

After validation, rebuild client (`npm run build`) and verify on devices.

   - **Đồng bộ thứ**: bổ sung helper `getScheduleSessions()` lấy `ngay_hoc` làm nguồn chuẩn, bù ngày còn thiếu / loại ngày đã xóa khỏi `chi_tiet_lich_hoc`, sắp xếp tăng dần theo thứ → mọi nơi hiển thị (bảng desktop, thẻ mobile, modal chi tiết) đồng nhất tên thứ và giờ.
   - **Thiết kế lại ô hiển thị**: mỗi buổi học là 1 chip Neumorphism `[Thứ X] giờ–giờ (phòng)` (nền `var(--neu-bg)`, inset shadow, chữ ngày mảng in đậm, giờ dùng `font-numeric`), thay thế 2 kiểu hiển thị trộn lẫn trước đó.
   - **Xóa phần "x tín chỉ"** dưới tên môn học trong bảng danh sách.
   - CSS mới: `.schedule-times`, `.sched-chip`, `.sched-chip-day`, `.sched-chip-time`, `.sched-chip-room` trong `client/src/index.css` hỗ trợ Dark Mode.
 * **11/27/2026** — Bỏ thanh tab "Danh Sách Dự Án & Tasks / Setup Lịch Làm & Lương Part-time" trong `client/src/views/ProjectsView.jsx`: trang mặc định chỉ hiển thị danh sách dự án; click vào thẻ dự án mới mở màn hình chi tiết (Tasks của dự án + KPI lương + bảng ca làm lọc theo dự án qua `GET /api/ca-lam-viec?du_an_id=<id>`), có nút "← Quay lại danh sách dự án". Đã xóa CSS `.project-nav-tabs-bar`/`.project-nav-tab-btn` trong `client/src/index.css`. `vite build` thành công (47 modules, 0 lỗi).

* **11/30/2026** — Sửa responsive Calendar mobile (`CalendarView.jsx` + `index.css`): khôi phục bộ lọc filter pills (Tất cả/Học tập/Tập luyện/Deadline/Cá nhân/Công việc) ở desktop header và week card mobile; xóa nút "HOC" (`event-corner-badge`) che nội dung sự kiện trên mobile; `vite build` thành công (48 modules, 0 lỗi).

* **12/01/2026** — Fix tràn Topbar trên mobile (phương án A): Thu gọn 3 nhóm.
   - `client/src/components/Topbar.jsx`: title thêm `text-truncate` + `max-width` ngắn hơn mobile; avatar nhỏ hơn; ẩn chữ "Thoát" trên mobile bằng `d-none d-sm-inline`; nút chuyển đổi chế độ Sáng/Tối đã di chuyển vào phần cài đặt (thay vì hiển thị trực tiếp trên thanh trên cùng).
   - `client/src/styles/dashboard.css`: thêm media query `@media (max-width: 991.98px)` giảm padding `.top-header`, nhỏ font `.topbar-title`, thu nhỏ `.user-avatar`, giảm padding nút Admin/Logout trong `.header-actions`.
   - `client/src/App.jsx`: nút "Thoát" logout ẩn chữ trên mobile bằng `d-none d-sm-inline`; nút Admin đã ẩn chữ trên mobile. Nút theme toggle (Dark/Light) giờ chỉ hiển thị ở Modal Cài Đặt & Dropdown phần quyền (ProfileModal & dropdown Topbar).
* **12/01/2026** — Đồng bộ nút Dark/Light Mode trong `client/src/components/ProfileModal.jsx` (phần Cài Đặt Hệ Thống): thay nút `btn-secondary` cũ bằng **pill slider Neumorphism** 44×24px, viên bi 18×18px trượt trái/phải (`left: 2px` ↔ `20px`), nền `var(--neu-bg)`, viền `var(--border-color)`, shadow inset, icon `bi-moon-stars-fill` / `bi-sun-fill`; giữ nguyên logic `toggleTheme`.

* **12/02/2026** — Thêm tính năng Admin cấp lại mật khẩu cho bất kỳ user:
   - Backend: `POST /api/admin/users/:id/reset-password` trong `adminController.js` (`resetUserPassword`) + route trong `adminRouter.js`; validates `new_password` (required, min 6 ký tự), hash bằng `bcrypt.hash(new_password, 10)`, xóa `resetPasswordToken`/`resetPasswordExpires`, trả 200/400/404/500.
   - Frontend API: `api.resetAdminUserPassword(userId, new_password)` trong `client/src/services/api.js`; method `resetAdminUserPassword` trong `client/src/context/AuthContext.jsx`.
   - UI: nút "Cấp Lại MK" (🔑) trong bảng user desktop và card mobile (`client/src/views/AdminDashboardView.jsx`), gọi `window.prompt` nhập mật khẩu mới, toast thành công/lỗi, refresh danh sách sau khi thành công.

* **12/02/2026** — **Fix lỗi hiển thị font chữ tiếng Việt (mojibake) trên Admin Portal:**
   - `server.js`: Thêm `res.set("Content-Type", "text/html; charset=utf-8")` trước 3 lần `res.sendFile()` serve `client/dist/index.html` (route `ADMIN_PATH`, route `/`, và SPA fallback middleware). Trước đây Express `sendFile` không kèm charset, trình duyệt đọc sai mã hóa UTF-8 → hiển thị chữ bị lỗi font.

 * **12/02/2026** — **Fix lệch múi giờ UTC vs +07:00 khi tạo lịch từ trang Học tập:**
    - `Controller/api/monHocController.js`: bổ sung helper `toVnDateTime(dateStr, timeStr)` tạo ISO có offset `+07:00`; sửa `createMonHoc`/`updateMonHoc` dùng helper khi sinh `SuKien` (vòng lặp + fallback) thay vì `new Date(..., sH, sM, 0)` bị lệch theo giờ server; sửa `parseDueDates` thêm `+07:00` khi parse hạn nộp.
    - `node --check Controller/api/monHocController.js` OK.

## 15.1 MOBILE LAYOUT & OVERFLOW FIXES (2026-11/26)

- **Global CSS reset** added in `index.css`:
  ```css
  html, body, #root {
    max-width: 100vw;
    overflow-x: hidden;
    box-sizing: border-box;
  }
  img, table, pre, input, select {
    max-width: 100%;
  }
  ```

- **Heatmap grid** (`heatmap-grid`) collapsed to single column on ≤768px:
  ```css
  @media (max-width: 768px) {
    .heatmap-grid {
      grid-template-columns: 1fr;
      gap: 12px;
    }
  }
  ```

- **Modal dialog** resized for mobile:
  ```css
  @media (max-width: 768px) {
    .modal-content {
      width: 95vw;
      max-height: 90vh;
    }
  }
  ```
  Keeps `overflow-y: auto`.

- **Input font size** raised to `16px` on screens ≤768px to prevent iOS auto‑zoom:
  ```css
  @media (max-width: 768px) {
    .form-group input,
    .form-group select,
    .form-group textarea,
    .form-control {
      font-size: 16px;
    }
  }
  ```

- **Sidebar** remains fixed at `var(--sidebar-width)` (260px desktop, 72px tablet, hidden on ≤1023.98px) – no extra clipping.
- **Header top bar** sticky, search-box width adapts (`width: 260px`, `max-width: 100%`).
- **Bottom Nav**, `MessagesView`, `WorkoutCommunityChat` use flex/grid wrap; verified they stay inside container.
- **Dark mode** overrides untouched (e.g., `.modal-content` dark rules still apply).
- **Responsive KPI grid** already uses `repeat(auto-fit, minmax(240px, 1fr))`; fine at <768px.
- Validation: Mobile viewport tests (375–430px) confirmed no horizontal scroll and all components stack cleanly.

*Note:* Ensure `VITE_ADMIN_PATH` is set in `client/.env` and rebuild client (`npm run build`) after any theme path change.


---
> **Lưu ý (12/2026):** Route `GET /ping` di chuyển lên đỉnh `server.js` (trước mọi middleware/static/catch-all) và trả về `200 text/plain` — `OK` (2 bytes), phục vụ cron-job.org không bị "đầu ra quá lớn".
> **Lưu ý (12/10/2026):** Sửa chuỗi tiếng Việt bị lỗi mã ký tự (mojibake UTF-8) trong thông báo + comment `Controller/api/duAnController.js` (78 dòng) về UTF-8 chuẩn (VD: `"Thiết lập thành công ${count} ca làm việc và tự động đồng bộ vào Lịch!"`, emoji mô tả sự kiện đã khôi phục). Quét sạch toàn bộ `Controller/api/` + `client/src/views/` (22 file) — không còn chuỗi lỗi nào; `ProjectsView.jsx` đã đúng UTF-8. `node --check` backend OK.

 * **12/10/2026** — MODAL 3/MODAL 4 shift fixes + Neumorphism sync: (1) Sửa lỗi render React trong `bulkShiftPreview` (`totalHours`/`weeklySalary`/`selectedDays`/`perDay` → `bulkShiftPreview.totalHours/weeklySalary/numDays/perDay`). (2) Thay emoji trong MODAL 4 bằng Bootstrap Icons (`bi-calendar-event`, `bi-calendar-range`, `bi-calendar-week`, `bi-clock`, `bi-currency-dollar`, `bi-cash-transfer`, `bi-wallet-fill`, `bi-rocket`). (3) Nút day-pill bỏ inline style, dùng CSS `.day-pill-btn` Neumorphism (inset shadow khi active); preview salary/info box dùng token Neumorphism. (4) Thêm `.shift-day-card` (raised, outer shadow) + `.neu-time-input` (recessed inset) trong `client/src/index.css`; gắn vào card + bộ chọn giờ ở MODAL 3 và MODAL 4. (5) Dọn MODAL 4: xóa `<p>` mô tả sau tiêu đề, dòng “Đang chọn: …”, chân card từng thứ thừa, hàng preview thứ 2; đổi nhãn nút submit “Tạo Hàng Loạt & Đồng Bộ Lịch” → “Tạo Lịch Làm”; khôi phục `perDay` trong `bulkShiftPreview` và block `<p>` MODAL 1 bị cắt nhầm. (6) Thay ô input time (hiển thị 12h AM/PM theo trình duyệt) bằng `Time24Select` (`<select>` giờ 00–23, phút 00/15/30/45; hằng `TIME24_HOURS`/`TIME24_MINUTES`; helper `normalizeTimeValue`; class `neu-time-input`) ở cả MODAL 3 “Thêm 1 Ca Làm” và MODAL 4 “Setup Lịch Tuần”. (7) Fix lỗi giờ mặc định `08:00 - 12:00`: `handleCreateBulkShift` đọc giờ từ `daySchedules` → gửi `schedulesPayload` mảng `{thu, gio_bat_dau, gio_ket_thuc}`, không còn fallback cứng `daySchedules[1]`/`[3]` hoặc `08:00`/`12:00`; `handleOpenBulkShiftModal` mặc định dự án = `selectedProjectId`, hoặc `partTimeProjects[0]?._id`, hoặc rỗng; `handleOpenSingleShiftModal` cũng có fallback `selectedProjectId` giữa tham số và `partTimeProjects[0]?._id`. `loadShifts` đổi thành `async` (dùng `await` + `setShifts`/`setShiftStats`) và được `await` trong 2 handler tạo ca. (8) Auto-refresh trước khi đóng modal: `await refreshProjectShifts()` (fetch `?du_an_id=` dự án vừa tạo, cập nhật `projectShifts` + `projectShiftStats`) + `loadShifts()` hoàn thành trước `setShowSingleShiftModal(false)` / `setShowBulkShiftModal(false)`, giúp bảng “Lịch Ca Làm Việc (X Ca)” và 3 thẻ KPI lương cập nhật ngay (không cần F5). Đồng thời fix `handleDeleteShift`: xóa khỏi `shifts` ngay lập tức, rồi nếu đang xem chi tiết dự án lọc khỏi `projectShifts` & tính lại `projectShiftStats` theo tháng; nếu không thì tính lại `shiftStats` tổng quan. Build client OK (48 modules, no errors).


