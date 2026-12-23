import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

/**
 * Cliente SEM sessão, para as páginas públicas (visitante anônimo). Como não lê cookies, a página do veículo
 * pode ser guardada em cache e renovada a cada minuto ou na hora em que a loja edita algo.
 */
export function createPublicClient() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}
