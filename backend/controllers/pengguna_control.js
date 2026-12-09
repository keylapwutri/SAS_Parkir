import database from "../config/database.js";
import Log_aktivitas from "../models/log_model.js";
import Pengguna from "../models/pengguna_model.js";
import bcrypt from "bcrypt"
import { handleError } from "../services/error_handler.js";

export const get_semua_pengguna = async(req, res) =>{
    try {
        const response = await Pengguna.findAll({
            attributes: {
                exclude: ["password"]
            }
        });
        res.status(200).json(response);
    } catch (error) {
        console.log(error.message);
    }
}

export const get_pengguna = async(req, res) =>{
    try {
        const response = await Pengguna.findOne({
            where: {
                id_pengguna: req.params.id
            },
            attributes: {
                exclude: ["password"]
            }
        });
        res.status(200).json(response);
    } catch (error) {
        console.log(error.message);
    }
}


export const tambah_pengguna = async (req, res) => {
    let t;

    try {
        t = await database.transaction();

        const {
            nama_lengkap,
            nama_pengguna,
            password,
            role
        } = req.body;

        const id_pengguna = req.user?.id_pengguna;

        if (!id_pengguna) {
            await t.rollback();
            return res.status(401).json({
                msg: "ID pengguna tidak ditemukan."
            });
        }

        // Cek username
        const cekPengguna = await Pengguna.findOne({
            where: { nama_pengguna },
            transaction: t
        });

        if (cekPengguna) {
            await t.rollback();
            return res.status(400).json({
                msg: "Username sudah digunakan!"
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Tambahkan pengguna
        const pengguna = await Pengguna.create({
            nama_lengkap,
            nama_pengguna,
            password: passwordHash,
            role,
            status_aktif: false
        }, {
            transaction: t
        });

        // Catat aktivitas
        await Log_aktivitas.create({
            id_pengguna,
            aktivitas: `Menambahkan akun pengguna ${pengguna.nama_pengguna}`
        }, {
            transaction: t
        });

        await t.commit();

        return res.status(201).json({
            msg: "Pengguna ditambahkan."
        });

    } catch (error) {
        if (t && !t.finished) await t.rollback();

        console.log(error);

        return handleError(
            res,
            error,
            "Gagal menambahkan pengguna."
        );
    }
};



export const update_pengguna = async (req, res) => {
    let t;

    try {
        t = await database.transaction();

        const {
            nama_lengkap,
            nama_pengguna,
            password,
            role
        } = req.body;

        const id_pengguna = req.user?.id_pengguna;

        if (!id_pengguna) {
            await t.rollback();
            return res.status(401).json({
                msg: "ID pengguna tidak ditemukan."
            });
        }

        // Cari pengguna
        const pengguna = await Pengguna.findByPk(req.params.id, {
            transaction: t
        });

        if (!pengguna) {
            await t.rollback();
            return res.status(404).json({
                msg: "Pengguna tidak ditemukan."
            });
        }

        // Cek username jika diubah
        if (nama_pengguna !== undefined) {
            const cekPengguna = await Pengguna.findOne({
                where: { nama_pengguna },
                transaction: t
            });

            if (
                cekPengguna &&
                String(cekPengguna.id_pengguna) !== String(pengguna.id_pengguna)
            ) {
                await t.rollback();
                return res.status(400).json({
                    msg: "Username sudah digunakan!"
                });
            }
        }

        // Siapkan data yang diperbarui
        const dataUpdate = {};

        if (nama_lengkap !== undefined)
            dataUpdate.nama_lengkap = nama_lengkap;

        if (nama_pengguna !== undefined)
            dataUpdate.nama_pengguna = nama_pengguna;

        if (password) {
            dataUpdate.password = await bcrypt.hash(password, 10);
        }

        if (role !== undefined)
            dataUpdate.role = role;

        // Perbarui pengguna
        await pengguna.update(dataUpdate, {
            transaction: t
        });

        // Catat aktivitas
        await Log_aktivitas.create({
            id_pengguna,
            aktivitas: `Memperbarui akun pengguna ${pengguna.nama_pengguna}`
        }, {
            transaction: t
        });

        await t.commit();

        return res.status(200).json({
            msg: "Pengguna berhasil diperbarui."
        });

    } catch (error) {
        if (t && !t.finished) await t.rollback();

        console.log(error);

        return handleError(
            res,
            error,
            "Gagal memperbarui pengguna."
        );
    }
};



export const hapus_pengguna = async (req, res) => {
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

        // Cari pengguna yang akan dihapus
        const pengguna = await Pengguna.findByPk(req.params.id, {
            transaction: t
        });

        if (!pengguna) {
            await t.rollback();
            return res.status(404).json({
                msg: "Pengguna tidak ditemukan."
            });
        }

        // Cegah pengguna menghapus akunnya sendiri
        if (String(id_pengguna) === String(pengguna.id_pengguna)) {
            await t.rollback();
            return res.status(400).json({
                msg: "Tidak dapat menghapus akun sendiri."
            });
        }

        const nama_pengguna = pengguna.nama_pengguna;

        // Catat aktivitas penghapusan
        await Log_aktivitas.create({
            id_pengguna,
            aktivitas: `Menghapus akun pengguna ${nama_pengguna}`
        }, {
            transaction: t
        });

        // Hapus pengguna
        await pengguna.destroy({
            transaction: t
        });

        await t.commit();

        return res.status(200).json({
            msg: "Pengguna berhasil dihapus."
        });

    } catch (error) {
        if (t && !t.finished) await t.rollback();

        console.log(error);

        return handleError(
            res,
            error,
            "Gagal menghapus pengguna."
        );
    }
};
