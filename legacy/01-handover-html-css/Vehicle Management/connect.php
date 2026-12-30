<?php 
$servername = "localhost";
$username = "root";
$password = "root";
$dbname = "systemdb";

$conn = new mysqli($servername, $username, $password, $dbname);

if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}

// Check if form data is received
if ($_SERVER["REQUEST_METHOD"] == "POST") {

    // Generate a random unique ID
    $uniqueID = random_int(10000, 50000);

    // Get form data
    $plateNo = $_POST['plateNo'];
    $vehicleColor = $_POST['vehicleColor'];
    $vehicleBrand = $_POST['vehicleBrand'];
    $vehicleModel = $_POST['vehicleModel'];

    // Sanitize the data to avoid SQL injection
    $plateNo = $conn->real_escape_string($plateNo);
    $vehicleColor = $conn->real_escape_string($vehicleColor);
    $vehicleBrand = $conn->real_escape_string($vehicleBrand);
    $vehicleModel = $conn->real_escape_string($vehicleModel);

    // SQL query to insert data into the table (using prepared statements)
    $sql = "INSERT INTO vehicledb (referenceid, plateNo, vehicleColor, vehicleBrand, vehicleModel)
            VALUES (?, ?, ?, ?, ?)";

    // Prepare the statement
    $stmt = $conn->prepare($sql);

    // Check if prepare() failed
    if (!$stmt) {
        die("Prepare failed: " . $conn->error); // Output the specific error
    }

    // Bind the parameters
    $stmt->bind_param("issss", $uniqueID, $plateNo, $vehicleColor, $vehicleBrand, $vehicleModel);

    // Execute the statement
    if ($stmt->execute()) {
        // Redirect to DM-REF.php with the unique ID as a parameter
        header("Location: ../Duration Management/DM-IN.php?uniqueID=" . $uniqueID);
        exit(); // Stop further script execution after the redirect
    } else {
        echo "Error: " . $stmt->error; // Output error from execute()
    }
}

// Close the connection
$conn->close();
?>
