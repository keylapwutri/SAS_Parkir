import express from 'express';
import { rekap_transaksi } from '../controllers/laporan_control.js';
import { allowRole, verifyToken } from '../services/auth.js';

const router = express.Router();

router.get('/laporan/transaksi', verifyToken, allowRole("owner"), rekap_transaksi);

export default router;