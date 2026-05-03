const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
// Routes
const propertiesRouter = require('./routes/properties');
const tenantsRouter = require('./routes/tenants');
const maintenanceRouter = require('./routes/maintenance');
const inspectionsRouter = require('./routes/inspections');
const workordersRouter = require('./routes/workorders');
const contactRouter = require('./routes/contact');

app.use('/api/properties', propertiesRouter);
app.use('/api/tenants', tenantsRouter);
app.use('/api/maintenance', maintenanceRouter);
app.use('/api/inspections', inspectionsRouter);
app.use('/api/workorders', workordersRouter);
app.use('/api/contact', contactRouter);

// Health check
app.get('/', (req, res) => {
  res.json({ message: 'Property Manager API is running' });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

