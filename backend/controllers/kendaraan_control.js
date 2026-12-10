import database from "../config/database.js";
import Kendaraan from "../models/kendaraan_model.js";
import Pengguna from "../models/pengguna_model.js";
import Log_aktivitas from "../models/log_model.js";
import { handleError } from "../services/error_handler.js";

export const get_semua_kendaraan = async(req, res) =>{
    try {
        const response = await Kendaraan.findAll();
        res.status(200).json(response);
    } catch (error) {
        console.log(error.message);
    }
}

export const get_kendaraan = async(req, res) =>{
    try {
        const response = await Kendaraan.findOne({
            where: {
                id_kendaraan: req.params.id
            }
        });
        res.status(200).json(response);
    } catch (error) {
        console.log(error.message);
    }
}


export const tambah_kendaraan = async (req, res) => {
    const t = await database.transaction();

    try {
        // Pastikan pengguna sudah teridentifikasi
        const id_pengguna = req.user?.id_pengguna;

        if (!id_pengguna) {
            await t.rollback();
            return res.status(401).json({
                msg: "ID pengguna tidak ditemukan. Silakan login kembali."
            });
        }

        // Normalisasi nomor polisi
        const nomor_polisi = String(req.body.nomor_polisi || "")
            .replace(/\s+/g, "")
            .toUpperCase();

        if (!nomor_polisi) {
            await t.rollback();
            return res.status(400).json({
                msg: "Nomor polisi wajib diisi."
            });
        }

        // Tambahkan kendaraan
        const kendaraan = await Kendaraan.create(req.body, {
            transaction: t
        });

        // Catat aktivitas
        await Log_aktivitas.create({
            id_pengguna,
            aktivitas: `Menambahkan kendaraan ${kendaraan.nomor_polisi}`
        }, {
            transaction: t
        });

        // Simpan semua perubahan
        await t.commit();

        return res.status(201).json({
            msg: "Kendaraan ditambahkan."
        });

    } catch (error) {
        await t.rollback();

        console.log(error);

        return handleError(
            res,
            error,
            "Gagal menambahkan kendaraan."
        );
    }
};



export const update_kendaraan = async (req, res) => {
    const t = await database.transaction();

    try {
        const id_pengguna = req.user?.id_pengguna;

        if (!id_pengguna) {
            await t.rollback();
            return res.status(401).json({
                msg: "ID pengguna tidak ditemukan. Silakan login kembali."
            });
        }

        // Cari kendaraan
        const kendaraan = await Kendaraan.findByPk(req.params.id, {
            transaction: t
        });

        if (!kendaraan) {
            await t.rollback();
            return res.status(404).json({
                msg: "Kendaraan tidak ditemukan."
            });
        }

        // Normalisasi nomor polisi
        const nomor_polisi = String(req.body.nomor_polisi || "")
            .replace(/\s+/g, "")
            .toUpperCase();

        if (!nomor_polisi) {
            await t.rollback();
            return res.status(400).json({
                msg: "Nomor polisi wajib diisi."
            });
        }
        
        // Perbarui kendaraan
        await kendaraan.update(req.body, {
            transaction: t
        });

        // Catat aktivitas
        await Log_aktivitas.create({
            id_pengguna,
            aktivitas: `Memperbarui kendaraan ${kendaraan.nomor_polisi}`
        }, {
            transaction: t
        });

        await t.commit();

        return res.status(200).json({
            msg: "Kendaraan diperbarui."
        });

    } catch (error) {
        await t.rollback();

        console.log(error);

        return handleError(
            res,
            error,
            "Gagal memperbarui kendaraan."
        );
    }
};


export const hapus_kendaraan = async (req, res) => {
    const t = await database.transaction();

    try {
        // Cari kendaraan yang akan dihapus
        const kendaraan = await Kendaraan.findByPk(
            req.params.id,
            { transaction: t }
        );

        if (!kendaraan) {
            await t.rollback();

            return res.status(404).json({
                msg: "Kendaraan tidak ditemukan."
            });
        }

        // Catat aktivitas pengguna yang sedang login
        await Log_aktivitas.create({
            id_pengguna: req.user.id_pengguna,
            aktivitas: `Menghapus kendaraan ${kendaraan.nomor_polisi}`
        }, {
            transaction: t
        });

        // Hapus kendaraan
        await kendaraan.destroy({
            transaction: t
        });

        // Simpan kedua perubahan
        await t.commit();

        return res.status(200).json({
            msg: "Kendaraan berhasil dihapus."
        });

    } catch (error) {
        await t.rollback();

        return handleError(
            res,
            error,
            "Gagal menghapus kendaraan."
        );
    }
};