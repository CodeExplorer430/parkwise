<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Duration Management</title>
    <link rel="stylesheet" href="../assets/css/FM.css" />
  </head>
  <body>
    <a href="../pages/dashboard.php">
      <img src="../assets/images/backback.png" class="back1" width="50" height="50" />
    </a>
    <a href="../pages/dashboard.php">
      <img src="icons8-home-64.png" class="home1" width="50" height="50" />
    </a>

    <div id="details2">
      <h1><b>BCP PARKING</b></h1>

      <div class="detailss">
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

        // Check if the ID is provided
        if (isset($_GET['id'])) {
            $id = intval($_GET['id']); // Sanitize input

            // Fetch data from the database
            $stmt = $conn->prepare("SELECT * FROM vehicledb WHERE referenceid = ?");
            $stmt->bind_param("i", $id);
            $stmt->execute();
            $result = $stmt->get_result();

            if ($result->num_rows > 0) {
                $row = $result->fetch_assoc();

                // Display details
                echo "<p><b>AMOUNT TO PAY :</b> </p>";
                echo "<p>TIME IN : "  . htmlspecialchars($row['date_in']) ." ". htmlspecialchars($row['time_in']) .  "</p>";
                echo "<p>TIME OUT : " . htmlspecialchars($row['time_out']) . "</p>";
            } else {
                echo "<p>No data found for the given ID.</p>";
            }

            $stmt->close();
        } else {
            echo "<p>No ID provided.</p>";
        }

        $conn->close();
        ?>
      </div>

      <form action="" method="GET">
        <label for="">ENTER  CASH:<input type="text" name="cash" required /></label>

        <hr>

        <button class="button1">PAY</button><br>

        <label class="label2">CHANGE: <input type="text" readonly></label>
      </form>
    </div>

    <div class="idk">
      <div id="details">
        <h3><b>RECEIPT</b></h3>
        <p class="re1">BESTLINK PARKING</p>
        <p class="re2">TICKET : #000000</p>
        <hr>
        <div class="detailss1">
          <p>TIME IN :</p>
          <p>TIME OUT :</p>
          <p>DURATION :</p>
          <p>PARKING TYPE :</p>
        </div>
        <hr>
        <div class="detailss1">
          <p>TOTAL :</p>
          <p>CASH :</p>
          <p>CHANGE :</p>
        </div>
        <div class="idc">
          <button type="submit" class="button2"><b class="letter">PRINT RECEIPT</b></button>
        </div>
      </div>
    </div>
  </body>
</html>
