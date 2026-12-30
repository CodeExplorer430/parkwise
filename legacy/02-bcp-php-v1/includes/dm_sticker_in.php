<?php

require_once 'db.php';

// Handle form submission
if ($_SERVER["REQUEST_METHOD"] == "POST") {
  $sticker_number = $_POST["sticker_number"];
  $details = $_POST["details"];

  // Insert data into the database
  $sql = "INSERT INTO dm_sticker_in (sticker_number, details) VALUES ('$sticker_number', '$details')";
  if ($conn->query($sql) === TRUE) {
    echo "Sticker checked in successfully!";
  } else {
    echo "Error checking in sticker: " . $conn->error;
  }
}
?>