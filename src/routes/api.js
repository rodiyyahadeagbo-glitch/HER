import express from 'express';
import { supabase } from '../db/supabase.js';

const router = express.Router();

// 1. GET /api/sales — Get all sales (filtered by phone if provided)
router.get('/sales', async (req, res) => {
    const { phone } = req.query;

    try {
        let query = supabase
            .from('sales')
            .select('*')
            .order('timestamp', { ascending: false });

        // If phone is provided, add the filter. If not, skip it!
        if (phone) {
            query = query.eq('trader_phone', phone);
        }

        const { data, error } = await query;

        if (error) throw error;
        return res.json(data);
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

// 2. GET /api/inventory — Get current stock (filtered by phone if provided)
router.get('/inventory', async (req, res) => {
    const { phone } = req.query;

    try {
        let query = supabase
            .from('inventory')
            .select('*');

        if (phone) {
            query = query.eq('trader_phone', phone);
        }

        const { data, error } = await query;

        if (error) throw error;
        return res.json(data);
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

// 3. GET /api/alerts — Get all payment verifications (filtered by phone if provided)
router.get('/alerts', async (req, res) => {
    const { phone } = req.query;

    try {
        let query = supabase
            .from('alerts')
            .select('*')
            .order('timestamp', { ascending: false });

        if (phone) {
            query = query.eq('trader_phone', phone);
        }

        const { data, error } = await query;

        if (error) throw error;
        return res.json(data);
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

// 4. POST /api/reminders — Create a new reminder manually if needed
router.post('/reminders', async (req, res) => {
    const { phone, message, remind_at } = req.body;

    try {
        const { data, error } = await supabase
            .from('reminders')
            .insert([
                {
                    trader_phone: phone,
                    message: message,
                    remind_at: new Date(remind_at),
                    delivered: false
                }
            ]);

        if (error) throw error;
        return res.status(201).json({ success: true, data });
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

export default router;