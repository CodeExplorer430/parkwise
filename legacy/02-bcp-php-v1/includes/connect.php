<?php
require_once 'db.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Retrieve form data
    $plateNo = htmlspecialchars($_POST['plateNo']);
    $vehicleColor = htmlspecialchars($_POST['vehicleColor']);
    $vehicleBrand = htmlspecialchars($_POST['vehicleBrand']);
    $vehicleModel = htmlspecialchars($_POST['vehicleModel']);
    $type = htmlspecialchars($_POST['type']); // Ensure you include this in the form

    try {
        // Prepare the SQL statement
        $sql = "INSERT INTO vehicles (type, plate_no, color, brand, model) 
                VALUES (:type, :plate_no, :color, :brand, :model)";
        $stmt = $pdo->prepare($sql);

        // Bind parameters
        $stmt->bindParam(':type', $type);
        $stmt->bindParam(':plate_no', $plateNo);
        $stmt->bindParam(':color', $vehicleColor);
        $stmt->bindParam(':brand', $vehicleBrand);
        $stmt->bindParam(':model', $vehicleModel);

        // Execute the query
        $stmt->execute();

        // Redirect or display success message
        header('Location: ../pages/home.php?success=1');
        exit();
    } catch (PDOException $e) {
        // Handle duplicate plate number or other errors
        header('Location: ../pages/home.php?error=' . urlencode($e->getMessage()));
        exit();
    }
} else {
    // Handle invalid access
    header('Location: ../pages/dashboard.php');
    exit();
}
?>
