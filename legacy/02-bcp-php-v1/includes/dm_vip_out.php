<?php
// Include the database connection file
include 'includes/db.php';

// Handle form submission
if ($_SERVER["REQUEST_METHOD"] == "POST") {
  $vip_name = $_POST["vip_name"];
  $details = $_POST["details"];

  // Validate input data
  if (empty($vip_name)) {
    echo "Error: VIP name is required.";
    exit;
  }

  // Insert data into the database
  $sql = "INSERT INTO dm_vip_out (vip_number, details) VALUES (:vip_number, :details)";
  $stmt = $pdo->prepare($sql);
  $stmt->bindParam(':vip_name', $vip_name);
  $stmt->bindParam(':details', $details);

  if ($stmt->execute()) {
    echo "VIP checked out successfully!";
  } else {
    echo "Error checking out VIP: " . $stmt->errorInfo()[2];
  }
}
?>