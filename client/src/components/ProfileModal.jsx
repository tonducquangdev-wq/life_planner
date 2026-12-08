//Modal cài đặt cá nhân, đổi mật khẩu, cấu hình Push & chuông
import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

import { PushNotificationManager } from "./PushNotificationManager";
import { DailyBriefingSettings } from "./DailyBriefingSettings";



export const ProfileModal = ({ show, onClose, onOpenDangKyExpert }) => {
  const { user, setUser, theme, toggleTheme, logout } = useAuth();

  // Tab State: "info" | "notifications" | "security"
  const [activeTab, setActiveTab] = useState("info");

  // Form Thông Tin Cá Nhân
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [updatingInfo, setUpdatingInfo] = useState(false);





  // Form Đổi Mật Khẩu
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);

  // Thông báo phản hồi
  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });



  // Đồng bộ thông tin khi mở modal hoặc user thay đổi
  useEffect(() => {
    if (show && user) {
      setName(user.name || "");
      setEmail(user.email || "");
      setStatusMsg({ type: "", text: "" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  }, [show, user]);



  // Đóng bằng phím ESC
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && show) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [show, onClose]);

  if (!show) return null;

  // Xử lý Cập nhật Thông tin cá nhân
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: "", text: "" });
    setUpdatingInfo(true);

    try {
      const res = await api.updateProfile({ name, email });
      if (res.success) {
        if (setUser) setUser(res.data);
        setStatusMsg({ type: "success", text: "✅ Đã lưu cập nhật thông tin cá nhân!" });
      } else {
        setStatusMsg({ type: "error", text: "⚠️ " + (res.message || "Cập nhật không thành công") });
      }
    } catch (err) {
      setStatusMsg({ type: "error", text: "⚠️ Lỗi kết nối: " + err.message });
    } finally {
      setUpdatingInfo(false);
    }
  };





  // Xử lý Đổi Mật Khẩu
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: "", text: "" });

    if (newPassword.length < 6) {
      setStatusMsg({ type: "error", text: "⚠️ Mật khẩu mới phải có ít nhất 6 ký tự!" });
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatusMsg({ type: "error", text: "⚠️ Mật khẩu xác nhận không trùng khớp!" });
      return;
    }

    setUpdatingPassword(true);
    try {
      const res = await api.changePassword({
        current_password: currentPassword,
        new_password: newPassword
      });
      if (res.success) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setStatusMsg({ type: "success", text: "✅ Đổi mật khẩu tài khoản thành công!" });
      } else {
        setStatusMsg({ type: "error", text: "⚠️ " + (res.message || "Đổi mật khẩu thất bại") });
      }
    } catch (err) {
      setStatusMsg({ type: "error", text: "⚠️ Lỗi kết nối: " + err.message });
    } finally {
      setUpdatingPassword(false);
    }
  };



  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 10050 }}>
      <div
        className="modal-content profile-modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: "650px",
          width: "95%",
          maxHeight: "90vh",
          overflowY: "auto",
          padding: "26px"
        }}
      >
        {/* Header Modal */}
        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "8px 44px 18px 44px",
            marginBottom: "16px"
          }}
        >
          <h3
            style={{
              fontSize: "1.25rem",
              fontWeight: "800",
              color: "var(--text-main)",
              margin: 0,
              lineHeight: 1.35,
              textAlign: "center"
            }}
          >
            ⚙️ Cài Đặt Cá Nhân & Tài Khoản
          </h3>
          <button
            type="button"
            onClick={onClose}
            title="Đóng hộp thoại"
            className="modal-close-icon-btn"
            style={{
              position: "absolute",
              right: "0px",
              top: "50%",
              transform: "translateY(-50%)"
            }}
          >
            ✕
          </button>
        </div>

        {/* Tab Buttons Switcher */}
        <div
          style={{
            display: "flex",
            gap: "6px",
            background: "rgba(0, 0, 0, 0.04)",
            padding: "4px",
            borderRadius: "9999px",
            marginBottom: "18px",
            border: "1px solid var(--border-color)",
            alignItems: "center"
          }}
        >
          <button
            type="button"
            className="profile-modal-tab-btn"
            style={{
              flex: 1,
              padding: "8px 12px",
              borderRadius: "9999px",
              border: "none",
              background: activeTab === "info" ? "var(--primary)" : "transparent",
              color: activeTab === "info" ? "#ffffff" : "var(--text-muted)",
              fontWeight: activeTab === "info" ? 700 : 600,
              fontSize: "0.82rem",
              cursor: "pointer",
              transition: "all 0.2s ease",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              whiteSpace: "nowrap"
            }}
            onClick={() => {
              setActiveTab("info");
              setStatusMsg({ type: "", text: "" });
            }}
          >
            <span>👤</span>
            <span>Thông Tin</span>
          </button>

          <button
            type="button"
            className="profile-modal-tab-btn"
            style={{
              flex: 1,
              padding: "8px 10px",
              borderRadius: "9999px",
              border: "none",
              background: activeTab === "notifications" ? "var(--primary)" : "transparent",
              color: activeTab === "notifications" ? "#ffffff" : "var(--text-muted)",
              fontWeight: activeTab === "notifications" ? 700 : 600,
              fontSize: "0.82rem",
              cursor: "pointer",
              transition: "all 0.2s ease",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              whiteSpace: "nowrap"
            }}
            onClick={() => {
              setActiveTab("notifications");
              setStatusMsg({ type: "", text: "" });
            }}
          >
            <span>🔔</span>
            <span>Thông Báo</span>
            <span className="d-none d-sm-inline">Sự Kiện</span>
          </button>

          <button
            type="button"
            className="profile-modal-tab-btn"
            style={{
              flex: 1,
              padding: "8px 12px",
              borderRadius: "9999px",
              border: "none",
              background: activeTab === "security" ? "var(--primary)" : "transparent",
              color: activeTab === "security" ? "#ffffff" : "var(--text-muted)",
              fontWeight: activeTab === "security" ? 700 : 600,
              fontSize: "0.82rem",
              cursor: "pointer",
              transition: "all 0.2s ease",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              whiteSpace: "nowrap"
            }}
            onClick={() => {
              setActiveTab("security");
              setStatusMsg({ type: "", text: "" });
            }}
          >
            <span>🔒</span>
            <span>Bảo Mật</span>
          </button>
        </div>

        {/* Thông Báo Trạng Thái */}
        {statusMsg.text && (
          <div
            style={{
              padding: "10px 14px",
              borderRadius: "12px",
              marginBottom: "16px",
              fontSize: "0.82rem",
              fontWeight: "600",
              background: statusMsg.type === "success" ? "rgba(16, 185, 129, 0.12)" : "rgba(239, 68, 68, 0.12)",
              color: statusMsg.type === "success" ? "#10b981" : "#ef4444",
              border: `1px solid ${statusMsg.type === "success" ? "rgba(16, 185, 129, 0.25)" : "rgba(239, 68, 68, 0.25)"}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between"
            }}
          >
            <span>{statusMsg.text}</span>
            <button
              type="button"
              onClick={() => setStatusMsg({ type: "", text: "" })}
              style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", fontWeight: 700 }}
            >
              ✖
            </button>
          </div>
        )}

        {/* ============================================================
            TAB 1: THÔNG TIN CÁ NHÂN
            ============================================================ */}
        {activeTab === "info" && (
          <form onSubmit={handleUpdateProfile}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "16px",
                marginBottom: "20px",
                padding: "16px",
                background: "rgba(59, 130, 246, 0.06)",
                borderRadius: "16px",
                border: "1px solid rgba(59, 130, 246, 0.15)"
              }}
            >
              <div
                style={{
                  width: "54px",
                  height: "54px",
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.4rem",
                  fontWeight: 800,
                  boxShadow: "0 4px 12px rgba(59, 130, 246, 0.3)"
                }}
              >
                {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "2px" }}>
                  <h4 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800, color: "var(--text-main)" }}>
                    {user?.name || "Người dùng"}
                  </h4>
                  <span
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "12px",
                      background:
                        user?.role === "admin"
                          ? "rgba(245, 158, 11, 0.2)"
                          : user?.role === "tutor"
                          ? "rgba(16, 185, 129, 0.2)"
                          : user?.role === "pt"
                          ? "rgba(139, 92, 246, 0.2)"
                          : "rgba(59, 130, 246, 0.2)",
                      color:
                        user?.role === "admin"
                          ? "#f59e0b"
                          : user?.role === "tutor"
                          ? "#10b981"
                          : user?.role === "pt"
                          ? "#a78bfa"
                          : "#60a5fa",
                      border: "1px solid currentColor"
                    }}
                  >
                    {user?.role === "admin"
                      ? "👑 Quản Trị Viên"
                      : user?.role === "tutor"
                      ? "🎓 Gia Sư Đã Xác Thực"
                      : user?.role === "pt"
                      ? "🏋️ Huấn Luyện Viên PT"
                      : "👤 Sinh Viên / Học Viên"}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--text-muted)" }}>
                  {user?.email || ""}
                </p>
              </div>
            </div>

            {/* Banner đăng ký làm chuyên gia nếu chưa là Gia sư hoặc PT hoặc Admin */}
            {(!user?.role || user?.role === "user") && (
              <div
                style={{
                  marginBottom: "18px",
                  padding: "12px 14px",
                  borderRadius: "14px",
                  background: "linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(59, 130, 246, 0.1))",
                  border: "1px solid rgba(16, 185, 129, 0.3)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                  flexWrap: "wrap"
                }}
              >
                <div>
                  <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#10b981" }}>
                    🎓 Bạn muốn trở thành Gia Sư hoặc HLV?
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    Đăng ký làm Gia Sư hoặc HLV PT để kết nối và hướng dẫn học viên.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onOpenDangKyExpert) onOpenDangKyExpert();
                  }}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "10px",
                    background: "linear-gradient(135deg, #10b981, #059669)",
                    color: "#fff",
                    border: "none",
                    fontWeight: 700,
                    fontSize: "0.8rem",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    boxShadow: "0 3px 10px rgba(16, 185, 129, 0.3)"
                  }}
                >
                  Đăng Ký Gia Sư ➔
                </button>
              </div>
            )}

            <div className="form-group" style={{ marginBottom: "14px" }}>
              <label style={{ fontSize: "0.82rem", fontWeight: 700, marginBottom: "6px", display: "block" }}>
                Họ và Tên *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập họ và tên..."
                style={{ width: "100%" }}
              />
            </div>

            <div className="form-group" style={{ marginBottom: "18px" }}>
              <label style={{ fontSize: "0.82rem", fontWeight: 700, marginBottom: "6px", display: "block" }}>
                Địa Chỉ Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@email.com"
                style={{ width: "100%" }}
              />
            </div>

            {/* Chuyển đổi giao diện sáng/tối */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 16px",
                background: "var(--neu-bg)",
                borderRadius: "14px",
                border: "1px solid var(--border-color)",
                marginBottom: "22px"
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--text-main)" }}>
                  Giao Diện Hệ Thống
                </div>
                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                  {theme === "dark" ? "Chế độ ban đêm 🌙" : "Chế độ ban ngày ☀️"}
                </div>
              </div>
              <div
                onClick={toggleTheme}
                style={{ cursor: "pointer", marginTop: "6px", display: "flex", alignItems: "center" }}
              >
                <div
                  style={{
                    width: "44px",
                    height: "24px",
                    borderRadius: "9999px",
                    position: "relative",
                    background: "var(--neu-bg)",
                    border: "1px solid var(--border-color)",
                    boxShadow:
                      "inset 2px 2px 4px var(--neu-inset-dark), inset -2px -2px 4px var(--neu-inset-light)",
                    transition: "background 0.3s ease"
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: "50%",
                      left: theme === "dark" ? "20px" : "2px",
                      width: "18px",
                      height: "18px",
                      borderRadius: "50%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: theme === "dark" ? "#fbbf24" : "#6366f1",
                      boxShadow:
                        "2px 2px 6px var(--neu-shadow-dark), -2px -2px 6px var(--neu-shadow-light)",
                      transform: "translateY(-50%)",
                      transition: "transform 300ms ease-out, background 300ms ease"
                    }}
                  >
                    <i
                      className={theme === "dark" ? "bi bi-sun-fill" : "bi bi-moon-stars-fill"}
                      style={{ fontSize: "10px", color: "#ffffff", lineHeight: 1 }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Đăng xuất tài khoản */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 16px",
                background: "rgba(239, 68, 68, 0.05)",
                borderRadius: "14px",
                border: "1px solid rgba(239, 68, 68, 0.2)",
                marginBottom: "22px"
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "#ef4444" }}>
                  Đăng Xuất Tài Khoản
                </div>
                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                  Thoát phiên đăng nhập trên thiết bị này
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  logout();
                }}
                style={{
                  padding: "7px 16px",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  borderRadius: "10px",
                  background: "#ef4444",
                  color: "#ffffff",
                  border: "none",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px"
                }}
              >
                <span>🚪</span>
                <span>Đăng Xuất</span>
              </button>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "16px" }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={onClose}
                disabled={updatingInfo}
                style={{ padding: "8px 22px", fontSize: "0.84rem", borderRadius: "20px", minHeight: "36px", fontWeight: "600" }}
              >
                Đóng
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={updatingInfo}
                style={{ padding: "8px 22px", fontSize: "0.84rem", borderRadius: "20px", minHeight: "36px", fontWeight: "600" }}
              >
                {updatingInfo ? "⏳ Đang lưu..." : "💾 Lưu Thay Đổi"}
              </button>
            </div>
          </form>
        )}

        {/* ============================================================
            TAB 2: THÔNG BÁO SỰ KIỆN (YÊU CẦU CỦA NGƯỜI DÙNG)
            ============================================================ */}
        {activeTab === "notifications" && (
          <div>
            {/* THÔNG BÁO ĐẨY RA MÀN HÌNH KHÓA ĐIỆN THOẠI (WEB PUSH PWA) */}
            <PushNotificationManager />

            {/* THÔNG BÁO TỔNG HỢP SỰ KIỆN TRONG NGÀY (DAILY DIGEST) */}
            <DailyBriefingSettings />



            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "16px" }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={onClose}
                style={{ padding: "8px 22px", fontSize: "0.84rem", borderRadius: "20px", minHeight: "36px", fontWeight: "600" }}
              >
                Đóng
              </button>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 3: ĐỔI MẬT KHẨU
            ============================================================ */}
        {activeTab === "security" && (
          <form onSubmit={handleChangePassword}>
            <div className="form-group" style={{ marginBottom: "16px" }}>
              <label style={{ fontSize: "0.82rem", fontWeight: 700, marginBottom: "6px", display: "block" }}>
                Mật Khẩu Hiện Tại *
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showCurrentPass ? "text" : "password"}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Nhập mật khẩu hiện tại..."
                  style={{ width: "100%", paddingRight: "40px" }}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPass(!showCurrentPass)}
                  style={{
                    position: "absolute",
                    right: "10px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "0.9rem",
                    color: "var(--text-muted)"
                  }}
                >
                  {showCurrentPass ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: "16px" }}>
              <label style={{ fontSize: "0.82rem", fontWeight: 700, marginBottom: "6px", display: "block" }}>
                Mật Khẩu Mới * (Tối thiểu 6 ký tự)
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showNewPass ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nhập mật khẩu mới..."
                  style={{ width: "100%", paddingRight: "40px" }}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass(!showNewPass)}
                  style={{
                    position: "absolute",
                    right: "10px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "0.9rem",
                    color: "var(--text-muted)"
                  }}
                >
                  {showNewPass ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: "22px" }}>
              <label style={{ fontSize: "0.82rem", fontWeight: 700, marginBottom: "6px", display: "block" }}>
                Xác Nhận Mật Khẩu Mới *
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới..."
                style={{ width: "100%" }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "16px" }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={onClose}
                disabled={updatingPassword}
                style={{ padding: "8px 22px", fontSize: "0.84rem", borderRadius: "20px", minHeight: "36px", fontWeight: "600" }}
              >
                Đóng
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={updatingPassword}
                style={{ padding: "8px 22px", fontSize: "0.84rem", borderRadius: "20px", minHeight: "36px", fontWeight: "600" }}
              >
                {updatingPassword ? "⏳ Đang đổi..." : "🔑 Cập Nhật Mật Khẩu"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
