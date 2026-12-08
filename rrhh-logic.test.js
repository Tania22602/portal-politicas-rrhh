const test = require('node:test');
const assert = require('node:assert/strict');
const logic = require('../src/rrhh-logic.js');

const REF_DATE = '2026-12-07';

test('searchPolicies busca por palabra clave, base legal y categoría', () => {
  const all = logic.searchPolicies(logic.POLICIES, '', 'Todas');
  assert.equal(all.length, logic.POLICIES.length);

  const byLaw = logic.searchPolicies(logic.POLICIES, '31572', 'Todas');
  assert.equal(byLaw.length, 1);
  assert.equal(byLaw[0].id, 'pol-teletrabajo');

  const byAccentInsensitive = logic.searchPolicies(logic.POLICIES, 'medico', 'Descanso médico');
  assert.equal(byAccentInsensitive.length, 1);
  assert.equal(byAccentInsensitive[0].requestType, 'descanso_medico');

  const noMatch = logic.searchPolicies(logic.POLICIES, 'inexistente-xyz', 'Todas');
  assert.equal(noMatch.length, 0);
});

test('findEmployeeByCode resuelve colaboradores aceptando minúsculas y espacios', () => {
  const exact = logic.findEmployeeByCode('EMP-104');
  assert.ok(exact);
  assert.equal(exact.name, 'Diego Mendoza Tello');
  assert.equal(exact.area, 'Finanzas');
  assert.equal(exact.vacationBalance, 8);

  const lowercaseWithSpaces = logic.findEmployeeByCode('  emp-104  ');
  assert.deepEqual(lowercaseWithSpaces, exact);

  assert.equal(logic.findEmployeeByCode('EMP-999'), null);
  assert.equal(logic.findEmployeeByCode(''), null);
  assert.equal(logic.findEmployeeByCode('   '), null);
});

test('validateRequest rechaza entradas vacías o códigos inexistentes con mensajes claros', () => {
  const emptyRes = logic.validateRequest({}, { referenceDate: REF_DATE });
  assert.equal(emptyRes.valid, false);
  assert.ok(emptyRes.errors.employeeCode);
  assert.doesNotMatch(emptyRes.errors.employeeCode, /Código no encontrado/);
  assert.ok(emptyRes.errors.requestType);

  const whitespaceCode = logic.validateRequest(
    { employeeCode: '   ', requestType: 'permisos' },
    { referenceDate: REF_DATE }
  );
  assert.equal(whitespaceCode.valid, false);
  assert.match(whitespaceCode.errors.employeeCode, /Ingresa el código/);
  assert.doesNotMatch(whitespaceCode.errors.employeeCode, /Código no encontrado/);

  const notFound = logic.validateRequest(
    {
      employeeCode: 'EMP-999',
      requestType: 'permisos',
      subtype: 'personal',
      startDate: '2026-12-09',
      startTime: '09:00',
      endTime: '11:00',
      reason: 'Gestión documentaria en notaría.'
    },
    { referenceDate: REF_DATE }
  );
  assert.equal(notFound.valid, false);
  assert.equal(notFound.errors.employeeCode, 'Código no encontrado. Verifica el código (formato EMP-000)');

  const blockedCreate = logic.createRequestRecord(
    {
      employeeCode: 'abc',
      requestType: 'vacaciones',
      subtype: 'regular',
      startDate: '2026-12-28',
      endDate: '2026-12-30'
    },
    logic.INITIAL_REQUESTS,
    { referenceDate: REF_DATE }
  );
  assert.equal(blockedCreate.ok, false);
  assert.equal(blockedCreate.errors.employeeCode, 'Código no encontrado. Verifica el código (formato EMP-000)');
});

test('validateRequest completa nombre, área y saldo desde código en minúsculas con espacios', () => {
  const res = logic.validateRequest(
    {
      employeeCode: '  emp-104  ',
      requestType: 'vacaciones',
      subtype: 'regular',
      startDate: '2026-12-28',
      endDate: '2027-01-02'
    },
    { referenceDate: REF_DATE }
  );
  assert.equal(res.valid, true);
  assert.equal(res.normalized.employeeCode, 'EMP-104');
  assert.equal(res.normalized.employeeName, 'Diego Mendoza Tello');
  assert.equal(res.normalized.area, 'Finanzas');
  assert.equal(res.normalized.durationDays, 6);

  const exceedsAutoBalance = logic.validateRequest(
    {
      employeeCode: 'emp-104',
      requestType: 'vacaciones',
      subtype: 'regular',
      startDate: '2026-12-28',
      endDate: '2027-01-06'
    },
    { referenceDate: REF_DATE }
  );
  assert.equal(exceedsAutoBalance.valid, false);
  assert.match(exceedsAutoBalance.errors.endDate, /8 días/);
});

test('validateRequest aplica reglas de vacaciones (anticipación, rango y saldo)', () => {
  const tooSoon = logic.validateRequest(
    {
      employeeCode: 'EMP-101',
      employeeName: 'Valeria Quispe Paredes',
      area: 'Operaciones',
      requestType: 'vacaciones',
      subtype: 'regular',
      vacationBalance: 22,
      startDate: '2026-12-10',
      endDate: '2026-12-15'
    },
    { referenceDate: REF_DATE }
  );
  assert.equal(tooSoon.valid, false);
  assert.match(tooSoon.errors.startDate, /15 días calendario/);

  const exceedsBalance = logic.validateRequest(
    {
      employeeCode: 'EMP-104',
      employeeName: 'Diego Mendoza Tello',
      area: 'Finanzas',
      requestType: 'vacaciones',
      subtype: 'fraccionado',
      vacationBalance: 5,
      startDate: '2026-12-28',
      endDate: '2027-01-04'
    },
    { referenceDate: REF_DATE }
  );
  assert.equal(exceedsBalance.valid, false);
  assert.match(exceedsBalance.errors.endDate, /saldo vacacional/);

  const valid = logic.validateRequest(
    {
      employeeCode: 'EMP-101',
      employeeName: 'Valeria Quispe Paredes',
      area: 'Operaciones',
      requestType: 'vacaciones',
      subtype: 'regular',
      vacationBalance: 22,
      startDate: '2026-12-28',
      endDate: '2027-01-03'
    },
    { referenceDate: REF_DATE }
  );
  assert.equal(valid.valid, true);
  assert.equal(valid.normalized.durationDays, 7);
});

test('validateRequest aplica reglas de permisos por horas', () => {
  const invalidHours = logic.validateRequest(
    {
      employeeCode: 'EMP-102',
      employeeName: 'Mateo Huamán Salazar',
      area: 'Tecnología',
      requestType: 'permisos',
      subtype: 'personal',
      startDate: '2026-12-09',
      startTime: '09:00',
      endTime: '18:30',
      reason: 'Corto'
    },
    { referenceDate: REF_DATE }
  );
  assert.equal(invalidHours.valid, false);
  assert.match(invalidHours.errors.endTime, /8 horas/);
  assert.match(invalidHours.errors.reason, /10 caracteres/);

  const valid = logic.validateRequest(
    {
      employeeCode: 'EMP-102',
      employeeName: 'Mateo Huamán Salazar',
      area: 'Tecnología',
      requestType: 'permisos',
      subtype: 'cita_medica',
      startDate: '2026-12-07',
      startTime: '10:00',
      endTime: '12:30',
      reason: 'Control médico programado en clínica afiliada.'
    },
    { referenceDate: REF_DATE }
  );
  assert.equal(valid.valid, true);
  assert.equal(valid.normalized.durationLabel, '2.5 horas (10:00 - 12:30)');
});

test('validateRequest aplica reglas de descanso médico y CITT', () => {
  const over20WithoutSubsidio = logic.validateRequest(
    {
      employeeCode: 'EMP-103',
      employeeName: 'Lucía Fernández Cárdenas',
      area: 'Comercial',
      requestType: 'descanso_medico',
      subtype: 'enfermedad_comun',
      startDate: '2026-12-01',
      endDate: '2026-12-25',
      documentRef: 'CMP-12345',
      reason: 'Recuperación postoperatoria.'
    },
    { referenceDate: REF_DATE }
  );
  assert.equal(over20WithoutSubsidio.valid, false);
  assert.match(over20WithoutSubsidio.errors.endDate, /Subsidio EsSalud/);

  const subsidioBadCode = logic.validateRequest(
    {
      employeeCode: 'EMP-103',
      employeeName: 'Lucía Fernández Cárdenas',
      area: 'Comercial',
      requestType: 'descanso_medico',
      subtype: 'subsidio_essalud',
      startDate: '2026-12-01',
      endDate: '2026-12-25',
      documentRef: 'CMP-12345',
      reason: 'Recuperación prolongada.'
    },
    { referenceDate: REF_DATE }
  );
  assert.equal(subsidioBadCode.valid, false);
  assert.match(subsidioBadCode.errors.documentRef, /CITT/);
});

test('validateRequest aplica topes de licencias y requisitos de teletrabajo', () => {
  const paternidadExcedida = logic.validateRequest(
    {
      employeeCode: 'EMP-102',
      employeeName: 'Mateo Huamán Salazar',
      area: 'Tecnología',
      requestType: 'licencias',
      subtype: 'paternidad',
      startDate: '2026-12-10',
      endDate: '2026-12-25',
      documentRef: 'CNV-2026-991',
      reason: 'Nacimiento de hijo.'
    },
    { referenceDate: REF_DATE }
  );
  assert.equal(paternidadExcedida.valid, false);
  assert.match(paternidadExcedida.errors.endDate, /10 días calendario/);

  const teletrabajoSinDeclaracion = logic.validateRequest(
    {
      employeeCode: 'EMP-102',
      employeeName: 'Mateo Huamán Salazar',
      area: 'Tecnología',
      requestType: 'teletrabajo',
      subtype: 'parcial',
      daysPerWeek: 3,
      startDate: '2026-12-15',
      endDate: '2027-01-15',
      documentRef: 'Av. Arequipa 1200, Lince, Lima',
      teleworkDeclaration: false
    },
    { referenceDate: REF_DATE }
  );
  assert.equal(teletrabajoSinDeclaracion.valid, false);
  assert.ok(teletrabajoSinDeclaracion.errors.teleworkDeclaration);
});

test('createRequestRecord y transitionRequestStatus gestionan el ciclo completo del tablero', () => {
  const created = logic.createRequestRecord(
    {
      employeeCode: 'EMP-101',
      employeeName: 'Valeria Quispe Paredes',
      area: 'Operaciones',
      requestType: 'teletrabajo',
      subtype: 'parcial',
      daysPerWeek: 2,
      startDate: '2026-12-15',
      endDate: '2026-12-30',
      documentRef: 'Calle Los Olivos 450, San Isidro, Lima',
      teleworkDeclaration: true
    },
    logic.INITIAL_REQUESTS,
    { referenceDate: REF_DATE, nowIso: '2026-12-07T18:00:00-05:00' }
  );

  assert.equal(created.ok, true);
  assert.equal(created.request.id, 'SOL-2026-0005');
  assert.equal(created.request.status, 'Recibida');

  const list1 = [created.request, ...logic.INITIAL_REQUESTS];
  const badReject = logic.transitionRequestStatus(list1, 'SOL-2026-0005', 'Rechazada', '', 'RR. HH.');
  assert.equal(badReject.ok, false);
  assert.match(badReject.error, /motivo/);

  const toReview = logic.transitionRequestStatus(list1, 'SOL-2026-0005', 'En revisión', 'Evaluando conectividad', 'RR. HH.');
  assert.equal(toReview.ok, true);
  assert.equal(toReview.updated.status, 'En revisión');

  const toApproved = logic.transitionRequestStatus(toReview.requests, 'SOL-2026-0005', 'Aprobada', 'Aprobado conforme Ley 31572', 'Jefatura');
  assert.equal(toApproved.ok, true);
  assert.equal(toApproved.updated.status, 'Aprobada');
  assert.equal(toApproved.updated.history.length, 3);

  const invalidAfterFinal = logic.transitionRequestStatus(toApproved.requests, 'SOL-2026-0005', 'En revisión', 'Reabrir', 'RR. HH.');
  assert.equal(invalidAfterFinal.ok, false);

  const stats = logic.computeBoardStats(toApproved.requests);
  assert.equal(stats.total, 5);
  assert.equal(stats['Aprobada'], 2);
});
