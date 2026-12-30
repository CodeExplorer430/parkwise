<?php
// Database connection
$servername = "localhost";
$username = "root";
$password = "root";
$dbname = "systemdb";

$conn = new mysqli($servername, $username, $password, $dbname);

if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}

if (!isset($_GET['id']) || empty($_GET['id'])) {
    die("Error: ID not provided.");
}

$id = intval($_GET['id']);
date_default_timezone_set('Asia/Manila');
$current_time = date('Y-m-d H:i:s');

$stmt = $conn->prepare("UPDATE vehicledb SET time_out = ? WHERE referenceid = ?");
if (!$stmt) {
    die("SQL prepare failed: " . $conn->error);
}

$stmt->bind_param("si", $current_time, $id);
$stmt->execute();

if ($stmt->affected_rows > 0) {
    echo "<p>Time out recorded successfully!</p>";
} else {
    echo "<p>No changes made. Either the ID does not exist or the time_out is already set.</p>";
}

$stmt->close();
$conn->close();

// Redirect after processing
header("Location: ../Parking Fee Management/FM.php?id=". urlencode($id));
exit();
?>
