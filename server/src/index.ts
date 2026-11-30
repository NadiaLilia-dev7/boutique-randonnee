import { app } from "./app.js";
import { config } from "./config.js";

app.listen(config.PORT, config.HOST, (error) => {
  if (error) {
    throw error;
  }
  console.log(`API listening on http://${config.HOST}:${config.PORT}`);
});
