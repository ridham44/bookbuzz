const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const path = require('path');

dotenv.config();
connectDB();

const app = express();

app.use(express.json());
app.use(cors({ origin: '*' }));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const routes = require('./routes');
app.use('/api', routes);

module.exports = app;