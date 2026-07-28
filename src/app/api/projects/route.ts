import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const user = getSessionUser(req);

    if (!user) {
      return NextResponse.json(
        { success: false, error: "Iniciá sesión para ver tu historial." },
        { status: 401 }
      );
    }

    const query = `
      SELECT id, project_name, brand_inputs, tokens, created_at
      FROM design_systems
      WHERE user_id = $1
      ORDER BY created_at DESC;
    `;

    const result = await pool.query(query, [user.id]);

    return NextResponse.json({
      success: true,
      projects: result.rows,
    });
  } catch (error: unknown) {
    console.error("Error al obtener proyectos de PostgreSQL:", error);
    const errorMessage = error instanceof Error ? error.message : "Error interno del servidor";
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
