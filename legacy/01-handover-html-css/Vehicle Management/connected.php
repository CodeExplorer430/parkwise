<?php
$servername = "localhost"; // Replace with your server name
$username = "root";        // Replace with your username
$password = "root";            // Replace with your password
$dbname = "systemdb";              // Replace with your database name or leave blank if not using one

// Create connection
$conn = new mysqli($servername, $username, $password, $dbname);

// Check connection
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}
echo "Connected successfully!";

// Close the connection
$conn->close();
?>