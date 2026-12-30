<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Duration Management</title>
    <link rel="stylesheet" href="DM-REF-OUT.css" />
  </head>
  <body>
    <a href="../Type Management/TM.html">
      <img src="backback.png" class="back1" width="50" height="50" />
    </a>
    <a href="../Type Management/TM.html">
      <img src="icons8-home-64.png" class="home1" width="50" height="50" />
    </a>

    <div id="details2">
      <h1><b>CHECK</b></h1>
      <h2><b>REFERENCE NUMBER :</b></h2>

      <!-- Input field for entering reference number -->
      <form action="" method="GET">
        <input type="text" name="id" required /> <!-- Add name="id" for form submission -->
        <button type="submit"><b>ENTER</b></button>
      </form>
    </div>

    <div id="details">
      <h3><b>DETAILS</b></h3>
      <?php
// Database connection
$servername = "localhost";
$username = "root";
$password = "root";
$dbname = "systemdb";

$conn = new mysqli($servername, $username, $password, $dbname);

// Check connection
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}

// Retrieve the unique ID from the query parameter
if (isset($_GET['uniqueID'])) {
  $uniqueID = htmlspecialchars($_GET['uniqueID']); // Sanitize for security
} else {
  $uniqueID = "N/A"; // Default if no ID is provided
}

// Check if ID is provided and search for the vehicle
if (isset($_GET['id'])) {
    $id = intval($_GET['id']); // Sanitize input

    // Prepare SQL query to select vehicle by referenceid (BIGINT)
    $stmt = $conn->prepare("SELECT * FROM vehicledb WHERE referenceid = ?");

    if (!$stmt) {
        // If prepare() fails, show the error message
        die("SQL prepare failed: " . $conn->error);
    }

    // Bind the parameter (since referenceid is BIGINT, use 'i' for integer binding)
    $stmt->bind_param("i", $id);  // 'i' is for integers including BIGINT

    // Execute the query
    $stmt->execute();

    $result = $stmt->get_result();

    if ($result->num_rows > 0) {
        // Fetch and display data
        $row = $result->fetch_assoc();
        echo "<h2>Vehicle Details:</h2>";
        echo "<p><strong>REF:</strong> " . $row['referenceid'] . "</p>";
        echo "<p><strong>Plate No:</strong> " . $row['plateNo'] . "</p>";
        echo "<p><strong>Vehicle Color:</strong> " . $row['vehicleColor'] . "</p>";
        echo "<p><strong>Brand:</strong> " . $row['vehicleBrand'] . "</p>";
        echo "<p><strong>Model:</strong> " . $row['vehicleModel'] . "</p>";

        header("..Duration Management/timeout.php".urlencode($uniqueID));
    } else {
        echo "<p>No vehicle found with ID $id.</p>";
    }

    // Close the statement
    $stmt->close();
}

// Close the connection
$conn->close();
?>

      <form action="timeout.php" method="GET">
        <input type="hidden" name="id" value="<?php echo isset($id) ? htmlspecialchars($id) : ''; ?>" /> <!-- Include reference ID -->
        <button type="submit" class="button2"><b>TIME OUT</b></button>
      </form>
    </div>
  </body>
</html>
