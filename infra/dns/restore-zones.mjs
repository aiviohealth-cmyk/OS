/**
 * GCP Cloud DNS Zone Restore Script
 * GRAAAAAA-13826 — Restore orai.care + aivio.health zones after billing re-enabled
 *
 * Run after GCP billing is re-enabled:
 *   node infra/dns/restore-zones.mjs
 *
 * Requires: GOOGLE_ADMIN_SERVICE_ACCOUNT_JSON env var (dns.admin role)
 */

import { createSign } from 'crypto';

const SA = JSON.parse(process.env.GOOGLE_ADMIN_SERVICE_ACCOUNT_JSON);
const PROJECT = SA.project_id; // aivio-platform

async function getAccessToken() {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    iss: SA.client_email,
    scope: 'https://www.googleapis.com/auth/ndev.clouddns.readwrite https://www.googleapis.com/auth/cloud-platform',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600, iat: now,
  })).toString('base64url');
  const sign = createSign('RSA-SHA256');
  sign.update(`${header}.${payload}`);
  const sig = sign.sign(SA.private_key, 'base64url');
  const jwt = `${header}.${payload}.${sig}`;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
  });
  const data = await res.json();
  if (!data.access_token) throw new Error(`Token error: ${JSON.stringify(data)}`);
  return data.access_token;
}

async function dnsAPI(token, method, path, body) {
  const url = `https://dns.googleapis.com/dns/v1/projects/${PROJECT}${path}`;
  const opts = {
    method,
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const text = await res.text();
  return { status: res.status, data: JSON.parse(text) };
}

async function ensureZone(token, zoneName, dnsName, description) {
  const listRes = await dnsAPI(token, 'GET', `/managedZones/${zoneName}`, null);
  if (listRes.status === 200) {
    console.log(`✅ Zone ${zoneName} already exists. NS: ${listRes.data.nameServers?.join(', ')}`);
    return listRes.data.nameServers;
  }
  console.log(`Creating zone ${zoneName} (${dnsName})...`);
  const createRes = await dnsAPI(token, 'POST', '/managedZones', {
    name: zoneName,
    dnsName: dnsName,
    description: description,
    visibility: 'public',
  });
  if (createRes.status >= 400) throw new Error(`Failed to create ${zoneName}: ${JSON.stringify(createRes.data)}`);
  console.log(`✅ Created ${zoneName}. NS: ${createRes.data.nameServers?.join(', ')}`);
  return createRes.data.nameServers;
}

async function addRecords(token, zoneName, records) {
  const additions = records.map(r => ({
    name: r.name,
    type: r.type,
    ttl: r.ttl,
    rrdatas: r.rrdatas,
  }));

  const changeRes = await dnsAPI(token, 'POST', `/managedZones/${zoneName}/changes`, {
    additions,
    deletions: [],
  });
  if (changeRes.status >= 400) {
    console.error(`  ERROR adding records to ${zoneName}:`, JSON.stringify(changeRes.data).substring(0, 300));
  } else {
    console.log(`  ✅ Records submitted (status: ${changeRes.data.status})`);
  }
}

// ─── MAIN ────────────────────────────────────────────────────────────────────
const token = await getAccessToken();
console.log('✅ Got access token\n');

// ─── orai.care ───────────────────────────────────────────────────────────────
console.log('=== orai.care ===');
const oraiNS = await ensureZone(token, 'orai-care', 'orai.care.', 'orai.care production domain');

console.log('Adding orai.care records...');
await addRecords(token, 'orai-care', [
  // Infrastructure
  { name: 'staging.orai.care.', type: 'A', ttl: 300, rrdatas: ['178.105.36.41'] },
  { name: 'api.orai.care.', type: 'A', ttl: 300, rrdatas: ['178.104.244.149'] },
  { name: 'app.orai.care.', type: 'A', ttl: 300, rrdatas: ['178.104.244.149'] },
  // Apex (production frontend)
  { name: 'orai.care.', type: 'A', ttl: 3600, rrdatas: ['178.104.244.149'] },
  // Google Workspace MX
  { name: 'orai.care.', type: 'MX', ttl: 3600, rrdatas: ['1 ASPMX.L.GOOGLE.COM.', '5 ALT1.ASPMX.L.GOOGLE.COM.', '5 ALT2.ASPMX.L.GOOGLE.COM.', '10 ALT3.ASPMX.L.GOOGLE.COM.', '10 ALT4.ASPMX.L.GOOGLE.COM.'] },
  // SPF
  { name: 'orai.care.', type: 'TXT', ttl: 3600, rrdatas: ['"v=spf1 include:sendgrid.net include:_spf.google.com ~all"'] },
  // DMARC
  { name: '_dmarc.orai.care.', type: 'TXT', ttl: 3600, rrdatas: ['"v=DMARC1; p=none; rua=mailto:dmarc@orai.care; ruf=mailto:dmarc@orai.care; sp=none; adkim=r; aspf=r; pct=100"'] },
  // SendGrid DKIM (domain ID 31551220)
  { name: 'em.orai.care.', type: 'CNAME', ttl: 3600, rrdatas: ['u106515172.wl173.sendgrid.net.'] },
  { name: 's1._domainkey.orai.care.', type: 'CNAME', ttl: 3600, rrdatas: ['s1.domainkey.u106515172.wl173.sendgrid.net.'] },
  { name: 's2._domainkey.orai.care.', type: 'CNAME', ttl: 3600, rrdatas: ['s2.domainkey.u106515172.wl173.sendgrid.net.'] },
]);

// ─── aivio.health ─────────────────────────────────────────────────────────────
console.log('\n=== aivio.health ===');
await ensureZone(token, 'aivio-health', 'aivio.health.', 'aivio.health legacy domain (pre-rebrand)');

console.log('Adding aivio.health records...');
await addRecords(token, 'aivio-health', [
  // Infrastructure
  { name: 'staging.aivio.health.', type: 'A', ttl: 300, rrdatas: ['178.105.36.41'] },
  { name: 'api.aivio.health.', type: 'A', ttl: 300, rrdatas: ['178.104.244.149'] },
  // Apex (Vercel marketing)
  { name: 'aivio.health.', type: 'A', ttl: 3600, rrdatas: ['76.76.21.21'] },
  { name: 'www.aivio.health.', type: 'CNAME', ttl: 3600, rrdatas: ['cname.vercel-dns.com.'] },
  // Google Workspace MX
  { name: 'aivio.health.', type: 'MX', ttl: 3600, rrdatas: ['1 ASPMX.L.GOOGLE.COM.', '5 ALT1.ASPMX.L.GOOGLE.COM.', '5 ALT2.ASPMX.L.GOOGLE.COM.', '10 ALT3.ASPMX.L.GOOGLE.COM.', '10 ALT4.ASPMX.L.GOOGLE.COM.'] },
  // SPF
  { name: 'aivio.health.', type: 'TXT', ttl: 3600, rrdatas: ['"v=spf1 include:_spf.google.com ~all"'] },
  // DMARC
  { name: '_dmarc.aivio.health.', type: 'TXT', ttl: 3600, rrdatas: ['"v=DMARC1; p=quarantine; rua=mailto:dmarc@aivio.health; ruf=mailto:dmarc@aivio.health; sp=quarantine; adkim=r; aspf=r; pct=100"'] },
  // SendGrid DKIM (domain ID 30787448)
  { name: 'em.aivio.health.', type: 'CNAME', ttl: 3600, rrdatas: ['u106515172.wl173.sendgrid.net.'] },
  { name: 's1._domainkey.aivio.health.', type: 'CNAME', ttl: 3600, rrdatas: ['s1.domainkey.u106515172.wl173.sendgrid.net.'] },
  { name: 's2._domainkey.aivio.health.', type: 'CNAME', ttl: 3600, rrdatas: ['s2.domainkey.u106515172.wl173.sendgrid.net.'] },
]);

console.log('\n=== Summary ===');
console.log('Zones created/verified. Records submitted.');
console.log('NOTE: If zones got NEW nameservers, registrar NS delegation must be updated.');
console.log('Current orai.care registrar NS (from earlier): 216.239.32.109, 216.239.34.109, 216.239.36.109, 216.239.38.109');
console.log('Current aivio.health registrar NS (from earlier): 216.239.32.108, 216.239.34.108, 216.239.36.108, 216.239.38.108');
console.log('Verify new zone NS matches — if not, update at registrar (Squarespace for aivio.health).');
console.log('\nValidate with: curl "https://dns.google/resolve?name=staging.orai.care&type=A"');
