const DuAn = require("../../Model/DuAn");
const CongViec = require("../../Model/CongViec");
const CaLamViec = require("../../Model/CaLamViec");
const SuKien = require("../../Model/SuKien");

// Helper: đảm bảo chuỗi datetime có offset múi giờ Việt Nam (+07:00)
// Nếu đã có 'Z' hoặc '+HH:MM' / '-HH:MM' cuối chuỗi thì giữ nguyên, không thì append '+07:00'
// Hỗ trợ cả Date object (Mongoose) và string (req.body)
const ensureVnOffset = (input) => {
    if (!input) return input;
    if (input instanceof Date) return input; // Mongoose trả Date object, giữ nguyên
    const trimmed = String(input).trim();
    const hasOffset = /Z$|[+-]\d{2}:?\d{2}$/.test(trimmed);
    return hasOffset ? trimmed : `${trimmed}+07:00`;
};

// ==========================================
// 1. QUẢN LÝ DỰ ÁN & NƠI LÀM VIỆC
// ==========================================
const getDuAn = async (req, res) => {
    try {
        const duAns = await DuAn.find({ user_id: req.user._id }).sort({ createdAt: -1 });
        res.status(200).json({ success: true, data: duAns });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi lấy dự án: " + error.message });
    }
};

const createDuAn = async (req, res) => {
    try {
        const {
            ten_du_an,
            mo_ta,
            mau_sac,
            trang_thai,
            loai_du_an,
            luong_theo_gio,
            luong_co_ban,
            dia_chi,
            ngay_bat_dau,
            ngay_ket_thuc
        } = req.body;

        if (!ten_du_an || !ten_du_an.trim()) {
            return res.status(400).json({ success: false, message: "Vui lòng nhập Tên dự án / Nơi làm việc" });
        }

        const duAn = await DuAn.create({
            user_id: req.user._id,
            ten_du_an: ten_du_an.trim(),
            mo_ta: mo_ta ? mo_ta.trim() : null,
            mau_sac: mau_sac || "#6366F1",
            trang_thai: trang_thai || "dang_thuc_hien",
            loai_du_an: loai_du_an || "part_time",
            luong_theo_gio: luong_theo_gio ? Number(luong_theo_gio) : 0,
            luong_co_ban: luong_co_ban ? Number(luong_co_ban) : 0,
            dia_chi: dia_chi ? dia_chi.trim() : null,
            ngay_bat_dau: ngay_bat_dau ? new Date(ngay_bat_dau) : null,
            ngay_ket_thuc: ngay_ket_thuc ? new Date(ngay_ket_thuc) : null
        });

        res.status(201).json({ success: true, message: "Tạo dự án thành công", data: duAn });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi tạo dự án: " + error.message });
    }
};

const updateDuAn = async (req, res) => {
    try {
        const { id } = req.params;
        const duAn = await DuAn.findOne({ _id: id, user_id: req.user._id });
        if (!duAn) return res.status(404).json({ success: false, message: "Không tìm thấy dự án" });

        Object.assign(duAn, req.body);
        if (req.body.ngay_bat_dau) duAn.ngay_bat_dau = new Date(req.body.ngay_bat_dau);
        if (req.body.ngay_ket_thuc) duAn.ngay_ket_thuc = new Date(req.body.ngay_ket_thuc);
        await duAn.save();

        // Tự động đồng bộ lại tiền lương của tất cả các  việc nếu có cập nhật lương theo giờ
        if (req.body.luong_theo_gio !== undefined) {
            const newHourlyRate = Number(req.body.luong_theo_gio) || 0;
            const caLams = await CaLamViec.find({ du_an_id: duAn._id, user_id: req.user._id });
            for (const ca of caLams) {
                ca.luong_theo_gio = newHourlyRate;
                ca.tien_luong_ca = Math.round((Number(ca.so_gio_lam) || 0) * newHourlyRate);
                await ca.save();
            }
        }

        // Đồng bộ cập nhật sự kiện lịch của Dự án

        res.status(200).json({ success: true, message: "Cập nhật dự án thành công", data: duAn });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi cập nhật dự án: " + error.message });
    }
};

const deleteDuAn = async (req, res) => {
    try {
        const { id } = req.params;
        await DuAn.deleteOne({ _id: id, user_id: req.user._id });
        await CongViec.deleteMany({ du_an_id: id, user_id: req.user._id });
        await CaLamViec.deleteMany({ du_an_id: id, user_id: req.user._id });

        // Đồng bộ xóa các sự kiện liên quan trên lịch
        await SuKien.updateMany(
            { du_an_id: id, user_id: req.user._id },
            { $set: { is_deleted: true } }
        );

        res.status(200).json({ success: true, message: "Xóa dự án và các  việc liên quan thành công" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi xóa dự án: " + error.message });
    }
};

// ==========================================
// 2. QUẢN LÝ CÔNG VIỆC / TASK TODO
// ==========================================
const getCongViec = async (req, res) => {
    try {
        const { du_an_id, trang_thai } = req.query;
        const query = { user_id: req.user._id };

        if (du_an_id) query.du_an_id = du_an_id;
        if (trang_thai) query.trang_thai = trang_thai;

        const congViecs = await CongViec.find(query)
            .populate("du_an_id", "ten_du_an mau_sac loai_du_an")
            .sort({ han_chot: 1, createdAt: -1 });

        res.status(200).json({ success: true, data: congViecs });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi lấy công việc: " + error.message });
    }
};

const createCongViec = async (req, res) => {
    try {
        const { tieu_de, du_an_id, mo_ta, do_uu_tien, trang_thai, tien_do, han_chot } = req.body;
        if (!tieu_de || !tieu_de.trim()) {
            return res.status(400).json({ success: false, message: "Vui lòng nhập Tiêu đề công việc" });
        }

        const congViec = await CongViec.create({
            user_id: req.user._id,
            du_an_id: du_an_id || null,
            tieu_de: tieu_de.trim(),
            mo_ta: mo_ta ? mo_ta.trim() : null,
            do_uu_tien: do_uu_tien || "trung_binh",
            trang_thai: trang_thai || "chua_lam",
            tien_do: tien_do ? Number(tien_do) : 0,
            han_chot: han_chot ? new Date(han_chot) : null
            // KHÔNG tự động tạo SuKien ở đây - chỉ tạo khi user "Set lịch làm việc"
        });

        const populatedCongViec = await CongViec.findById(congViec._id).populate("du_an_id", "ten_du_an mau_sac loai_du_an");

        res.status(201).json({ success: true, message: "Tạo công việc thành công", data: populatedCongViec });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi tạo công việc: " + error.message });
    }
};

const updateCongViec = async (req, res) => {
    try {
        const { id } = req.params;
        const congViec = await CongViec.findOne({ _id: id, user_id: req.user._id });
        if (!congViec) return res.status(404).json({ success: false, message: "Không tìm thấy công việc" });

        // Chỉ cập nhật các trường cơ bản, KHÔNG tự động sync SuKien ở đây
        // SuKien chỉ được cập nhật qua endpoint riêng setTaskSchedule / removeTaskSchedule
        const allowedFields = ['tieu_de', 'mo_ta', 'do_uu_tien', 'trang_thai', 'tien_do', 'han_chot', 'du_an_id'];
        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                if (field === 'han_chot') {
                    congViec.han_chot = req.body.han_chot ? new Date(req.body.han_chot) : null;
                } else {
                    congViec[field] = req.body[field];
                }
            }
        });
        await congViec.save();

        const populatedCongViec = await CongViec.findById(congViec._id).populate("du_an_id", "ten_du_an mau_sac loai_du_an");

        res.status(200).json({ success: true, message: "Cập nhật công việc thành công", data: populatedCongViec });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi cập nhật công việc: " + error.message });
    }
};

// SET LỊCH LÀM VIỆC CHO TASK - Tạo/Cập nhật SuKien tương ứng
const setTaskSchedule = async (req, res) => {
    try {
        const { id } = req.params;
        const { ngay_lam, gio_bat_dau, gio_ket_thuc, thoi_gian_bat_dau: bodyStartIso, thoi_gian_ket_thuc: bodyEndIso } = req.body;

        const congViec = await CongViec.findOne({ _id: id, user_id: req.user._id });
        if (!congViec) return res.status(404).json({ success: false, message: "Không tìm thấy công việc" });

        if (!ngay_lam || !gio_bat_dau || !gio_ket_thuc) {
            return res.status(400).json({ success: false, message: "Vui lòng nhập đầy đủ Ngày làm, Giờ bắt đầu, Giờ kết thúc" });
        }

        const dateStr = String(ngay_lam).split("T")[0];
        // Ưu tiên ISO client gửi (có offset), nếu không ghép ngày + giờ và gắn +07:00
        const startISO = new Date(ensureVnOffset(bodyStartIso || `${dateStr}T${gio_bat_dau}:00`));
        let endISO = new Date(ensureVnOffset(bodyEndIso || `${dateStr}T${gio_ket_thuc}:00`));
        if (endISO <= startISO) {
            endISO = new Date(endISO.getTime() + 24 * 60 * 60 * 1000);
        }

        let duAnInfo = null;
        if (congViec.du_an_id) {
            duAnInfo = await DuAn.findById(congViec.du_an_id);
        }

        let mauSac = "#6366F1";
        if (congViec.do_uu_tien === "cao") {
            mauSac = "#ef4444";
        } else if (congViec.do_uu_tien === "trung_binh") {
            mauSac = "#f59e0b";
        } else if (congViec.do_uu_tien === "thap") {
            mauSac = "#10b981";
        } else if (duAnInfo?.mau_sac) {
            mauSac = duAnInfo.mau_sac;
        }

        const eventTitle = duAnInfo
            ? `[Task - ${duAnInfo.ten_du_an}] ${congViec.tieu_de}`
            : `[Task] ${congViec.tieu_de}`;

        let suKien = null;
        if (congViec.su_kien_id) {
            // Cập nhật SuKien đã có
            suKien = await SuKien.findOne({ _id: congViec.su_kien_id, user_id: req.user._id });
            if (suKien) {
                suKien.thoi_gian_bat_dau = startISO;
                suKien.thoi_gian_ket_thuc = endISO;
                suKien.tieu_de = eventTitle;
                suKien.mo_ta = congViec.mo_ta || (duAnInfo ? `Thuộc: ${duAnInfo.ten_du_an}` : "Công việc cần xử lý");
                suKien.mau_sac = mauSac;
                suKien.dia_diem = duAnInfo?.dia_chi || null;
                suKien.is_deleted = false;
                await suKien.save();
            }
        }

        if (!suKien) {
            // Tạo SuKien mới
            suKien = await SuKien.create({
                user_id: req.user._id,
                cong_viec_id: congViec._id,
                du_an_id: congViec.du_an_id || null,
                loai_su_kien: "cong-viec",
                tieu_de: eventTitle,
                mo_ta: congViec.mo_ta || (duAnInfo ? `Thuộc: ${duAnInfo.ten_du_an}` : "Công việc cần xử lý"),
                thoi_gian_bat_dau: startISO,
                thoi_gian_ket_thuc: endISO,
                dia_diem: duAnInfo?.dia_chi || null,
                mau_sac: mauSac,
                quy_tac_lap: "once",
                bat_thong_bao: true,
                is_deleted: false
            });
        }

        // Cập nhật lịch làm việc vào Task
        congViec.su_kien_id = suKien._id;
        congViec.ngay_lam = new Date(dateStr);
        congViec.gio_bat_dau = gio_bat_dau;
        congViec.gio_ket_thuc = gio_ket_thuc;
        await congViec.save();

        const populatedCongViec = await CongViec.findById(congViec._id).populate("du_an_id", "ten_du_an mau_sac loai_du_an");

        res.status(200).json({ success: true, message: "Đã thiết lập lịch làm việc và đồng bộ lên Lịch!", data: populatedCongViec });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi thiết lập lịch làm việc: " + error.message });
    }
};

// GỠ BỎ LỊCH LÀM VIỆC CỦA TASK - Xóa SuKien tương ứng
const removeTaskSchedule = async (req, res) => {
    try {
        const { id } = req.params;

        const congViec = await CongViec.findOne({ _id: id, user_id: req.user._id });
        if (!congViec) return res.status(404).json({ success: false, message: "Không tìm thấy công việc" });

        // Xóa mềm SuKien liên quan
        if (congViec.su_kien_id) {
            await SuKien.updateOne(
                { _id: congViec.su_kien_id, user_id: req.user._id },
                { $set: { is_deleted: true } }
            );
        }
        await SuKien.updateMany(
            { cong_viec_id: congViec._id, user_id: req.user._id },
            { $set: { is_deleted: true } }
        );

        // Gỡ lịch làm việc khỏi Task
        congViec.ngay_lam = null;
        congViec.gio_bat_dau = null;
        congViec.gio_ket_thuc = null;
        congViec.su_kien_id = null;
        await congViec.save();

        const populatedCongViec = await CongViec.findById(congViec._id).populate("du_an_id", "ten_du_an mau_sac loai_du_an");

        res.status(200).json({ success: true, message: "Đã gỡ bỏ lịch làm việc khỏi Task và xóa sự kiện trên Lịch", data: populatedCongViec });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi gỡ bỏ lịch làm việc: " + error.message });
    }
};

const deleteCongViec = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Xóa mềm SuKien liên quan trước khi xóa Task
        await SuKien.updateMany(
            { cong_viec_id: id, user_id: req.user._id },
            { $set: { is_deleted: true } }
        );
        
        await CongViec.deleteOne({ _id: id, user_id: req.user._id });
        res.status(200).json({ success: true, message: "Xóa công việc thành công" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi xóa công việc: " + error.message });
    }
};

// ==========================================
// 3. QUẢN LÝ CA LÀM VIỆC PART-TIME & LƯƠNG
// ==========================================
const getCaLamViec = async (req, res) => {
    try {
        const { du_an_id } = req.query;
        const query = { user_id: req.user._id };
        if (du_an_id) query.du_an_id = du_an_id;

        const now = new Date();

        // Tự động chuyển các ca đã qua thời gian kết thúc sang trạng thái 'da_hoan_thanh' (nếu đang 'chua_den')
        await CaLamViec.updateMany(
            {
                user_id: req.user._id,
                thoi_gian_ket_thuc: { $lte: now },
                trang_thai: "chua_den"
            },
            { $set: { trang_thai: "da_hoan_thanh" } }
        );

        const caLamViecs = await CaLamViec.find(query)
            .populate("du_an_id", "ten_du_an mau_sac luong_theo_gio dia_chi loai_du_an")
            .sort({ thoi_gian_bat_dau: 1 });

        // Tự động kiểm tra và đồng bộ lại tiền lương nếu  có lương = 0 nhưng nơi làm việc có thiết lập lương theo giờ
        for (const ca of caLamViecs) {
            const projectRate = Number(ca.du_an_id?.luong_theo_gio) || 0;
            const currentRate = Number(ca.luong_theo_gio) || 0;
            const rate = currentRate > 0 ? currentRate : projectRate;
            const gio = Number(ca.so_gio_lam) || 0;
            const expectedTien = Math.round(gio * rate);

            if ((!ca.luong_theo_gio || ca.luong_theo_gio === 0 || !ca.tien_luong_ca || ca.tien_luong_ca === 0) && rate > 0) {
                ca.luong_theo_gio = rate;
                ca.tien_luong_ca = expectedTien;
                await CaLamViec.updateOne(
                    { _id: ca._id },
                    { $set: { luong_theo_gio: rate, tien_luong_ca: expectedTien } }
                );
                try {
                    const desc = `🏪 Nơi làm: ${ca.du_an_id?.ten_du_an || "Part-time"}\n⏱️ Thời gian: ${ca.gio_bat_dau} - ${ca.gio_ket_thuc} (${ca.so_gio_lam} giờ)\n💰 Lương ca: ${expectedTien.toLocaleString("vi-VN")}đ${ca.dia_diem ? `\n📍 Địa chỉ: ${ca.dia_diem}` : ""}`;
                    await SuKien.updateOne(
                        { ca_lam_viec_id: ca._id, user_id: req.user._id },
                        { $set: { mo_ta: desc } }
                    );
                } catch (e) {
                    // Ignore calendar update error
                }
            }
        }

        // Thống kê giờ làm và tiền lương tích lũy
        let tong_gio_da_lam = 0;
        let luong_tich_luy = 0;
        let tong_gio_toan_bo = 0;
        let luong_du_kien_toan_bo = 0;
        let so_ca_da_lam = 0;
        let so_ca_sap_toi = 0;
        let ca_tiep_theo = null;

        caLamViecs.forEach((ca) => {
            const gio = Number(ca.so_gio_lam) || 0;
            const projectRate = Number(ca.du_an_id?.luong_theo_gio) || 0;
            const effectiveRate = Number(ca.luong_theo_gio) > 0 ? Number(ca.luong_theo_gio) : projectRate;
            const tien = Number(ca.tien_luong_ca) > 0 ? Number(ca.tien_luong_ca) : Math.round(gio * effectiveRate);

            ca.tien_luong_ca = tien;
            ca.luong_theo_gio = effectiveRate;

            if (ca.trang_thai !== "nghi_phep") {
                tong_gio_toan_bo += gio;
                luong_du_kien_toan_bo += tien;
            }

            if (ca.trang_thai === "da_hoan_thanh") {
                tong_gio_da_lam += gio;
                luong_tich_luy += tien;
                so_ca_da_lam += 1;
            } else if (ca.trang_thai === "chua_den") {
                so_ca_sap_toi += 1;
                if (!ca_tiep_theo && new Date(ca.thoi_gian_bat_dau) > now) {
                    ca_tiep_theo = ca;
                }
            }
        });

        res.status(200).json({
            success: true,
            data: caLamViecs,
            stats: {
                tong_gio_da_lam: Math.round(tong_gio_da_lam * 10) / 10,
                luong_tich_luy,
                tong_gio_toan_bo: Math.round(tong_gio_toan_bo * 10) / 10,
                luong_du_kien_toan_bo,
                so_ca_da_lam,
                so_ca_sap_toi,
                ca_tiep_theo
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi lấy danh sách  việc: " + error.message });
    }
};

const createCaLamViec = async (req, res) => {
    try {
        const { du_an_id, tieu_de, ngay_lam, gio_bat_dau, gio_ket_thuc, dia_diem, ghi_chu, luong_theo_gio: customRate, thoi_gian_bat_dau: bodyStartIso, thoi_gian_ket_thuc: bodyEndIso } = req.body;
        if (!du_an_id) {
            return res.status(400).json({ success: false, message: "Vui lòng chọn Nơi làm việc / Dự án" });
        }
        if (!ngay_lam || !gio_bat_dau || !gio_ket_thuc) {
            return res.status(400).json({ success: false, message: "Vui lòng nhập Ngày làm, Giờ bắt đầu và Giờ kết thúc" });
        }

        const duAn = await DuAn.findOne({ _id: du_an_id, user_id: req.user._id });
        if (!duAn) {
            return res.status(404).json({ success: false, message: "Không tìm thấy nơi làm việc" });
        }

        const dateStr = String(ngay_lam).split("T")[0];
        // Ưu tiên ISO client gửi (có offset), nếu không ghép ngày + giờ và gắn +07:00
        const startISO = new Date(ensureVnOffset(bodyStartIso || `${dateStr}T${gio_bat_dau}:00`));
        let endISO = new Date(ensureVnOffset(bodyEndIso || `${dateStr}T${gio_ket_thuc}:00`));
        if (endISO <= startISO) {
            endISO = new Date(endISO.getTime() + 24 * 60 * 60 * 1000);
        }

        const diffHours = (endISO.getTime() - startISO.getTime()) / (1000 * 60 * 60);
        const so_gio_lam = Math.round(diffHours * 10) / 10;
        const rate = (customRate !== undefined && customRate !== "" && !isNaN(Number(customRate)) && Number(customRate) > 0)
            ? Number(customRate)
            : (Number(duAn.luong_theo_gio) || 0);
        const tien_luong_ca = Math.round(so_gio_lam * rate);

        const now = new Date();
        const trang_thai = endISO <= now ? "da_hoan_thanh" : "chua_den";

        const caLamViec = await CaLamViec.create({
            user_id: req.user._id,
            du_an_id: duAn._id,
            tieu_de: tieu_de && tieu_de.trim() ? tieu_de.trim() : `${gio_bat_dau} - ${gio_ket_thuc}`,
            ngay_lam: new Date(dateStr),
            gio_bat_dau,
            gio_ket_thuc,
            thoi_gian_bat_dau: startISO,
            thoi_gian_ket_thuc: endISO,
            so_gio_lam,
            luong_theo_gio: rate,
            tien_luong_ca,
            dia_diem: dia_diem ? dia_diem.trim() : duAn.dia_chi || null,
            ghi_chu: ghi_chu ? ghi_chu.trim() : null,
            trang_thai
        });

        // Tự động tạo sự kiện lịch
        try {
            const desc = `🏪 Nơi làm: ${duAn.ten_du_an}\n⏱️ Thời gian: ${gio_bat_dau} - ${gio_ket_thuc} (${so_gio_lam} giờ)\n💰 Lương ca: ${tien_luong_ca.toLocaleString("vi-VN")}đ${dia_diem || duAn.dia_chi ? `\n📍 Địa chỉ: ${dia_diem || duAn.dia_chi}` : ""}`;

            const suKien = await SuKien.create({
                user_id: req.user._id,
                du_an_id: duAn._id,
                ca_lam_viec_id: caLamViec._id,
                loai_su_kien: "cong-viec",
                tieu_de: `[${duAn.ten_du_an}] ${caLamViec.tieu_de}`,
                mo_ta: desc,
                thoi_gian_bat_dau: startISO,
                thoi_gian_ket_thuc: endISO,
                dia_diem: dia_diem || duAn.dia_chi || null,
                mau_sac: duAn.mau_sac || "#6366F1",
                quy_tac_lap: "once",
                bat_thong_bao: true,
                is_deleted: false
            });

            caLamViec.su_kien_id = suKien._id;
            await caLamViec.save();
        } catch (evErr) {
            console.error("Lỗi tạo sự kiện lịch:", evErr);
        }

        const populated = await CaLamViec.findById(caLamViec._id).populate("du_an_id", "ten_du_an mau_sac luong_theo_gio dia_chi loai_du_an");

        res.status(201).json({ success: true, message: "Tạo  việc thành công và đã tự động thêm vào lịch", data: populated });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi tạo  việc: " + error.message });
    }
};

const bulkCreateCaLamViec = async (req, res) => {
    try {
        const { du_an_id, tieu_de, days_of_week, gio_bat_dau, gio_ket_thuc, tu_ngay, den_ngay, dia_diem, ghi_chu, luong_theo_gio: customRate, schedules } = req.body;

        if (!du_an_id) {
            return res.status(400).json({ success: false, message: "Vui lòng chọn Nơi làm việc / Dự án" });
        }
        if (!days_of_week || !Array.isArray(days_of_week) || days_of_week.length === 0) {
            return res.status(400).json({ success: false, message: "Vui lòng chọn ít nhất 1 thứ trong tuần để lặp" });
        }
        const hasSchedules =
          !!schedules &&
          ((Array.isArray(schedules) && schedules.some(s => s.gio_bat_dau && s.gio_ket_thuc)) ||
            (typeof schedules === 'object' && Object.values(schedules).some(s => s.gio_bat_dau && s.gio_ket_thuc)));
        if (!hasSchedules && (!gio_bat_dau || !gio_ket_thuc || !tu_ngay || !den_ngay)) {
            return res.status(400).json({ success: false, message: "Vui lòng nhập đầy đủ ngày bắt đầu, ngày kết thúc và khung giờ" });
        }

        const duAn = await DuAn.findOne({ _id: du_an_id, user_id: req.user._id });
        if (!duAn) {
            return res.status(404).json({ success: false, message: "Không tìm thấy nơi làm việc" });
        }

        const startRange = new Date(tu_ngay);
        const endRange = new Date(den_ngay);
        if (endRange < startRange) {
            return res.status(400).json({ success: false, message: "Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu" });
        }

        const rate = (customRate !== undefined && customRate !== "" && !isNaN(Number(customRate)) && Number(customRate) > 0)
            ? Number(customRate)
            : (Number(duAn.luong_theo_gio) || 0);
        const now = new Date();

        const createdShifts = [];

        // Duyệt từng ngày
        const cur = new Date(startRange);
        while (cur <= endRange) {
            const dayOfWeek = cur.getDay(); // 0 = CN, 1 = T2, ..., 6 = T7
            if (days_of_week.includes(dayOfWeek)) {
                const dateStr = cur.toISOString().split("T")[0];
                // Lấy giờ theo thứ (schedules) hoặc giờ chung
                const schedForDay = (() => {
                  const s = schedules
                    ? Array.isArray(schedules)
                      ? schedules.find(x => String(x.thu) === String(dayOfWeek))
                      : schedules[dayOfWeek] || schedules[String(dayOfWeek)]
                    : null;
                  return {
                    gio_bat_dau: (s && s.gio_bat_dau) || gio_bat_dau,
                    gio_ket_thuc: (s && s.gio_ket_thuc) || gio_ket_thuc
                  };
                })();
                const startISO = new Date(ensureVnOffset(`${dateStr}T${schedForDay.gio_bat_dau}:00`));
                let endISO = new Date(ensureVnOffset(`${dateStr}T${schedForDay.gio_ket_thuc}:00`));
                if (endISO <= startISO) {
                    endISO = new Date(endISO.getTime() + 24 * 60 * 60 * 1000);
                }

                const diffHours = (endISO.getTime() - startISO.getTime()) / (1000 * 60 * 60);
                const so_gio_lam = Math.round(diffHours * 10) / 10;
                const tien_luong_ca = Math.round(so_gio_lam * rate);
                const trang_thai = endISO <= now ? "da_hoan_thanh" : "chua_den";

                createdShifts.push({
                    user_id: req.user._id,
                    du_an_id: duAn._id,
                    tieu_de: tieu_de && tieu_de.trim() ? tieu_de.trim() : `${schedForDay.gio_bat_dau} - ${schedForDay.gio_ket_thuc}`,
                    ngay_lam: new Date(dateStr),
                    gio_bat_dau: schedForDay.gio_bat_dau,
                    gio_ket_thuc: schedForDay.gio_ket_thuc,
                    thoi_gian_bat_dau: startISO,
                    thoi_gian_ket_thuc: endISO,
                    so_gio_lam,
                    luong_theo_gio: rate,
                    tien_luong_ca,
                    dia_diem: dia_diem ? dia_diem.trim() : duAn.dia_chi || null,
                    ghi_chu: ghi_chu ? ghi_chu.trim() : null,
                    trang_thai
                });
            }
            cur.setDate(cur.getDate() + 1);
        }

        if (createdShifts.length === 0) {
            return res.status(400).json({ success: false, message: "Không có ngày nào khớp với các thứ đã chọn trong khoảng thời gian này" });
        }

        const insertedShifts = await CaLamViec.insertMany(createdShifts);

        // Tạo sự kiện Lịch tương ứng
        const eventsToInsert = insertedShifts.map((sh) => ({
            user_id: req.user._id,
            du_an_id: duAn._id,
            ca_lam_viec_id: sh._id,
            loai_su_kien: "cong-viec",
            tieu_de: `[${duAn.ten_du_an}] ${sh.tieu_de}`,
            mo_ta: `🏪 Nơi làm: ${duAn.ten_du_an}\n⏱️ Thời gian: ${sh.gio_bat_dau} - ${sh.gio_ket_thuc} (${sh.so_gio_lam} giờ)\n💰 Lương ca: ${sh.tien_luong_ca.toLocaleString("vi-VN")}đ${sh.dia_diem ? `\n📍 Địa chỉ: ${sh.dia_diem}` : ""}`,
            thoi_gian_bat_dau: sh.thoi_gian_bat_dau,
            thoi_gian_ket_thuc: sh.thoi_gian_ket_thuc,
            dia_diem: sh.dia_diem || null,
            mau_sac: duAn.mau_sac || "#6366F1",
            quy_tac_lap: "once",
            bat_thong_bao: true,
            is_deleted: false
        }));

        await SuKien.insertMany(eventsToInsert);

        res.status(201).json({
            success: true,
            message: `Thiết lập thành công ${insertedShifts.length}  việc và tự động đồng bộ vào Lịch!`,
            count: insertedShifts.length
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi thiết lập lịch hàng loạt: " + error.message });
    }
};

const updateCaLamViec = async (req, res) => {
    try {
        const { id } = req.params;
        const caLamViec = await CaLamViec.findOne({ _id: id, user_id: req.user._id });
        if (!caLamViec) return res.status(404).json({ success: false, message: "Không tìm thấy  việc" });

        const duAn = await DuAn.findById(caLamViec.du_an_id);

        if (req.body.ngay_lam || req.body.gio_bat_dau || req.body.gio_ket_thuc) {
            const dateStr = (req.body.ngay_lam ? new Date(req.body.ngay_lam) : caLamViec.ngay_lam).toISOString().split("T")[0];
            // Ưu tiên ISO client gửi (có offset), nếu không ghép ngày + giờ và gắn +07:00
            const bodyStartIso = req.body.thoi_gian_bat_dau || `${dateStr}T${caLamViec.gio_bat_dau}:00`;
            const bodyEndIso = req.body.thoi_gian_ket_thuc || `${dateStr}T${caLamViec.gio_ket_thuc}:00`;
            const startISO = new Date(ensureVnOffset(bodyStartIso));
            let endISO = new Date(ensureVnOffset(bodyEndIso));

            if (endISO <= startISO) {
                endISO = new Date(endISO.getTime() + 24 * 60 * 60 * 1000);
            }
            if (endISO <= startISO) {
                endISO = new Date(endISO.getTime() + 24 * 60 * 60 * 1000);
            }

            const diffHours = (endISO.getTime() - startISO.getTime()) / (1000 * 60 * 60);
            caLamViec.thoi_gian_bat_dau = startISO;
            caLamViec.thoi_gian_ket_thuc = endISO;
            caLamViec.so_gio_lam = Math.round(diffHours * 10) / 10;
        }

        const projectRate = Number(duAn?.luong_theo_gio) || 0;
        if (req.body.luong_theo_gio !== undefined && req.body.luong_theo_gio !== "") {
            caLamViec.luong_theo_gio = Number(req.body.luong_theo_gio) || 0;
        } else if (!caLamViec.luong_theo_gio || caLamViec.luong_theo_gio === 0) {
            caLamViec.luong_theo_gio = projectRate;
        }

        caLamViec.tien_luong_ca = Math.round((Number(caLamViec.so_gio_lam) || 0) * (Number(caLamViec.luong_theo_gio) || 0));

        if (req.body.tieu_de !== undefined) caLamViec.tieu_de = req.body.tieu_de;
        if (req.body.dia_diem !== undefined) caLamViec.dia_diem = req.body.dia_diem;
        if (req.body.ghi_chu !== undefined) caLamViec.ghi_chu = req.body.ghi_chu;
        if (req.body.trang_thai !== undefined) caLamViec.trang_thai = req.body.trang_thai;

        await caLamViec.save();

        // Cập nhật sự kiện lịch
        try {
            const suKien = await SuKien.findOne({ ca_lam_viec_id: caLamViec._id, is_deleted: false });
            if (suKien) {
                suKien.thoi_gian_bat_dau = caLamViec.thoi_gian_bat_dau;
                suKien.thoi_gian_ket_thuc = caLamViec.thoi_gian_ket_thuc;
                if (caLamViec.trang_thai === "nghi_phep") {
                    suKien.tieu_de = `[Nghỉ phép] ${caLamViec.tieu_de}`;
                    suKien.mau_sac = "#94a3b8";
                } else if (caLamViec.trang_thai === "da_hoan_thanh") {
                    suKien.tieu_de = `[✓ Đã làm] ${caLamViec.tieu_de}`;
                    suKien.mau_sac = "#10b981";
                } else {
                    suKien.tieu_de = `[${duAn?.ten_du_an || ""}] ${caLamViec.tieu_de}`;
                    suKien.mau_sac = duAn?.mau_sac || "#6366F1";
                }
                const desc = `🏪 Nơi làm: ${duAn?.ten_du_an || "Part-time"}\n⏱️ Thời gian: ${caLamViec.gio_bat_dau} - ${caLamViec.gio_ket_thuc} (${caLamViec.so_gio_lam} giờ)\n💰 Lương ca: ${caLamViec.tien_luong_ca.toLocaleString("vi-VN")}đ${caLamViec.dia_diem ? `\n📍 Địa chỉ: ${caLamViec.dia_diem}` : ""}`;
                suKien.mo_ta = desc;
                await suKien.save();
            }
        } catch (evErr) {
            console.error("Lỗi đồng bộ sửa  sang lịch:", evErr);
        }

        const populated = await CaLamViec.findById(caLamViec._id).populate("du_an_id", "ten_du_an mau_sac luong_theo_gio dia_chi loai_du_an");
        res.status(200).json({ success: true, message: "Cập nhật  việc thành công", data: populated });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi cập nhật  việc: " + error.message });
    }
};

const deleteCaLamViec = async (req, res) => {
    try {
        const { id } = req.params;
        await CaLamViec.deleteOne({ _id: id, user_id: req.user._id });
        await SuKien.updateMany(
            { ca_lam_viec_id: id, user_id: req.user._id },
            { $set: { is_deleted: true } }
        );
        res.status(200).json({ success: true, message: "Xóa  việc thành công" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi xóa  việc: " + error.message });
    }
};

module.exports = {
    getDuAn,
    createDuAn,
    updateDuAn,
    deleteDuAn,
    getCongViec,
    createCongViec,
    updateCongViec,
    deleteCongViec,
    setTaskSchedule,
    removeTaskSchedule,
    getCaLamViec,
    createCaLamViec,
    bulkCreateCaLamViec,
    updateCaLamViec,
    deleteCaLamViec
};
