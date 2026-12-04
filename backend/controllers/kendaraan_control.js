import Kendaraan from "../models/kendaraan_model.js";
import Pengguna from "../models/pengguna_model.js";
import Log_aktivitas from "../models/log_model.js";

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

export const tambah_kendaraan = async(req, res) =>{
    try {
        await Kendaraan.create(req.body);

        await Log_aktivitas.create({
            id_pengguna: Pengguna.id_pengguna,
            aktivitas: `Menambahkan kendaraan ${Kendaraan.nomor_polisi}` 
        });
        res.status(201).json({msg: "Kendaraan ditambahkan."});
    } catch (error) {
        console.log(error.message);
    }
}

export const update_kendaraan = async(req, res) =>{
    try {
        await Kendaraan.update(req.body, {
            where: {
                id_kendaraan: req.params.id
            }
        });

        await Log_aktivitas.create({
            id_pengguna: Pengguna.id_pengguna,
            aktivitas: `Memperbarui kendaraan ${Kendaraan.nomor_polisi}` 
        });
        res.status(200).json({msg: "Kendaraan diperbarui."});
    } catch (error) {
        console.log(error.message);

        res.status(400).json({
            msg: "Gagal memperbarui kendaraan.",
            error: error.message
        });
    }
}

export const hapus_kendaraan = async(req, res) => {
    try{
        await Kendaraan.destroy({
            where:{
                id_kendaraan: req.params.id
            }
        });

        await Log_aktivitas.create({
            id_pengguna: Pengguna.id_pengguna,
            aktivitas: `Menghapus kendaraan ${Kendaraan.nomor_polisi}` 
        });
        res.status(201).json({msg: "kendaraan berhasil dihapus."});
    }
    catch (error) {
        console.log(error.message);

        res.status(400).json({
            msg: "gagal menghapus kendaraan.",
            error: error.message
        })
    }
}