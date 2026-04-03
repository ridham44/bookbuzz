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

app.use((err, req, res, next) => {
	if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
		return res.status(400).json({
			success: false,
			message: 'Invalid JSON payload. Use valid JSON with double-quoted keys and no trailing commas.',
		});
	}

	return next(err);
});

module.exports = app;