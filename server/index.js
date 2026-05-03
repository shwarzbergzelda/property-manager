const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
const propertiesRouter = require('./routes/properties');
const tenantsRouter = require('./routes/tenants');

app.use('/api/properties', propertiesRouter);
app.use('/api/tenants', tenantsRouter);

// Health check
app.get('/', (req, res) => {
  res.json({ message: 'Property Manager API is running' });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

