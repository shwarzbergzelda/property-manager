const express = require('express');
const router = express.Router();
const pool = require('../db');

// GET all work orders
router.get('/', async (req, res) => {
  try {
    const { status, property_id } = req.query;

    let query = `
      SELECT
        w.*,
        p.address, p.city,
        i.scheduled_date, i.type AS inspection_type,
        m.title AS maintenance_title
      FROM work_orders w
      LEFT JOIN properties p ON w.property_id = p.id
      LEFT JOIN inspections i ON w.inspection_id = i.id
      LEFT JOIN maintenance_requests m ON w.maintenance_request_id = m.id
    `;

    let params = [];
    let conditions = [];

    if (status) {
      conditions.push(`w.status = $${params.length + 1}`);
      params.push(status);
    }

    if (property_id) {
      conditions.push(`w.property_id = $${params.length + 1}`);
      params.push(property_id);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY w.created_at DESC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET a single work order
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT
        w.*,
        p.address, p.city,
        i.scheduled_date, i.type AS inspection_type,
        m.title AS maintenance_title
       FROM work_orders w
       LEFT JOIN properties p ON w.property_id = p.id
       LEFT JOIN inspections i ON w.inspection_id = i.id
       LEFT JOIN maintenance_requests m ON w.maintenance_request_id = m.id
       WHERE w.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Work order not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST create a work order
router.post('/', async (req, res) => {
  try {
    const {
      property_id, inspection_id, maintenance_request_id,
      title, description, assigned_to, due_date, cost
    } = req.body;

    const result = await pool.query(
      `INSERT INTO work_orders
        (property_id, inspection_id, maintenance_request_id,
         title, description, assigned_to, due_date, cost, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'pending')
       RETURNING *`,
      [property_id, inspection_id || null, maintenance_request_id || null,
       title, description, assigned_to, due_date, cost]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH update work order status
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'in_progress', 'completed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }

    const result = await pool.query(
      `UPDATE work_orders SET status=$1 WHERE id=$2 RETURNING *`,
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Work order not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT update work order details
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, assigned_to, due_date, cost } = req.body;

    const result = await pool.query(
      `UPDATE work_orders
       SET title=$1, description=$2, assigned_to=$3, due_date=$4, cost=$5
       WHERE id=$6
       RETURNING *`,
      [title, description, assigned_to, due_date, cost, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Work order not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE a work order
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM work_orders WHERE id=$1', [id]);
    res.json({ message: 'Work order deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;