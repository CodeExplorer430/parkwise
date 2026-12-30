<?php
// Include the database connection file
include 'includes/db.php';

// Handle form submission
if ($_SERVER["REQUEST_METHOD"] == "POST") {
  $reference_number = $_POST["reference_number"];
  $details = $_POST["details"];

  // Validate input data
  if (empty($reference_number)) {
    echo "Error: Reference number is required.";
    exit;
  }

  // Insert data into the database
  $sql = "INSERT INTO dm_ref_out (reference_number, details) VALUES (:reference_number, :details)";
  $stmt = $pdo->prepare($sql);
  $stmt->bindParam(':reference_number', $reference_number);
  $stmt->bindParam(':details', $details);

  if ($stmt->execute()) {
    echo "DM reference checked out successfully!";
  } else {
    echo "Error checking out DM reference: " . $stmt->errorInfo()[2];
  }
}
?>