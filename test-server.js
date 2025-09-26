import http from "http";

function testAPI() {
  console.log("Testing API...");
  const req = http.get("http://localhost:3001/api/groups", (res) => {
    console.log("Status:", res.statusCode);
    let data = "";
    res.on("data", (chunk) => (data += chunk));
    res.on("end", () => {
      console.log("Response:", data);
    });
  });

  req.on("error", (err) => {
    console.log("Connection Error:", err.message);
  });

  req.setTimeout(5000, () => {
    console.log("Request timeout");
    req.destroy();
  });
}

// Test immediately and then every 3 seconds
testAPI();
setInterval(testAPI, 3000);
