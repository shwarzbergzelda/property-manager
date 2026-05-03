const express = require('express');
const router = express.Router();
const pool = require('../db');
const nodemailer = require('nodemailer');

// Create the transporter — this is the "mail client" nodemailer uses to send
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// POST send an email to a tenant
router.post('/send', async (req, res) => {
  try {
    const { tenant_id, subject, message, sent_by } = req.body;

    // 1. Look up the tenant to get their email
    const tenantResult = await pool.query(
      'SELECT * FROM tenants WHERE id = $1',
      [tenant_id]
    );

    if (tenantResult.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    const tenant = tenantResult.rows[0];

    if (!tenant.email) {
      return res.status(400).json({ error: 'Tenant has no email on file' });
    }

    // 2. Send the email
    await transporter.sendMail({
      from: `"Property Management" <${process.env.EMAIL_USER}>`,
      to: tenant.email,
      subject: subject,
      text: message,
      // html version — gives a clean formatted look in email clients
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2d6a4f;">Property Management</h2>
          <p>Dear ${tenant.first_name} ${tenant.last_name},</p>
          <div style="background: #f4f4f4; padding: 16px; border-radius: 8px;">
            ${message.replace(/\n/g, '<br/>')}
          </div>
          <p style="color: #888; font-size: 12px; margin-top: 24px;">
            This message was sent by your property management team.
          </p>
        </div>
      `,
    });

    // 3. Log the message to the database
    const logResult = await pool.query(
      `INSERT INTO contact_log
        (tenant_id, sent_by, subject, message)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [tenant_id, sent_by || null, subject, message]
    );

    res.status(201).json({
      message: 'Email sent successfully',
      log: logResult.rows[0],
    });
  } catch (err) {
    console.error(err);  
    res.status(500).json({ error: err.message });
  }
});

// GET contact history for a specific tenant
router.get('/history/:tenantId', async (req, res) => {
  try {
    const { tenantId } = req.params;

    const result = await pool.query(
      `SELECT
        cl.*,
        t.first_name, t.last_name,
        u.name AS sent_by_name
       FROM contact_log cl
       LEFT JOIN tenants t ON cl.tenant_id = t.id
       LEFT JOIN users u ON cl.sent_by = u.id
       WHERE cl.tenant_id = $1
       ORDER BY cl.sent_at DESC`,
      [tenantId]
    );

    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET all contact history (full log across all tenants)
router.get('/history', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        cl.*,
        t.first_name, t.last_name,
        u.name AS sent_by_name
       FROM contact_log cl
       LEFT JOIN tenants t ON cl.tenant_id = t.id
       LEFT JOIN users u ON cl.sent_by = u.id
       ORDER BY cl.sent_at DESC
       LIMIT 100`
    );

    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;