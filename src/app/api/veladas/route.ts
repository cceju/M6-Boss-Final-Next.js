import { connection } from "next/server";
import { resumenesVeladas } from "@/server/consultas";

/**
 * GET /api/veladas
 * Lista de veladas con su estado y plazas libres.
 *
 * Con Cache Components activado, un GET que no lee datos de la petición se
 * prerenderiza en el build. Aquí los datos cambian con cada inscripción, así
 * que connection() le dice a Next que espere a una petición real.
 */
export async function GET() {
  await connection();
  const veladas = resumenesVeladas(new Date());
  return Response.json({ data: veladas, total: veladas.length });
}
