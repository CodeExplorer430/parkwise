<?php
// Retrieve the unique ID from the query parameter
if (isset($_GET['uniqueID'])) {
    $uniqueID = htmlspecialchars($_GET['uniqueID']); // Sanitize for security
} else {
    $uniqueID = "N/A"; // Default if no ID is provided
}
?>

<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Duration Management</title>
    <link rel="stylesheet" href="../assets/css/DM-REF.css" />
  </head>
  <body>
    <a href="../pages/DM-IN.html"
      ><img src="../assets//images/backback.png" class="back1" width="50" height="50"
    /></a>
    <a href="../pages/dashboard.php"
      ><img src="../assets/images/icons8-home-64.png" class="home1" width="50" height="50"
    /></a>
    <div>
      <h1>REFERENCE NUMBER :</h1>
      <input type="text" value="REF-<?php echo $uniqueID; ?>" readonly />
      <a href="DM-REF-OUT.php?uniqueID=<?php echo urlencode($uniqueID); ?>"><button type="submit"><b>PRINT</b></button></a>
    </div>
  </body>
</html>
