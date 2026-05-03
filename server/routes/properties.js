const express = require('express');
const router = express.Router();
const pool = require('../db');

// GET all properties (with optional search)
router.get('/', async (req, res) => {
  try {
    const { search } = req.query;

    let query = 'SELECT * FROM properties';
    let params = [];

    if (search) {
      query += `
        WHERE address ILIKE $1
        OR city ILIKE $1
        OR type ILIKE $1
        OR status ILIKE $1
      `;
      params.push(`%${search}%`);
    }

    query += ' ORDER BY created_at DESC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET a single property by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT * FROM properties WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Property not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST create a new property
router.post('/', async (req, res) => {
  try {
    const {
      address, city, state, zip, type,
      bedrooms, bathrooms, rent_amount, status, notes
    } = req.body;

    const result = await pool.query(
      `INSERT INTO properties
        (address, city, state, zip, type, bedrooms, bathrooms, rent_amount, status, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [address, city, state, zip, type, bedrooms, bathrooms, rent_amount, status || 'vacant', notes]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT update a property
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      address, city, state, zip, type,
      bedrooms, bathrooms, rent_amount, status, notes
    } = req.body;

    const result = await pool.query(
      `UPDATE properties SET
        address=$1, city=$2, state=$3, zip=$4, type=$5,
        bedrooms=$6, bathrooms=$7, rent_amount=$8, status=$9, notes=$10
       WHERE id=$11
       RETURNING *`,
      [address, city, state, zip, type, bedrooms, bathrooms, rent_amount, status, notes, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Property not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE a property
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM properties WHERE id = $1', [id]);
    res.json({ message: 'Property deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
