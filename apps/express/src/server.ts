// placepath backend server
import app from "./app.js";
import { startJobs } from "./lib/jobs.js";

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {

  console.log(`Server running on port ${PORT}`);
});
