/*
 * Main server file for the Blood Bank Management System (BBMS).
 * This file sets up an Express server, connects to a MySQL database,
 * and defines the API endpoints (routes) for managing donors and blood stock.
 * THIS VERSION IS UPDATED TO MATCH YOUR SPECIFIC DATABASE SCHEMA.
 */

// 1. Import necessary packages
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const path = require('path');

// 2. Initialize Express app and set the port
const app = express();
const port = 3000;

// 3. Middleware setup
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 4. Database connection configuration
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '9305@Aryan',
    database: 'dbms'
}).promise();

// Async function to connect to the database
async function connectToDatabase() {
    try {
        await db.connect();
        console.log('Successfully connected to the MySQL database.');
    } catch (err) {
        console.error('Database connection failed:', err.stack);
    }
}

connectToDatabase();

// --- API ROUTES ---

// == DONOR MANAGEMENT ==

// GET: Fetch all donor details
app.get('/api/donors', async (req, res) => {
    try {
        // Using your column names like 'donorId', 'bloodGroup'
        const [rows] = await db.query('SELECT * FROM donor ORDER BY name');
        res.status(200).json(rows);
    } catch (err) {
        console.error('Error fetching donors:', err);
        res.status(500).json({ message: 'Failed to fetch donor data.' });
    }
});

// POST: Add a new blood donor
app.post('/api/donors', async (req, res) => {
    // Using your exact column names from the frontend form
    const { donorId, name, fatherName, motherName, DOB, MobileNo, gender, email, bloodGroup, city, address } = req.body;

    // Basic validation
    if (!donorId || !name || !MobileNo || !bloodGroup) {
        return res.status(400).json({ message: 'Donor ID, Name, Mobile No, and Blood Group are required fields.' });
    }

    const newDonorQuery = 'INSERT INTO donor (donorId, name, fatherName, motherName, DOB, MobileNo, gender, email, bloodGroup, city, address) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';

    try {
        await db.query(newDonorQuery, [donorId, name, fatherName, motherName, DOB, MobileNo, gender, email, bloodGroup, city, address]);
        res.status(201).json({ message: 'New donor added successfully.' });
    } catch (err) {
        console.error('Error adding new donor:', err);
        // Handle duplicate donorId error
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Error: A donor with this ID already exists.' });
        }
        res.status(500).json({ message: 'Failed to add new donor.' });
    }
});

// DELETE: Delete a blood donor by ID
app.delete('/api/donors/:id', async (req, res) => {
    const { id } = req.params;
    if (!id) {
        return res.status(400).json({ message: 'Donor ID is required.' });
    }

    try {
        // Using your column name 'donorId'
        const [result] = await db.query('DELETE FROM donor WHERE donorId = ?', [id]);
        if (result.affectedRows > 0) {
            res.status(200).json({ message: 'Donor deleted successfully.' });
        } else {
            res.status(404).json({ message: 'Donor not found.' });
        }
    } catch (err) {
        console.error('Error deleting donor:', err);
        res.status(500).json({ message: 'Failed to delete donor.' });
    }
});

// == STOCK MANAGEMENT ==

// GET: Fetch all blood stock details
// ... existing code ...
// API endpoint to get the current blood stock levels
app.get('/api/stock', async (req, res) => {
    try {
        // UPDATED QUERY: This now gets units from the stock table AND counts donors from the donor table for each blood group.
        const query = `
            SELECT 
                s.bloodGroup, 
                s.units,
                (SELECT COUNT(*) FROM donor d WHERE d.bloodGroup = s.bloodGroup) AS donorCount
            FROM 
                stock s 
            ORDER BY 
                s.bloodGroup
        `;
        const [rows] = await db.query(query);
        res.status(200).json(rows);
    } catch (err) {
        console.error('Error fetching stock data:', err);
        res.status(500).json({ message: 'Failed to fetch stock data from the database.' });
    }
});

// POST: Update blood stock (increase or decrease)
app.post('/api/stock/update', async (req, res) => {
    const { bloodGroup, units } = req.body; // Using your column name 'bloodGroup'
    const changeInUnits = parseInt(units, 10);

    if (!bloodGroup || isNaN(changeInUnits)) {
        return res.status(400).json({ message: 'Valid Blood Group and Units are required.' });
    }

    const updateQuery = 'UPDATE stock SET units = units + ? WHERE bloodGroup = ? AND units + ? >= 0';

    try {
        const [result] = await db.query(updateQuery, [changeInUnits, bloodGroup, changeInUnits]);
        if (result.affectedRows > 0) {
            res.status(200).json({ message: 'Stock updated successfully.' });
        } else {
            res.status(400).json({ message: 'Update failed. Not enough units in stock or invalid blood group.' });
        }
    } catch (err) {
        console.error('Error updating stock:', err);
        res.status(500).json({ message: 'Failed to update stock.' });
    }
});


// --- Serve Frontend Pages ---
app.get('/', (req, res) => { res.sendFile(path.join(__dirname, 'public', 'login.html')); });
app.get('/dashboard', (req, res) => { res.sendFile(path.join(__dirname, 'public', 'dashboard.html')); });
app.get('/donors', (req, res) => { res.sendFile(path.join(__dirname, 'public', 'donors.html')); });
app.get('/add-donor', (req, res) => { res.sendFile(path.join(__dirname, 'public', 'add-donor.html')); });
app.get('/stock', (req, res) => { res.sendFile(path.join(__dirname, 'public', 'stock.html')); });

app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;

    try {
        const [rows] = await db.query(
            "SELECT * FROM users WHERE username = ? AND password = ?",
            [username, password]
        );

        if (rows.length > 0) {
            res.json({ success: true });
        } else {
            res.json({ success: false, message: "Invalid Username or Password" });
        }

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
});

// 5. Start the server
app.listen(port, () => {
    console.log(`BBMS server is running on http://localhost:${port}`);
});


// Vercel serverless handler
module.exports = app;

