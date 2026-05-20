const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const supabase = createClient(
  'https://cznbepoxkipfrcgfvtku.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN6bmJlcG94a2lwZnJjZ2Z2dGt1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg5OTIyODAsImV4cCI6MjA5NDU2ODI4MH0.jhxkkw_9X6wD1-bENBkMIYBu80qWZaS37QSl_Dm-QZ0'
);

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
