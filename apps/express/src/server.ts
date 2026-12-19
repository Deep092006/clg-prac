// placepath backend server
import express from "express";

const app = express();

const PORT = process.env.PORT || 4000;

// health check, is the server alive
app.get("/health", (req, res) => {

  res.json({ data: { status: "ok" } });
});

app.listen(PORT, () => {

  console.log(`Server running on port ${PORT}`);
});
