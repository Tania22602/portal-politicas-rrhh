(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.RRHHLogic = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var REQUEST_STATUSES = ['Recibida', 'En revisión', 'Aprobada', 'Rechazada'];

  var ALLOWED_TRANSITIONS = {
    'Recibida': ['En revisión', 'Rechazada'],
    'En revisión': ['Aprobada', 'Rechazada'],
    'Aprobada': [],
    'Rechazada': []
  };

  var COMPANY_PROFILE = {
    name: 'AndesCore Soluciones S.A.C.',
    ruc: '20999999001',
    city: 'Lima, Perú',
    disclaimer: 'Portal demostrativo con datos 100% ficticios.'
  };

  var FICTIONAL_EMPLOYEES = [
    { code: 'EMP-101', name: 'Valeria Quispe Paredes', area: 'Operaciones', vacationBalance: 22 },
    { code: 'EMP-102', name: 'Mateo Huamán Salazar', area: 'Tecnología', vacationBalance: 15 },
    { code: 'EMP-103', name: 'Lucía Fernández Cárdenas', area: 'Comercial', vacationBalance: 30 },
    { code: 'EMP-104', name: 'Diego Mendoza Tello', area: 'Finanzas', vacationBalance: 8 }
  ];

  var POLICIES = [
    {
      id: 'pol-vacaciones',
      requestType: 'vacaciones',
      category: 'Vacaciones',
      code: 'POL-RRHH-001',
      title: 'Descanso Vacacional Anual y Fraccionamiento',
      summary: 'Regula la programación, goce y fraccionamiento del descanso vacacional remunerado para trabajadores del régimen laboral privado.',
      audience: 'Todo el personal en planilla con récord vacacional cumplido (1 año de servicio).',
      sla: '3 días hábiles de respuesta',
      legalBasis: [
        'Decreto Legislativo N.° 713 — Descansos remunerados de los trabajadores sujetos al régimen laboral de la actividad privada (Arts. 10 al 23).',
        'Decreto Legislativo N.° 1405 y D.S. N.° 002-2019-TR — Regulación del fraccionamiento del descanso vacacional.',
        'D.S. N.° 012-92-TR — Reglamento del D. Leg. N.° 713.'
      ],
      rulesSummary: [
        'Derecho a 30 días calendario por cada año completo de servicios.',
        'La solicitud debe registrarse con al menos 15 días calendario de anticipación.',
        'Se permite fraccionamiento desde 1 día calendario (sujeto a saldo disponible).'
      ],
      steps: [
        'Verifica tu saldo vacacional disponible en el portal.',
        'Registra la solicitud indicando fechas y si corresponde a goce regular o fraccionado al menos 15 días antes.',
        'Tu jefatura directa revisa la cobertura operativa del área.',
        'Talento Humano valida el récord vacacional y emite la constancia de programación.'
      ],
      validationHint: 'Anticipación mínima: 15 días calendario. Duración: 1 a 30 días calendario (sin exceder saldo).'
    },
    {
      id: 'pol-permisos',
      requestType: 'permisos',
      category: 'Permisos',
      code: 'POL-RRHH-002',
      title: 'Permisos Cortos por Horas (Personales, Citas y Trámites)',
      summary: 'Establece las condiciones para ausencias breves dentro de la jornada laboral ordinaria, compensables o justificadas.',
      audience: 'Personal administrativo y operativo con jornada completa.',
      sla: '24 horas hábiles de respuesta',
      legalBasis: [
        'D.S. N.° 003-97-TR — TUO del D. Leg. N.° 728, Ley de Productividad y Competitividad Laboral (Art. 9, facultad directriz).',
        'D.S. N.° 007-2002-TR — TUO de la Ley de Jornada de Trabajo, Horario y Trabajo en Sobretiempo.',
        'Reglamento Interno de Trabajo de AndesCore Soluciones S.A.C. (Cap. IV, Art. 18).'
      ],
      rulesSummary: [
        'Aplica dentro de un mismo día laboral entre las 08:00 y las 19:00 horas.',
        'Duración mínima de 1 hora y máxima de 8 horas por permiso.',
        'Requiere registro con al menos 24 horas de anticipación (salvo cita médica urgente) y sustento detallado.'
      ],
      steps: [
        'Selecciona el subtipo de permiso (personal compensable, cita médica o trámite oficial).',
        'Indica la fecha, hora de inicio, hora de fin y motivo específico (mínimo 10 caracteres).',
        'Coordina la cobertura temporal con tu supervisor inmediato.',
        'Al aprobarse, los permisos personales compensables se recuperan dentro de los 15 días siguientes.'
      ],
      validationHint: 'Mismo día entre 08:00 y 19:00. Duración: 1 a 8 horas. Motivo mínimo de 10 caracteres.'
    },
    {
      id: 'pol-descanso-medico',
      requestType: 'descanso_medico',
      category: 'Descanso médico',
      code: 'POL-RRHH-003',
      title: 'Descanso Médico y Subsidio por Incapacidad Temporal',
      summary: 'Define el procedimiento para reportar descansos médicos particulares o de EsSalud y gestionar subsidios a partir del día 21.',
      audience: 'Todo el personal asegurado en EsSalud o EPS.',
      sla: 'Atención prioritaria en 24 horas',
      legalBasis: [
        'Ley N.° 26790 — Ley de Modernización de la Seguridad Social en Salud (Art. 12, derecho al subsidio por incapacidad).',
        'D.S. N.° 009-97-SA — Reglamento de la Ley de Modernización de la Seguridad Social en Salud.',
        'Directiva de Gerencia General N.° 015-GG-ESSALUD-2014 — Normas para la emisión y validación del CITT.'
      ],
      rulesSummary: [
        'Los primeros 20 días acumulados en el año son asumidos por el empleador; desde el día 21 aplica subsidio de EsSalud (requiere CITT).',
        'Debe indicarse el código del certificado médico (CMP o CITT) y fecha de inicio/fin.',
        'Se admite registro retroactivo hasta 30 días calendario desde el inicio del descanso.'
      ],
      steps: [
        'Comunica la contingencia a tu jefatura y Bienestar Social dentro de las primeras 24 horas.',
        'Registra las fechas exactas del descanso y el número de certificado médico o CITT.',
        'Si el descanso supera los 20 días acumulados en el año, Bienestar Social te orientará para el canje por CITT en EsSalud.',
        'Presenta el original o constancia digital válida al reincorporarte.'
      ],
      validationHint: 'Requiere código de certificado médico / CITT. Máximo 180 días; para subsidio (>20 días) exige CITT.'
    },
    {
      id: 'pol-licencias',
      requestType: 'licencias',
      category: 'Licencias',
      code: 'POL-RRHH-004',
      title: 'Licencias Legales con Goce y Sin Goce de Haber',
      summary: 'Consolida las licencias por paternidad, maternidad, fallecimiento de familiar directo, enfermedad grave familiar y licencia sin goce.',
      audience: 'Personal en planilla según el supuesto legal aplicable.',
      sla: '24 a 48 horas hábiles',
      legalBasis: [
        'Ley N.° 29409 y Ley N.° 30807 — Licencia por paternidad (10 días calendario consecutivos en caso regular).',
        'Ley N.° 26644 y Ley N.° 30367 — Descanso pre y post natal por maternidad (98 días calendario).',
        'Ley N.° 31602 — Licencia por fallecimiento de familiares en el sector privado (5 días calendario).',
        'Ley N.° 30012 — Licencia para trabajadores con familiares directos en estado grave o terminal (hasta 7 días calendario).',
        'D.S. N.° 003-97-TR (Art. 12, literal k) — Permiso o licencia sin goce de haber por acuerdo.'
      ],
      rulesSummary: [
        'Paternidad: hasta 10 días calendario (regla general). Maternidad: hasta 98 días calendario.',
        'Fallecimiento de familiar directo: hasta 5 días calendario. Enfermedad grave (Ley 30012): hasta 7 días calendario.',
        'Licencia sin goce de haber: hasta 30 días por solicitud, con al menos 7 días de anticipación y sustento.'
      ],
      steps: [
        'Selecciona el tipo de licencia que corresponde a tu situación.',
        'Completa el rango de fechas respetando el tope legal de días del subtipo.',
        'Adjunta la referencia documental requerida (acta, certificado médico, constancia o sustento escrito).',
        'RR. HH. valida la base legal y confirma la cobertura en planilla.'
      ],
      validationHint: 'Topes por subtipo: Paternidad 10d, Maternidad 98d, Fallecimiento 5d, Familiar grave 7d, Sin goce 30d.'
    },
    {
      id: 'pol-teletrabajo',
      requestType: 'teletrabajo',
      category: 'Teletrabajo',
      code: 'POL-RRHH-005',
      title: 'Teletrabajo Parcial o Total y Desconexión Digital',
      summary: 'Regula el cambio temporal o parcial a modalidad de teletrabajo, condiciones de seguridad y respeto al derecho de desconexión digital.',
      audience: 'Puestos evaluados como teletrabajables según matriz de RR. HH.',
      sla: '5 días hábiles de respuesta',
      legalBasis: [
        'Ley N.° 31572 — Ley del Teletrabajo (Arts. 3, 6, 9, 22 y 23 sobre acuerdo, domicilio y desconexión digital).',
        'D.S. N.° 002-2023-TR — Reglamento de la Ley del Teletrabajo.'
      ],
      rulesSummary: [
        'Debe solicitarse con al menos 5 días calendario de anticipación y por un periodo entre 1 y 90 días calendario.',
        'Es obligatorio declarar la dirección/distrito habitual donde se prestará el servicio.',
        'Requiere confirmar la declaración de condiciones de conectividad y seguridad y salud en el trabajo.'
      ],
      steps: [
        'Elige modalidad parcial (1 a 4 días por semana) o total temporal.',
        'Registra el periodo solicitado (mínimo 5 días de anticipación) y tu ubicación habitual en el Perú.',
        'Acepta la declaración jurada de conectividad y ergonomía básica.',
        'Tu jefatura y RR. HH. validan la compatibilidad del puesto y registran la adenda o acuerdo.'
      ],
      validationHint: 'Anticipación mínima: 5 días calendario. Duración: 1 a 90 días. Requiere dirección y declaración jurada.'
    },
    {
      id: 'pol-rit',
      requestType: 'general',
      category: 'Reglamento interno',
      code: 'POL-RRHH-006',
      title: 'Reglamento Interno de Trabajo: Asistencia, Puntualidad y Conducta',
      summary: 'Resume los deberes de registro de asistencia, tolerancia de ingreso, uso de canales formales y prevención del hostigamiento.',
      audience: 'Todo el personal de AndesCore Soluciones S.A.C.',
      sla: 'Consulta permanente',
      legalBasis: [
        'D.S. N.° 039-91-TR — Reglamento Interno de Trabajo en los centros de trabajo.',
        'Ley N.° 27942 y D.S. N.° 014-2019-MIMP — Prevención y sanción del hostigamiento sexual.',
        'D.S. N.° 004-2006-TR — Registro de control de asistencia y salida.'
      ],
      rulesSummary: [
        'El registro de ingreso y salida es obligatorio para todo el personal sujeto a fiscalización inmediata.',
        'Existe una tolerancia excepcional de 10 minutos mensuales acumulados sin descuento, sujeta a recuperación.',
        'Toda ausencia imprevista debe reportarse dentro de las 2 primeras horas de la jornada.'
      ],
      steps: [
        'Marca tu asistencia al iniciar y concluir la jornada y el refrigerio.',
        'Ante cualquier imprevisto, registra el permiso o descanso médico en este portal.',
        'Para consultas disciplinarias o denuncias confidenciales, contacta al Comité de Intervención frente al Hostigamiento.'
      ],
      validationHint: 'Política informativa de cumplimiento general; usa los módulos específicos para registrar solicitudes.'
    }
  ];

  var LICENSE_SUBTYPES = {
    paternidad: {
      label: 'Licencia por paternidad (Ley N.° 29409)',
      minDays: 1,
      maxDays: 10,
      minAdvanceDays: 0,
      requiresDocument: true,
      documentLabel: 'Constancia de nacimiento / fecha probable de parto'
    },
    maternidad: {
      label: 'Licencia por maternidad (Ley N.° 26644)',
      minDays: 1,
      maxDays: 98,
      minAdvanceDays: 0,
      requiresDocument: true,
      documentLabel: 'CITT o certificado médico de gestación'
    },
    fallecimiento: {
      label: 'Fallecimiento de familiar directo (Ley N.° 31602)',
      minDays: 1,
      maxDays: 5,
      minAdvanceDays: 0,
      requiresDocument: true,
      documentLabel: 'Acta o certificado de defunción / sustento'
    },
    familiar_grave: {
      label: 'Familiar en estado grave o terminal (Ley N.° 30012)',
      minDays: 1,
      maxDays: 7,
      minAdvanceDays: 0,
      requiresDocument: true,
      documentLabel: 'Certificado médico formato Ley N.° 30012'
    },
    sin_goce: {
      label: 'Licencia sin goce de haber (Acuerdo interno)',
      minDays: 1,
      maxDays: 30,
      minAdvanceDays: 7,
      requiresDocument: false,
      documentLabel: 'Sustento o referencia (opcional)'
    }
  };

  var INITIAL_REQUESTS = [
    {
      id: 'SOL-2026-0001',
      employeeCode: 'EMP-101',
      employeeName: 'Valeria Quispe Paredes',
      area: 'Operaciones',
      requestType: 'vacaciones',
      subtype: 'regular',
      subtypeLabel: 'Vacaciones regulares',
      startDate: '2026-12-28',
      endDate: '2027-01-03',
      durationLabel: '7 días calendario',
      reason: 'Viaje familiar programado por cierre de año.',
      documentRef: '',
      status: 'Recibida',
      createdAt: '2026-12-06T10:15:00-05:00',
      updatedAt: '2026-12-06T10:15:00-05:00',
      reviewerNote: 'Pendiente de revisión por jefatura de Operaciones.',
      history: [
        {
          status: 'Recibida',
          at: '2026-12-06T10:15:00-05:00',
          actor: 'Valeria Quispe Paredes',
          note: 'Solicitud registrada en el portal.'
        }
      ]
    },
    {
      id: 'SOL-2026-0002',
      employeeCode: 'EMP-102',
      employeeName: 'Mateo Huamán Salazar',
      area: 'Tecnología',
      requestType: 'teletrabajo',
      subtype: 'parcial',
      subtypeLabel: 'Teletrabajo parcial (3 días/semana)',
      startDate: '2026-12-15',
      endDate: '2027-01-30',
      durationLabel: '47 días calendario (3 días/semana)',
      reason: 'Implementación de proyecto de migración con soporte remoto coordinado.',
      documentRef: 'Av. Javier Prado Este 2450, San Borja, Lima',
      status: 'En revisión',
      createdAt: '2026-12-04T09:20:00-05:00',
      updatedAt: '2026-12-05T14:40:00-05:00',
      reviewerNote: 'En evaluación de matriz de puesto teletrabajable por RR. HH.',
      history: [
        {
          status: 'Recibida',
          at: '2026-12-04T09:20:00-05:00',
          actor: 'Mateo Huamán Salazar',
          note: 'Solicitud enviada con declaración jurada de conectividad.'
        },
        {
          status: 'En revisión',
          at: '2026-12-05T14:40:00-05:00',
          actor: 'Analista RR. HH.',
          note: 'Validando horario de desconexión digital con líder técnico.'
        }
      ]
    },
    {
      id: 'SOL-2026-0003',
      employeeCode: 'EMP-103',
      employeeName: 'Lucía Fernández Cárdenas',
      area: 'Comercial',
      requestType: 'descanso_medico',
      subtype: 'enfermedad_comun',
      subtypeLabel: 'Descanso médico (Empleador días 1-20)',
      startDate: '2026-12-02',
      endDate: '2026-12-04',
      durationLabel: '3 días calendario',
      reason: 'Cuadro respiratorio agudo con indicación de reposo médico.',
      documentRef: 'CMP-078412',
      status: 'Aprobada',
      createdAt: '2026-12-02T08:45:00-05:00',
      updatedAt: '2026-12-02T15:10:00-05:00',
      reviewerNote: 'Certificado médico validado por Bienestar Social.',
      history: [
        {
          status: 'Recibida',
          at: '2026-12-02T08:45:00-05:00',
          actor: 'Lucía Fernández Cárdenas',
          note: 'Registro de descanso médico con certificado CMP-078412.'
        },
        {
          status: 'En revisión',
          at: '2026-12-02T11:00:00-05:00',
          actor: 'Bienestar Social',
          note: 'Verificación de descanso médico.'
        },
        {
          status: 'Aprobada',
          at: '2026-12-02T15:10:00-05:00',
          actor: 'Bienestar Social',
          note: 'Descanso médico aprobado y registrado en control de asistencia.'
        }
      ]
    },
    {
      id: 'SOL-2026-0004',
      employeeCode: 'EMP-104',
      employeeName: 'Diego Mendoza Tello',
      area: 'Finanzas',
      requestType: 'permisos',
      subtype: 'personal',
      subtypeLabel: 'Permiso personal compensable',
      startDate: '2026-12-03',
      endDate: '2026-12-03',
      durationLabel: '3 horas (15:00 - 18:00)',
      reason: 'Gestión bancaria personal en agencia.',
      documentRef: '',
      status: 'Rechazada',
      createdAt: '2026-12-03T11:10:00-05:00',
      updatedAt: '2026-12-03T12:05:00-05:00',
      reviewerNote: 'Rechazada por cierre contable mensual en curso; reprogramar después del día 10.',
      history: [
        {
          status: 'Recibida',
          at: '2026-12-03T11:10:00-05:00',
          actor: 'Diego Mendoza Tello',
          note: 'Solicitud de permiso por 3 horas.'
        },
        {
          status: 'En revisión',
          at: '2026-12-03T11:30:00-05:00',
          actor: 'Jefatura de Finanzas',
          note: 'Revisando carga de cierre contable.'
        },
        {
          status: 'Rechazada',
          at: '2026-12-03T12:05:00-05:00',
          actor: 'Jefatura de Finanzas',
          note: 'Rechazada por cierre contable mensual en curso; reprogramar después del día 10.'
        }
      ]
    }
  ];

  function normalizeText(value) {
    if (typeof value !== 'string') {
      return '';
    }
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function trimStr(value) {
    return typeof value === 'string' ? value.trim() : '';
  }

  function parseIsoDate(dateStr) {
    var clean = trimStr(dateStr);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
      return null;
    }
    var parts = clean.split('-');
    var year = Number(parts[0]);
    var month = Number(parts[1]);
    var day = Number(parts[2]);
    var utc = new Date(Date.UTC(year, month - 1, day));
    if (
      utc.getUTCFullYear() !== year ||
      utc.getUTCMonth() !== month - 1 ||
      utc.getUTCDate() !== day
    ) {
      return null;
    }
    return utc;
  }

  function formatDateUtc(dateObj) {
    var y = dateObj.getUTCFullYear();
    var m = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
    var d = String(dateObj.getUTCDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function diffDaysUtc(fromDate, toDate) {
    var msPerDay = 86400000;
    return Math.round((toDate.getTime() - fromDate.getTime()) / msPerDay);
  }

  function calculateInclusiveDays(startDateStr, endDateStr) {
    var start = parseIsoDate(startDateStr);
    var end = parseIsoDate(endDateStr);
    if (!start || !end) {
      return null;
    }
    var diff = diffDaysUtc(start, end);
    if (diff < 0) {
      return null;
    }
    return diff + 1;
  }

  function parseTimeMinutes(timeStr) {
    var clean = trimStr(timeStr);
    if (!/^\d{2}:\d{2}$/.test(clean)) {
      return null;
    }
    var parts = clean.split(':');
    var hh = Number(parts[0]);
    var mm = Number(parts[1]);
    if (hh < 0 || hh > 23 || mm < 0 || mm > 59) {
      return null;
    }
    return hh * 60 + mm;
  }

  function calculateHourDuration(startTimeStr, endTimeStr) {
    var startMin = parseTimeMinutes(startTimeStr);
    var endMin = parseTimeMinutes(endTimeStr);
    if (startMin === null || endMin === null || endMin <= startMin) {
      return null;
    }
    return (endMin - startMin) / 60;
  }

  function searchPolicies(policies, query, category) {
    var list = Array.isArray(policies) ? policies : POLICIES;
    var normQuery = normalizeText(query);
    var normCategory = trimStr(category);

    return list.filter(function (policy) {
      if (normCategory && normCategory !== 'Todas' && policy.category !== normCategory) {
        return false;
      }
      if (!normQuery) {
        return true;
      }
      var haystack = [
        policy.code,
        policy.title,
        policy.category,
        policy.summary,
        policy.audience,
        (policy.legalBasis || []).join(' '),
        (policy.rulesSummary || []).join(' '),
        (policy.steps || []).join(' ')
      ].join(' ');
      return normalizeText(haystack).indexOf(normQuery) !== -1;
    });
  }

  function getPolicyById(policies, id) {
    var list = Array.isArray(policies) ? policies : POLICIES;
    var cleanId = trimStr(id);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === cleanId) {
        return list[i];
      }
    }
    return null;
  }

  function getPolicyByRequestType(requestType) {
    for (var i = 0; i < POLICIES.length; i++) {
      if (POLICIES[i].requestType === requestType) {
        return POLICIES[i];
      }
    }
    return null;
  }

  function normalizeEmployeeCode(code) {
    return trimStr(code).toUpperCase();
  }

  function findEmployeeByCode(code, employees) {
    var clean = normalizeEmployeeCode(code);
    if (!clean) {
      return null;
    }
    var list = Array.isArray(employees) ? employees : FICTIONAL_EMPLOYEES;
    for (var i = 0; i < list.length; i++) {
      if (list[i] && normalizeEmployeeCode(list[i].code) === clean) {
        return list[i];
      }
    }
    return null;
  }

  function validateCommonFields(input, errors) {
    var employeeCode = normalizeEmployeeCode(input.employeeCode);
    var requestType = trimStr(input.requestType);
    var matchedEmployee = employeeCode ? findEmployeeByCode(employeeCode) : null;

    if (!employeeCode) {
      errors.employeeCode = 'Ingresa el código de colaborador (ej. EMP-101).';
    } else if (!matchedEmployee) {
      errors.employeeCode = 'Código no encontrado. Verifica el código (formato EMP-000)';
    }

    var validTypes = ['vacaciones', 'permisos', 'descanso_medico', 'licencias', 'teletrabajo'];
    if (validTypes.indexOf(requestType) === -1) {
      errors.requestType = 'Selecciona un tipo de solicitud válido.';
    }

    return matchedEmployee;
  }

  function validateVacaciones(input, todayUtc, errors, matchedEmployee) {
    var start = parseIsoDate(input.startDate);
    var end = parseIsoDate(input.endDate);
    var subtype = trimStr(input.subtype) || 'regular';
    var defaultBalance = matchedEmployee && typeof matchedEmployee.vacationBalance === 'number'
      ? matchedEmployee.vacationBalance
      : 30;
    var balance = typeof input.vacationBalance === 'number' && !isNaN(input.vacationBalance)
      ? input.vacationBalance
      : defaultBalance;

    if (!start) {
      errors.startDate = 'Ingresa una fecha de inicio válida (AAAA-MM-DD).';
    }
    if (!end) {
      errors.endDate = 'Ingresa una fecha de fin válida (AAAA-MM-DD).';
    }
    if (!start || !end) {
      return null;
    }

    var days = calculateInclusiveDays(input.startDate, input.endDate);
    if (days === null) {
      errors.endDate = 'La fecha de fin no puede ser anterior a la fecha de inicio.';
      return null;
    }

    var advanceDays = diffDaysUtc(todayUtc, start);
    if (advanceDays < 0) {
      errors.startDate = 'No puedes solicitar vacaciones en fechas pasadas.';
    } else if (advanceDays < 15) {
      errors.startDate = 'La política de vacaciones exige al menos 15 días calendario de anticipación.';
    }

    if (days > 30) {
      errors.endDate = 'Una solicitud de vacaciones no puede exceder 30 días calendario (D. Leg. N.° 713).';
    } else if (days > balance) {
      errors.endDate = 'Los días solicitados (' + days + ') superan tu saldo vacacional disponible (' + balance + ' días).';
    }

    if (subtype !== 'regular' && subtype !== 'fraccionado') {
      errors.subtype = 'Selecciona una modalidad vacacional válida (regular o fraccionado).';
    }

    return {
      subtypeLabel: subtype === 'fraccionado' ? 'Vacaciones fraccionadas' : 'Vacaciones regulares',
      durationDays: days,
      durationLabel: days + (days === 1 ? ' día calendario' : ' días calendario'),
      effectiveEndDate: trimStr(input.endDate)
    };
  }

  function validatePermisos(input, todayUtc, errors) {
    var subtype = trimStr(input.subtype);
    var validSubtypes = {
      personal: 'Permiso personal compensable',
      cita_medica: 'Cita médica / atención ambulatoria',
      tramite: 'Trámite documentario / citación oficial'
    };

    if (!validSubtypes[subtype]) {
      errors.subtype = 'Selecciona el tipo de permiso.';
    }

    var date = parseIsoDate(input.startDate);
    if (!date) {
      errors.startDate = 'Ingresa una fecha válida para el permiso.';
    } else {
      var advanceDays = diffDaysUtc(todayUtc, date);
      if (advanceDays < 0) {
        errors.startDate = 'La fecha del permiso no puede ser anterior a hoy.';
      } else if (subtype !== 'cita_medica' && advanceDays < 1) {
        errors.startDate = 'Los permisos personales o por trámites requieren al menos 24 horas (1 día) de anticipación.';
      }
    }

    var startMin = parseTimeMinutes(input.startTime);
    var endMin = parseTimeMinutes(input.endTime);
    if (startMin === null) {
      errors.startTime = 'Ingresa una hora de inicio válida (HH:MM).';
    } else if (startMin < 8 * 60 || startMin > 18 * 60) {
      errors.startTime = 'La hora de inicio debe estar dentro de la franja laboral (08:00 a 18:00).';
    }

    if (endMin === null) {
      errors.endTime = 'Ingresa una hora de fin válida (HH:MM).';
    } else if (endMin > 19 * 60) {
      errors.endTime = 'La hora de fin no puede superar las 19:00.';
    }

    var hours = null;
    if (startMin !== null && endMin !== null) {
      if (endMin <= startMin) {
        errors.endTime = 'La hora de fin debe ser posterior a la hora de inicio.';
      } else {
        hours = (endMin - startMin) / 60;
        if (hours < 1) {
          errors.endTime = 'La duración mínima de un permiso es de 1 hora.';
        } else if (hours > 8) {
          errors.endTime = 'Un permiso por horas no puede exceder 8 horas en el día.';
        }
      }
    }

    var reason = trimStr(input.reason);
    if (!reason) {
      errors.reason = 'Describe el motivo del permiso.';
    } else if (reason.length < 10) {
      errors.reason = 'El motivo del permiso debe tener al menos 10 caracteres.';
    }

    if (hours === null) {
      return null;
    }

    var formattedHours = Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
    return {
      subtypeLabel: validSubtypes[subtype] || 'Permiso por horas',
      durationDays: 1,
      durationLabel: formattedHours + (hours === 1 ? ' hora' : ' horas') + ' (' + trimStr(input.startTime) + ' - ' + trimStr(input.endTime) + ')',
      effectiveEndDate: trimStr(input.startDate)
    };
  }

  function validateDescansoMedico(input, todayUtc, errors) {
    var subtype = trimStr(input.subtype);
    var validSubtypes = {
      enfermedad_comun: 'Descanso médico (Empleador días 1-20)',
      subsidio_essalud: 'Subsidio EsSalud (Desde día 21 - requiere CITT)'
    };

    if (!validSubtypes[subtype]) {
      errors.subtype = 'Selecciona la modalidad del descanso médico.';
    }

    var start = parseIsoDate(input.startDate);
    var end = parseIsoDate(input.endDate);
    if (!start) {
      errors.startDate = 'Ingresa una fecha de inicio válida.';
    }
    if (!end) {
      errors.endDate = 'Ingresa una fecha de fin válida.';
    }

    var days = null;
    if (start && end) {
      days = calculateInclusiveDays(input.startDate, input.endDate);
      if (days === null) {
        errors.endDate = 'La fecha de fin no puede ser anterior a la fecha de inicio.';
      } else {
        var ageDays = diffDaysUtc(start, todayUtc);
        if (ageDays > 30) {
          errors.startDate = 'No se admiten descansos médicos con más de 30 días de antigüedad sin coordinación previa.';
        }
        if (diffDaysUtc(todayUtc, start) > 15) {
          errors.startDate = 'La fecha de inicio del descanso médico no puede exceder 15 días en el futuro.';
        }
        if (days > 180) {
          errors.endDate = 'Un descanso médico continuo no puede superar los 180 días en un registro.';
        } else if (subtype === 'enfermedad_comun' && days > 20) {
          errors.endDate = 'Los descansos mayores a 20 días requieren tramitarse como Subsidio EsSalud con CITT (Ley N.° 26790).';
        }
      }
    }

    var docRef = trimStr(input.documentRef);
    if (!docRef) {
      errors.documentRef = 'Ingresa el código del certificado médico (CMP) o CITT de EsSalud.';
    } else if (subtype === 'subsidio_essalud' && !/^CITT[- ]?[A-Za-z0-9]{4,}$/i.test(docRef)) {
      errors.documentRef = 'Para subsidio EsSalud debes ingresar un código CITT válido (ej. CITT-A001245).';
    } else if (docRef.length < 5) {
      errors.documentRef = 'El número de certificado médico o CITT debe tener al menos 5 caracteres.';
    }

    var reason = trimStr(input.reason);
    if (!reason) {
      errors.reason = 'Indica una referencia general de la atención médica o reposo.';
    }

    if (days === null) {
      return null;
    }

    return {
      subtypeLabel: validSubtypes[subtype] || 'Descanso médico',
      durationDays: days,
      durationLabel: days + (days === 1 ? ' día calendario' : ' días calendario'),
      effectiveEndDate: trimStr(input.endDate)
    };
  }

  function validateLicencias(input, todayUtc, errors) {
    var subtype = trimStr(input.subtype);
    var rule = LICENSE_SUBTYPES[subtype];
    if (!rule) {
      errors.subtype = 'Selecciona un tipo de licencia válido.';
    }

    var start = parseIsoDate(input.startDate);
    var end = parseIsoDate(input.endDate);
    if (!start) {
      errors.startDate = 'Ingresa una fecha de inicio válida.';
    }
    if (!end) {
      errors.endDate = 'Ingresa una fecha de fin válida.';
    }

    var days = null;
    if (start && end) {
      days = calculateInclusiveDays(input.startDate, input.endDate);
      if (days === null) {
        errors.endDate = 'La fecha de fin no puede ser anterior a la fecha de inicio.';
      } else if (rule) {
        if (days < rule.minDays || days > rule.maxDays) {
          errors.endDate = rule.label + ' permite entre ' + rule.minDays + ' y ' + rule.maxDays + ' días calendario.';
        }
        var advance = diffDaysUtc(todayUtc, start);
        if (rule.minAdvanceDays > 0 && advance < rule.minAdvanceDays) {
          errors.startDate = rule.label + ' requiere al menos ' + rule.minAdvanceDays + ' días calendario de anticipación.';
        }
        if (advance < -15) {
          errors.startDate = 'La fecha de inicio no puede ser anterior en más de 15 días.';
        }
      }
    }

    var docRef = trimStr(input.documentRef);
    if (rule && rule.requiresDocument && !docRef) {
      errors.documentRef = 'Ingresa la referencia del sustento: ' + rule.documentLabel + '.';
    }

    var reason = trimStr(input.reason);
    if (!reason) {
      errors.reason = 'Describe el motivo o detalle de la licencia.';
    } else if (subtype === 'sin_goce' && reason.length < 15) {
      errors.reason = 'La licencia sin goce requiere un sustento detallado (mínimo 15 caracteres).';
    }

    if (days === null) {
      return null;
    }

    return {
      subtypeLabel: rule ? rule.label : 'Licencia',
      durationDays: days,
      durationLabel: days + (days === 1 ? ' día calendario' : ' días calendario'),
      effectiveEndDate: trimStr(input.endDate)
    };
  }

  function validateTeletrabajo(input, todayUtc, errors) {
    var subtype = trimStr(input.subtype);
    var validSubtypes = {
      parcial: 'Teletrabajo parcial / híbrido',
      total: 'Teletrabajo total temporal'
    };

    if (!validSubtypes[subtype]) {
      errors.subtype = 'Selecciona una modalidad de teletrabajo (parcial o total).';
    }

    var start = parseIsoDate(input.startDate);
    var end = parseIsoDate(input.endDate);
    if (!start) {
      errors.startDate = 'Ingresa una fecha de inicio válida.';
    }
    if (!end) {
      errors.endDate = 'Ingresa una fecha de fin válida.';
    }

    var days = null;
    if (start && end) {
      days = calculateInclusiveDays(input.startDate, input.endDate);
      if (days === null) {
        errors.endDate = 'La fecha de fin no puede ser anterior a la fecha de inicio.';
      } else {
        var advance = diffDaysUtc(todayUtc, start);
        if (advance < 0) {
          errors.startDate = 'El teletrabajo no puede iniciar en una fecha pasada.';
        } else if (advance < 5) {
          errors.startDate = 'La solicitud de teletrabajo requiere al menos 5 días calendario de anticipación.';
        }
        if (days > 90) {
          errors.endDate = 'El periodo máximo por solicitud de teletrabajo es de 90 días calendario.';
        }
      }
    }

    var daysPerWeek = null;
    if (subtype === 'parcial') {
      daysPerWeek = Number(input.daysPerWeek);
      if (!Number.isInteger(daysPerWeek) || daysPerWeek < 1 || daysPerWeek > 4) {
        errors.daysPerWeek = 'En modalidad parcial indica entre 1 y 4 días de teletrabajo por semana.';
      }
    }

    var workAddress = trimStr(input.documentRef);
    if (!workAddress) {
      errors.documentRef = 'Declara la dirección y distrito habitual donde realizarás el teletrabajo (Ley N.° 31572).';
    } else if (workAddress.length < 10) {
      errors.documentRef = 'Ingresa una dirección/distrito más específico (mínimo 10 caracteres).';
    }

    if (!input.teleworkDeclaration) {
      errors.teleworkDeclaration = 'Debes confirmar la declaración jurada de conectividad y seguridad y salud.';
    }

    if (days === null) {
      return null;
    }

    var label = validSubtypes[subtype] || 'Teletrabajo';
    if (subtype === 'parcial' && daysPerWeek) {
      label += ' (' + daysPerWeek + ' días/semana)';
    }

    return {
      subtypeLabel: label,
      durationDays: days,
      durationLabel: days + (days === 1 ? ' día calendario' : ' días calendario') + (daysPerWeek ? ' (' + daysPerWeek + ' días/sem)' : ''),
      effectiveEndDate: trimStr(input.endDate)
    };
  }

  function resolveTodayUtc(referenceDateStr) {
    if (referenceDateStr) {
      var parsed = parseIsoDate(referenceDateStr);
      if (parsed) {
        return parsed;
      }
    }
    var now = new Date();
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  }

  function validateRequest(rawInput, options) {
    var input = rawInput && typeof rawInput === 'object' ? rawInput : {};
    var opts = options && typeof options === 'object' ? options : {};
    var todayUtc = resolveTodayUtc(opts.referenceDate);
    var errors = {};

    var matchedEmployee = validateCommonFields(input, errors);

    var requestType = trimStr(input.requestType);
    var details = null;

    if (requestType === 'vacaciones') {
      details = validateVacaciones(input, todayUtc, errors, matchedEmployee);
    } else if (requestType === 'permisos') {
      details = validatePermisos(input, todayUtc, errors);
    } else if (requestType === 'descanso_medico') {
      details = validateDescansoMedico(input, todayUtc, errors);
    } else if (requestType === 'licencias') {
      details = validateLicencias(input, todayUtc, errors);
    } else if (requestType === 'teletrabajo') {
      details = validateTeletrabajo(input, todayUtc, errors);
    }

    var isValid = Object.keys(errors).length === 0 && details !== null && matchedEmployee !== null;
    if (!isValid) {
      return {
        valid: false,
        errors: errors,
        normalized: null,
        referenceDate: formatDateUtc(todayUtc)
      };
    }

    return {
      valid: true,
      errors: {},
      referenceDate: formatDateUtc(todayUtc),
      normalized: {
        employeeCode: matchedEmployee.code,
        employeeName: matchedEmployee.name,
        area: matchedEmployee.area,
        requestType: requestType,
        subtype: trimStr(input.subtype) || 'regular',
        subtypeLabel: details.subtypeLabel,
        startDate: trimStr(input.startDate),
        endDate: details.effectiveEndDate,
        startTime: trimStr(input.startTime),
        endTime: trimStr(input.endTime),
        durationDays: details.durationDays,
        durationLabel: details.durationLabel,
        reason: trimStr(input.reason),
        documentRef: trimStr(input.documentRef)
      }
    };
  }

  function generateRequestId(existingRequests, yearStr) {
    var year = yearStr || String(new Date().getFullYear());
    var prefix = 'SOL-' + year + '-';
    var maxSeq = 0;
    var list = Array.isArray(existingRequests) ? existingRequests : [];

    for (var i = 0; i < list.length; i++) {
      var id = list[i] && typeof list[i].id === 'string' ? list[i].id : '';
      if (id.indexOf(prefix) === 0) {
        var num = parseInt(id.slice(prefix.length), 10);
        if (!isNaN(num) && num > maxSeq) {
          maxSeq = num;
        }
      }
    }
    return prefix + String(maxSeq + 1).padStart(4, '0');
  }

  function createRequestRecord(rawInput, existingRequests, options) {
    var validation = validateRequest(rawInput, options);
    if (!validation.valid) {
      return {
        ok: false,
        errors: validation.errors,
        request: null
      };
    }

    var opts = options && typeof options === 'object' ? options : {};
    var nowIso = opts.nowIso || new Date().toISOString();
    var yearStr = validation.referenceDate.slice(0, 4);
    var id = generateRequestId(existingRequests, yearStr);
    var norm = validation.normalized;

    var record = {
      id: id,
      employeeCode: norm.employeeCode,
      employeeName: norm.employeeName,
      area: norm.area,
      requestType: norm.requestType,
      subtype: norm.subtype,
      subtypeLabel: norm.subtypeLabel,
      startDate: norm.startDate,
      endDate: norm.endDate,
      startTime: norm.startTime,
      endTime: norm.endTime,
      durationLabel: norm.durationLabel,
      reason: norm.reason,
      documentRef: norm.documentRef,
      status: 'Recibida',
      createdAt: nowIso,
      updatedAt: nowIso,
      reviewerNote: 'Solicitud recibida y en cola para revisión inicial.',
      history: [
        {
          status: 'Recibida',
          at: nowIso,
          actor: norm.employeeName,
          note: 'Solicitud registrada en el portal de RR. HH.'
        }
      ]
    };

    return {
      ok: true,
      errors: {},
      request: record
    };
  }

  function transitionRequestStatus(requests, requestId, nextStatus, comment, actor, nowIso) {
    var list = Array.isArray(requests) ? requests : [];
    var cleanId = trimStr(requestId);
    var cleanNext = trimStr(nextStatus);
    var cleanComment = trimStr(comment);
    var cleanActor = trimStr(actor) || 'Equipo de RR. HH.';
    var timestamp = nowIso || new Date().toISOString();

    if (REQUEST_STATUSES.indexOf(cleanNext) === -1) {
      return {
        ok: false,
        error: 'Estado de destino no válido: ' + nextStatus,
        requests: list,
        updated: null
      };
    }

    var targetIndex = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === cleanId) {
        targetIndex = i;
        break;
      }
    }

    if (targetIndex === -1) {
      return {
        ok: false,
        error: 'No se encontró la solicitud con código ' + cleanId + '.',
        requests: list,
        updated: null
      };
    }

    var current = list[targetIndex];
    var allowed = ALLOWED_TRANSITIONS[current.status] || [];
    if (allowed.indexOf(cleanNext) === -1) {
      return {
        ok: false,
        error: 'No se puede pasar de "' + current.status + '" a "' + cleanNext + '".',
        requests: list,
        updated: null
      };
    }

    if (cleanNext === 'Rechazada' && cleanComment.length < 5) {
      return {
        ok: false,
        error: 'Para rechazar una solicitud debes indicar el motivo (mínimo 5 caracteres).',
        requests: list,
        updated: null
      };
    }

    var defaultNote = cleanNext === 'En revisión'
      ? 'Solicitud tomada para validación por jefatura y RR. HH.'
      : cleanNext === 'Aprobada'
        ? 'Solicitud aprobada conforme a la política aplicable.'
        : cleanComment;

    var finalNote = cleanComment || defaultNote;
    var updatedRecord = Object.assign({}, current, {
      status: cleanNext,
      updatedAt: timestamp,
      reviewerNote: finalNote,
      history: (current.history || []).concat([
        {
          status: cleanNext,
          at: timestamp,
          actor: cleanActor,
          note: finalNote
        }
      ])
    });

    var nextList = list.slice();
    nextList[targetIndex] = updatedRecord;

    return {
      ok: true,
      error: null,
      requests: nextList,
      updated: updatedRecord
    };
  }

  function filterRequests(requests, filters) {
    var list = Array.isArray(requests) ? requests : [];
    var f = filters && typeof filters === 'object' ? filters : {};
    var status = trimStr(f.status);
    var requestType = trimStr(f.requestType);
    var query = normalizeText(f.query);

    return list.filter(function (item) {
      if (status && status !== 'Todos' && item.status !== status) {
        return false;
      }
      if (requestType && requestType !== 'Todos' && item.requestType !== requestType) {
        return false;
      }
      if (!query) {
        return true;
      }
      var haystack = [
        item.id,
        item.employeeCode,
        item.employeeName,
        item.area,
        item.subtypeLabel,
        item.reason,
        item.reviewerNote
      ].join(' ');
      return normalizeText(haystack).indexOf(query) !== -1;
    });
  }

  function computeBoardStats(requests) {
    var list = Array.isArray(requests) ? requests : [];
    var counts = {
      total: list.length,
      'Recibida': 0,
      'En revisión': 0,
      'Aprobada': 0,
      'Rechazada': 0
    };

    for (var i = 0; i < list.length; i++) {
      var st = list[i].status;
      if (Object.prototype.hasOwnProperty.call(counts, st)) {
        counts[st] += 1;
      }
    }
    return counts;
  }

  return {
    COMPANY_PROFILE: COMPANY_PROFILE,
    FICTIONAL_EMPLOYEES: FICTIONAL_EMPLOYEES,
    POLICIES: POLICIES,
    LICENSE_SUBTYPES: LICENSE_SUBTYPES,
    INITIAL_REQUESTS: INITIAL_REQUESTS,
    REQUEST_STATUSES: REQUEST_STATUSES,
    ALLOWED_TRANSITIONS: ALLOWED_TRANSITIONS,
    normalizeText: normalizeText,
    normalizeEmployeeCode: normalizeEmployeeCode,
    findEmployeeByCode: findEmployeeByCode,
    parseIsoDate: parseIsoDate,
    calculateInclusiveDays: calculateInclusiveDays,
    calculateHourDuration: calculateHourDuration,
    searchPolicies: searchPolicies,
    getPolicyById: getPolicyById,
    getPolicyByRequestType: getPolicyByRequestType,
    validateRequest: validateRequest,
    generateRequestId: generateRequestId,
    createRequestRecord: createRequestRecord,
    transitionRequestStatus: transitionRequestStatus,
    filterRequests: filterRequests,
    computeBoardStats: computeBoardStats
  };
});
