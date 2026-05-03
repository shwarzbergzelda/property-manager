const express = require('express');
const router = express.Router();
const pool = require('../db');

// GET all tenants (with optional search)
router.get('/', async (req, res) => {
  try {
    const { search, status } = req.query;

    let query = `
      SELECT t.*, p.address, p.city
      FROM tenants t
      LEFT JOIN properties p ON t.property_id = p.id
    `;
    let params = [];
    let conditions = [];

    if (search) {
      conditions.push(`
        (t.first_name ILIKE $${params.length + 1}
        OR t.last_name ILIKE $${params.length + 1}
        OR t.email ILIKE $${params.length + 1}
        OR t.phone ILIKE $${params.length + 1}
        OR p.address ILIKE $${params.length + 1})
      `);
      params.push(`%${search}%`);
    }

    if (status) {
      conditions.push(`t.status = $${params.length + 1}`);
      params.push(status);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY t.last_name ASC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET all tenants for a specific property
router.get('/property/:propertyId', async (req, res) => {
  try {
    const { propertyId } = req.params;

    const result = await pool.query(
      `SELECT * FROM tenants
       WHERE property_id = $1
       ORDER BY created_at DESC`,
      [propertyId]
    );

    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET a single tenant by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT t.*, p.address, p.city, p.state, p.zip
       FROM tenants t
       LEFT JOIN properties p ON t.property_id = p.id
       WHERE t.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST move in a new tenant
router.post('/move-in', async (req, res) => {
  const client = await pool.connect();
  try {
    const {
      property_id, first_name, last_name,
      email, phone, lease_start, lease_end, notes
    } = req.body;

    await client.query('BEGIN');

    // Insert the tenant
    const tenantResult = await client.query(
      `INSERT INTO tenants
        (property_id, first_name, last_name, email, phone, lease_start, lease_end, status, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'active',$8)
       RETURNING *`,
      [property_id, first_name, last_name, email, phone, lease_start, lease_end, notes]
    );

    // Update the property status to occupied
    await client.query(
      `UPDATE properties SET status = 'occupied' WHERE id = $1`,
      [property_id]
    );

    await client.query('COMMIT');

    res.status(201).json(tenantResult.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

// PUT update tenant info
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      first_name, last_name, email,
      phone, lease_start, lease_end, notes
    } = req.body;

    const result = await pool.query(
      `UPDATE tenants SET
        first_name=$1, last_name=$2, email=$3,
        phone=$4, lease_start=$5, lease_end=$6, notes=$7
       WHERE id=$8
       RETURNING *`,
      [first_name, last_name, email, phone, lease_start, lease_end, notes, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH give notice
router.patch('/:id/notice', async (req, res) => {
  try {
    const { id } = req.params;
    const { move_out_date } = req.body;

    const result = await pool.query(
      `UPDATE tenants
       SET status='notice', move_out_date=$1
       WHERE id=$2
       RETURNING *`,
      [move_out_date, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH start eviction
router.patch('/:id/evict', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE tenants
       SET status='eviction'
       WHERE id=$1
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH move out a tenant
router.patch('/:id/move-out', async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { move_out_date } = req.body;

    await client.query('BEGIN');

    // Get the tenant first so we know which property to update
    const tenantResult = await client.query(
      'SELECT * FROM tenants WHERE id = $1',
      [id]
    );

    if (tenantResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Tenant not found' });
    }

    const tenant = tenantResult.rows[0];

    // Mark tenant as past
    const updatedTenant = await client.query(
      `UPDATE tenants
       SET status='past', move_out_date=$1, property_id=NULL
       WHERE id=$2
       RETURNING *`,
      [move_out_date || new Date(), id]
    );

    // Check if property has any remaining active tenants
    const remainingTenants = await client.query(
      `SELECT id FROM tenants
       WHERE property_id=$1 AND status IN ('active','notice','eviction')`,
      [tenant.property_id]
    );

    // If nobody left, mark property vacant
    if (remainingTenants.rows.length === 0) {
      await client.query(
        `UPDATE properties SET status='vacant' WHERE id=$1`,
        [tenant.property_id]
      );
    }

    await client.query('COMMIT');
    res.json(updatedTenant.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

// DELETE a tenant record
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM tenants WHERE id=$1', [id]);
    res.json({ message: 'Tenant deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;