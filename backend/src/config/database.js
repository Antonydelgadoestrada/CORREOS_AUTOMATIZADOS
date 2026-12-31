const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Faltan SUPABASE_URL o SUPABASE_KEY en backend/.env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

console.log(`✅ Cliente Supabase configurado: ${supabaseUrl}`);

module.exports = supabase;
