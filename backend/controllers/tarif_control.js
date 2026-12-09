import database from "../config/database.js";
import Log_aktivitas from "../models/log_model.js";
import Tarif from "../models/tarif_model.js";
import { handleError } from "../services/error_handler.js";

export const get_semua_tarif = async(req, res) =>{
    try {
        const response = await Tarif.findAll();
        res.status(200).json(response);
    } catch (error) {
        console.log(error.message);
    }
}

export const get_tarif = async(req, res) =>{
    try {
        const response = await Tarif.findOne({
            where: {
                id_tarif: req.params.id
            }
        });
        res.status(200).json(response);
    } catch (error) {
        console.log(error.message);
    }
}


export const tambah_tarif = async (req, res) => {
    let t;

    try {
        t = await database.transaction();

        const id_pengguna = req.user?.id_pengguna;

        if (!id_pengguna) {
            await t.rollback();
            return res.status(401).json({
                msg: "ID pengguna tidak ditemukan."
            });
        }

        // Tambahkan tarif
        const tarif = await Tarif.create(req.body, {
            transaction: t
        });

        // Catat aktivitas
        await Log_aktivitas.create({
            id_pengguna,
            aktivitas: `Menambahkan tarif kendaraan ${tarif.jenis_kendaraan}`
        }, {
            transaction: t
        });

        await t.commit();

        return res.status(201).json({
            msg: "Tarif ditambahkan."
        });

    } catch (error) {
        if (t && !t.finished) await t.rollback();

        console.log(error);

        return handleError(
            res,
            error,
            "Gagal menambahkan tarif."
        );
    }
};



export const update_tarif = async (req, res) => {
    let t;

    try {
        t = await database.transaction();

        const id_pengguna = req.user?.id_pengguna;

        if (!id_pengguna) {
            await t.rollback();
            return res.status(401).json({
                msg: "ID pengguna tidak ditemukan."
            });
        }

        // Cari tarif
        const tarif = await Tarif.findByPk(req.params.id, {
            transaction: t
        });

        if (!tarif) {
            await t.rollback();
            return res.status(404).json({
                msg: "Tarif tidak ditemukan."
            });
        }

        // Perbarui tarif
        await tarif.update(req.body, {
            transaction: t
        });

        // Catat aktivitas
        await Log_aktivitas.create({
            id_pengguna,
            aktivitas: `Memperbarui tarif kendaraan ${tarif.jenis_kendaraan}`
        }, {
            transaction: t
        });

        await t.commit();

        return res.status(200).json({
            msg: "Tarif diperbarui."
        });

    } catch (error) {
        if (t && !t.finished) await t.rollback();

        console.log(error);

        return handleError(
            res,
            error,
            "Gagal memperbarui tarif."
        );
    }
};



export const hapus_tarif = async (req, res) => {
    let t;

    try {
        t = await database.transaction();

        const id_pengguna = req.user?.id_pengguna;

        if (!id_pengguna) {
            await t.rollback();
            return res.status(401).json({
                msg: "ID pengguna tidak ditemukan."
            });
        }

        // Cari tarif yang akan dihapus
        const tarif = await Tarif.findByPk(req.params.id, {
            transaction: t
        });

        if (!tarif) {
            await t.rollback();
            return res.status(404).json({
                msg: "Tarif tidak ditemukan."
            });
        }

        const jenis_kendaraan = tarif.jenis_kendaraan;

        // Catat aktivitas
        await Log_aktivitas.create({
            id_pengguna,
            aktivitas: `Menghapus tarif kendaraan ${jenis_kendaraan}`
        }, {
            transaction: t
        });

        // Hapus tarif
        await tarif.destroy({
            transaction: t
        });

        await t.commit();

        return res.status(200).json({
            msg: "Tarif berhasil dihapus."
        });

    } catch (error) {
        if (t && !t.finished) await t.rollback();

        console.log(error);

        return handleError(
            res,
            error,
            "Gagal menghapus tarif."
        );
    }
};
