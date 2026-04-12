const path = require("path");
const express = require("express");

const app = express();
const port = process.env.PORT || 3000;
const rootDir = __dirname;

app.use(express.static(rootDir, { extensions: ["html"] }));

app.get("/", (_request, response) => {
  response.sendFile(path.join(rootDir, "index.html"));
});

if (process.env.VERCEL !== "1") {
  app.listen(port, () => {
    console.log(`hybstudios is running on http://localhost:${port}`);
  });
}

module.exports = app;