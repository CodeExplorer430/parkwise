<?php
$servername = "localhost";
$username = "root";
$password = "root";
$dbname = "systemdb";

// Create connection
$conn = new mysqli($servername, $username, $password, $dbname);

// Check connection
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}

// Check if the form was submitted
if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $date = $_POST['date'];
    $time = $_POST['time'];
    $uniqueID = $_POST['uniqueID'];

    // Validate inputs
    if (!empty($date) && !empty($time) && !empty($uniqueID)) {
        // Update the database with the time_in value
        $sql = "UPDATE vehicledb SET time_in = ?, date_in = ? WHERE referenceid = ?";
        $stmt = $conn->prepare($sql);
        $stmt->bind_param("ssi", $time, $date, $uniqueID);

        if ($stmt->execute()) {
            // Redirect to DM-REF with the uniqueID
            header("Location:DM-REF.php?uniqueID=" . urlencode($uniqueID));
            exit();
        } else {
            echo "Error: " . $stmt->error;
        }

        $stmt->close();
    } else {
        echo "Invalid input. Please fill out all fields.";
    }
}

$conn->close();
?>
