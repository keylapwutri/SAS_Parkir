import { Op, fn, col } from "sequelize";
import Transaksi from "../models/transaksi_model.js";
import Area from "../models/area_model.js";

export const rekap_transaksi = async (req, res) => {
    try {
        const {
            tanggal,
            bulan,
            tahun,
            id_area
        } = req.query;

        // Hanya menghitung transaksi yang selesai
        const where = {
            status_transaksi: "selesai"
        };

        // Filter tanggal tertentu
        if (tanggal) {
            where.waktu_keluar = {
                [Op.gte]: new Date(`${tanggal}T00:00:00`),
                [Op.lt]: new Date(
                    new Date(`${tanggal}T00:00:00`).getTime()
                    + 24 * 60 * 60 * 1000
                )
            };
        }

        // Filter bulan dan tahun
        else if (bulan && tahun) {
            const awal = new Date(
                Number(tahun),
                Number(bulan) - 1,
                1
            );

            const akhir = new Date(
                Number(tahun),
                Number(bulan),
                1
            );

            where.waktu_keluar = {
                [Op.gte]: awal,
                [Op.lt]: akhir
            };
        }

        // Filter tahun saja
        else if (tahun) {
            where.waktu_keluar = {
                [Op.gte]: new Date(Number(tahun), 0, 1),
                [Op.lt]: new Date(Number(tahun) + 1, 0, 1)
            };
        }

        // Filter area
        if (id_area) {
            where.id_area = id_area;
        }

        // Hitung total transaksi
        const total_transaksi = await Transaksi.count({
            where
        });

        // Hitung total pendapatan
        const total_pendapatan = await Transaksi.sum(
            "tarif_total",
            { where }
        );

        // Rekap transaksi berdasarkan area
        const rekap_area = await Transaksi.findAll({
            attributes: [
                "id_area",
                [fn("COUNT", col("id_transaksi")), "jumlah_transaksi"],
                [fn("SUM", col("tarif_total")), "total_pendapatan"]
            ],
            where,
            include: [{
                model: Area,
                as: "area",
                attributes: ["nama_area"]
            }],
            group: [
                "id_area",
                "area.id_area",
                "area.nama_area"
            ],
            raw: true
        });

        return res.status(200).json({
            msg: "Rekap transaksi berhasil diambil.",
            data: {
                total_transaksi,
                total_pendapatan: Number(total_pendapatan || 0),
                rekap_area
            }
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            msg: "Gagal mengambil rekap transaksi."
        });
    }
};
