import express from 'express';
import { login, logout } from '../controllers/auth_control.js'
import { verifyToken } from '../services/auth.js';

const router = express.Router();

router.post('/login', login)
router.post('/logout', verifyToken, logout)

export default router;