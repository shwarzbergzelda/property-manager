const express = require('express');
const router = express.Router();
const pool = require('../db');

// GET all maintenance requests (with optional filters)
router.get('/', async (req, res) => {
  try {
    const { status, priority, property_id, search } = req.query;

    let query = `
      SELECT
        m.*,
        p.address, p.city,
        t.first_name, t.last_name, t.email, t.phone
      FROM maintenance_requests m
      LEFT JOIN properties p ON m.property_id = p.id
      LEFT JOIN tenants t ON m.tenant_id = t.id
    `;

    let params = [];
    let conditions = [];

    if (status) {
      conditions.push(`m.status = $${params.length + 1}`);
      params.push(status);
    }

    if (priority) {
      conditions.push(`m.priority = $${params.length + 1}`);
      params.push(priority);
    }

    if (property_id) {
      conditions.push(`m.property_id = $${params.length + 1}`);
      params.push(property_id);
    }

    if (search) {
      conditions.push(`
        (m.title ILIKE $${params.length + 1}
        OR m.description ILIKE $${params.length + 1}
        OR p.address ILIKE $${params.length + 1})
      `);
      params.push(`%${search}%`);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY m.submitted_at DESC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET a single maintenance request by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT
        m.*,
        p.address, p.city,
        t.first_name, t.last_name, t.email, t.phone
       FROM maintenance_requests m
       LEFT JOIN properties p ON m.property_id = p.id
       LEFT JOIN tenants t ON m.tenant_id = t.id
       WHERE m.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Request not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST create a new maintenance request
router.post('/', async (req, res) => {
  try {
    const {
      property_id, tenant_id,
      title, description, priority
    } = req.body;

    const result = await pool.query(
      `INSERT INTO maintenance_requests
        (property_id, tenant_id, title, description, priority, status)
       VALUES ($1,$2,$3,$4,$5,'open')
       RETURNING *`,
      [property_id, tenant_id, title, description, priority || 'medium']
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH update status of a request
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['open', 'in_progress', 'completed', 'closed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }

    // If marking completed, record the timestamp
    const completed_at = status === 'completed' ? new Date() : null;

    const result = await pool.query(
      `UPDATE maintenance_requests
       SET status=$1, completed_at=$2
       WHERE id=$3
       RETURNING *`,
      [status, completed_at, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Request not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT update a maintenance request
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, priority } = req.body;

    const result = await pool.query(
      `UPDATE maintenance_requests
       SET title=$1, description=$2, priority=$3
       WHERE id=$4
       RETURNING *`,
      [title, description, priority, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Request not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE a maintenance request
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query(
      'DELETE FROM maintenance_requests WHERE id=$1',
      [id]
    );
    res.json({ message: 'Maintenance request deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;