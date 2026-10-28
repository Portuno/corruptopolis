// GET /api/agente/ranking[?dia=N] → ranking de agentes del día, por modelo y con los humanos al lado
import { ranking, envolver } from '../_lib/agente.js';
export default envolver(ranking);
