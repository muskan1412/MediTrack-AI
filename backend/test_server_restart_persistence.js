import { PrismaClient } from '@prisma/client';
import http from 'http';

const prisma = new PrismaClient();

function get(path, token) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path,
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      }
    }, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, data });
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

function post(path, body) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, data });
        }
      });
    });
    req.on('error', reject);
    req.write(JSON.stringify(body));
    req.end();
  });
}

async function verifyDashboards() {
  console.log('Testing All 4 Dashboards...');
  
  const adminLogin = await post('/api/auth/login', { email: 'admin@medtrack.ai', password: 'Password@123' });
  const pharmLogin = await post('/api/auth/login', { email: 'pharmacist@medtrack.ai', password: 'Password@123' });
  const docLogin = await post('/api/auth/login', { email: 'doctor@medtrack.ai', password: 'Password@123' });
  const patLogin = await post('/api/auth/login', { email: 'patient@medtrack.ai', password: 'Password@123' });

  // 1. Admin Dashboard
  const adminDash = await get('/api/admin/dashboard-stats', adminLogin.data.token);
  console.log('1. Admin Dashboard Status:', adminDash.status, adminDash.data.success ? '✅ OK' : '❌ FAIL', JSON.stringify(adminDash.data.stats));

  // 2. Pharmacist Dashboard
  const pharmDash = await get('/api/inventory/dashboard-stats', pharmLogin.data.token);
  console.log('2. Pharmacist Dashboard Status:', pharmDash.status, pharmDash.data.success ? '✅ OK' : '❌ FAIL', JSON.stringify(pharmDash.data.stats));

  // 3. Doctor Dashboard
  const docDash = await get('/api/doctor/dashboard-stats', docLogin.data.token);
  console.log('3. Doctor Dashboard Status:', docDash.status, docDash.data.success ? '✅ OK' : '❌ FAIL', JSON.stringify(docDash.data.stats));

  // 4. Patient Dashboard
  const patDash = await get('/api/patient/dashboard-stats', patLogin.data.token);
  console.log('4. Patient Dashboard Status:', patDash.status, patDash.data.success ? '✅ OK' : '❌ FAIL', JSON.stringify(patDash.data.stats));

  await prisma.$disconnect();
}

verifyDashboards().catch(console.error);
