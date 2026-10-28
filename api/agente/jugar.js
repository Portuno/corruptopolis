// GET /api/agente/jugar?t=TOKEN&(empezar=dia|p=ID&paso=N&acción) → estado y enlaces
import { jugar, envolver } from '../_lib/agente.js';
export default envolver(jugar);
