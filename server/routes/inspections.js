const express = require('express');
const router = express.Router();
const pool = require('../db');

// GET all inspections (with optional filters)
router.get('/', async (req, res) => {
  try {
    const { status, property_id, from, to } = req.query;

    let query = `
      SELECT
        i.*,
        p.address, p.city
      FROM inspections i
      LEFT JOIN properties p ON i.property_id = p.id
    `;

    let params = [];
    let conditions = [];

    if (status) {
      conditions.push(`i.status = $${params.length + 1}`);
      params.push(status);
    }

    if (property_id) {
      conditions.push(`i.property_id = $${params.length + 1}`);
      params.push(property_id);
    }

    // Date range filter — great for calendar views
    if (from) {
      conditions.push(`i.scheduled_date >= $${params.length + 1}`);
      params.push(from);
    }

    if (to) {
      conditions.push(`i.scheduled_date <= $${params.length + 1}`);
      params.push(to);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY i.scheduled_date ASC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET a single inspection
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT i.*, p.address, p.city
       FROM inspections i
       LEFT JOIN properties p ON i.property_id = p.id
       WHERE i.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Inspection not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST schedule a new inspection
router.post('/', async (req, res) => {
  try {
    const {
      property_id, scheduled_date,
      inspector_name, type, notes
    } = req.body;

    const result = await pool.query(
      `INSERT INTO inspections
        (property_id, scheduled_date, inspector_name, type, status, notes)
       VALUES ($1,$2,$3,$4,'scheduled',$5)
       RETURNING *`,
      [property_id, scheduled_date, inspector_name, type, notes]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH update inspection status
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const validStatuses = ['scheduled', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }

    const result = await pool.query(
      `UPDATE inspections
       SET status=$1, notes=$2
       WHERE id=$3
       RETURNING *`,
      [status, notes, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Inspection not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT update inspection details
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { scheduled_date, inspector_name, type, notes } = req.body;

    const result = await pool.query(
      `UPDATE inspections
       SET scheduled_date=$1, inspector_name=$2, type=$3, notes=$4
       WHERE id=$5
       RETURNING *`,
      [scheduled_date, inspector_name, type, notes, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Inspection not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE an inspection
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM inspections WHERE id=$1', [id]);
    res.json({ message: 'Inspection deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;