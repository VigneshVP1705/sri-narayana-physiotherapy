
import { createClient } from "@supabase/supabase-js";
import { env } from "./config/env.js";

const supabase = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_ANON_KEY
);

async function testSupabase() {
  try {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      throw error;
    }

    console.log("Supabase connection successful!");
    console.log("Project URL:", env.SUPABASE_URL);
    console.log("Session exists:", Boolean(data.session));
  } catch (error) {
    console.error("Supabase connection failed:", error);
  }
}

testSupabase();
