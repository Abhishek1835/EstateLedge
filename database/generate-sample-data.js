/**
 * Repeatable seed data generator for Property Rental and Lease Administration System.
 * Usage: node database/generate-sample-data.js
 * Outputs: database/sample-data.sql
 *
 * Guarantees:
 * - 12 properties across Hyderabad, Bengaluru, Pune, Chennai, Mumbai (keeps first 3 original properties)
 * - 240 units (20 per property across 5 floors, 4 units per floor)
 * - 200 tenants (emails @example.com)
 * - 320 leases: ACTIVE (~80% units occupied, ~25 expiring within 60 days), UPCOMING, EXPIRED, TERMINATED
 * - ZERO overlapping non-terminated leases on the same unit
 * - unit_status matches whether an ACTIVE lease covers today
 * - 150 maintenance requests spread over 12 months; each belongs to a tenant whose lease covers request_date
 */

const fs = require('fs');
const path = require('path');

// Deterministic PRNG (Mulberry32) so output is repeatable on every run
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261223);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const randInt = (min, max) => Math.floor(rand() * (max - min + 1)) + min;

function addDays(base, days) {
  const d = new Date(base.getTime());
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}
function fmtDate(d) {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function esc(str) {
  return String(str).replace(/'/g, "''");
}

const today = new Date();
today.setUTCHours(0, 0, 0, 0);

// 12 Properties across Hyderabad, Bengaluru, Pune, Chennai, Mumbai
const properties = [
  [1,  'PROP-BLR-01', 'Banyan Courtyard',       'Residential', '14 Indiranagar 12th Main, HAL 2nd Stage', 'Bengaluru', 'Raghavendra Kulkarni', 1],
  [2,  'PROP-PUN-01', 'Deccan Terrace',         'Residential', '88 Prabhat Road, Erandwane',              'Pune',      'Meenakshi Deshmukh',   1],
  [3,  'PROP-HYD-01', 'Charminar Residency',    'Mixed Use',   '21 Road No. 10, Banjara Hills',           'Hyderabad', 'Srinivas Reddy',       1],
  [4,  'PROP-BLR-02', 'Koramangala Meadows',    'Residential', '45 4th Block, Koramangala',               'Bengaluru', 'Kavitha Murthy',       1],
  [5,  'PROP-BLR-03', 'Whitefield Oaks',        'Residential', '112 ECC Road, Whitefield',                'Bengaluru', 'Harish Gowda',         1],
  [6,  'PROP-HYD-02', 'Jubilee Pavilion',       'Residential', '76 Road No. 36, Jubilee Hills',           'Hyderabad', 'Lakshmi Narayana',     1],
  [7,  'PROP-HYD-03', 'Hitech Crest',           'Mixed Use',   '9 Madhapur Main Road, Hitech City',       'Hyderabad', 'Prakash Rao',          1],
  [8,  'PROP-PUN-02', 'Koregaon Greens',        'Residential', '33 Lane 7, Koregaon Park',                'Pune',      'Anjali Kulkarni',      1],
  [9,  'PROP-PUN-03', 'Baner Heights',          'Residential', '18 Balewadi High Street, Baner',          'Pune',      'Santosh Joshi',        1],
  [10, 'PROP-CHE-01', 'Adyar Veranda',          'Residential', '54 Gandhi Nagar 2nd Main, Adyar',         'Chennai',   'Subramanian Iyer',     1],
  [11, 'PROP-CHE-02', 'Besant Breeze',          'Mixed Use',   '27 Elliot Beach Road, Besant Nagar',      'Chennai',   'Revathi Raman',        1],
  [12, 'PROP-MUM-01', 'Bandra Courtyard',       'Residential', '19 Pali Hill Road, Bandra West',          'Mumbai',    'Nikhil Sawant',        1],
];

// 240 Units (20 per property: 5 floors x 4 units per floor)
const cityRentBase = {
  Mumbai: 42000,
  Bengaluru: 28000,
  Hyderabad: 23000,
  Pune: 21000,
  Chennai: 22000,
};

const units = [];
let unitId = 1;
for (const p of properties) {
  const [propId, , , , , city] = p;
  const baseRent = cityRentBase[city] || 24000;
  const prefix = String.fromCharCode(64 + propId); // A..L
  for (let floor = 1; floor <= 5; floor++) {
    for (let idx = 1; idx <= 4; idx++) {
      const unitNumber = `${prefix}-${floor}0${idx}`;
      const bedrooms = idx === 1 ? 0 : idx === 2 ? 1 : idx === 3 ? 2 : 3; // includes Studios (0 BHK)
      const rent = Math.round((baseRent + bedrooms * 8500 + floor * 1200) / 500) * 500;
      units.push({
        unitId: unitId++,
        propertyId: propId,
        unitNumber,
        floor,
        bedrooms,
        monthlyRent: rent,
        unitStatus: 'VACANT', // recalculated from leases below
      });
    }
  }
}

// Mark 10 units (~4%) as INACTIVE (no active/upcoming leases allowed)
const inactiveIndices = new Set([19, 39, 59, 79, 99, 119, 139, 159, 199, 239]);
for (const idx of inactiveIndices) {
  units[idx].unitStatus = 'INACTIVE';
}

// 200 Tenants (emails strictly @example.com)
const firstNames = [
  'Aarav', 'Priya', 'Vikram', 'Ananya', 'Rohan', 'Kavita', 'Siddharth', 'Neha', 'Arjun', 'Divya',
  'Karan', 'Meera', 'Rahul', 'Sneha', 'Aditya', 'Pooja', 'Nikhil', 'Ishita', 'Varun', 'Tanvi',
  'Gaurav', 'Shruti', 'Manish', 'Ritu', 'Suresh', 'Nandini', 'Deepak', 'Aishwarya', 'Kunal', 'Swati',
  'Rajesh', 'Bhavna', 'Pranav', 'Vidya', 'Amit', 'Komal', 'Sameer', 'Geeta', 'Harsh', 'Lata',
];
const lastNames = [
  'Sharma', 'Nair', 'Patel', 'Iyer', 'Joshi', 'Menon', 'Rao', 'Verma', 'Mehta', 'Subramanian',
  'Kulkarni', 'Deshmukh', 'Reddy', 'Gupta', 'Singh', 'Choudhary', 'Bhat', 'Shetty', 'Kadam', 'Pillai',
];
const cities = ['Hyderabad', 'Bengaluru', 'Pune', 'Chennai', 'Mumbai'];

const tenants = [];
for (let i = 1; i <= 200; i++) {
  const fn = firstNames[(i - 1) % firstNames.length];
  const ln = lastNames[Math.floor((i - 1) / firstNames.length) % lastNames.length];
  const suffix = i > 40 ? ` ${Math.ceil(i / 40)}` : '';
  const fullName = `${fn} ${ln}${suffix}`;
  const emailSlug = `${fn}.${ln}.${i}`.toLowerCase();
  const phone = `9${String(800000000 + i * 3719).slice(0, 9)}`;
  const city = cities[(i - 1) % cities.length];
  tenants.push({
    tenantId: i,
    tenantCode: `TEN-${1000 + i}`,
    fullName,
    phone,
    email: `${emailSlug}@example.com`,
    currentAddress: `${10 + (i % 85)} Residency Road, ${city}`,
  });
}

// 320 Leases — strictly non-overlapping per unit (non-terminated)
// Active units available = 230. Target ~192 active leases (80% of 240 units = 192 occupied).
// Remaining leases up to 320 = UPCOMING, EXPIRED, TERMINATED.
const activeEligible = units.filter((u) => u.unitStatus !== 'INACTIVE');
const leases = [];
let leaseId = 1;
const occupiedUnitIds = new Set();

function pushLease(unit, tenant, startDate, endDate, rent, deposit, status) {
  leases.push({
    leaseId: leaseId,
    leaseNumber: `LSE-${startDate.getUTCFullYear()}-${String(leaseId).padStart(4, '0')}`,
    unitId: unit.unitId,
    tenantId: tenant.tenantId,
    startDate,
    endDate,
    monthlyRent: rent,
    depositAmount: deposit,
    leaseStatus: status,
  });
  leaseId++;
}

// 1) Create 192 ACTIVE leases (80% of 240 total units)
//    First 25 expire within 60 days (4 to 58 days from today)
const shuffledUnits = [...activeEligible].sort(() => rand() - 0.5);
const occupiedUnits = shuffledUnits.slice(0, 192);
const vacantUnits = shuffledUnits.slice(192); // 38 vacant units

for (let i = 0; i < occupiedUnits.length; i++) {
  const unit = occupiedUnits[i];
  const tenant = tenants[i % tenants.length];
  const daysUntilEnd = i < 25 ? randInt(4, 58) : randInt(65, 340);
  const startDate = addDays(today, daysUntilEnd - 365);
  const endDate = addDays(today, daysUntilEnd);
  pushLease(unit, tenant, startDate, endDate, unit.monthlyRent, unit.monthlyRent * 3, 'ACTIVE');
  occupiedUnitIds.add(unit.unitId);
  unit.unitStatus = 'OCCUPIED';
}

// 2) Create 28 UPCOMING leases on vacant units (zero overlap)
for (let i = 0; i < 28 && i < vacantUnits.length; i++) {
  const unit = vacantUnits[i];
  const tenant = tenants[(192 + i) % tenants.length];
  const startOffset = randInt(5, 45);
  const startDate = addDays(today, startOffset);
  const endDate = addDays(startDate, 364);
  pushLease(unit, tenant, startDate, endDate, unit.monthlyRent, unit.monthlyRent * 3, 'UPCOMING');
}

// 3) Create 70 EXPIRED leases strictly BEFORE the unit's earliest current/upcoming lease
//    (or in the past on vacant units)
const expiredPool = [...occupiedUnits].slice(0, 70);
for (let i = 0; i < expiredPool.length; i++) {
  const unit = expiredPool[i];
  const activeLease = leases.find((l) => l.unitId === unit.unitId && l.leaseStatus === 'ACTIVE');
  const endDate = addDays(activeLease.startDate, -randInt(10, 45));
  const startDate = addDays(endDate, -364);
  const tenant = tenants[(i + 50) % tenants.length];
  pushLease(unit, tenant, startDate, endDate, Math.round(unit.monthlyRent * 0.93), Math.round(unit.monthlyRent * 2.8), 'EXPIRED');
}

// 4) Create 30 TERMINATED leases (excluded from overlap rule, kept historical)
for (let i = 0; i < 30; i++) {
  const unit = activeEligible[i % activeEligible.length];
  const tenant = tenants[(i + 120) % tenants.length];
  const endDate = addDays(today, -randInt(40, 240));
  const startDate = addDays(endDate, -randInt(90, 200));
  pushLease(unit, tenant, startDate, endDate, Math.round(unit.monthlyRent * 0.95), unit.monthlyRent * 2, 'TERMINATED');
}

// 150 Maintenance Requests spread over 12 months
// Every request belongs to a tenant who had an ACTIVE or EXPIRED lease covering request_date on that unit
const categories = ['Plumbing', 'Electrical', 'Carpentry', 'Appliance', 'Painting', 'Pest Control', 'General'];
const priorities = ['LOW', 'MEDIUM', 'HIGH'];
const descriptions = {
  Plumbing: 'Leak reported under sink trap; requires gasket replacement.',
  Electrical: 'Switchboard dimmer sparks intermittently under load.',
  Carpentry: 'Wardrobe hinge misaligned and main door latch stiff.',
  Appliance: 'Water heater thermostat trips shortly after powering on.',
  Painting: 'Minor hairline seepage mark near balcony window frame.',
  'Pest Control': 'Routine quarterly kitchen gel and anti-termite service.',
  General: 'Balcony drain grate loose and intercom handset noisy.',
};

const usableLeases = leases.filter((l) => l.leaseStatus === 'ACTIVE' || l.leaseStatus === 'EXPIRED');
const requests = [];
for (let i = 1; i <= 150; i++) {
  const lease = usableLeases[Math.floor(rand() * usableLeases.length)];
  const minTime = lease.startDate.getTime();
  const maxTime = Math.min(lease.endDate.getTime(), today.getTime());
  const spanDays = Math.max(0, Math.floor((maxTime - minTime) / 86400000));
  let reqDate = addDays(lease.startDate, spanDays > 0 ? randInt(0, spanDays) : 0);

  // Ensure ~18 unresolved requests are older than 7 days for dashboard visibility
  let status;
  if (i <= 18 && lease.leaseStatus === 'ACTIVE') {
    const activeDays = Math.max(1, Math.floor((today.getTime() - lease.startDate.getTime()) / 86400000));
    const offset = Math.min(activeDays, randInt(9, 28));
    reqDate = addDays(today, -offset);
    status = pick(['OPEN', 'ASSIGNED', 'IN_PROGRESS']);
  } else if (lease.leaseStatus === 'EXPIRED') {
    status = 'RESOLVED';
  } else {
    const r = rand();
    status = r < 0.2 ? 'OPEN' : r < 0.4 ? 'ASSIGNED' : r < 0.6 ? 'IN_PROGRESS' : 'RESOLVED';
  }

  const category = pick(categories);
  const priority = pick(priorities);
  const notes = status === 'RESOLVED' ? `Technician completed ${category.toLowerCase()} work and tenant confirmed fix.` : null;

  requests.push({
    requestId: i,
    unitId: lease.unitId,
    tenantId: lease.tenantId,
    requestDate: reqDate,
    issueCategory: category,
    description: descriptions[category],
    priority,
    status,
    resolutionNotes: notes,
  });
}

// Emit SQL
const lines = [];
lines.push('-- Auto-generated by database/generate-sample-data.js');
lines.push(`-- Properties: ${properties.length}, Units: ${units.length}, Tenants: ${tenants.length}, Leases: ${leases.length}, Requests: ${requests.length}`);
lines.push('USE property_rental_db;');
lines.push('');
lines.push('SET FOREIGN_KEY_CHECKS = 0;');
lines.push('TRUNCATE TABLE maintenance_requests;');
lines.push('TRUNCATE TABLE leases;');
lines.push('TRUNCATE TABLE tenants;');
lines.push('TRUNCATE TABLE rental_units;');
lines.push('TRUNCATE TABLE properties;');
lines.push('SET FOREIGN_KEY_CHECKS = 1;');
lines.push('');

lines.push('INSERT INTO properties (property_id, property_code, property_name, property_type, address, city, manager_name, active) VALUES');
lines.push(properties.map((p) =>
  `(${p[0]}, '${esc(p[1])}', '${esc(p[2])}', '${esc(p[3])}', '${esc(p[4])}', '${esc(p[5])}', '${esc(p[6])}', ${p[7]})`
).join(',\n') + ';');
lines.push('');

lines.push('INSERT INTO rental_units (unit_id, property_id, unit_number, floor, bedrooms, monthly_rent, unit_status) VALUES');
lines.push(units.map((u) =>
  `(${u.unitId}, ${u.propertyId}, '${esc(u.unitNumber)}', ${u.floor}, ${u.bedrooms}, ${u.monthlyRent.toFixed(2)}, '${u.unitStatus}')`
).join(',\n') + ';');
lines.push('');

lines.push('INSERT INTO tenants (tenant_id, tenant_code, full_name, phone, email, current_address) VALUES');
lines.push(tenants.map((t) =>
  `(${t.tenantId}, '${esc(t.tenantCode)}', '${esc(t.fullName)}', '${esc(t.phone)}', '${esc(t.email)}', '${esc(t.currentAddress)}')`
).join(',\n') + ';');
lines.push('');

lines.push('INSERT INTO leases (lease_id, lease_number, unit_id, tenant_id, start_date, end_date, monthly_rent, deposit_amount, lease_status) VALUES');
lines.push(leases.map((l) =>
  `(${l.leaseId}, '${esc(l.leaseNumber)}', ${l.unitId}, ${l.tenantId}, '${fmtDate(l.startDate)}', '${fmtDate(l.endDate)}', ${l.monthlyRent.toFixed(2)}, ${l.depositAmount.toFixed(2)}, '${l.leaseStatus}')`
).join(',\n') + ';');
lines.push('');

lines.push('INSERT INTO maintenance_requests (request_id, unit_id, tenant_id, request_date, issue_category, description, priority, status, resolution_notes) VALUES');
lines.push(requests.map((r) =>
  `(${r.requestId}, ${r.unitId}, ${r.tenantId}, '${fmtDate(r.requestDate)}', '${esc(r.issueCategory)}', '${esc(r.description)}', '${r.priority}', '${r.status}', ${r.resolutionNotes ? `'${esc(r.resolutionNotes)}'` : 'NULL'})`
).join(',\n') + ';');
lines.push('');

const outPath = path.join(__dirname, 'sample-data.sql');
fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(`Generated ${outPath}`);
console.log({
  properties: properties.length,
  units: units.length,
  occupiedUnits: units.filter((u) => u.unitStatus === 'OCCUPIED').length,
  vacantUnits: units.filter((u) => u.unitStatus === 'VACANT').length,
  inactiveUnits: units.filter((u) => u.unitStatus === 'INACTIVE').length,
  tenants: tenants.length,
  leases: leases.length,
  expiringWithin60Days: leases.filter((l) => l.leaseStatus === 'ACTIVE' && l.endDate <= addDays(today, 60)).length,
  maintenanceRequests: requests.length,
});
