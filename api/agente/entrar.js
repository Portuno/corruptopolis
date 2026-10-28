// GET /api/agente/entrar?soy=agente&nombre=…&modelo=… → token anónimo de agente declarado
import { entrar, envolver } from '../_lib/agente.js';
export default envolver(entrar);
