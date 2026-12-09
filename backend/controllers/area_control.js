import database from "../config/database.js";
import Area from "../models/area_model.js";
import Log_aktivitas from "../models/log_model.js";
import Pengguna from "../models/pengguna_model.js";
import { handleError } from "../services/error_handler.js";

export const get_semua_area = async(req, res) =>{
    try {
        const response = await Area.findAll();
        res.status(200).json(response);
    } catch (error) {
        console.log(error.message);
    }
}

export const get_area = async(req, res) =>{
    try {
        const response = await Area.findOne({
            where: {
                id_area: req.params.id
            }
        });
        res.status(200).json(response);
    } catch (error) {
        console.log(error.message);
    }
}


export const tambah_area = async (req, res) => {
    const t = await database.transaction();

    try {
        const id_pengguna = req.user?.id_pengguna;

        if (!id_pengguna) {
            await t.rollback();
            return res.status(401).json({
                msg: "ID pengguna tidak ditemukan."
            });
        }

        // Tambahkan area
        const area = await Area.create(req.body, {
            transaction: t
        });

        // Catat aktivitas
        await Log_aktivitas.create({
            id_pengguna,
            aktivitas: `Menambahkan area ${area.nama_area}`
        }, {
            transaction: t
        });

        await t.commit();

        return res.status(201).json({
            msg: "Area ditambahkan."
        });

    } catch (error) {
        await t.rollback();
        console.log(error);

        return handleError(
            res,
            error,
            "Gagal menambahkan area."
        );
    }
};



export const update_area = async (req, res) => {
    const t = await database.transaction();

    try {
        const id_pengguna = req.user?.id_pengguna;

        if (!id_pengguna) {
            await t.rollback();
            return res.status(401).json({
                msg: "ID pengguna tidak ditemukan."
            });
        }

        // Cari area berdasarkan ID
        const area = await Area.findByPk(req.params.id, {
            transaction: t
        });

        if (!area) {
            await t.rollback();
            return res.status(404).json({
                msg: "Area tidak ditemukan."
            });
        }

        // Perbarui data area
        await area.update(req.body, {
            transaction: t
        });

        // Catat aktivitas
        await Log_aktivitas.create({
            id_pengguna,
            aktivitas: `Memperbarui area ${area.nama_area}`
        }, {
            transaction: t
        });

        await t.commit();

        return res.status(200).json({
            msg: "Area diperbarui."
        });

    } catch (error) {
        await t.rollback();
        console.log(error);

        return handleError(
            res,
            error,
            "Gagal memperbarui area."
        );
    }
};



export const hapus_area = async (req, res) => {
    const t = await database.transaction();

    try {
        const id_pengguna = req.user?.id_pengguna;

        if (!id_pengguna) {
            await t.rollback();
            return res.status(401).json({
                msg: "ID pengguna tidak ditemukan."
            });
        }

        // Cari area yang akan dihapus
        const area = await Area.findByPk(req.params.id, {
            transaction: t
        });

        if (!area) {
            await t.rollback();
            return res.status(404).json({
                msg: "Area tidak ditemukan."
            });
        }

        // Simpan nama area sebelum dihapus
        const nama_area = area.nama_area;

        // Catat aktivitas penghapusan
        await Log_aktivitas.create({
            id_pengguna,
            aktivitas: `Menghapus area ${nama_area}`
        }, {
            transaction: t
        });

        // Hapus area
        await area.destroy({
            transaction: t
        });

        await t.commit();

        return res.status(200).json({
            msg: "Area berhasil dihapus."
        });

    } catch (error) {
        await t.rollback();
        console.log(error);

        return handleError(
            res,
            error,
            "Gagal menghapus area."
        );
    }
};
