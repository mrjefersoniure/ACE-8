import "dotenv/config";
import { createApp } from "./app.js";

const PORT = Number(process.env.PORT) || 3001;
const app = createApp();

app.listen(PORT, () => {
  console.log(`API RESTful MVP (Sistema Zaut - Manutenção & OS) rodando em http://localhost:${PORT}/api`);
});
