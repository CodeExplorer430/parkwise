<?php
// Include the database connection file
include 'includes/db.php';

// Handle form submission
if ($_SERVER["REQUEST_METHOD"] == "POST") {
  $sticker_number = $_POST["sticker_number"];
  $details = $_POST["details"];

  // Validate input data
  if (empty($sticker_number)) {
    echo "Error: Sticker number is required.";
    exit;
  }

  // Check if sticker number exists in dm_sticker_in table
  $sql = "SELECT * FROM dm_sticker_in WHERE sticker_number = :sticker_number";
  $stmt = $pdo->prepare($sql);
  $stmt->bindParam(':sticker_number', $sticker_number);
  $stmt->execute();

  if ($stmt->rowCount() == 0) {
    echo "Error: Sticker number not found.";
    exit;
  }

  // Insert data into the database
  $sql = "INSERT INTO dm_sticker_out (sticker_number, details) VALUES (:sticker_number, :details)";
  $stmt = $pdo->prepare($sql);
  $stmt->bindParam(':sticker_number', $sticker_number);
  $stmt->bindParam(':details', $details);

  if ($stmt->execute()) {
    echo "Sticker checked out successfully!";
  } else {
    echo "Error checking out sticker: " . $stmt->errorInfo()[2];
  }
}
?>