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
// 1. QUáº¢N LÃ Dá»° ÃN & NÆ I LÃ€M VIá»†C
// ==========================================
const getDuAn = async (req, res) => {
    try {
        const duAns = await DuAn.find({ user_id: req.user._id }).sort({ createdAt: -1 });
        res.status(200).json({ success: true, data: duAns });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lá»—i láº¥y dá»± Ã¡n: " + error.message });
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
            return res.status(400).json({ success: false, message: "Vui lÃ²ng nháº­p TÃªn dá»± Ã¡n / NÆ¡i làm viá»‡c" });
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

        res.status(201).json({ success: true, message: "Táº¡o dá»± Ã¡n thành cÃ´ng", data: duAn });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lá»—i táº¡o dá»± Ã¡n: " + error.message });
    }
};

const updateDuAn = async (req, res) => {
    try {
        const { id } = req.params;
        const duAn = await DuAn.findOne({ _id: id, user_id: req.user._id });
        if (!duAn) return res.status(404).json({ success: false, message: "KhÃ´ng tÃ¬m tháº¥y dá»± Ã¡n" });

        Object.assign(duAn, req.body);
        if (req.body.ngay_bat_dau) duAn.ngay_bat_dau = new Date(req.body.ngay_bat_dau);
        if (req.body.ngay_ket_thuc) duAn.ngay_ket_thuc = new Date(req.body.ngay_ket_thuc);
        await duAn.save();

        // Tá»± Ä‘á»™ng Ä‘á»“ng bá»™ láº¡i tiá»n lÆ°Æ¡ng cá»§a táº¥t cáº£ cÃ¡c  viá»‡c náº¿u cÃ³ cáº­p nháº­t lÆ°Æ¡ng theo giá»
        if (req.body.luong_theo_gio !== undefined) {
            const newHourlyRate = Number(req.body.luong_theo_gio) || 0;
            const caLams = await CaLamViec.find({ du_an_id: duAn._id, user_id: req.user._id });
            for (const ca of caLams) {
                ca.luong_theo_gio = newHourlyRate;
                ca.tien_luong_ca = Math.round((Number(ca.so_gio_lam) || 0) * newHourlyRate);
                await ca.save();
            }
        }

        // Äá»“ng bá»™ cáº­p nháº­t sá»± kiá»‡n lá»‹ch cá»§a Dá»± Ã¡n

        res.status(200).json({ success: true, message: "Cáº­p nháº­t dá»± Ã¡n thành cÃ´ng", data: duAn });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lá»—i cáº­p nháº­t dá»± Ã¡n: " + error.message });
    }
};

const deleteDuAn = async (req, res) => {
    try {
        const { id } = req.params;
        await DuAn.deleteOne({ _id: id, user_id: req.user._id });
        await CongViec.deleteMany({ du_an_id: id, user_id: req.user._id });
        await CaLamViec.deleteMany({ du_an_id: id, user_id: req.user._id });

        // Äá»“ng bá»™ xÃ³a cÃ¡c sá»± kiá»‡n liÃªn quan trÃªn lá»‹ch
        await SuKien.updateMany(
            { du_an_id: id, user_id: req.user._id },
            { $set: { is_deleted: true } }
        );

        res.status(200).json({ success: true, message: "XÃ³a dá»± Ã¡n và cÃ¡c  viá»‡c liÃªn quan thành cÃ´ng" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lá»—i xÃ³a dá»± Ã¡n: " + error.message });
    }
};

// ==========================================
// 2. QUáº¢N LÃ CÃ”NG VIá»†C / TASK TODO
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
        res.status(500).json({ success: false, message: "Lá»—i láº¥y cÃ´ng viá»‡c: " + error.message });
    }
};

const createCongViec = async (req, res) => {
    try {
        const { tieu_de, du_an_id, mo_ta, do_uu_tien, trang_thai, tien_do, han_chot } = req.body;
        if (!tieu_de || !tieu_de.trim()) {
            return res.status(400).json({ success: false, message: "Vui lÃ²ng nháº­p TiÃªu Ä‘á» cÃ´ng viá»‡c" });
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
            // KHÃ”NG tá»± Ä‘á»™ng táº¡o SuKien á»Ÿ Ä‘Ã¢y - chá»‰ táº¡o khi user "Set lá»‹ch làm viá»‡c"
        });

        const populatedCongViec = await CongViec.findById(congViec._id).populate("du_an_id", "ten_du_an mau_sac loai_du_an");

        res.status(201).json({ success: true, message: "Táº¡o cÃ´ng viá»‡c thành cÃ´ng", data: populatedCongViec });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lá»—i táº¡o cÃ´ng viá»‡c: " + error.message });
    }
};

const updateCongViec = async (req, res) => {
    try {
        const { id } = req.params;
        const congViec = await CongViec.findOne({ _id: id, user_id: req.user._id });
        if (!congViec) return res.status(404).json({ success: false, message: "KhÃ´ng tÃ¬m tháº¥y cÃ´ng viá»‡c" });

        // Chá»‰ cáº­p nháº­t cÃ¡c trÆ°á»ng cÆ¡ báº£n, KHÃ”NG tá»± Ä‘á»™ng sync SuKien á»Ÿ Ä‘Ã¢y
        // SuKien chá»‰ Ä‘Æ°á»£c cáº­p nháº­t qua endpoint riÃªng setTaskSchedule / removeTaskSchedule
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

        res.status(200).json({ success: true, message: "Cáº­p nháº­t cÃ´ng viá»‡c thành cÃ´ng", data: populatedCongViec });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lá»—i cáº­p nháº­t cÃ´ng viá»‡c: " + error.message });
    }
};

// SET Lá»ŠCH LÃ€M VIá»†C CHO TASK - Táº¡o/Cáº­p nháº­t SuKien tÆ°Æ¡ng á»©ng
const setTaskSchedule = async (req, res) => {
    try {
        const { id } = req.params;
        const { ngay_lam, gio_bat_dau, gio_ket_thuc, thoi_gian_bat_dau: bodyStartIso, thoi_gian_ket_thuc: bodyEndIso } = req.body;

        const congViec = await CongViec.findOne({ _id: id, user_id: req.user._id });
        if (!congViec) return res.status(404).json({ success: false, message: "KhÃ´ng tÃ¬m tháº¥y cÃ´ng viá»‡c" });

        if (!ngay_lam || !gio_bat_dau || !gio_ket_thuc) {
            return res.status(400).json({ success: false, message: "Vui lÃ²ng nháº­p Ä‘áº§y Ä‘á»§ Ngày làm, Giá» báº¯t Ä‘áº§u, Giá» káº¿t thÃºc" });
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
            // Cáº­p nháº­t SuKien Ä‘Ã£ cÃ³
            suKien = await SuKien.findOne({ _id: congViec.su_kien_id, user_id: req.user._id });
            if (suKien) {
                suKien.thoi_gian_bat_dau = startISO;
                suKien.thoi_gian_ket_thuc = endISO;
                suKien.tieu_de = eventTitle;
                suKien.mo_ta = congViec.mo_ta || (duAnInfo ? `Thuá»™c: ${duAnInfo.ten_du_an}` : "CÃ´ng viá»‡c cáº§n xá»­ lÃ½");
                suKien.mau_sac = mauSac;
                suKien.dia_diem = duAnInfo?.dia_chi || null;
                suKien.is_deleted = false;
                await suKien.save();
            }
        }

        if (!suKien) {
            // Táº¡o SuKien má»›i
            suKien = await SuKien.create({
                user_id: req.user._id,
                cong_viec_id: congViec._id,
                du_an_id: congViec.du_an_id || null,
                loai_su_kien: "cong-viec",
                tieu_de: eventTitle,
                mo_ta: congViec.mo_ta || (duAnInfo ? `Thuá»™c: ${duAnInfo.ten_du_an}` : "CÃ´ng viá»‡c cáº§n xá»­ lÃ½"),
                thoi_gian_bat_dau: startISO,
                thoi_gian_ket_thuc: endISO,
                dia_diem: duAnInfo?.dia_chi || null,
                mau_sac: mauSac,
                quy_tac_lap: "once",
                bat_thong_bao: true,
                is_deleted: false
            });
        }

        // Cáº­p nháº­t lá»‹ch làm viá»‡c vào Task
        congViec.su_kien_id = suKien._id;
        congViec.ngay_lam = new Date(dateStr);
        congViec.gio_bat_dau = gio_bat_dau;
        congViec.gio_ket_thuc = gio_ket_thuc;
        await congViec.save();

        const populatedCongViec = await CongViec.findById(congViec._id).populate("du_an_id", "ten_du_an mau_sac loai_du_an");

        res.status(200).json({ success: true, message: "ÄÃ£ thiáº¿t láº­p lá»‹ch làm viá»‡c và Ä‘á»“ng bá»™ lÃªn Lá»‹ch!", data: populatedCongViec });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lá»—i thiáº¿t láº­p lá»‹ch làm viá»‡c: " + error.message });
    }
};

// Gá»  Bá»Ž Lá»ŠCH LÃ€M VIá»†C Cá»¦A TASK - XÃ³a SuKien tÆ°Æ¡ng á»©ng
const removeTaskSchedule = async (req, res) => {
    try {
        const { id } = req.params;

        const congViec = await CongViec.findOne({ _id: id, user_id: req.user._id });
        if (!congViec) return res.status(404).json({ success: false, message: "KhÃ´ng tÃ¬m tháº¥y cÃ´ng viá»‡c" });

        // XÃ³a má»m SuKien liÃªn quan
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

        // Gá»¡ lá»‹ch làm viá»‡c khá»i Task
        congViec.ngay_lam = null;
        congViec.gio_bat_dau = null;
        congViec.gio_ket_thuc = null;
        congViec.su_kien_id = null;
        await congViec.save();

        const populatedCongViec = await CongViec.findById(congViec._id).populate("du_an_id", "ten_du_an mau_sac loai_du_an");

        res.status(200).json({ success: true, message: "ÄÃ£ gá»¡ bá» lá»‹ch làm viá»‡c khá»i Task và xÃ³a sá»± kiá»‡n trÃªn Lá»‹ch", data: populatedCongViec });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lá»—i gá»¡ bá» lá»‹ch làm viá»‡c: " + error.message });
    }
};

const deleteCongViec = async (req, res) => {
    try {
        const { id } = req.params;
        
        // XÃ³a má»m SuKien liÃªn quan trÆ°á»›c khi xÃ³a Task
        await SuKien.updateMany(
            { cong_viec_id: id, user_id: req.user._id },
            { $set: { is_deleted: true } }
        );
        
        await CongViec.deleteOne({ _id: id, user_id: req.user._id });
        res.status(200).json({ success: true, message: "XÃ³a cÃ´ng viá»‡c thành cÃ´ng" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lá»—i xÃ³a cÃ´ng viá»‡c: " + error.message });
    }
};

// ==========================================
// 3. QUáº¢N LÃ CA LÃ€M VIá»†C PART-TIME & LÆ¯Æ NG
// ==========================================
const getCaLamViec = async (req, res) => {
    try {
        const { du_an_id } = req.query;
        const query = { user_id: req.user._id };
        if (du_an_id) query.du_an_id = du_an_id;

        const now = new Date();

        // Tá»± Ä‘á»™ng chuyá»ƒn cÃ¡c ca Ä‘Ã£ qua thá»i gian káº¿t thÃºc sang tráº¡ng thÃ¡i 'da_hoan_thanh' (náº¿u Ä‘ang 'chua_den')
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

        // Tá»± Ä‘á»™ng kiá»ƒm tra và Ä‘á»“ng bá»™ láº¡i tiá»n lÆ°Æ¡ng náº¿u  cÃ³ lÆ°Æ¡ng = 0 nhÆ°ng nÆ¡i làm viá»‡c cÃ³ thiáº¿t láº­p lÆ°Æ¡ng theo giá»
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
                    const desc = `ðŸª NÆ¡i làm: ${ca.du_an_id?.ten_du_an || "Part-time"}\nâ±ï¸ Thá»i gian: ${ca.gio_bat_dau} - ${ca.gio_ket_thuc} (${ca.so_gio_lam} giá»)\nðŸ’° LÆ°Æ¡ng ca: ${expectedTien.toLocaleString("vi-VN")}Ä‘${ca.dia_diem ? `\nðŸ“ Äá»‹a chá»‰: ${ca.dia_diem}` : ""}`;
                    await SuKien.updateOne(
                        { ca_lam_viec_id: ca._id, user_id: req.user._id },
                        { $set: { mo_ta: desc } }
                    );
                } catch (e) {
                    // Ignore calendar update error
                }
            }
        }

        // Thá»‘ng kÃª giá» làm và tiá»n lÆ°Æ¡ng tÃ­ch lÅ©y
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
        res.status(500).json({ success: false, message: "Lá»—i láº¥y danh sÃ¡ch  viá»‡c: " + error.message });
    }
};

const createCaLamViec = async (req, res) => {
    try {
        const { du_an_id, tieu_de, ngay_lam, gio_bat_dau, gio_ket_thuc, dia_diem, ghi_chu, luong_theo_gio: customRate, thoi_gian_bat_dau: bodyStartIso, thoi_gian_ket_thuc: bodyEndIso } = req.body;
        if (!du_an_id) {
            return res.status(400).json({ success: false, message: "Vui lÃ²ng chá»n NÆ¡i làm viá»‡c / Dá»± Ã¡n" });
        }
        if (!ngay_lam || !gio_bat_dau || !gio_ket_thuc) {
            return res.status(400).json({ success: false, message: "Vui lÃ²ng nháº­p Ngày làm, Giá» báº¯t Ä‘áº§u và Giá» káº¿t thÃºc" });
        }

        const duAn = await DuAn.findOne({ _id: du_an_id, user_id: req.user._id });
        if (!duAn) {
            return res.status(404).json({ success: false, message: "KhÃ´ng tÃ¬m tháº¥y nÆ¡i làm viá»‡c" });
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

        // Tá»± Ä‘á»™ng táº¡o sá»± kiá»‡n lá»‹ch
        try {
            const desc = `ðŸª NÆ¡i làm: ${duAn.ten_du_an}\nâ±ï¸ Thá»i gian: ${gio_bat_dau} - ${gio_ket_thuc} (${so_gio_lam} giá»)\nðŸ’° LÆ°Æ¡ng ca: ${tien_luong_ca.toLocaleString("vi-VN")}Ä‘${dia_diem || duAn.dia_chi ? `\nðŸ“ Äá»‹a chá»‰: ${dia_diem || duAn.dia_chi}` : ""}`;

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
            console.error("Lá»—i táº¡o sá»± kiá»‡n lá»‹ch:", evErr);
        }

        const populated = await CaLamViec.findById(caLamViec._id).populate("du_an_id", "ten_du_an mau_sac luong_theo_gio dia_chi loai_du_an");

        res.status(201).json({ success: true, message: "Táº¡o  viá»‡c thành cÃ´ng và Ä‘Ã£ tá»± Ä‘á»™ng thÃªm vào lá»‹ch", data: populated });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lá»—i táº¡o  viá»‡c: " + error.message });
    }
};

const bulkCreateCaLamViec = async (req, res) => {
    try {
        const { du_an_id, tieu_de, days_of_week, gio_bat_dau, gio_ket_thuc, tu_ngay, den_ngay, dia_diem, ghi_chu, luong_theo_gio: customRate } = req.body;

        if (!du_an_id) {
            return res.status(400).json({ success: false, message: "Vui lÃ²ng chá»n NÆ¡i làm viá»‡c / Dá»± Ã¡n" });
        }
        if (!days_of_week || !Array.isArray(days_of_week) || days_of_week.length === 0) {
            return res.status(400).json({ success: false, message: "Vui lÃ²ng chá»n Ã­t nháº¥t 1 thá»© trong tuáº§n Ä‘á»ƒ láº·p" });
        }
        if (!gio_bat_dau || !gio_ket_thuc || !tu_ngay || !den_ngay) {
            return res.status(400).json({ success: false, message: "Vui lÃ²ng nháº­p Ä‘áº§y Ä‘á»§ ngày báº¯t Ä‘áº§u, ngày káº¿t thÃºc và khung giá»" });
        }

        const duAn = await DuAn.findOne({ _id: du_an_id, user_id: req.user._id });
        if (!duAn) {
            return res.status(404).json({ success: false, message: "KhÃ´ng tÃ¬m tháº¥y nÆ¡i làm viá»‡c" });
        }

        const startRange = new Date(tu_ngay);
        const endRange = new Date(den_ngay);
        if (endRange < startRange) {
            return res.status(400).json({ success: false, message: "Ngày káº¿t thÃºc pháº£i lá»›n hÆ¡n hoáº·c báº±ng ngày báº¯t Ä‘áº§u" });
        }

        const rate = (customRate !== undefined && customRate !== "" && !isNaN(Number(customRate)) && Number(customRate) > 0)
            ? Number(customRate)
            : (Number(duAn.luong_theo_gio) || 0);
        const now = new Date();

        const createdShifts = [];

        // Duyá»‡t tá»«ng ngày
        const cur = new Date(startRange);
        while (cur <= endRange) {
            const dayOfWeek = cur.getDay(); // 0 = CN, 1 = T2, ..., 6 = T7
            if (days_of_week.includes(dayOfWeek)) {
                const dateStr = cur.toISOString().split("T")[0];
                // Ghép ngày + giờ và gắn offset +07:00
                const startISO = new Date(ensureVnOffset(`${dateStr}T${gio_bat_dau}:00`));
                let endISO = new Date(ensureVnOffset(`${dateStr}T${gio_ket_thuc}:00`));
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
            }
            cur.setDate(cur.getDate() + 1);
        }

        if (createdShifts.length === 0) {
            return res.status(400).json({ success: false, message: "KhÃ´ng cÃ³ ngày nào khá»›p vá»›i cÃ¡c thá»© Ä‘Ã£ chá»n trong khoáº£ng thá»i gian này" });
        }

        const insertedShifts = await CaLamViec.insertMany(createdShifts);

        // Táº¡o sá»± kiá»‡n Lá»‹ch tÆ°Æ¡ng á»©ng
        const eventsToInsert = insertedShifts.map((sh) => ({
            user_id: req.user._id,
            du_an_id: duAn._id,
            ca_lam_viec_id: sh._id,
            loai_su_kien: "cong-viec",
            tieu_de: `[${duAn.ten_du_an}] ${sh.tieu_de}`,
            mo_ta: `ðŸª NÆ¡i làm: ${duAn.ten_du_an}\nâ±ï¸ Thá»i gian: ${sh.gio_bat_dau} - ${sh.gio_ket_thuc} (${sh.so_gio_lam} giá»)\nðŸ’° LÆ°Æ¡ng ca: ${sh.tien_luong_ca.toLocaleString("vi-VN")}Ä‘${sh.dia_diem ? `\nðŸ“ Äá»‹a chá»‰: ${sh.dia_diem}` : ""}`,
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
            message: `Thiáº¿t láº­p thành cÃ´ng ${insertedShifts.length}  viá»‡c và tá»± Ä‘á»™ng Ä‘á»“ng bá»™ vào Lá»‹ch!`,
            count: insertedShifts.length
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lá»—i thiáº¿t láº­p lá»‹ch hàng loáº¡t: " + error.message });
    }
};

const updateCaLamViec = async (req, res) => {
    try {
        const { id } = req.params;
        const caLamViec = await CaLamViec.findOne({ _id: id, user_id: req.user._id });
        if (!caLamViec) return res.status(404).json({ success: false, message: "KhÃ´ng tÃ¬m tháº¥y  viá»‡c" });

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

        // Cáº­p nháº­t sá»± kiá»‡n lá»‹ch
        try {
            const suKien = await SuKien.findOne({ ca_lam_viec_id: caLamViec._id, is_deleted: false });
            if (suKien) {
                suKien.thoi_gian_bat_dau = caLamViec.thoi_gian_bat_dau;
                suKien.thoi_gian_ket_thuc = caLamViec.thoi_gian_ket_thuc;
                if (caLamViec.trang_thai === "nghi_phep") {
                    suKien.tieu_de = `[Nghá»‰ phÃ©p] ${caLamViec.tieu_de}`;
                    suKien.mau_sac = "#94a3b8";
                } else if (caLamViec.trang_thai === "da_hoan_thanh") {
                    suKien.tieu_de = `[âœ“ ÄÃ£ làm] ${caLamViec.tieu_de}`;
                    suKien.mau_sac = "#10b981";
                } else {
                    suKien.tieu_de = `[${duAn?.ten_du_an || ""}] ${caLamViec.tieu_de}`;
                    suKien.mau_sac = duAn?.mau_sac || "#6366F1";
                }
                const desc = `ðŸª NÆ¡i làm: ${duAn?.ten_du_an || "Part-time"}\nâ±ï¸ Thá»i gian: ${caLamViec.gio_bat_dau} - ${caLamViec.gio_ket_thuc} (${caLamViec.so_gio_lam} giá»)\nðŸ’° LÆ°Æ¡ng ca: ${caLamViec.tien_luong_ca.toLocaleString("vi-VN")}Ä‘${caLamViec.dia_diem ? `\nðŸ“ Äá»‹a chá»‰: ${caLamViec.dia_diem}` : ""}`;
                suKien.mo_ta = desc;
                await suKien.save();
            }
        } catch (evErr) {
            console.error("Lá»—i Ä‘á»“ng bá»™ sá»­a  sang lá»‹ch:", evErr);
        }

        const populated = await CaLamViec.findById(caLamViec._id).populate("du_an_id", "ten_du_an mau_sac luong_theo_gio dia_chi loai_du_an");
        res.status(200).json({ success: true, message: "Cáº­p nháº­t  viá»‡c thành cÃ´ng", data: populated });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lá»—i cáº­p nháº­t  viá»‡c: " + error.message });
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
        res.status(200).json({ success: true, message: "XÃ³a  viá»‡c thành cÃ´ng" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lá»—i xÃ³a  viá»‡c: " + error.message });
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
