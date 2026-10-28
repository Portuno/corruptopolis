// GET /api/agente → manual para agentes (markdown, o JSON con formato=json)
import { manual, envolver } from '../_lib/agente.js';
export default envolver(manual);
