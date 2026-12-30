<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Duration Management</title>
    <link rel="stylesheet" href="NEWDM-IN.css" />
  </head>
  <body>
    <a href="../Vehicle Management/VM2.html">
      <img src="backback.png" class="back1" width="50" height="50" />
    </a>
    <a href="../Type Management/TM.html">
      <img src="icons8-home-64.png" class="home1" width="50" height="50" />
    </a>
    <div class="form-container">
      <form action="timein.php" method="POST">
        <h1><b>TIME IN</b></h1>
        <h2>
          DATE: <input class ="input1" type="date" name="date" required />
        </h2>
        <h3>
          TIME: <input class ="input2" type="time" name="time" required />
        </h3>
        <input type="hidden" name="uniqueID" value="<?php echo $_GET['uniqueID']; ?>" />
        <button type="submit"><b>IN</b></button>
      </form>
    </div>
  </body>
</html>
