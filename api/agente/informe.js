// GET /api/agente/informe?id=PARTIDA → informe memético (markdown o JSON)
import { informe, envolver } from '../_lib/agente.js';
export default envolver(informe);
