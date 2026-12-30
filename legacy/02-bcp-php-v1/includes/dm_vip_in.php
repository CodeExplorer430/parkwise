<?php
// Include the database connection file
include 'includes/db.php';

// Handle form submission
if ($_SERVER["REQUEST_METHOD"] == "POST") {
  $vip_number = $_POST["vip_number"];
  $details = $_POST["details"];

  // Validate input data
  if (empty($vip_number)) {
    echo "Error: VIP number is required.";
    exit;
  }

  // Insert data into the database
  $sql = "INSERT INTO dm_vip_in (vip_number, details) VALUES (:vip_number, :details)";
  $stmt = $pdo->prepare($sql);
  $stmt->bindParam(':vip_number', $vip_number);
  $stmt->bindParam(':details', $details);

  if ($stmt->execute()) {
    echo "VIP checked in successfully!";
  } else {
    echo "Error checking in VIP: " . $stmt->errorInfo()[2];
  }
}
?>