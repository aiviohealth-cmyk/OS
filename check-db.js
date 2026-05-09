import { Client } from 'pg';

async function checkDB() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });
  
  try {
    await client.connect();
    
    const res = await client.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public';");
    console.log('Tables in public schema:');
    res.rows.forEach(row => console.log(row.tablename));
    
    // Check if tenants table exists and its structure
    const tableRes = await client.query("SELECT * FROM information_schema.columns WHERE table_name = 'tenants' ORDER BY ordinal_position;");
    if (tableRes.rows.length > 0) {
      console.log('\nStructure of tenants table:');
      tableRes.rows.forEach(row => {
        console.log(`${row.column_name} | ${row.data_type} | ${row.is_nullable} | ${row.column_default}`);
      });
    } else {
      console.log('\ntenants table does not exist in the database');
    }
    
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await client.end();
  }
}

checkDB();