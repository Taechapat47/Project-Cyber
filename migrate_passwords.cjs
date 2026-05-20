const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing required environment variables: SUPABASE_URL and SUPABASE_SERVICE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function migrate() {
  console.log('Fetching users...');
  const { data: users, error } = await supabase.from('users').select('*');
  if (error) {
    console.error('Error fetching users:', error);
    return;
  }
  
  let updatedCount = 0;
  for (const user of users) {
    // If password is not 64 chars long (SHA-256 is 64 hex chars), it needs hashing
    if (user.password && user.password.length !== 64) {
      console.log(`Hashing password for user: ${user.email} (ID: ${user.id})`);
      const hash = crypto.createHash('sha256').update(user.password).digest('hex');
      
      const { error: updateError } = await supabase
        .from('users')
        .update({ password: hash })
        .eq('id', user.id);
        
      if (updateError) {
        console.error(`Failed to update ${user.email}:`, updateError);
      } else {
        updatedCount++;
      }
    }
  }
  
  console.log(`Migration complete. Updated ${updatedCount} users.`);
}

migrate();
